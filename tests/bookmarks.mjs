import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {destination,destinations} from '../src/bookmark.js'

for(const input of ['log/1','home/../log','projects/nothing','__proto__/test','toString/home','ideas','ideas/luna/1','ideas//luna'])assert.equal(destination(input),null)
await checkBrowser(async({page,at,get,key,path,surface})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const visit=async slug=>{
    await page.evaluate(s=>location.hash=s,slug)
    await path(slug.split('/')[0])
  }
  const hash=async s=>page.waitForFunction(val=>location.hash==='#'+val,s)
  const model=async n=>{
    await get('#projects[data-showing="'+destinations.projects[n]+'"]').waitFor()
    assert.equal(await get('#model-dots button').nth(n).getAttribute('aria-pressed'),'true')
    assert.equal(await get('body').getAttribute('data-station'),['01','02','03','03','01'][n])
    assert.equal(await get('#model-title').textContent(),destinations.projects[n].toUpperCase())
  }
  await at('projects/rover');await model(3)
  await get('#model-view:is([data-renderer=worker],[data-renderer=main],[data-renderer=still])').waitFor()
  const size=await page.evaluate(()=>history.length)
  await key('ArrowRight');await model(4);await hash('projects/orbit')
  assert.equal(await page.evaluate(()=>history.length),size)
  await page.reload()
  await model(4)
  for(const i of [0,1,2,3,4]){
    await visit('projects/'+destinations.projects[i]);await model(i)
  }
  await visit('ideas/luna')
  for(let n=0;n<8;n++){
    const i=(4+n)%8
    await hash('ideas/'+destinations.ideas[i])
    await get('.sheet[data-order="0"][data-index="'+i+'"]').waitFor()
    await key('ArrowRight')
  }
  await page.reload()
  await get('.sheet[data-order="0"][data-index="4"]').waitFor()
  await get('.study-link').click();await path('projects');await model(4)
  assert.equal(new URL(page.url()).hash,'#projects')
  await page.goBack();await path('ideas');await hash('ideas/luna')
  for(const [i,site]of destinations.gallery.entries()){
    await visit('gallery/'+site)
    await get('.plate.in-place[data-site="'+i+'"]').waitFor()
  }
  await key('ArrowLeft')
  await hash('gallery/coast')
  await page.reload()
  await get('.plate.in-place[data-site="1"]').waitFor()
  await visit('home/map')
  await get('#home.mapped .landform[data-surface]').waitFor()
  await key('g');await hash('home')
  await visit('home/dial')
  await get('#terminal[open] .dial-chart[data-surface]').waitFor()
  await key('Escape');await hash('home')
  await page.evaluate(()=>location.hash='log/1')
  await hash('log/1')
  assert.equal(await get('body').getAttribute('data-page'),'home')
  await page.evaluate(()=>location.hash='projects')
  await path('projects')
  await key('ArrowRight')
  await hash('projects')
  console.log('PASS',surface,'十八个直达入口、刷新与历史、普通短地址和私密内容边界')
})
