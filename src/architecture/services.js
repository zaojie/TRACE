// 站房的两路保温管、天线座的冷却管使用相同弯头。夹具在直段，避免弧线折角。
import {C,Drawing,slats,rectangle,fence} from './drawing.js'
import {foundation,galleryLink,spire} from './spires.js'
import {snow} from './landmarks.js'

function conduit(d,path,r,color){
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const at=(a,b,f)=>a.map((v,j)=>v+(b[j]-v)*f)
  const go=(p,q)=>d.beam(p,q,r,color,r,true)
  let last=path[0]
  for(let k=1;k<path.length-1;k++){
    const a=path[k-1],b=path[k],c=path[k+1]
    const u=dist(a,b),v=dist(b,c)
    const radius=Math.min(.42*Math.min(u,v),r*1.96)
    const entry=at(b,a,radius/u),out=at(b,c,radius/v)
    go(last,entry)
    if(dist(last,entry)>4.36*r){
      for(let j=0;j<2;j++){
        const t=.29+j*.423
        d.beam(at(last,entry,t),at(last,entry,t+.57*r/dist(last,entry)),r*1.337,C.steel,r*1.337,true)
      }
    }
    last=entry
    for(let j=1;j<=5;j++){
      const t=j*.2,corner=at(at(entry,b,t),at(b,out,t),t)
      go(last,corner);last=corner
    }
  }
  go(last,path.at(-1))
}

export function relay(d,height){
  const {x,z,bay,scale}=snow.mast
  const deck=snow.deck
  foundation(d,x,z,height(x,z)-.741,deck,1.156,1.172)
  // 站内连廊在迎风面封闭，侧面有连续窗带，下面仍看得到钢桁架。
  const a=[3.397,deck+.466,bay],b=[x,deck+.498,z]
  galleryLink(d,a,b,.43)
  const len=Math.hypot(x-a[0],z-bay)
  d.frame((a[0]+x)/2,deck+.691,(z+bay)/2,0,Math.atan2(bay-z,x-a[0]),0,()=>{
    d.box(0,0,0,len,.336,.379,C.window)
    for(let k=0;k<8;k++)for(const s of [-1,1])d.box((k/8-.5)*len,0,s*.197,.028,.332,.021,C.silver)
  })
  // 设备管线避开升降机和廊桥。立面上可以看到两个错开的转弯。
  for(let j=0;j<2;j++){
    const h=deck-.446-.114*j,side=1.613+.11*j
    conduit(d,[[-2.491-j*.126,deck-.139,1.261],[-2.491-j*.126,h,1.261],[-.922-j*.156,h,1.261],
      [-.922-j*.156,h-.196,1.261],[.966-j*.109,h-.196,1.261],[.966-j*.109,h-.196,side],
      [.966-j*.109,h-.61,side],[1.518,h-.61,side]],j?.086:.061,j?C.silver:C.zinc)
    conduit(d,[[3.246,deck-.147,1.147],[3.246,h,1.147],[2.473,h,1.147],[2.473,h,side],[2.117,h,side]],.059,C.silver)
  }
  const tower=spire(true,'01')
  tower.position.set(x,deck,z)
  tower.scale.set(.427,scale,.417)
  tower.rotation.y=-.169
  return tower
}

// 维护平台不跟随天线转向。散热器的冷却管在环座外转弯，靠梯子的一侧保留开口。
export function serviceDeck(primary=true){
  const d=new Drawing()
  const n=34
  for(let j=0;j<n;j++){
    const a=j*Math.PI*2/n
    if(Math.cos(a)>.841||Math.abs(Math.sin(a))>.916)continue
    d.frame(0,0,0,0,a,0,()=>{
      d.box(0,.783,1.146,.192,.675,.068,j%3?C.fog:C.silver,-.123)
      d.box(0,1.075,1.168,.171,.043,.077,j%6===1?C.yellow:C.silver)
    })
  }
  const z=1.135
  for(let i=0;i<3;i++){
    const h=.384+i*.091
    conduit(d,[[-1.711,h,z],[-.862+i*.095,h,z],[-.862+i*.095,1.132,z],[-.862+i*.095,1.132,.754]],.062,i===0?C.steel:C.zinc)
  }
  d.box(-1.735,.432,.796,.884,.742,.879,C.silver)
  d.box(-1.735,.82,.796,.926,.103,.923,C.chalk)
  slats(d,-1.729,.452,1.241,.69,.394,10,C.steel)
  d.box(-1.414,.707,1.248,.172,.059,.05,C.yellow)
  d.box(.964,.452,1.134,.556,.482,.379,C.white)
  slats(d,.967,.473,1.337,.421,.291,7,C.grey)
  for(const y of [1.199,1.266]){
    d.beam([-1.367,y,1.439],[1.376,y,1.439],.043,y>1.24?C.yellow:C.steel)
  }
  if(!primary)return d.finish()
  for(let j=0;j<9;j++){
    const x=-1.287+j*.319
    d.beam([x,.992,1.062],[x,1.237,1.407],.043,C.zinc)
  }
  return d.finish()
}

