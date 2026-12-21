import assert from 'node:assert/strict'
import sharp from 'sharp'
import {checkBrowser} from './browser.mjs'
import {stops,opening} from '../src/aperture.js'
import {paths} from '../src/iris-symbol.js'
import {stations} from '../src/corridor.js'

await checkBrowser(async({page,at,key,path,get,wait,settle,surface})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('ideas')
  const plate=get('.sheet[data-index="3"]'),slider=get('#exposure'),toggle=get('[data-tray=press-controls]')
  const go=async name=>{
    await page.evaluate(n=>location.hash=n,name)
    await path(name)
  }
  await get('.study-items button').nth(3).click()
  const set=async n=>{
    await toggle.click()
    await slider.fill(String(n))
    assert.equal(await plate.locator('[data-reading]').textContent(),'ƒ/'+stops(n/100).toFixed(1))
    await key('Escape')
  }
  const compare=async site=>{
    assert.equal(await plate.locator('[data-optical]').getAttribute('data-optical'),String(site))
    assert((await plate.textContent()).includes(stations[site].name))
    await key('x')
    const large=get('#poster [data-optical]')
    await large.waitFor()
    assert.equal(await large.getAttribute('data-optical'),String(site))
    assert.equal(await large.locator('[data-slot]').count(),9)
    assert.equal(await large.locator('[data-blade]').first().getAttribute('d'),await plate.locator('[data-blade]').first().getAttribute('d'))
    assert.equal(await large.locator('[data-sight]').innerHTML(),await plate.locator('[data-sight]').innerHTML())
    await key('Escape')
  }
  let mode
  const inspect=async n=>{
    await go('projects')
    await get('#model-view:is([data-renderer="main"],[data-renderer="worker"],[data-renderer="still"])').waitFor()
    mode=await get('#model-view').getAttribute('data-renderer')
    if(surface==='still')assert.equal(mode,'still')
    if(surface!=='still'&&process.env.REQUIRE_GPU)assert.notEqual(mode,'still')
    if(mode==='still'){
      assert(await get('#model-still').isVisible())
      assert(!(await get('.assembly-index').isVisible()))
      await go('ideas')
      return
    }
    // 复位仅复位镜头朝向，手动光圈仍随本次浏览。
    await key('r');await key('c');await key('3')
    const digits='ƒ/'+stops(n/100).toFixed(1)
    assert.ok((await get('#unit-code').textContent()).includes(digits))
    await get('[data-part="2"][aria-pressed="true"]').waitFor()
    await settle('.assembly-index',true)
    await wait(240)
    const canvas=get('#model-view canvas'),b=await canvas.boundingBox()
    const file=await canvas.screenshot()
    const w=Math.floor(b.width/2)-80,h=Math.floor(b.height/2)-80
    const mono=await sharp(file).extract({left:w,top:h,width:160,height:160}).greyscale().raw().toBuffer()
    await go('ideas')
    return mono
  }
  async function button(n){
    await go('gallery')
    await get('.shutter:enabled').waitFor()
    assert.deepEqual(await get('.shutter svg path').evaluateAll(els=>els.map(el=>el.getAttribute('d'))),paths(opening(stops(n/100))))
    await go('ideas')
  }
  await set(0);await compare(0);await button(0)
  const a=await inspect(0)
  await set(100);await button(100)
  const b=await inspect(100)
  await set(0)
  const c=await inspect(0)
  if(mode!=='still'){
    const deviation=(a,b)=>a.reduce((s,val,i)=>s+Math.abs(val-b[i]),0)/a.length
    const move=deviation(a,b),reset=deviation(a,c)
    console.log(mode,'光圈两端画面差与往返误差',move,reset)
    assert.ok(move>1&&reset<.15*move)
  }
  await set(72)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await toggle.click()
  const play=get('.ink-play')
  if(await play.getAttribute('aria-pressed')==='false')await play.click()
  await page.waitForFunction(()=>+document.querySelector('#exposure').value!==72)
  await key('Escape')
  await page.emulateMedia({reducedMotion:'reduce'})
  await inspect(72)
  for(const site of [1,2]){
    await go('home');await key('ArrowRight')
    await go('ideas');await compare(site)
  }
  console.log('PASS 光圈联动、自动演示保留手动值及三站小景',mode)
})
