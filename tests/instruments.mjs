import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {checkBrowser} from './browser.mjs'
import {reelPath,winding,rollerX,rollerY,spoolX,spoolY,rollerRadius,bottom,wind,cueDuration,ribbonTravel} from '../src/models/reel-path.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,[a,b].join(' ≠ '))
const path=reelPath()
for(const i of [0,1]){
  const sign=i?1:-1
  const [spool,guide,...arc]=(i?[...path].reverse():path).slice(0,path.length/2)
  const [x,y]=spool,[u,v]=guide
  close(Math.hypot(x-sign*spoolX,y-spoolY),winding[i])
  close((x-sign*spoolX)*(u-x)+(y-spoolY)*(v-y),0)
  close((u-sign*rollerX)*(u-x)+(v-rollerY)*(v-y),0)
  for(const [a,b] of [guide,...arc]){
    close(Math.hypot(a-sign*rollerX,b-rollerY),rollerRadius)
    assert(a*sign>=rollerX-1e-9&&b>=bottom-1e-9)
  }
  close(arc.at(-1)[0],sign*rollerX);close(arc.at(-1)[1],bottom)
}

let last=0,slip=0
for(let t=0;t<=4000;t++){
  const sec=t/1000
  const distance=ribbonTravel(sec)
  assert.ok(distance>=last-1e-12&&distance-last<=.00187+1e-11)
  last=distance
  const angles=wind(sec)
  for(let i=0;i<2;i++)slip=Math.max(slip,Math.abs(angles[i]*winding[i]-distance))
}
close(ribbonTravel(0),0);close(ribbonTravel(.37),0);close(ribbonTravel(cueDuration),ribbonTravel(4))
assert.ok(slip<1e-12)
console.log('PASS 两轮累计走带',last,'最大相对滑移',slip)

