import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,at,path,size,key,get,wait})=>{
  await at('home')
  const settle=async id=>{
    await path(id)
    await get('.wipe').waitFor({state:'hidden'})
    await get('.travel-stamp').waitFor({state:'hidden'})
    assert.equal(await get('.process-gate').count(),0)
    assert.equal(await get('section.screen:not([inert])').count(),1)
    assert.equal(await get('section.screen:not([inert])').getAttribute('id'),id)
    assert.equal(await get('#'+id).evaluate(n=>getComputedStyle(n).clipPath),'none')
  }
  async function jump(id){
    return page.evaluate(id=>{
      document.querySelector('[data-link="'+id+'"]').click()
      const current=document.querySelector('.screen.current')
      const host=document.querySelector('.wipe')
      const gate=host.querySelector('.process-gate')
      const states=[current.id,current.getAnimations().length,host.dataset.route,host.offsetWidth,
        getComputedStyle(host.querySelector('.cut-band')).display,gate?.className?.split(' ')[1]||'none']
      const children=[...(gate?.children||[])].map(e=>getComputedStyle(e).position)
      return {states,children}
    },id)
  }
  const list=['projects','ideas','gallery','home','log']
  const verify=async id=>{
    const {states:[next,count,route,width,bar,which],children}=await jump(id)
    assert.equal(next,id);assert.equal(route,id)
    assert(count>=1&&width>0)
    assert.equal(bar==='none',id!=='projects','只给项目留斜切条')
    assert.equal(which,['none','printing-gate','lens-gate','drawing-gate','receipt-gate'][list.indexOf(id)])
    for(const name of children)assert.equal(name,'absolute')
    await settle(id)
    return id==='home'?get('#home').getAttribute('data-climate'):id
  }
  for(const id of list)await verify(id)
  await verify('home')
  for(const scene of [2,3]){
    await key('ArrowRight')
    await get('#home[data-climate="0'+scene+'"]').waitFor()
    await jump('ideas')
    await wait(90)
    await verify('home')
  }
  await size(390,844)
  for(const id of list.toReversed())if(id!=='home')await verify(id)
  // 在光圈显影一半时启用系统降低动态，所有动画应抵达最新目的页。
  await jump('gallery')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.documentElement.dataset.motion==='off')
  await settle('gallery')
  for(const id of list){
    if(await get('body').getAttribute('data-page')===id)continue
    const {states}=await jump(id)
    assert.equal(states[3],0)
    await settle(id)
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForFunction(()=>document.documentElement.dataset.motion==='live')
  await size(1366,768)
  for(const i of [0,2,1,4,2,3,0,3,1,0,2,4,1,3]){
    await jump(list[i])
    await wait(42)
  }
  await settle('home')
  await page.goBack();await settle('ideas')
  await page.goForward();await settle('home')
  console.log('五种遮幅、三地形、竖屏反向、动态切换、快速打断与浏览历史通过')
})
