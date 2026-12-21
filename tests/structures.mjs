import assert from 'node:assert/strict'
import {Box3,Group,Vector3,Raycaster,Line3} from 'three'
import {contourSite} from '../src/architecture/strata.js'
import {snow as s,harbor as h,harborRail as at,flats,serviceRoad,tunnels} from '../src/architecture/landmarks.js'
import {observatory,snowTrip,trainScale,leftCut} from '../src/architecture/station.js'
import {coast,journey,supportLocations,railSections} from '../src/architecture/coast.js'
import {coachLength,join,axlePosition,halfGauge} from '../src/architecture/rolling.js'
import {array,target} from '../src/architecture/array.js'
import {pedestal,pivotHeight,yoke,bearingRise,rollers,rollerTurn} from '../src/architecture/yoke.js'
import {dishPoint,focus,offset,reflector} from '../src/architecture/parabola.js'
import {Drawing} from '../src/architecture/drawing.js'
import {cupola} from '../src/architecture/cupola.js'
import {clearance} from './clearance.mjs'

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,[a,b].join(' ≠ '))
const clear=(name,hit)=>assert.ok(!hit,name+' 穿入固定构件 '+hit)
const sizes=[]
function inspect(group,site,cut,label){
  let meshes=0,faces=0
  group.add(...site.layers)
  group.updateMatrixWorld(true)
  group.traverse(node=>{
    if(!node.geometry)return
    const {attributes,index}=node.geometry
    for(const a of Object.values(attributes)){
      for(let i=0;i<a.array.length;i++)if(!Number.isFinite(a.array[i]))assert.fail(label+' 坐标异常')
    }
    if(node.isMesh){faces+=(index?.count??attributes.position.count)/3;meshes++}
  })
  assert.ok(faces>1e4&&meshes>3)
  sizes.push([label,cut?'切片':'总图',meshes,faces])
  group.remove(...site.layers)
}
const ray=new Raycaster(undefined,new Vector3(0,-1,0))
function sample(site,x,z){
  ray.ray.origin.set(x,26,z)
  const hits=ray.intersectObjects(site.layers.map(l=>l.children[0]),false)
  assert.ok(hits.length,'地基下没有真实地形')
  return hits[0].point.y
}

// 观测缝随穹顶整体转动。在穹顶自己的坐标内检查支架、轴和两片弧盖。
function telescopeSweep(){
  const {ring,scope,leaves,move,frame}=cupola(new Drawing(),0,0,0)
  ring.position.set(0,0,0)
  const fixed=clearance(frame),joint=clearance(scope.mount)
  let open=0,closed=0,count=0
  for(let i=0;i<=150;i++){
    move(i*.2,1)
    ring.rotation.y=0
    ring.updateMatrixWorld(true)
    const tube=clearance(scope.barrel)
    for(const {panel} of leaves){
      clear('物镜与弧盖',tube(panel))
      clear('弧盖与导轨',fixed(panel))
    }
    clear('闭合边',clearance(leaves[0].panel)(leaves[1].panel))
    clear('镜筒与穹顶',fixed(scope.barrel))
    clear('镜筒与叉架',joint(scope.barrel,p=>Math.hypot(p.y-scope.barrel.position.y,p.z)<.063))
    const width=leaves[1].panel.position.x
    near(width,-leaves[0].panel.position.x)
    // 避开线稿描边。从镜筒轴心正前方看，盖合时先遇到实体弧盖，打开后先遇到物镜。
    if(width===0||width>.022){
      const axis=scope.barrel.matrixWorld
      const eye=new Raycaster(new Vector3(0,3,0).applyMatrix4(axis),new Vector3(0,-1,0).transformDirection(axis))
      const first=eye.intersectObject(ring).find(h=>h.object.isMesh)
      if(width===0){
        assert(leaves.some(({panel})=>first?.object.parent===panel),'穹顶合缝漏光')
        closed++
      }else{
        assert.equal(first?.object===scope.lens,true,'观测缝内物镜被挡')
        open++
      }
      count++
    }
  }
  assert(open&&closed)
  console.log('PASS 151 个弧盖姿态，',count,'次中轴射线检查，开盖',open,'闭合',closed)
}
telescopeSweep()

