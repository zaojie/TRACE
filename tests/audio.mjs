import assert from 'node:assert/strict'
import {checkBrowser,entry} from './browser.mjs'
await checkBrowser(async tools=>{
  const {page,at,get,key}=tools
  // Windows 上 Playwright 的 WebKit 构建可能不提供任何 Web Audio 接口。
  const support=await page.evaluate(()=>[!!(window.AudioContext||window.webkitAudioContext),!!window.OfflineAudioContext])
  if(!support[0]){
    await at('home')
    assert.equal(await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext)),false)
    assert(await get('[data-action="sound"]').isHidden())
    assert(await get('#audio').isDisabled())
    await key('m')
    assert.equal(await get('[data-action="sound"]').getAttribute('aria-pressed'),'false')
    await key('t');await get('#terminal[open]').waitFor()
    await key('Escape');await get('#terminal').waitFor({state:'hidden'})
    console.log('无 Web Audio，静音降级、声音选项禁用和菜单操作通过。该环境未测音色。')
    return
  }
  assert(support[1],'当前浏览器没有离线音频上下文，无法执行音色采样')
  if(entry)return checkPacked(tools)
  await at('home')
  const output=await page.evaluate(async()=>{
    const set=[]
    for(const key of ['off','shutter','plates','home','projects','ideas','gallery','menu','back','click','type.strike','type.line','type.scan','type.out','type.issue','type.back','type.brake']){
      const track=new OfflineAudioContext(1,24000,48000)
      // 在离线上下文运行与成品相同的音色函数，不向系统扬声器播放。
      window.AudioContext=function(){
        return new Proxy(track,{get(target,name){
          if(name==='state')return 'running'
          const value=target[name]
          return typeof value==='function'?value.bind(target):value
        }})
      }
      const {beep,enableAudio,p}=await import('./src/runtime.js?offline='+key)
      p.sound=key!=='off'
      enableAudio()
      if(['home','projects','ideas','gallery'].includes(key))beep('page',key)
      else if(key.startsWith('type.'))beep('type',key.slice(5))
      else beep(key)
      const sample=await track.startRendering()
      const values=sample.getChannelData(0)
      const mag=values.reduce((p,v)=>p+v*v,0)/values.length
      const peak=values.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
      const end=values.slice(-2500).reduce((p,v)=>Math.max(p,Math.abs(v)),0)
      set.push([key,peak,Math.sqrt(mag),end])
    }
    return set
  })
  for(const [key,peak,rms,tail] of output){
    assert(peak<.65&&peak>=0&&tail<.0001)
    if(key==='off')assert.equal(peak,0)
    else assert(rms>.0007,key)
  }
  console.log('静音零输出，16 种操作音色检查通过，单次最高采样',Math.max(...output.map(x=>x[1])).toFixed(4))
})

// 单文件没有可供 import 的 src 目录。让打包后的按钮与章节自己触发音色，
// 将每次操作放到独立的一秒钟内，再对 Web Audio 实际合成的数据取样。
async function checkPacked({page,at,get,key,wait,path}){
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.addInitScript(()=>{
    window.testSlot=0
    window.AudioContext=function(){
      const track=window.testTrack=new OfflineAudioContext(1,48000*15,48000)
      return new Proxy(track,{get(target,name){
        if(name==='state')return 'running'
        if(name==='currentTime')return window.testSlot
        const value=target[name]
        return typeof value==='function'?value.bind(target):value
      }})
    }
  })
  await at('home')
  const muted=()=>get('[data-action="sound"]').getAttribute('aria-pressed')
  assert.equal(await muted(),'false')
  await key('t');await key('Escape')
  assert.equal(await page.evaluate(()=>!!window.testTrack),false)
  const clip=async(n,press,route)=>{
    await page.evaluate(s=>{window.testSlot=s},n)
    await key(press)
    if(route)await path(route)
    await wait(130)
  }
  await clip(1,'m');assert.equal(await muted(),'true')
  await clip(2,'t');await get('#terminal[open]').waitFor()
  await clip(3,'Escape')
  await clip(4,'PageDown','projects')
  await clip(5,'PageDown','ideas')
  await clip(6,'PageDown','gallery')
  await get('.stack-key:enabled').waitFor()
  await clip(7,'v');await get('#negatives[open]').waitFor()
  await clip(8,'Escape')
  await get('.shutter:enabled').waitFor()
  await clip(9,'s');await get('#capture[open]').waitFor()
  await clip(10,'Escape')
  await clip(11,'Escape','home')
  await clip(12,'m');assert.equal(await muted(),'false')
  await clip(13,'t')
  const peaks=await page.evaluate(async()=>{
    const data=(await window.testTrack.startRendering()).getChannelData(0)
    return Array.from({length:15},(_,i)=>data.slice(i*48000,(i+1)*48000)
      .reduce((m,s)=>Math.max(m,Math.abs(s)),0))
  })
  for(const [i,n] of peaks.entries()){
    if(i>0&&i<12)assert(n>.0007&&n<.9,'第 '+i+' 段 '+peaks.join(' '))
    else assert(n<.0001,'静音 '+i)
  }
  console.log('离线单文件，默认静音、转盘、四个章节、拆片、快门、返回和再次静音通过')
}
