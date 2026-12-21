import {camera} from './relief-render.js'
import {stationPoint} from './region.js'
import {lift,strait,shoal,lookout,dishes,plain,massif,margin} from './corridor.js'
import {limit,smooth} from './kinetics.js'

export const restPitch=.841
export function chartFrame(w,h,head,title,foot,immersive=false,obstacles=[]){
  const top=immersive?0:Math.max(head+8,w/h<1.51||w<=560?title+10:0)
  const bottom=immersive?h:foot-11
  const span=Math.max(97,bottom-top)
  const upright=smooth((span/w-.683)*1.546)
  const bearing=-.143+upright*1.518
  return {x:.5,y:(top+span*.556)/h,span,top,bottom,bearing,obstacles:immersive?[]:obstacles}
}

// 站区的构图边界只承担取景和标牌避让，真正的山脉还在画面之外。
 // 通过站房、临海塔和高点保证大屏与竖屏都能看到三个地点。
const border=[]
for(let i=0;i<=24;i++){
  const x=massif*(2*i/24-1),[back,front]=margin(x)
  border.push([x,back,-.104],[x,front,-.104],[x,back,.728],[x,front,.194],[x,back+.129,.885])
}

export function chartPose(w,h,frame,x,angle,slope){
  const yaw=angle+frame.bearing+(1-x)*.18
  const pitch=.39+(Math.min(1.494,slope+frame.bearing*.13)-.39)*x
  const gain=lift*(.94+.06*x)
  const {project}=camera({x:0,y:0,sx:1,sy:1,yaw,pitch,gain,region:true})
  let left=2,right=-2,top=2,bottom=-2
  const fit=({x,y})=>{
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  for(const [x,z,y] of border)fit(project(x,z,y))
  const sites=[0,1,2].flatMap(i=>[tip(i,project),stationPoint(i,project)])
  for(const p of shoal)sites.push(project(p.x,p.z,p.y+10.54*p.k/lift))
  sites.push(project(lookout.x+5.318*lookout.k,lookout.z-1.147*lookout.k,lookout.top+6.6*lookout.k/lift))
  sites.forEach(fit)
  const portrait=w<=h
  const pad=Math.min(frame.span*.049,w*.038,39)
  const radius=Math.min(w*(portrait?.944:.873)/(right-left),(frame.span-2*pad)/(bottom-top))*(.59+.41*x)
  const cx=frame.x*w-.5*(left+right)*radius
  let high=frame.top+pad-top*radius
  const low=frame.bottom-pad-bottom*radius
  for(const tool of frame.obstacles){
    for(const p of sites){
      const gap=Math.abs(p.x*radius+cx-tool.x)-tool.ww*.5
      const border=tool.y+tool.hh*.5+pad
      const extra=1-smooth((gap-6)/pad)
      high=Math.max(high,frame.top+pad-p.y*radius+(border-frame.top-pad)*extra)
    }
  }
  const cy=limit(frame.top+frame.span*.507-(top+bottom)*radius*.5+(1-x)*h*.038,high,low)
  return {
    unfold:smooth(x),x:cx/w,y:cy/h,sx:radius/w,sy:radius/h,
    gain,yaw,pitch,terminal:false,region:true
  }
}

// 大图与建筑图只共享一个落点。在透视相机内部变焦，保持两套模型的立体遮挡。
// t=0 时完全沿用地图，t=1 时选中的地标抵达该站建筑白模的光心。
export function approach(view,site,focus,t){
  if(!focus||!t)return view
  const center=stationPoint(site,camera(view).project,[.24,.166,.187][site])
  const zoom=1+t*(focus.cut?1.78:2.44)
  return {
    ...view,sx:view.sx*zoom,sy:view.sy*zoom,
    x:center.x+(focus.x-center.x)*t-(center.x-view.x)*zoom,
    y:center.y+(focus.y-center.y)*t-(center.y-view.y)*zoom
  }
}

// 标牌的引线分别落在穹顶的开缝、主跨外侧梁面和主天线馈源，切换视角后仍着落在同一构件。
export function landmarkTip(i,project){
  if(i===0){
    const {x,z,top,k}=lookout
    return project(x-.955*k,z-.462*k,top+3.225*k/lift)
  }
  if(i===1)return project(0,strait.line+.017,strait.deck-.018)
  const {x,z,k}=dishes[0]
  const q=-4.248*Math.sin(.491)
  return project(x+k*q*Math.cos(.697),z-k*q*Math.sin(.697),plain+k*(3.923+4.248*Math.cos(.491))/lift)
}
const tip=landmarkTip
// 线段投影到矩形的横轴、纵轴和引线法向，三者都有重叠时需要换位。
function cuts(sign,box){
  const dx=(sign.tipX-sign.x)*.5,dy=(sign.tipY-sign.y)*.5
  const x=sign.x+dx-box.x,y=sign.y+dy-box.y
  const w=box.ww*.5+3,h=box.hh*.5+3
  return Math.abs(x)<w+Math.abs(dx)&&Math.abs(y)<h+Math.abs(dy)&&
    Math.abs(x*dy-y*dx)<w*Math.abs(dy)+h*Math.abs(dx)
}

function cross(a,b){
  const ax=a.tipX-a.x,ay=a.tipY-a.y,bx=b.tipX-b.x,by=b.tipY-b.y
  const det=ax*by-ay*bx
  if(Math.abs(det)<.000001)return false
  const x=b.x-a.x,y=b.y-a.y
  const s=(x*by-y*bx)/det,t=(x*ay-y*ax)/det
  return s>0&&s<1&&t>0&&t<1
}

// 所有站牌和引线沿用模型的透视投影。以屏幕像素评价可读性。
export function positionSigns(project,w,h,{top,bottom,obstacles},scale,flags){
  const points=flags.map(({ww,hh},i)=>{
    const p=tip(i,project)
    const b=stationPoint(i,project)
    return {x:p.x*w,y:p.y*h,base:b.y*h,i,ww,hh}
  })
  const occupied=[]
  const pad=Math.min(w*.037,22),rise=Math.min((bottom-top)*.158,scale*(w<650&&h>470?.302:.145))
  for(const p of [points[0],points[2],points[1]]){
    const {x,y,base,i,ww,hh}=p
    const down=i===1||y>h*.65?1:-1
    const edge=x<w*.5?-1:1
    const dy=down*(rise+hh*.5)+(down>0?Math.max(0,base-y):0)
    const dx=edge*(rise+ww*.5)
    const choices=[[x,y+dy],[x+dx,y+dy*.25],[x+dx,y+dy],[x-dx,y+dy],
      [x-dx,y+dy*.25],[x+dx,y-dy],[x,y-dy+(down<0?base-y:0)],[x-dx,y-dy]]
    // 横屏时标题与制图入口分居两侧，空位可用于站牌。
    for(const tool of obstacles){
      const side=tool.x<w*.5?1:-1
      choices.push([tool.x+side*((tool.ww+ww)*.5+10),y+dy],[x,tool.y+(tool.hh+hh)*.5+10])
    }
    const east=w-pad-ww/2,west=pad+ww/2
    for(const u of [west,east])choices.push([u,y],[u,top+hh/2],[u,bottom-hh/2])
    let cost=Infinity,bx,by
    for(const [rank,[u,v]] of choices.entries()){
      const a=limit(u,ww/2+pad,w-ww/2-pad)
      const b=limit(v,top+hh/2,bottom-hh/2)
      let score=rank*8+Math.abs(a-u)+Math.abs(b-v)
      // 中心保留可直接起拖的空处。窄屏时，右侧标签容易落在手指中间。
      if(Math.abs(a-w*.5)<ww/2+13&&Math.abs(b-(top+bottom)*.5)<hh/2+15)score+=560
      const sign={x:a,y:b,ww,hh,tipX:x,tipY:y}
      if(score>=cost)continue
      for(const other of obstacles){
        if(cuts(sign,other))score+=1600
        if(Math.abs(other.x-a)<(other.ww+ww)/2+8&&Math.abs(other.y-b)<(other.hh+hh)/2+7)score+=10000
      }
      for(const other of occupied){
        if(cuts(sign,other)||cuts(other,sign))score+=1600
        if(cross(sign,other))score+=700
        if(Math.abs(other.x-a)<(other.ww+ww)/2+6&&Math.abs(other.y-b)<hh+7)score+=10000
      }
      if(score>=cost)continue
      for(const q of points){
        const distX=Math.max(0,Math.abs(q.x-a)-ww/2)
        const distY=Math.max(0,Math.min(q.base,q.y)-b-hh/2,b-Math.max(q.base,q.y)-hh/2)
        if(distX<=6&&Math.abs(q.y-b)<hh/2+6)score+=2500
        const d=Math.hypot(distX,distY)
        const r=Math.max(12,scale*(q.i===1?.116:.074))
        if(d<r)score+=(r-d)*4
      }
      if(score<cost){bx=a;by=b;cost=score}
      if(cost===0)break
    }
    occupied.push({x:bx,y:by,ww,hh,tipX:x,tipY:y,i})
  }
  return occupied
}
