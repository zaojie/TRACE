import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import {composition} from '../src/architecture/camera.js'
import {camera} from '../src/relief-render.js'
import {stationPoint} from '../src/region.js'
import {chartFrame,chartPose,approach} from '../src/region-view.js'

let cases=0
for(const [w,h] of sizes)for(const cut of [true,false])for(let site=0;site<3;site++){
  const target=composition(site,w,h,false,cut)
  const frame=chartFrame(w,h,60,116,h-73)
  for(const angle of [0,.3,1.15,2.18,Math.PI,5.4]){
    const map=chartPose(w,h,frame,0,angle,.74)
    const view=approach(map,site,target,1)
    assert.equal(approach(map,site,target,0),map)
    const point=stationPoint(site,camera(view).project,[.24,.166,.187][site])
    assert(Math.hypot(point.x-target.x,point.y-target.y)<1e-8)
    cases++
  }
}
console.log(cases,'种镜头落点与当前白模相机对齐')

await checkBrowser(async({page,at,key,get,wait,size,path,surface})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  if(surface==='still')await page.addInitScript(()=>{
    const clear=CanvasRenderingContext2D.prototype.clearRect
    window.toPaper=0
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
      if(this.canvas.closest?.('.landform,.dial-chart'))window.toPaper++
      return clear.apply(this,args)
    }
  })
  const home=async mapped=>{
    await page.waitForFunction(mapped=>{
      const stage=document.querySelector('#home')
      const correct=stage.classList.contains('mapped')===mapped
      const visible=s=>Number(getComputedStyle(stage.querySelector(s)).opacity)
      return correct&&!stage.classList.contains('in-flight')&&
        visible('#ground-map')===Number(mapped)&&visible('.site-drawing')!==Number(mapped)&&
        (mapped?visible('.map-signs')>.95:visible('.home-info')===1)
    },mapped)
  }
  async function rests(){
    if(surface!=='still')return
    await wait(980)
    const a=await page.evaluate(()=>window.toPaper)
    assert(a>1)
    await wait(340)
    assert.equal(await page.evaluate(()=>window.toPaper),a,'静止后线稿仍在刷新')
  }
  await at('home')
  await get('.diorama[data-renderer]').waitFor()
  await key('g');await wait(28);await key('g');await home(false)
  await key('g');await home(true)
  // 真实点击会停留在按下态。检查 120 ms 后，按钮仍在指针下且点击生效。
  async function pressSign(index){
    const label=get('.map-signs button[data-station="'+index+'"]')
    const spot=await label.boundingBox()
    await page.mouse.move(45,846);await wait(363)
    await label.hover()
    await wait(435)
    const {x,y,width,height}=await label.boundingBox()
    assert(Math.hypot(spot.x-x,spot.y-y)<1,'移入时站牌不应躲开鼠标 '+index+' '+JSON.stringify([spot,x,y]))
    const point={x:x+width*.5,y:y+height*.5}
    await page.mouse.move(point.x,point.y)
    await page.mouse.down();await wait(120)
    const hit=await label.evaluate((node,p)=>node.contains(document.elementFromPoint(p.x,p.y)),point)
    await page.mouse.up()
    assert(hit,'按住站牌后失去目标 '+index)
    assert.equal(await get('body').getAttribute('data-station'),'0'+(index+1))
  }
  await pressSign(1);await pressSign(0);await pressSign(2)
  await wait(95);await key('ArrowLeft')
  await wait(2550)
  assert.equal(await get('body').getAttribute('data-station'),'02')
  await rests()
  await key('g');await wait(148);await key('g');await home(true)
  await size(390,844)
  await get('.map-signs button[aria-pressed=true]').click()
  await home(false)
  await key('g');await wait(56);await key('j');await path('log')
  await get('.log-stop').click()
  await path('home');await home(true)
  await key('t');await get('#terminal[open]').waitFor();await rests()
  await key('Escape');await home(true)
  await key('g');await wait(64);await key('?')
  await get('#settings[open] .to-settings').click()
  await get('#settings[open] #reduce').check()
  await key('Escape')
  await home(false)
  for(let j=0;j<4;j++){
    await key('g');await home(!(j%2))
    assert.equal(await get('#home').evaluate(el=>el.classList.contains('in-flight')),false)
  }
  console.log('PASS 快速往返、行车改站、跨栏目打断、减弱动效及静止线稿')
})
