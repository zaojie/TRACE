import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,get,at,wait,key,size,path})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('home')
  const ship=get('.relay')
  const ready=()=>get('.diorama.rendered,.diorama[data-renderer=still]').waitFor({timeout:15000})
  await ready()
  const place=()=>ship.getAttribute('transform')
  const blocked=async()=>{
    return ship.evaluate(async s=>{
      await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))
      const b=s.getBoundingClientRect(),opacity=+s.getAttribute('opacity')
      if(!b.width||!b.height||!Number.isFinite(b.width+b.height))return '无投影'
      if(opacity<.01)return null
      for(const el of document.querySelectorAll('.mark,.nav-trigger,.rail-items a,.utilities button,.home-info h1,.launch,.byline')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height)continue
        if(Math.min(r.right,b.right)-Math.max(r.x,b.x)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.y,b.y)>1)return el.id||el.className
      }
      return null
    })
  }
  const issues=[]
  for(let i=0;i<3;i++){
    await ready()
    await ship.waitFor()
    const known=await place()
    await wait(132)
    assert.equal(await place(),known)
    assert.equal(await ship.evaluate(s=>s.closest('svg').getAttribute('class')),i===1?'sea-orbit':'survey-pass')
    for(const [w,h] of sizes){
      await size(w,h)
      const note=await blocked()
      if(note)issues.push([i,w,h,note])
    }
    await size(1440,900)
    await key('ArrowRight')
  }
  assert.deepEqual(issues,[])
  await key('c')
  await ship.waitFor({state:'hidden'})
  await key('c')
  await ship.waitFor()
  await key('g')
  await ship.waitFor({state:'hidden'})
  await key('g')
  await ship.waitFor()
  await page.emulateMedia({reducedMotion:'no-preference'})
  const start=await place()
  await page.waitForFunction(x=>document.querySelector('.relay').getAttribute('transform')!==x,start)
  const pause=async()=>{
    const stopped=await place()
    await wait(150)
    assert.equal(await place(),stopped)
  }
  await key('t');await get('#terminal[open]').waitFor();await pause()
  await key('Escape');await get('#terminal[open]').waitFor({state:'hidden'})
  await ship.waitFor()
  await page.evaluate(()=>location.hash='ideas')
  await path('ideas');await pause()
  await page.evaluate(()=>location.hash='home')
  await path('home')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.documentElement.dataset.motion==='off')
  await pause()
  console.log('PASS 过境投影与文字避让',sizes.length*3,'个画幅和站点组合，切页、弹层、分层、全线图及减弱动态时停转')
})