export function receiver(p,index,height){
  const primary=index===0
  const d=new Drawing()
  // 支座从现场实际高程起算。副站只在道路外侧设小机房，不跨空拉管。
  const foot=(u,v)=>(height(p.x+u*p.k,p.z+v*p.k)-p.y)/p.k
  const base=foot(4.56,-.726)
  const deck=.264+Math.max(base,.006)
  foundation(d,4.56,-.726,base-.414,deck,.873,1.023)
  const h=primary?3.76:2.986
  const section=(y,w)=>rectangle(4.56,deck+y,-.726,w,w*.961,.046)
  d.solid(section(-.032,.519),section(h,.334),C.chalk,[C.silver,C.fog,C.fog,C.white,C.silver,C.chalk,C.zinc,C.silver])
  d.box(4.46,deck+h*.536,-.519,.104,h*.675,.054,C.steel)
  d.box(4.46,deck+h*.78,-.482,.041,.405,.026,C.graphite)
  d.box(4.46,deck+h*.22,-.475,.076,.127,.035,C.yellow)
  const e=deck+h-.631
  d.box(4.984,e,-.726,.611,.066,.571,C.chalk)
  d.box(4.984,e-.031,-.43,.593,.048,.024,C.yellow)
  for(const k of [-1,1]){
    const z=-.726+k*.236
    fence(d,[4.709,e+.031,z],[5.238,e+.031,z],.286,C.grey,.236)
    d.beam([4.686,e-.404,z],[5.068,e-.031,z],.039,C.silver)
  }
  fence(d,[5.241,e+.031,-.962],[5.241,e+.031,-.49],.273,C.silver,.281)
  for(const s of [-1,1]){
    d.column(4.56+s*.282,h+deck-.027,-.726,.077,.062,C.zinc,12,1,Math.PI/2)
    d.beam([4.56+s*.077,h+deck-.214,-.726],[4.56+s*.276,h+deck-.031,-.726],.035,C.grey)
  }
  d.column(4.56,h+deck+.236,-.726,.034,.572,C.steel,10)
  d.column(4.56,h+deck+.51,-.726,.037,.108,C.yellow,8)
  if(primary){
    const x=5.625,z=-.442,y=foot(x,z)
    d.box(x,y-.112,z,.528,.453,.438,C.fog)
    d.column(x,y+1.172,z,.049,2.267,C.silver,10)
    for(let j=0;j<3;j++)d.box(x,y+1.291+j*.467,z,.219,.174,.112,j===2?C.white:C.zinc)
    d.column(x,y+2.37,z,.023,.237,C.graphite,8)
    const end=[4.56,1.081,-.735]
    galleryLink(d,[1.28,1.282,-.504],end,.431,false)
    d.box(4.466,.913,-.741,.689,.517,.574,C.fog)
    for(const u of [2.25,3.833]){
      const v=-.56-(u-2.25)*.074
      const y0=foot(u,v)-.115
      d.box(u,(y0+1.091)*.5,v,.089,1.091-y0,.131,C.silver)
    }
    for(let i=0;i<2;i++)conduit(d,[[1.204,1.156,-.374+i*.091],[1.836,1.156,-.374+i*.091],
      [1.836,.918,-.374+i*.091],[4.34,.918,-.611+i*.091],[4.34,.438,-.611+i*.091],[4.499,.438,-.611+i*.091]],.066,C.steel)
  }
  return d.finish({ink:.584})
}
