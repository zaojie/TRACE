import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,at,key,get,size,wait,settle,drag})=>{
  await at('home')
  const panel=get('#terminal'),light=get('.dial-light'),dial=get('.dial'),pins=get('.pin-dial')
  async function open(){
    await key('t');await panel.waitFor()
    await get('.dial-chart[data-layout]').waitFor()
    await settle('.terminal-world',true)
    await wait(156)
  }
  const verify=async state=>{
    assert.equal(await panel.getAttribute('data-light'),state?'day':'night')
    assert.equal(await light.getAttribute('aria-checked'),String(state))
    assert.equal(await page.locator('.orbit [data-place]').count(),6)
    assert.equal(await pins.count(),3)
  }
  const start=async()=>page.evaluate(()=>{
    const inspect=()=>Array.from(document.querySelectorAll('.dial-chart canvas,.pin-dial'),el=>{
      const b=el.getBoundingClientRect()
      return [b.left+b.width*.5,b.top+b.height*.5]
    }).flat()
    const zero=inspect()
    let drift=0,frames=0,live=true
    function tick(){
      if(!live)return
      frames++
      const pos=inspect()
      if(pos.length!==8)throw Error('地标失去投影')
      drift=Math.max(drift,...pos.map((n,i)=>Math.abs(n-zero[i])))
      requestAnimationFrame(tick)
    }
    tick()
    window.readMovement=()=>{live=false;return {drift,frames}}
  })
  await open();await verify(false)
  const samples=[]
  for(const [i,[w,h]] of [[1440,900],[994,909],[390,844],[844,390]].entries()){
    await size(w,h)
    await settle('.terminal-world',true);await wait(385)
    await start()
    if(!i){
      await light.click();await verify(true)
    }
    await page.locator('[data-place="0"]').focus()
    for(const k of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){await key(k);await wait(55)}
    for(const n of [2,3,1])await get('[data-place="'+n+'"]').hover()
    const b=await dial.boundingBox()
    await drag(b.x+b.width*.52,b.y+b.height*.45,b.x+b.width*.82,b.y+b.height*.68,8)
    await wait(245)
    const sample=await page.evaluate(()=>readMovement())
    assert.deepEqual(await panel.evaluate(el=>[el.scrollLeft,el.scrollTop]),[0,0])
    assert(sample.frames>3)
    assert(sample.drift<.15,JSON.stringify({w,h,sample}))
    samples.push(sample)
  }
  await key('Escape');await page.reload();await open();await verify(true)
  await light.focus();await key('Space');await verify(false)
  await size(1440,900)
  for(const [w,h] of [[1440,900],[390,844]]){
    await size(w,h)
    await get('[data-place="3"]').click()
    const profile=get('#profile[open]')
    await profile.waitFor();await wait(657)
    for(let i=0;i<3;i++){
      // 挂带仍在摆动时不能误点到卡。查出实际暴露的专色背景，再使用真实鼠标和触摸。
      const spot=await page.evaluate(()=>{
        for(const v of [.46,.31,.65,.83])for(const u of [.035,.965,.115,.89]){
          const x=Math.round(innerWidth*u),y=Math.round(innerHeight*v)
          if(document.elementFromPoint(x,y)?.id==='profile')return [x,y]
        }
      })
      assert(spot,'找不到背景')
      assert.equal(await profile.getAttribute('data-edition'),'0'+(i+1))
      await page.mouse.click(...spot);assert(await profile.isVisible())
      await page.touchscreen.tap(...spot);assert(await profile.isVisible())
      await key('ArrowRight')
    }
    await get('#profile .close').click()
    assert.equal(await get('#profile').isVisible(),false)
    assert(await panel.isVisible())
    assert.equal(await get('.orbit .is-focus').getAttribute('data-place'),'3')
  }
  await key('Escape')
  assert.equal(await get('dialog[open]').count(),0)
  console.log('PASS 导航照明、输入和地标稳定性',JSON.stringify(samples),'两组档案的三版背景点击与触控')
})
