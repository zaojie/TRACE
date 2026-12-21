import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {checkBrowser} from './browser.mjs'

// 用与页面相同的装配函数建立模型，包含图片材质，与渲染方式无关。
const {outputFiles}=await build({stdin:{contents:`
import {PointsMaterial,Vector3} from 'three'
import {frame} from './src/models/frame.js'
import {tape} from './src/models/tape.js'
import {node} from './src/models/node.js'
import {rover} from './src/models/rover.js'
import {orrery} from './src/models/orrery.js'
import {components} from './src/components.js'
import {sampleSurface} from './src/surface.js'
import {contact} from './src/leader.js'
import {articulate} from './src/solids.js'
import {wheels,illuminated,steering,rollRatio,frontYaw,terminator} from './src/ephemeris.js'
import {axle,gearing,transmission} from './src/gear-train.js'
const measurements=[],point=new Vector3(),pose=new Vector3()
function check(t,msg){if(!t)throw Error(msg)}
const close=(a,b)=>check(Math.abs(a-b)<1e-8,a+' / '+b)
const delta=v=>v?.toArray().map(x=>x.toFixed(4)).join(' ')||'zero'
for(const [id,build] of [frame,tape,node,rover,orrery].entries()){
  const model=build()
  model.updateMatrixWorld()
  check(model.children.length<=8,'分组通道数')
  let vertices=0,points=0,maxDrift=0
  const parts=components[id].map(({groups,tip,code})=>{
    const anchor=contact(model.children[groups[0]],tip)
    const hit=anchor.point.clone().applyMatrix4(anchor.mesh.matrix)
    const gap=hit.distanceTo(new Vector3(...tip))
    const shifts=new Set(groups.flatMap(n=>model.children[n].children.map(m=>delta(m.userData.travel))))
    shifts.delete('zero')
    return {anchor,hit,gap,groups,code,shifts:shifts.size}
  })
  model.userData.particleShader=new PointsMaterial()
  sampleSurface(model)
  const tracks=[]
  model.children.forEach((group,index)=>{
    const layers=new Set()
    for(const p of group.children){
      if(!p.geometry)continue
      const at=p.geometry.attributes
      for(const attr of Object.values(at))check(attr.array.every(Number.isFinite),'坐标非法 '+id+' '+index)
      if(p.isMesh){
        vertices+=at.position.count
        if(!p.material.userData.flat||!p.material.alphaTest)layers.add(delta(p.userData.travel))
      }else if(p.isPoints){
        points+=at.position.count
        check(at.assemblyId.array.every(n=>n===index),'点云分组序号')
      }
      tracks.push([p,p.position.clone(),p.userData.travel])
    }
    for(const p of group.children.filter(c=>c.isPoints))layers.delete(delta(p.userData.travel))
    check(!layers.size,'缺少点云层 '+id+' '+index+' '+Array.from(layers))
  })
  for(const t of [1,.12,.58,.002,0,1,0]){
    model.children.forEach(group=>articulate(group,t))
    model.updateMatrixWorld()
    for(const [m,initial,d] of tracks){
      point.copy(initial)
      if(d)point.addScaledVector(d,t)
      maxDrift=Math.max(maxDrift,m.position.distanceTo(point))
    }
    for(const {anchor,hit} of parts){
      point.copy(hit)
      if(anchor.mesh.userData.travel)point.addScaledVector(anchor.mesh.userData.travel,t)
      pose.copy(anchor.point).applyMatrix4(anchor.mesh.matrixWorld)
      point.applyMatrix4(anchor.mesh.parent.matrixWorld)
      maxDrift=Math.max(maxDrift,pose.distanceTo(point))
    }
  }
  if(id===3||id===4){
    const step=1/60,delta=new Array(4).fill(0)
    for(let i=0;i<=180;i++){
      const value=i/180
      model.children.forEach(g=>g.position.set(0,0,0))
      close(model.userData.pose(i*step,value,0),value)
      model.updateMatrixWorld()
      if(id===3){
        for(let k=0;k<4;k++){
          const g=model.children[1+k],s=k%2?1:-1,f=k<2?1:-1
          const a=steering(value)
          point.set(s*wheels.width*.5,-.91,f*wheels.base*.5)
          pose.copy(point).applyMatrix4(g.matrixWorld)
          close(point.distanceTo(pose),0)
          close(g.rotation.y,f===1?frontYaw(a,s):0)
          if(i)delta[k]+=step*.415*rollRatio(a,s,f)
          close(g.rotation.x,delta[k])
        }
        point.set(0,1.78,.791)
        close(pose.copy(point).applyMatrix4(model.children[5].matrixWorld).distanceTo(point),0)
      }else{
        const gear=gearing(value),[base,ring,pinion,deck,arm]=model.children
        close(ring.rotation.y,gear.ring)
        close(pinion.rotation.y,gear.pinion)
        point.set(axle.x,0,axle.z)
        close(pose.copy(point).applyMatrix4(pinion.matrixWorld).distanceTo(point),0)
        pose.set(0,.804,-transmission.arm).applyMatrix4(arm.matrixWorld)
        close(pose.x,-transmission.arm*Math.sin(gear.angle))
        close(pose.z,-transmission.arm*Math.cos(gear.angle))
      }
    }
  }
  measurements.push({vertices,points,maxDrift,parts:parts.map(({gap,code,anchor,shifts})=>[code,shifts,Math.round(gap*10000),delta(anchor.mesh.userData.travel)])})
}
const canvas=document.createElement('canvas'),r=224
canvas.width=canvas.height=2*r+4
const ctx=canvas.getContext('2d',{willReadFrequently:true})
ctx.translate(r+2,r+2)
let shadeError=0
for(let n=0;n<=100;n++){
  ctx.clearRect(-r-2,-r-2,2*r+4,2*r+4)
  ctx.fill(new Path2D(terminator(n/100,r)))
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  let area=0
  for(let k=3;k<pixels.length;k+=4)area+=pixels[k]
  const fraction=area/(255*Math.PI*r*r)
  shadeError=Math.max(shadeError,Math.abs(fraction-illuminated(n/100)))
}
window.benchCheck={measurements,shadeError}
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})

await checkBrowser(async({page})=>{
  await page.addScriptTag({content:outputFiles[0].text})
  const {measurements,shadeError}=await page.evaluate(()=>window.benchCheck)
  console.log('101 种月相的亮面占比最大偏差',shadeError)
  assert(shadeError<.0025)
  assert.equal(measurements.length,5)
  for(const sample of measurements){
    console.log(sample.vertices,'顶点',sample.points,'点云',sample.maxDrift,'最大漂移',JSON.stringify(sample.parts))
    assert(sample.vertices>10000)
    assert(sample.points>121900&&sample.points<122100)
    assert(sample.maxDrift<1e-8)
    assert.equal(sample.parts.length,3)
    for(const [code,groups,gap] of sample.parts){
      assert(groups>=2,code+' 缺少子件行程')
      assert(gap<1300,code+' 图签离实体太远')
    }
  }
  console.log('PASS 五件器物、十五组子件及其标注和点云，181 帧轮毂、桅杆、齿轮轴心与月球臂')
})