function ridge(cut){
  const site=contourSite(0,cut)
  const model=observatory(site.height,cut)
  const {structure,elevator,roof,west,high,coach}=model
  model.update(0,1);inspect(model.group,site,cut,'雪线')
  const fixed=clearance(structure)
  const slope=clearance(site.layers.at(-1),box=>box.max.x>=s.west-s.tunnel&&box.min.x<=1.25&&box.max.z>s.line-.48&&box.min.z<s.line+.48)
  for(const x of [-2.62,-.903,.345,2.938])near(sample(site,x,-.314),s.peak)
  const length=((coachLength+join)/2+1.712)*trainScale
  const left=cut?leftCut:s.west-s.tunnel
  for(let i=0;i<720;i++){
    const trip=snowTrip(i/30,cut)
    assert.ok(trip.lift>=0&&trip.lift<=1)
    assert.ok(trip.center-length>left&&trip.center+length<s.portal+s.span*s.bays)
  }
  const roofTop=s.deck+1.828
  for(const t of [0,2.46,4.37,5.81,6.59,7.478,8.451,10.336,12.018,15.59,17.842,20.43,23.9]){
    model.update(t,1)
    const marker=new Box3().setFromObject(elevator)
    assert.ok(marker.min.y>s.rail&&marker.max.y<s.deck)
    clear('升降机',fixed(elevator))
    for(const rotor of [west,high]){
      clear('风杯',fixed(rotor,p=>Math.hypot(p.x-rotor.position.x,p.z-rotor.position.z)<.052))
    }
    clear('穹顶',fixed(roof.ring,p=>p.y<=roofTop))
    clear('站台',fixed(coach.group,p=>Math.abs(p.y-s.rail)<.00001))
    clear('山腰',slope(coach.group))
    for(const truck of coach.trucks){
      near(truck.position.y,s.rail);near(truck.position.z,s.line)
    }
  }
}

function bay(cut){
  const site=contourSite(1,cut),model=coast(site.height,cut)
  model.update(0,1);inspect(model.group,site,cut,'海岸')
  // 连续梁用桥墩和扩口托座承重。核查每个支点的里程、高程和相邻净距。
  const seats=supportLocations(cut)
  const [a,b]=cut?h.cut:h.portals
  assert(seats.length>=(cut?5:14))
  let prev=a
  for(const u of seats){
    assert(u>prev&&u<b&&u-prev<=8.608)
    const [x,y,z]=at(u)
    near(y,h.deck)
    assert.ok(site.height(x,z)<y-.976)
    prev=u
  }
  assert.ok(b-prev<=8.608)
  assert.equal(h.main.filter(t=>seats.includes(t)).length,2)
  for(const {unit} of model.floats)assert.ok(site.height(unit.position.x,unit.position.z)<h.water-.14)
  for(const gate of tunnels)for(let j=1;j<36;j++){
    const travel=j*h.tunnel/36
    const [x,,z]=at(gate.station+gate.side*travel)
    near(gate.inside(x,z),travel);near(gate.across(x,z),0)
    if(!cut&&travel>1.32)assert.ok(site.height(x,z)>h.deck+2.054,'洞顶覆岩不足')
  }
  const end=((coachLength+join)*.5+1.712)*h.size
  assert.ok(h.tail-end>1.42&&h.tail+end<h.tunnel)
  const [first,last]=cut?h.cut:[h.portals[0]-h.tunnel,h.portals[1]+h.tunnel]
  const structure=clearance(model.structure)
  const land=clearance(site.layers.at(-1),b=>b.min.y<h.deck+1.761&&(cut||b.max.y>h.deck-.32))
  // 用实际直梁和弧梁各段的中心线。内外轮走过的弧长不同，
  // 轮缘与本侧钢轨的最短距离才能反映横向偏移。
  const stations=railSections(cut)
  if(!cut){stations.unshift(first);stations.push(last)}
  const rails=new Map(),closest=new Vector3()
  let worst=0
  for(const side of [-1,1]){
    const points=stations.map(q=>new Vector3(...at(q,0,halfGauge(h.size)*side)))
    rails.set(side,points.slice(1).map((v,i)=>new Line3(points[i],v)))
  }
  for(let j=0;j<=1500;j++){
    const t=j*.02,center=journey(t,cut)
    assert.ok(center-end>=first&&center+end<=last)
    model.update(t,1)
    // 验证四个轮架的八根轴都在轨距内，包括两侧的弯直交界。
    const scale=h.size
    for(const [i,truck]of model.train.trucks.entries()){
      const x=center+(i<2?-1:1)*(coachLength+join)*scale/2+(i%2?1:-1)*axlePosition*scale
      for(const s of [-1,1])for(const rail of [-1,1]){
        const actual=new Vector3(s*.186*scale,0,halfGauge(scale)*rail).applyQuaternion(truck.quaternion).add(truck.position)
        const forward=x+s*.186*scale
        let distance=Infinity
        for(const [k,segment]of rails.get(rail).entries()){
          if(stations[k+1]<forward-.04||stations[k]>forward+.04)continue
          distance=Math.min(distance,segment.closestPointToPoint(actual,true,closest).distanceTo(actual))
        }
        worst=Math.max(worst,distance)
        assert.ok(distance<.0015,'车轮偏离钢轨 '+distance)
      }
    }
    if(j%37)continue
    const contact=p=>Math.abs(p.y-h.deck)<.00001
    clear('桥梁或洞壁 '+center,structure(model.train.group,contact))
    clear('岩壁 '+center,land(model.train.group))
  }
  console.log(cut?'分层':'总图','最大轮轨偏距',worst.toFixed(7))
}

