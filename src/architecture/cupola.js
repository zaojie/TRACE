import * as T from 'three'
import {smooth} from '../kinetics.js'
import {telescope} from './telescope.js'
import {Drawing,C,TAU} from './drawing.js'
const {sin,cos,PI,asin}=Math
const roof=1.814,radius=1.392,throat=.537

// 在球面上留出贯穿南北的一道观测缝。弧盖跨在导轨上，开合时两片真正分离。
function dome(){
  const skin=new Drawing(),leaves=[],ring=new T.Group()
  const on=(s,t,r=radius)=>[r*sin(s),r*cos(s)*sin(t),r*cos(s)*cos(t)]
  const edge=asin(throat*.5/radius)
  const arc=(part,side,a,b,r,c,n,slot=false)=>{
    for(let i=0;i<n;i++){
      const u=side*(a+(b-a)*i/n),v=side*(a+(b-a)*(i+1)/n)
      for(let j=0;j<42;j++){
        if(slot&&j>=5&&j<25)continue
        const s=PI*j/42,t=PI*(j+1)/42
        part.face([on(u,s,r),on(v,s,r),on(v,t,r),on(u,t,r)],c,side<0)
      }
    }
  }
  function rib(part,theta,r,w,c){
    const points=Array.from({length:31},(_,i)=>on(theta,PI*i/30,r))
    part.path(points,c,w)
  }
  for(const s of [-1,1]){
    arc(skin,s,edge,PI/2,radius,C.white,26)
    arc(skin,s,0,edge+.026,radius-.045,C.ink,4,true)
    // 盖板压向外侧时越过圆顶表皮，下面两道支承圈封住板件切口。
    rib(skin,s*edge,radius+.003,.044,C.zinc)
    rib(skin,s*edge,radius-.085,.15,C.steel)
    const leaf=new Drawing()
    arc(leaf,s,0,edge+.063,radius+.047,C.zinc,5)
    // 左盖的防雨唇搭住中线，合拢时不把两块表面恰好拼在一条缝上。
    if(s<0)arc(leaf,s,-.0045,.018,radius+.055,C.ink,2)
    rib(leaf,s*.018,radius+.068,.034,C.ink)
    rib(leaf,s*(edge+.054),radius+.064,.029,C.snow)
    for(let i=0;i<14;i++){
      const t=i*PI/14+.083
      leaf.line(on(0,t,radius+.052),on(s*(edge+.041),t,radius+.052),C.steel)
    }
    const panel=leaf.finish({ink:.616})
    ring.add(panel);leaves.push({panel,s})
  }
  // 径向立缝收在开口两侧。用三维肋条留下高光，用线稿描两道横向接缝。
  for(let i=0;i<28;i++){
    const a=(i+.5)*TAU/28
    const pct=(throat*.5+.063)/(radius*Math.abs(sin(a)))
    if(pct>=1)continue
    const r=radius+.003,arcMax=Math.acos(pct)
    const pts=Array.from({length:18},(_,j)=>{
      const t=arcMax*j/17
      return [r*sin(a)*cos(t),r*sin(t),r*cos(a)*cos(t)]
    })
    skin.path(pts,i%4===2?C.steel:C.silver,i%4===2?.022:.014)
  }
  for(const phi of [.249,.717]){
    const r=radius+.006
    const pts=Array.from({length:145},(_,i)=>{
      const a=TAU*i/144,t=r*cos(phi)
      return [t*sin(a),r*sin(phi),t*cos(a)]
    })
    for(let i=1;i<pts.length;i++)if(Math.abs(pts[i][0])>throat*.5+.084)skin.line(pts[i-1],pts[i],C.grey)
  }
  const scope=telescope()
  ring.add(scope.mount,scope.barrel)
  skin.column(0,.016,0,1.412,.127,C.zinc,88)
  skin.column(0,.063,0,1.433,.063,C.fog,88)
  for(let i=0;i<68;i++){
    const a=TAU*i/68
    if(Math.abs(sin(a))<.222)continue
    skin.box(1.42*sin(a),.017,1.42*cos(a),.019,.073,.021,i%5?C.grey:C.graphite,0,a)
  }
  const frame=skin.finish({ink:.684})
  ring.add(frame)
  ring.position.y=roof
  return {ring,leaves,scope,frame}
}

export function cupola(d,x,y,z){
  const {ring,leaves,scope,frame}=dome()
  ring.position.x=x;ring.position.y+=y;ring.position.z=z
  d.frame(x,y,z,0,0,0,()=>{
    d.column(0,.096,0,1.443,.192,C.steel,72)
    d.column(0,.219,0,1.391,.099,C.silver,72)
    d.column(0,.683,0,1.317,1.018,C.panel,72)
    for(let k=0;k<4;k++){
      d.column(0,.338+k*.196,0,1.324,.015,C.zinc,72)
    }
    for(let i=0;i<48;i++){
      const a=TAU*i/48
      d.box(1.323*sin(a),.678,1.323*cos(a),i%3?.009:.022,.951,.019,i%3?C.fog:C.zinc,0,a)
    }
    d.column(0,1.126,0,1.352,.114,C.zinc,72)
    d.column(0,1.206,0,1.362,.066,C.ink,72)
    d.column(0,1.447,0,1.324,.468,C.window,72)
    for(let i=0;i<24;i++){
      const a=TAU*i/24
      d.box(1.33*sin(a),1.457,1.33*cos(a),.049,.476,.053,C.coal,0,a)
      if(i%3===0)d.box(1.369*sin(a),1.457,1.369*cos(a),.026,.504,.034,C.zinc,0,a)
    }
    d.column(0,1.685,0,1.387,.073,C.graphite,72)
    d.column(0,1.744,0,1.416,.065,C.fog,72)
    // 抓手和回转轨道的检修口。
    d.frame(0,0,0,0,-.49,0,()=>{
      d.box(0,.623,1.34,.516,.712,.033,C.fog)
      d.box(0,.623,1.365,.441,.646,.032,C.zinc)
      d.box(.157,.599,1.395,.029,.14,.061,C.ink)
      for(let i=0;i<6;i++)d.box(-.035,.752+i*.028,1.389,.279,.017,.012,C.steel)
    })
  })
  function move(time,progress){
    ring.rotation.y=-.274+.337*sin(.175*time-.494)-.68*(1-progress)
    const aperture=.306*smooth(.54+.687*sin(.218*time-1.212))
    for(const {s,panel}of leaves)panel.position.x=s*aperture
    scope.aim(time,aperture)
  }
  return {ring,move,frame,scope,leaves}
}
