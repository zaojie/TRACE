import assert from 'node:assert/strict'
import {Box3,Group,Raycaster,Vector3} from 'three'
import {contourSite} from '../src/architecture/strata.js'
import {harbor,harborRail,distanceFromRail,harborPads,tunnels} from '../src/architecture/viaduct.js'
import {snow,flats} from '../src/architecture/landmarks.js'
import {observatory,snowTrip} from '../src/architecture/station.js'
import {coast} from '../src/architecture/coast.js'
import {array} from '../src/architecture/array.js'
import {clearance} from './clearance.mjs'
import {ambient} from '../src/architecture/ambient.js'

const ray=new Raycaster(undefined,new Vector3(0,-1,0))
const equal=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,'标高偏差 '+a+' / '+b)
const landAt=(site,x,z)=>{
  ray.ray.origin.set(x,21,z)
  const hit=ray.intersectObject(site.layers[0].children[0],false)[0]
  assert(hit,'地面缺失 '+[x,z])
  equal(site.at(x,z),hit.point.y,.00012)
  return hit.point.y
}
function clear(label,check,piece){
  const at=check(piece)
  assert(!at,label+' 穿入 '+at)
}
let contacts=0,poses=0,offset=0
for(let i=0;i<3;i++){
  const start=performance.now()
  const site=contourSite(i)
  const parts=[observatory,coast,array][i](site.height)
  parts.update(0,1)
  const group=new Group()
  group.add(...site.layers,parts.group)
  group.updateMatrixWorld(true)
  const tex=ambient(group,i,parts)
  const dark=tex.image.data.reduce((n,v)=>n+Number(v>0),0)
  assert(dark>15000&&dark<450000)
  site.layers[0].traverse(o=>{
    const feet=o.userData.feet
    if(feet)for(let j=0;j<feet.length;j+=4){
      const value=site.at(feet[j],feet[j+2])
      assert(value>feet[j+1]&&value<feet[j+3],'屋角与实地离开')
      contacts++
    }
    const a=o.userData.anchors
    if(!a)return
    for(let j=0;j<a.length;j+=3){
      offset=Math.max(offset,Math.abs(site.at(a[j],a[j+2])-a[j+1]))
      contacts++
    }
  })
  if(i===0){
    const sensor=snow.mast
    equal(landAt(site,sensor.x,sensor.z),snow.peak)
    const box=new Box3().setFromObject(parts.tower)
    assert(box.min.y<=snow.deck+.012&&box.max.y>11.9)
    const coach=clearance(parts.structure)
    const slope=clearance(site.layers[0],b=>b.min.z<snow.line+.46&&b.max.z>snow.line-.46&&b.min.y<snow.rail+1.01)
    for(let j=0;j<=120;j++){
      const t=j/5
      parts.update(t,1)
      clear('西口岩层',slope,parts.coach.group)
      clear('防雪廊',p=>coach(p,v=>Math.abs(v.y-snow.rail)<1e-6),parts.coach.group)
      const center=snowTrip(t,false).center
      assert(center-2.186>snow.west-snow.tunnel&&center+2.186<snow.shaft)
      poses++
    }
  }else if(i===1){
    assert.equal(parts.town.towers.length,6)
    for(const [j,p] of harborPads.entries()){
      equal(landAt(site,p.x,p.z),p.y,.0043)
      const box=new Box3().setFromObject(parts.town.towers[j])
      assert(box.min.y>=p.y&&box.min.y<p.y+.24)
    }
    for(const gate of tunnels){
      let max=0
      for(let j=0;j<=300;j++){
        const [x,,z]=harborRail(gate.station-gate.side*j*.153)
        max=Math.max(max,distanceFromRail(x,z))
      }
      assert(max<1e-5,'轨迹与路基不符 '+max)
    }
    const {rig,pods,slope}=parts.town
    const fixed=clearance(rig)
    const bank=clearance(site.layers[0],b=>b.max.y>6.6&&b.min.x<4&&b.max.x>1&&b.min.z< -9&&b.max.z> -15)
    for(let j=0;j<=180;j++){
      parts.town.move(j/15)
      for(const p of pods){
        assert(p.panel.position.z<0&&p.panel.position.z>-slope.len)
        const seat=point=>{
          const local=p.rig.worldToLocal(point.clone())
          const fromRail=Math.abs(Math.abs(local.x-p.panel.position.x)-.224)
          return Math.abs(local.y-.0935)<.000002&&fromRail<.0226
        }
        clear('接驳舱与上站',model=>fixed(model,seat),p.rig)
        clear('接驳舱与山坡',bank,p.rig)
      }
      equal(pods[0].panel.position.z+pods[1].panel.position.z,-slope.len)
      poses++
    }
    for(const [x,z]of harbor.buoys)equal(landAt(site,x,z),site.height(x,z),.04)
  }else{
    for(const [j,p]of flats(false).entries()){
      equal(landAt(site,p.x,p.z),p.y)
      if(j>=2)continue
      const u=parts.units[j]
      const annex=clearance(u.annex)
      for(let k=0;k<=32;k++){
        parts.update(k,1)
        clear('机房与天线',annex,u.pan)
        poses++
      }
    }
  }
  console.log(i+1,'遮挡体素',dark,'耗时',Math.round(performance.now()-start))
  tex.dispose()
}
assert(contacts>2700&&offset<.00001,{contacts,offset})
console.log('PASS 站址核验',contacts,'个坡面点，最大落地偏差',offset,poses,'个姿态')