function tableland(cut){
  const site=contourSite(2,cut),model=array(site.height,cut)
  model.update(0,1);inspect(model.group,site,cut,'赤沙')
  const bases=flats(cut)
  assert.equal(model.units.length,5)
  for(const [i,pad] of bases.entries()){
    near(model.units[i].fixed.position.y,pad.y)
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4
      const x=pad.x+Math.cos(a)*1.746*pad.k,z=pad.z+Math.sin(a)*1.746*pad.k
      near(sample(site,x,z),pad.y)
    }
  }
  const road=serviceRoad(cut)
  const bed=(len,route,half,shift)=>{
    for(let i=0;i<=400;i++){
      for(const side of [-half,0,half]){
        const [x,y,z]=route(i/400*len,side)
        const gap=y+shift-site.height(x,z)
        assert.ok(gap>0&&gap<.244,'路基离地或埋入山坡 '+[x,y,z,gap])
      }
    }
  }
  bed(road.length,road.middle,.373,.026)
  road.links.forEach((q,i)=>bed(q.length,(s,d)=>road.live(q,s/q.length,d),.257,i===1?.017:.011))
  const transforms=model.units.map(({fixed})=>fixed.matrixWorld.clone())
  for(let j=0;j<480;j++){
    const t=j/15,entry=Math.min(1,t+.002)
    model.update(t,entry)
    model.group.updateMatrixWorld(true)
    const heading=target(0,t,entry)
    for(const [i,u] of model.units.entries()){
      assert.ok(u.fixed.matrixWorld.equals(transforms[i]),'阵列地基跟着旋转')
      near(u.pan.rotation.y,heading.angle,.042)
      near(u.tilt.rotation.z,heading.tilt,.038)
      if(u.drive)near(u.drive.rotation.z,rollerTurn(u.tilt.rotation.z))
      near(u.dish.position.y,offset)
      const axis=u.tilt.getWorldPosition(new Vector3())
      near(axis.distanceTo(new Vector3(...u.axis)),0)
    }
  }
}

function tracking(){
  for(let i=0;i<17;i++){
    const [x,y,z]=dishPoint(i/16,i*2.31)
    near(Math.hypot(x,y-focus,z),y+focus)
  }
  const base=clearance(pedestal(true)),fork=yoke(),drive=rollers(),disk=reflector()
  const holder=new Group()
  holder.position.y=pivotHeight+bearingRise;disk.position.y=offset;holder.add(disk)
  fork.add(drive);fork.position.y=bearingRise
  for(let k=0;k<=14;k++){
    const tilt=.306+.025*k,yaw=.576+.042*k
    holder.rotation.z=tilt;drive.rotation.z=rollerTurn(tilt)
    clear('俯仰弧轨',clearance(fork)(disk,p=>Math.hypot(p.x,p.y-holder.position.y)<.332))
    fork.rotation.y=yaw;holder.rotation.y=yaw
    clear('叉臂与检修梯',base(fork,p=>p.y<1.79&&Math.hypot(p.x,p.z)<1.051))
    clear('天线盘与地面',base(disk))
    holder.rotation.y=0;fork.rotation.y=0
  }
}

for(const cut of [false,true]){
  ridge(cut)
  bay(cut)
  tableland(cut)
}
tracking()
console.table(sizes)
console.log('六组白模的台座、车轮、隧道、检修道、导轨和俯仰机构通过装配抽查')
