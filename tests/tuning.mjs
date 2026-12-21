import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {pitch,voltage} from '../src/harmonics.js'
import sharp from 'sharp'
import {stations} from '../src/corridor.js'

await checkBrowser(async({page,at,path,get,key,wait})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const supported=await page.evaluate(()=>!!window.OfflineAudioContext)
  if(supported)await page.addInitScript(()=>{
    window.slot=0
    window.AudioContext=function(){
      const track=window.signalTest=new OfflineAudioContext(1,48000*9,48000)
      return new Proxy(track,{get(target,name){
        if(name==='state')return 'running'
        if(name==='currentTime')return window.slot
        const prop=target[name]
        return typeof prop==='function'?prop.bind(target):prop
      }})
    }
  })
  await at('ideas')
  const stamp=get('.sheet[data-index="1"]')
  const slider=get('#exposure')
  const set=async(n,value)=>{
    await page.evaluate(i=>window.slot=i,n)
    await slider.fill(String(value))
    assert.equal(await stamp.locator('[data-reading]').textContent(),value+'%')
  }
  const route=async label=>{
    await page.evaluate(s=>{location.hash=s},label)
    await path(label)
  }
  await key('ArrowRight')
  await get('[data-tray=press-controls]').click()
  await set(0,24)
  assert.equal(await page.evaluate(()=>!!window.signalTest),false)
  await key('Escape')
  if(supported){
    await get('#poster-open').focus()
    await key('m');await wait(125)
    assert.equal(await page.evaluate(()=>!!window.signalTest),true)
  }
  const seen=new Set(),scopes=[]
  for(let site=0;site<3;site++){
    if(site){
      await route('home');await key('ArrowRight')
      await route('ideas')
    }
    assert.equal(await stamp.locator('[data-wave]').getAttribute('data-wave'),String(site))
    assert.ok((await stamp.textContent()).includes(stations[site].name))
    await get('[data-tray=press-controls]').click()
    await set(2*site+1,0)
    await set(2*site+2,72)
    seen.add(await stamp.locator('[data-trace]').getAttribute('d'))
    await page.evaluate(()=>window.slot=0)
    await key('Escape')
    await key('x')
    assert.equal(await get('#poster [data-wave]').getAttribute('d'),await stamp.locator('[data-wave]').getAttribute('d'))
    await key('Escape')
    // 换到第三台设备，检查刚才这座站的手动读数。再回到原来的站，继续下一张。
    await route('projects')
    const select=i=>get('#model-dots button').nth(i).click()
    await select(2)
    const view=get('#model-view:is([data-renderer="worker"],[data-renderer="main"],[data-renderer="still"])')
    await view.waitFor()
    if(await view.getAttribute('data-renderer')!=='still'){
      await key('r');await key('c');await key('2')
      await get('[data-part="1"][aria-pressed=true]').waitFor()
      assert((await get('#model-description').textContent()).includes(stations[site].name+'的合成信号，振幅 72%'))
      await wait(270)
      const canvas=view.locator('canvas'),b=await canvas.boundingBox()
      const region={left:Math.floor(b.width*.5)-116,top:Math.floor(b.height*.5)-48,width:232,height:96}
      scopes.push(await sharp(await canvas.screenshot()).extract(region).greyscale().raw().toBuffer())
      await key('r')
    }
    await select(site);await route('ideas')
  }
  for(let i=0;i<scopes.length;i++)for(let j=0;j<i;j++){
    const change=scopes[i].reduce((sum,p,n)=>sum+Math.abs(p-scopes[j][n]),0)/scopes[i].length
    console.log('三维终端屏幕差值',i,j,change)
    assert.ok(change>.75)
  }
  assert.equal(seen.size,3)
  if(!supported)return console.log('PASS 三站印版联动，当前环境不提供离线音频')
  // 离线时各条命令共用同一条时间轴，静音须排在三个音全部取样之后。
  await page.evaluate(()=>window.slot=7)
  await get('#poster-open').focus()
  await key('m')
  await get('[data-tray=press-controls]').click()
  await set(8,38)
  const samples=await page.evaluate(async()=>{
    const data=(await window.signalTest.startRendering()).getChannelData(0)
    return Array.from({length:9},(_,i)=>({
      peak:data.slice(i*48000,(i+1)*48000).reduce((v,x)=>Math.max(v,Math.abs(x)),0),
      values:Array.from(data.slice(i*48000+1200,i*48000+4800))
    }))
  })
  for(const i of [1,3,5,7,8])assert(samples[i].peak<.00001,'静音或零振幅 '+i+' '+samples[i].peak)
  let max=0
  for(let site=0;site<3;site++){
    const {values,peak}=samples[site*2+2]
    assert.ok(peak>.04&&peak<.07,'试听峰值 '+site+' '+samples.map(s=>s.peak).join(', '))
    values.forEach((v,j)=>{
      const expected=.44*.19*voltage(site,.72,pitch(site)*(1200+j)/48000)
      max=Math.max(max,Math.abs(v-expected))
    })
  }
  assert.ok(max<1e-5,'试听与海报不同步 '+max)
  console.log('PASS 调幅试听，零振幅及静音，三站印版与实际音频比对 10800 点，最大误差',max)
})
