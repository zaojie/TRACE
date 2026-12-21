import * as T from 'three'
import {C,Drawing} from './drawing.js'
import {flats,serviceRoad,fade} from './landmarks.js'
import {serviceDeck,receiver} from './services.js'
import {pedestal,yoke,pivotHeight,bearingRise,rollerTurn,rollers} from './yoke.js'
import {reflector,offset} from './parabola.js'

// 一条连续的检修道。曲线与直段都按里程取切面，灰色车辙不越过浅色路肩。
// 铺面下面还有一层路基，可以从切片侧面观察实际厚度。
function roads(cut){
  const d=new Drawing(),r=serviceRoad(cut)
  function surface(length,at,half,lift){
    const n=Math.ceil(length/.267)
    const p=(i,side,depth=0)=>{
      const [x,y,z]=at(i/n*length,side*half)
      return [x,y+lift-depth,z]
    }
    for(let i=0;i<n;i++){
      const j=i+1
      d.face([p(i,-1),p(j,-1),p(j,1),p(i,1)],0xe9ebea)
      for(const s of [-1,1]){
        d.face([p(i,s),p(j,s),p(j,s,.244),p(i,s,.244)],0x9ba4ad,s>0)
        d.face([p(i,s*.406,-.003),p(j,s*.406,-.003),p(j,s*.629,-.003),p(i,s*.629,-.003)],0xc0c6c7,s<0)
        d.face([p(i,s*.848,-.002),p(j,s*.848,-.002),p(j,s,-.002),p(i,s,-.002)],0xb1bbc1,s<0)
      }
    }
    for(const i of [0,n])d.face([p(i,-1),p(i,1),p(i,1,.244),p(i,-1,.244)],0xb3a69c,i===n)
  }
  surface(r.length,r.middle,.373,.026)
  r.links.forEach((q,i)=>surface(q.length,(t,o)=>r.live(q,t/q.length,o),.257,i===1?.017:.011))
  for(let i=1;i<r.length-.63;i+=1.492){
    // 路桩只沿弯道外侧排，避免横在检修平台的出口前。
    const [x,y,z]=r.middle(i,.438)
    if(i>r.length-1||x<r.west&&z<=r.near)continue
    d.box(x,y-.017,z,.069,.385,.069,C.chalk)
    d.box(x,y+.173,z,.071,.043,.071,C.coal)
    d.box(x,y+.226,z,.072,.064,.072,C.yellow)
  }
  return d.finish()
}

// 两个驱动同时跟踪一个方向。近端先响应，远端的反馈晚不到半秒。
// 落定后仍有缓慢的同向跟踪。底座、站号和梯子不参与旋转。
export function target(index,time,entry=1){
  const t=time-index*.102
  const slew=fade((t+32)%32-5,3.6)-fade((t+32)%32-20,4.4)
  return {
    angle:.697+.172*slew+.052*Math.sin(t*.284)+(1-entry)*.191,
    tilt:.491-.115*slew+.036*Math.sin(t*.346)+(1-entry)*.115
  }
}

export function array(height,cut=false){
  const group=new T.Group()
  const full=reflector(),small=reflector(false)
  const fork=yoke(),distant=yoke(false),secondary=pedestal(false,false),hubs=rollers()
  const units=flats(cut).map((point,i)=>{
    const {x,z,k}=point
    const fixed=new T.Group(),pan=new T.Group(),tilt=new T.Group()
    const base=i<2?pedestal(!i):secondary.clone()
    const dish=(i<2?full:small).clone()
    const y=height(x,z)
    fixed.position.set(x,y,z);fixed.scale.setScalar(k)
    pan.position.y=bearingRise
    tilt.position.y=pivotHeight
    dish.position.y=offset
    tilt.add(dish);pan.add((i<2?fork:distant).clone(),tilt)
    const drive=i<2?hubs.clone():null
    if(drive)pan.add(drive)
    const annex=i<2?receiver(point,i,height):null
    if(annex){fixed.add(annex,serviceDeck(!i))}
    fixed.add(base,pan)
    group.add(fixed)
    const axis=[x,y+(pivotHeight+bearingRise)*k,z]
    return {fixed,pan,tilt,dish,axis,drive,annex,base}
  })
  group.add(roads(cut))
  return {
    group,units,
    anchors:[units[1].axis,units[0].axis,units[0].fixed.position.toArray()],
    update(time,entry){
      for(const [i,{pan,tilt,drive}] of units.entries()){
        const pose=target(i,time,entry)
        pan.rotation.y=pose.angle
        tilt.rotation.z=pose.tilt
        if(drive)drive.rotation.z=rollerTurn(pose.tilt)
      }
    }
  }
}
