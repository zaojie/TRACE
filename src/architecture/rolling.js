import * as T from 'three'
import {C,Drawing} from './drawing.js'

import {coachLength,join,axlePosition} from './landmarks.js'
export {coachLength,join,axlePosition}
const gauge=.398
// 车端采用切去两角的断面，底部车轴和轮缘落在两根钢轨上。原点是两转向架中点的轨顶。
function carShell(){
  const d=new Drawing()
  const side=.427
  const section=(x,w,base,roof,corner=.103)=>[
    [x,base,-w+corner],[x,base+corner,-w],[x,roof-corner,-w],[x,roof,-w+corner],
    [x,roof,w-corner],[x,roof-corner,w],[x,base+corner,w],[x,base,w-corner]
  ]
  const tail=section(-1.67,side,.19,.962),cab=section(1.276,side,.19,.962)
  const nose=section(1.543,.394,.196,.882),lip=section(1.67,.318,.236,.608,.061)
  d.solid(tail,cab,C.chalk)
  d.solid(cab,nose,C.white,[C.white,C.window,C.white,C.white,C.white,C.window,C.white,C.white])
  d.solid(nose,lip,C.graphite,[C.chalk,C.window,C.window,C.window,C.window,C.window,C.chalk,C.ink])
  d.box(1.666,.417,0,.041,.222,.607,C.ink)
  d.box(1.689,.507,0,.026,.071,.509,C.yellow)
  d.box(1.702,.391,0,.019,.037,.177,C.silver)
  d.box(-1.722,.533,0,.117,.622,.609,C.coal)
  d.box(-.063,.209,0,2.974,.139,.728,C.graphite)
  d.box(-.082,.136,0,.938,.137,.576,C.steel)
  for(const s of [-1,1]){
    d.box(-.181,.633,s*.426,2.961,.344,.024,C.window)
    d.box(-.181,.394,s*.428,2.963,.147,.023,C.yellow)
    d.box(-.18,.307,s*.429,2.973,.043,.023,C.coal)
    for(let i=0;i<9;i++){
      const x=-1.64+i*.36
      d.box(x,.631,s*.444,.024,.325,.016,C.grey)
      if(i%3===2)d.box(x+.108,.773,s*.446,.121,.012,.01,C.fog)
    }
    for(const x of [-1.266,.866]){
      d.box(x,.563,s*.439,.387,.709,.018,C.graphite)
      d.box(x,.565,s*.45,.354,.664,.019,C.silver)
      d.box(x,.638,s*.465,.289,.252,.016,C.window)
      d.box(x,.395,s*.467,.347,.142,.024,C.yellow)
      d.box(x,.542,s*.48,.014,.647,.014,C.steel)
    }
    d.beam([1.299,.391,s*.426],[1.53,.417,s*.406],.148,C.yellow,.04)
    d.beam([1.53,.417,s*.406],[1.679,.469,s*.298],.129,C.yellow,.027)
    d.box(1.694,.399,s*.214,.031,.068,.089,C.white)
    d.line([1.553,.788,s*.346],[1.629,.615,s*.274],C.fog)
  }
  d.box(1.54,.927,0,.08,.098,.243,C.ink)
  d.box(1.582,.931,0,.007,.052,.177,C.lemon)
  for(const x of [-.871,.429]){
    d.box(x,.982,0,.89,.103,.599,C.fog)
    d.box(x,1.031,0,.757,.045,.452,C.steel)
    for(let j=0;j<9;j++)d.box(x-.303+.076*j,1.062,0,.034,.024,.438,C.silver)
  }
  return d.finish()
}

function bogie(){
  const d=new Drawing()
  d.box(0,.159,0,.657,.149,.654,C.coal)
  for(const side of [-1,1])for(const v of [-1,1]){
    d.column(side*.186,.104,v*gauge/2,.104,.093,C.ink,14,1,Math.PI/2)
    d.column(side*.186,.104,v*.255,.077,.056,C.grey,12,1,Math.PI/2)
  }
  return d.finish()
}

// 轨迹使用弧长参数。刚性车厢取前后转向架的弦，轮架单独转向各自一对轴的弦。
export function pair(scale,path,electric=false){
  const body=carShell(),tail=body.clone()
  const group=new T.Group()
  if(electric){
    const d=new Drawing()
    d.box(-.216,1.021,0,.345,.083,.412,C.silver)
    for(const side of [-1,1]){
      const z=side*.143
      d.beam([-.136,1.038,z],[-.569,1.287,z],.038,C.steel)
      d.beam([-.569,1.287,z],[-.133,1.464,z],.029,C.graphite)
    }
    d.box(-.133,1.484,0,.084,.04,.61,C.coal)
    body.add(d.finish())
  }
  const first=bogie(),trucks=[first,first.clone(),first.clone(),first.clone()]
  group.add(body,tail,...trucks)
  let lastCenter
  function move(mid){
    // 以真实里程判定，进站的最后一帧也要为车身和轨道重画阴影。
    const moved=mid!==lastCenter
    lastCenter=mid
    let i=0
    for(const sign of [-1,1]){
      const center=mid+sign*(coachLength+join)*scale*.5
      const [x,y,z]=path(center+sign*axlePosition*scale)
      const [u,v,w]=path(center-sign*axlePosition*scale)
      const unit=sign>0?body:tail
      unit.scale.setScalar(scale)
      unit.position.set((x+u)/2,(y+v)/2,(z+w)/2)
      unit.rotation.y=Math.atan2(w-z,x-u)
      for(const side of [-1,1]){
        const t=center+side*axlePosition*scale
        const [a,b,c]=path(t-.186*scale),[d,e,f]=path(t+.186*scale)
        const truck=trucks[i++]
        truck.scale.setScalar(scale)
        truck.position.set((a+d)/2,(b+e)/2,(c+f)/2)
        truck.rotation.y=Math.atan2(c-f,d-a)
      }
    }
    return moved
  }
  // 两车中点与外接球跟着弯道转向，也计入分层时整个上盖的位移。
  const extent=new T.Sphere()
  function inView(frustum){
    extent.center.lerpVectors(body.position,tail.position,.5)
    extent.center.y+=.52*scale
    extent.radius=3.67*scale
    return frustum.intersectsSphere(extent.applyMatrix4(group.matrixWorld))
  }
  return {group,move,trucks,inView}
}
export const halfGauge=size=>size*gauge/2
