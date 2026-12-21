import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,at,size,get,key,path,settle,wait})=>{
  await at('projects')
  const centered=async()=>{
    const shifts=await page.evaluate(()=>{
      const app=document.querySelector('#app'),active=document.querySelector('.screen.current')
      const b=active.getBoundingClientRect()
      return [app.scrollTop,app.scrollLeft,window.scrollX,window.scrollY,b.x,b.y,active.scrollLeft,active.scrollTop].map(Math.round)
    })
    assert.deepEqual(shifts,[0,0,0,0,0,0,0,0])
  }
  await size(1680,1050)
  await key('n');await get('[data-link=ideas]').click();await path('ideas')
  const buttons=get('.study-items button')
  for(const n of [2,0,3,6,5,4,7,1]){
    await buttons.nth(n).click();await centered()
    await get('[data-tray=press-controls]').click()
    await get('#exposure').fill('61')
    await key('Escape')
    await centered()
  }
  await key('c');await settle('.poster-deck',true);await centered()
  await key('Escape');await key('Escape')
  await path('home')
  const hub=get('.nav-trigger')
  for(const [w,h] of [[390,844],[320,480],[844,390],[768,1024],[1440,900]]){
    await size(w,h);await wait(195)
    await hub.tap()
    await get('#terminal[open]').waitFor()
    await get('#terminal .close').tap()
    await key('n')
    await get('.rail[data-opened=true]').waitFor()
    await settle('.rail-items',true)
    assert.equal(await get('.rail').getAttribute('data-opened'),'true')
    assert.equal(await get('.rail-items .armed').getAttribute('href'),'#home')
    await centered()
    await hub.tap();await get('.rail[data-opened=false]').waitFor()
    await key('n')
    await settle('.rail-items',true)
    await get('.rail-items a[href="#projects"]').tap()
    await path('projects');await centered()
    await key('n');await settle('.rail-items',true)
    assert.equal(await get('.rail-items .armed').getAttribute('href'),'#projects')
    await get('.rail-items a[href="#ideas"]').tap()
    await path('ideas');await centered()
    await buttons.first().tap();await centered()
    if(w<h){
      await settle('#ideas .section-head')
      await page.evaluate(()=>{
        const bounds=s=>document.querySelector(s).getBoundingClientRect()
        const side=(innerWidth-bounds('.idea-panel').width)/2
        for(const s of ['.idea-panel','#ideas-h','.idea-bottom']){
          if(Math.abs(bounds(s).left-side)>1.5)throw Error(s+' 版心偏移')
        }
      })
    }
    await key('t');await get('#terminal[open]').waitFor()
    await get('.orbit a[href="#gallery"]').tap();await path('gallery')
    await get('.filmstrip button').first().tap()
    await settle('.gallery-hud',true);await centered()
    await key('Escape');await path('home')
  }
  console.log('大画幅海报、版心、取景器与五档点按导航通过')
})
