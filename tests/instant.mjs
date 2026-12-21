import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {wide,opening} from '../src/aperture.js'
import {paths} from '../src/iris-symbol.js'

await checkBrowser(async({page,get,key,at,path,size,wait,drag})=>{
  const match=r=>page.waitForFunction(links=>Array.from(document.querySelectorAll('.shutter svg path')).length===9&&
    Array.from(document.querySelectorAll('.shutter svg path')).every((p,i)=>p.getAttribute('d')===links[i]),paths(r))
  const trigger=get('.shutter'),photo=get('#contact-print'),plate=get('.instant')
  const open=async()=>{
    await key('s')
    await get('#capture[open] [data-save=mounted]:enabled').waitFor()
    await page.evaluate(()=>Promise.all(document.querySelector('#capture').getAnimations({subtree:true})
      .filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
  }
  const grip=async()=>{
    const result=await page.evaluate(()=>{
      const c=document.querySelector('#contact-print')
      const [w]=document.querySelector('.print-meta').textContent.match(/\d+/g).slice(-2).map(Number)
      const edge=(c.width-w)/2/c.height
      const holder=document.querySelector('.paper-clamp')
      const bite=parseFloat(getComputedStyle(holder).getPropertyValue('--bite'))/100
      return {edge,bite,width:holder.offsetWidth,w:c.clientWidth,
        h:c.clientHeight,ratio:c.width/c.height,key:getComputedStyle(c.parentElement).transform}
    })
    assert(result.bite<result.edge&&Math.abs(result.bite-.76*result.edge)<1e-6)
    assert(result.width<result.w*.61)
    assert(Math.abs(result.ratio-result.w/result.h)<.02)
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  await size(1420,900)
  await at('gallery')
  await get('.shutter:enabled').waitFor()
  await match(opening(2.8))
  await trigger.hover()
  await match(wide)
  await page.mouse.down()
  await match(0)
  await page.mouse.move(300,300,{steps:5});await page.mouse.up()
  await match(opening(2.8))
  assert(!await get('#capture').isVisible())
  await open()
  await grip()
  const stamp=()=>photo.evaluate(p=>{
    const data=p.getContext('2d').getImageData(0,0,p.width,p.height).data
    let hash=57
    for(let i=0;i<data.length;i++)hash=(Math.imul(hash,16777619)^data[i])>>>0
    return hash
  })
  const before=await stamp(),b=await plate.boundingBox()
  const x=b.x+b.width*.32,y=b.y+b.height*.76
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+b.width*.31,y-8,{steps:16})
  await page.waitForFunction(()=>{
    const css=document.querySelector('.emulsion').style
    return +css.getPropertyValue('--reflection')>.02&&css.transform.includes('perspective')
  })
  await page.mouse.up()
  await page.mouse.move(20,350)
  await page.waitForFunction(()=>!document.querySelector('.emulsion').style.transform)
  assert(await get('#capture').isVisible())
  assert.equal(await stamp(),before)
  await key('Escape')
  await get('#capture').waitFor({state:'hidden'})
  await size(390,844)
  await get('.filmstrip button').nth(1).tap()
  await get('.plate.in-place[data-site="1"]').waitFor()
  await open()
  assert.equal(await get('.ink-number').textContent(),'02')
  await grip()
  await plate.tap()
  await get('#capture').waitFor({state:'hidden'})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await get('.shutter:enabled').waitFor()
  await trigger.hover()
  await wait(250)
  await match(opening(2.8))
  await open()
  await grip()
  await plate.hover()
  await wait(180)
  assert.equal(await plate.evaluate(el=>el.style.transform),'')
  assert.equal(await get('.emulsion').evaluate(el=>el.style.transform),'')
  console.log('PASS 九片预览、按压与放开，横竖相纸夹口、反光、画布完整性、轻点关闭和减弱动态')
})
