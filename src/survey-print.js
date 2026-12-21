// 剖面台底纸上的设施平面图。与实地共享中心、洞口、桩号、道路和台基半径。
// 先在地面坐标里下笔，底纸由 footprint 再投一次透视。拖动剖线只改变露出的行数。
import {harborPads,supportLocations} from './architecture/viaduct.js'
import {clips} from './altitude.js'
import {snow,harbor,harborRail,flats,serviceRoad} from './architecture/landmarks.js'

export function surveyPrint(ctx,site){
  if(!ctx)return
  const {x,z,w,d}=clips[site],size=ctx.canvas.width
  const a=size/(w*2),b=size/(d*2),unit=1/a
  const ink='#092c44',milk='#f8fbf9',yellow='#efc710'
  ctx.save()
  ctx.setTransform(a,0,0,b,size/2-x*a,size/2-z*b)
  ctx.lineJoin='round';ctx.lineCap='butt'
  function path(points,width=2,color=ink,fill=false){
    ctx.beginPath()
    for(const [x,z] of points)ctx.lineTo(x,z)
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.lineWidth=width*unit;ctx.strokeStyle=color;ctx.stroke()
  }
  function box(x,z,w,d,fill=milk){
    path([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],2.7,ink,fill)
  }
  function circle(x,z,r,weight=2.6,fill=milk){
    ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2)
    ctx.fillStyle=fill;ctx.fill()
    ctx.lineWidth=unit*weight;ctx.strokeStyle=ink;ctx.stroke()
  }
  function cross(x,z,r){
    ctx.setLineDash([10*unit,4*unit,3*unit,4*unit])
    path([[x-r,z],[x+r,z]],1.6);path([[x,z-r],[x,z+r]],1.6)
    ctx.setLineDash([])
  }
  function line(points,width){
    path(points,width/unit+5,ink)
    path(points,width/unit,milk)
    path(points,3.6,yellow)
    ctx.setLineDash([unit*8,unit*7]);path(points,1.9);ctx.setLineDash([])
  }
  function track(len,fn,offset=0){
    return Array.from({length:len+1},(_,i)=>{
      const [a,,c]=fn(i/len,offset)
      return [a,c]
    })
  }
  if(site===0){
    const {shaft,portal,span,bays,line:axis,dome,depth}=snow
    const end=portal+bays*span
    line([[x-w,axis],[end+.028,axis]],1.189)
    for(let u=snow.firstSupport;u>x-w;u-=snow.pierPitch)box(u,axis,.455,.93,'#15406036')
    box((portal+end)/2,axis-.084,bays*span+.143,1.467)
    for(let i=0;i<=bays;i++){
      const u=portal+i*span
      path([[u,axis-.797],[u,axis+.63]],2.8)
      box(u,axis+.513,.144,.262,ink)
    }
    path([[portal,axis],[end,axis]],5,yellow)
    box(shaft,axis-1.153,1.08,2.865)
    box(shaft,axis-1.121,1.009,1.552)
    box(0,-.391,7.59,3.231)
    box(2.064,-.729,2.852,2.192)
    box(2.287,.438,.611,.16,yellow)
    circle(dome,depth,1.431);circle(dome,depth,1.29,1.5)
    box(dome,depth,.175,2.683,ink)
    cross(dome,depth,1.951)
    const {x:u,z:v,bay}=snow.mast
    line([[3.377,bay],[u,v]],.42);box(u,v,1.135,1.138);cross(u,v,.85)
  }else if(site===1){
    const {portals:[a,b]}=harbor
    const center=(t,u)=>harborRail(a+(b-a)*t,0,u)
    const left=track(96,center,-1.046),right=track(96,center,1.046)
    path([...left,...right.reverse()],3,ink,milk)
    for(const t of [-.537,.537])path(track(96,center,t),1.9)
    path(track(96,center),6,yellow)
    for(const t of supportLocations(false)){
      const [u,,v]=harborRail(t)
      box(u,v,1.49,1.882,'#f1e051')
      cross(u,v,1.42)
    }
    for(const p of harborPads){
      box(p.x,p.z,p.w,p.d)
      box(p.x,p.z,1.487*p.k,1.487*p.k,ink)
      cross(p.x,p.z,Math.max(p.w,p.d)*.712)
    }
    line([[2,-10.33],[2.827,-13.917]],1.8)
    for(const t of [0,1])path(track(1,v=>center(t,(v-.5)*3)),6)
  }else{
    const road=serviceRoad(false)
    line(track(112,(t,s)=>road.middle(road.length*t,s)),.719)
    for(const spur of road.links)line(track(1,(t,s)=>road.live(spur,t,s)),.535)
    for(const [i,p]of flats(false).entries()){
      if(Math.abs(p.x-x)>w||Math.abs(p.z-z)>d)continue
      const {x:u,z:v,k}=p
      if(i<2){
        box(u+4.56*k,v-.726*k,1.026*k,1.13*k,ink)
        if(!i)line([[u+k,v-.47*k],[u+4.56*k,v-.726*k]],.42*k)
      }
      box(u+1.89*k,v+.814*k,1.646*k,1.228*k)
      circle(u,v,1.791*k);circle(u,v,1.191*k,2.1)
      box(u+1.912*k,v+.79*k,1.369*k,.417*k,yellow)
      ctx.setLineDash([9*unit,5*unit])
      ctx.beginPath()
      ctx.ellipse(u-.773*k,v+.647*k,3.538*k,3.119*k,.874,0,Math.PI*2)
      ctx.lineWidth=2.7*unit;ctx.strokeStyle=ink;ctx.stroke()
      ctx.setLineDash([]);cross(u,v,k*4.341)
      circle(u,v,.147*k,2,ink)
    }
  }
  ctx.restore()
}
