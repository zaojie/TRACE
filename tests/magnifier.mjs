import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import {composition,detailFrame,anchorsAt} from '../src/architecture/camera.js'
import assert from 'node:assert/strict'

let checked=0
for(const [w,h]of sizes)for(const clean of [false,true])for(let n=0;n<3;n++){
  const c=composition(n,w,h,clean)
  const shot=detailFrame(n,c,w,h,clean)
  assert(shot.power>1.17&&shot.power<2.5)
  const k=shot.power-1
  for(const [u,v]of anchorsAt(n,c,w,h)){
    const x=c.x+Math.max(-.433*k,Math.min(.371*k,shot.x))+u*shot.power
    const y=c.y+Math.max(-.409*k,Math.min(.353*k,shot.y))+v*shot.power
    assert(x>0&&x<1&&y>.052&&y<(clean?.963:.798),JSON.stringify({n,w,h,clean,x,y}))
    checked++
  }
}
console.log('PASS',checked,'个近观图幅边界')
await checkBrowser(async({at,get,page,wait,key,drag,size,path,surface})=>{
  await page.addInitScript(()=>{
    let factory
    window.shots=[]
    Object.defineProperty(window,'FieldArchitecture',{configurable:true,get(){return factory},set(fn){
      factory=(root,lost,update)=>fn(root,lost,message=>{
        if(message.frame){shots.push(message);if(shots.length>36)shots.shift()}
        update(message)
      })
    }})
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('home')
  const button=get('.inspect-site'),scene=get('.diorama'),box=get('.site-still')
  const ready=()=>get('.diorama.rendered,.diorama[data-renderer=still]').waitFor()
  await ready()
  const still=(await scene.getAttribute('data-renderer'))==='still'
  const shot=async()=>{
    if(!still)return page.evaluate(()=>window.shots.at(-1))
    const {x,y,width,height}=await box.boundingBox()
    return {angle:0,anchors:[[x/1440,y/900],[width/1440,height/900]]}
  }
  const state=async on=>page.waitForFunction(flag=>document.querySelector('.inspect-site').getAttribute('aria-pressed')===String(flag),on)
  const frame=async prev=>{
    if(!still)await page.waitForFunction(before=>{
      const last=shots.at(-1)
      return last&&JSON.stringify(last.anchors)!==JSON.stringify(before.anchors)
    },prev)
    return shot()
  }
  const start=await shot()
  const zoom=async()=>{
    await key('+');await state(true)
    const after=await frame(start)
    assert.deepEqual(start.angle,after.angle)
    return after
  }
  const first=await zoom()
  if(!still)assert(Math.abs(first.zoom-1.244)<1e-5)
  await drag(994,427,1021,461)
  const panned=await frame(first)
  assert.equal(panned.angle,first.angle)
  if(!still){
    await page.waitForFunction(v=>Math.abs(shots.at(-1).anchors[0][0]-v)<.001,first.anchors[0][0]+27/1440)
    const last=await shot()
    assert(Math.abs(last.anchors[0][1]-first.anchors[0][1]-34/900)<.001)
  }
  await key('0');await state(false)
  if(!still)await page.waitForFunction(()=>shots.at(-1)?.zoom===1)
  const rest=await shot()
  for(let j=0;j<rest.anchors.length;j++)for(let t=0;t<2;t++)
    assert(Math.abs(rest.anchors[j][t]-start.anchors[j][t])<.0001)
  await page.mouse.move(1007,421);await page.keyboard.down('Shift')
  await page.mouse.wheel(0,-141);await page.keyboard.up('Shift')
  await state(true)
  await path('home')
  await key('ArrowRight');await state(false)
  await ready()
  await get('[data-tray=building]').click();await button.click()
  await state(true)
  await key('Escape');await size(390,844)
  await wait(181)
  await key('c')
  await ready()
  assert(await button.isHidden())
  assert.equal(await button.getAttribute('aria-pressed'),'false')
  await key('c');await ready();await key('0');await state(false)
  console.log('PASS',surface,'键盘、平移、回正、滚轮、换站、竖版和分层')
})