// 在真实浏览器里建立图形和文字材质。射线检查几何，不依赖灯光或阴影的截图阈值。
const {outputFiles}=await build({stdin:{contents:`
import {Vector3,Raycaster} from 'three'
import {frame} from './src/models/frame.js'
import {tape} from './src/models/tape.js'
import {node} from './src/models/node.js'
import {components} from './src/components.js'
import {blade,opening,arc} from './src/aperture.js'
import {winding,spoolX,spoolY,ribbonTravel,cueDuration} from './src/models/reel-path.js'
import {voltage,phases} from './src/harmonics.js'
const models=[frame(),tape(),node()]
const stats=models.map((model,i)=>{
  model.updateMatrixWorld()
  let calls=0,faces=0,finite=true
  model.traverse(mesh=>{
    if(!mesh.geometry)return
    const {index,attributes}=mesh.geometry
    faces+=(index?.count??attributes.position.count)/3
    for(const a of Object.values(attributes))finite&&=a.array.every(Number.isFinite)
    calls++
  })
  return {calls,faces,finite,parts:model.children.length,targets:components[i].every(c=>c.groups.every(n=>model.children[n]))}
})
const ray=(group,x,y,side=1)=>{
  const r=new Raycaster(new Vector3(x,y,side*5),new Vector3(0,0,-side))
  return r.intersectObject(group,true).filter(h=>!h.object.material.userData.flat)
}
const [camera,cassette,recorder]=models
const open=[-1,1].map(side=>ray(cassette,side*.918,-.028).map(h=>h.object.material.name))
let hubError=0,windingError=0,sweepSamples=0
const hubs=cassette.children.slice(4)
for(let i=0;i<=225;i++){
  const t=i*cueDuration/225
  for(const hub of hubs)hub.position.set(0,0,0)
  cassette.userData.wind(t)
  cassette.updateMatrixWorld()
  for(const [n,g] of hubs.entries()){
    const axis=new Vector3(n?spoolX:-spoolX,spoolY,0)
    hubError=Math.max(hubError,axis.distanceTo(axis.clone().applyMatrix4(g.matrixWorld)))
    windingError=Math.max(windingError,Math.abs(winding[n]*g.rotation.z-ribbonTravel(t)))
  }
}
const keys=recorder.children[1].children
const offset=keys.map(k=>k.position.z)
recorder.userData.sweep(1.55,true)
const press=keys.map((k,i)=>offset[i]-k.position.z).filter(n=>n>.00001)
for(const [time,whole]of [[1.55,false],[2,true]]){
  recorder.userData.sweep(time,whole)
  if(keys.some((k,i)=>k.position.z!==offset[i]))throw Error('按键没有回弹')
}
const meter=recorder.children[3].children.find(m=>m.material?.map?.image?.width===840).material.map.image
const ctx=meter.getContext('2d')
for(let station=0;station<3;station++)for(const t of [0,.24,.44,.721,1]){
  recorder.userData.tune(station,t)
  const field=ctx.getImageData(0,0,840,548).data
  for(let i=0;i<=phases*2;i++){
    const x=Math.round(46+i/(2*phases)*748),y=Math.round(354-98*voltage(station,t,i/phases))
    let seen=false
    for(let u=x-2;u<=x+2;u++)for(let v=y-2;v<=y+2;v++){
      const j=(v*840+u)*4
      if(field[j]>183&&field[j+1]>140&&field[j+2]<90)seen=true
    }
    if(!seen)throw Error('屏幕波形偏离 '+[station,t,i,x,y])
    sweepSamples++
  }
}
const lens=camera.children[6]
const front=ray(lens,.28,-.09)
const blades=Array.from({length:9},(_,i)=>{
  const a=i*2*Math.PI/9+.427
  return ray(lens,.28+.331*Math.cos(a),-.09+.331*Math.sin(a)).find(h=>!h.object.material.transparent)?.object.material.name
})
let stops=0,seams=0,slant=0
const diaphragm=camera.getObjectByName('diaphragm')
for(const f of [1.4,2,2.8,4,5.6,8,11,16,22,1.4]){
  camera.userData.aperture(f)
  const radius=opening(f)
  for(let i=0;i<9;i++){
    const a=blade(radius,i).vertex+arc*.5
    const sample=d=>ray(diaphragm,.28+d*Math.cos(a),-.09-d*Math.sin(a)).length>0
    const limit=.526*1.09*radius*Math.cos(arc*.5)
    if(sample(limit*.999)||!sample(limit*1.001))throw Error('通光孔尺寸异常 '+f+' '+i)
    stops++
    const {tip,rim}=blade(radius,i)
    for(const t of [.035,.25,.5,.7,.93]){
      const [x,y]=tip.map((v,j)=>.526*1.09*((1-t)*v+t*rim[j]))
      if(ray(diaphragm,.28+x,-.09-y).length>0)seams++
      for(const [mx,my]of [[.8,0],[-.8,0],[0,.8],[0,-.8]]){
        const d=new Vector3(mx,my,1).normalize()
        const origin=new Vector3(.28+x,-.09-y,diaphragm.matrixWorld.elements[14]+.0058)
        if(new Raycaster(origin.addScaledVector(d,2),d.negate()).intersectObject(diaphragm).length)slant++
      }
    }
  }
}
// 将前镜从最大孔径调至最小，已经形成的照片仍保留曝光时的背屏读数。
const lcd=camera.getObjectByName('display').material.map.image
const panel=lcd.getContext('2d',{willReadFrequently:true})
const fields=()=>{
  const sampled=panel.getImageData(0,450,900,68).data
  let hash=93
  for(let i=0;i<sampled.length;i+=4)hash=(Math.imul(hash,16777619)^sampled[i])>>>0
  return hash
}
// 显存读回可能改变后续文字的抗锯齿方式。先让画布选定读回路径，再逐帧比较完整像素和字串。
for(let i=0;i<4;i++){camera.userData.reading(2.8);fields()}
const meta=[],glyphs=[]
const stamp=panel.fillText.bind(panel)
panel.fillText=(text,...args)=>{glyphs.push(text);stamp(text,...args)}
camera.userData.reading(1.4);meta.push(fields())
camera.userData.reading(22);meta.push(fields())
const photo=panel.createImageData(900,450)
camera.userData.review(photo,1.4);meta.push(fields())
camera.userData.reading(22);meta.push(fields())
camera.userData.review(photo,22);meta.push(fields())
camera.userData.reading(1.4);meta.push(fields())
const contacts=Array.from({length:7},(_,i)=>{
  const x=(i-3)*.19
  const a=ray(recorder.children[0],x,.227,-1)[0],b=ray(recorder.children[4],x,.227)[0]
  return [a.object.material.name,b.object.material.name,a.point.z-b.point.z]
})
window.report={stats,meta,glyphs,open,hubError,windingError,press,sweepSamples,blades,stops,seams,slant,windows:front.filter(h=>h.object.material.transparent).length,contacts}`,
  resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})

await checkBrowser(async({page})=>{
  await page.addScriptTag({content:outputFiles[0].text})
  const r=await page.evaluate(()=>window.report)
  console.log('各装配组与光学、机电对位',JSON.stringify(r))
  assert.deepEqual(r.open,[[],[]])
  assert.ok(r.hubError<1e-12&&r.windingError<1e-12)
  assert.equal(r.press.length,2)
  for(const distance of r.press)close(distance,.036)
  assert.equal(r.sweepSamples,4695)
  const captions=r.glyphs.map(text=>text.trim().replace(/\s+/g,' '))
  const fast='A 1/2000 F1.4 ISO 200',slow='A 1/8 F22.0 ISO 200'
  assert.deepEqual(captions,[fast,slow,fast,fast,slow,slow])
  const [low,high]=r.meta
  assert.notEqual(low,high)
  assert.deepEqual(r.meta,[low,high,low,low,high,high])
  assert.equal(r.windows,3)
  assert.equal(r.stops,90)
  assert.equal(r.seams,450)
  assert.equal(r.slant,1800)
  assert.deepEqual(r.blades,Array(9).fill('titanium'))
  for(const [a,b,gap] of r.contacts){
    assert.equal(a,'brass');assert.equal(b,'brass')
    assert(gap>=-.01&&gap<=.0001,gap)
  }
  for(const model of r.stats){
    assert(model.finite&&model.faces>0&&model.targets)
    assert(model.parts<=8)
  }
})
