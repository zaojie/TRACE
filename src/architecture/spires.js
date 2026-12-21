// 沿线公用的白色设施。外缘保持连续的白色折面，机电和维修通道收在竖向暗槽内。
import {Drawing,C,TAU,rectangle,slats,fence,stencil} from './drawing.js'

export function foundation(d,x,z,base,y,w,b){
  const plan=(h,m=0)=>rectangle(x,h,z,w+m,b+m,Math.min(.214,w*.134,b*.157))
  const bottom=Math.min(base-.117,y-.318)
  d.solid(plan(bottom,.057),plan(y-.204),C.fog,C.zinc)
  d.solid(plan(y-.222,.019),plan(y-.131,.016),C.steel,C.graphite)
  d.solid(plan(y-.142,.137),plan(y,.112),C.white,C.fog)
  for(const side of [-1,1]){
    d.box(x+side*w*.321,y-.069,z+b*.5+.063,w*.117,.051,.026,C.yellow)
    d.box(x+side*(w*.5+.054),y-.072,z,.044,.035,b*.384,C.steel)
  }
}

export function spire(detail=true,number='02'){
  const d=new Drawing()
  const block=(x,z,start,end,w,t,c,s=w,a=t,bevel=.086)=>{
    const section=(y,b,h)=>rectangle(x,y,z,b,h,Math.min(b*.24,h*.24,bevel))
    d.solid(section(start,w,t),section(end,s,a),c,
      c===C.white?[C.zinc,C.chalk,C.fog,C.white,C.snow,C.chalk,C.zinc,C.fog]:c)
  }
  block(0,0,0,1.12,1.713,1.738,C.zinc,1.51,1.578,.139)
  block(0,0,.23,.986,1.864,1.871,C.white,1.745,1.784)
  block(0,0,1.124,1.17,1.783,1.784,C.yellow)
  block(0,0,1.04,6.097,1.469,1.473,C.white,1.238,1.283)
  block(0,0,6.061,6.167,1.298,1.386,C.steel)
  block(0,0,6.163,7.045,1.306,1.382,C.white,1.224,1.256)
  block(0,0,6.739,6.955,1.28,1.337,C.yellow)
  block(0,0,6.953,7.516,1.219,1.279,C.fog)
  block(0,0,7.44,7.732,1.011,1.013,C.zinc)
  for(let j=0;j<4;j++){
    d.frame(0,0,0,0,j*TAU/4,0,()=>{
      d.box(-.18,4.027,.695,.219,5.835,.071,C.graphite)
      d.box(-.152,4.184,.739,.063,5.731,.028,C.zinc)
      for(const k of [-1,1]){
        const x=k*.541
        block(x,.674,1.084,j%2===0?7.416:6.091,.267,.221,C.white,.187,.166,.031)
        block(x,.677,.114,2.193,.363,.654,C.fog,.287,.196,.044)
        d.box(x,1.429,.899,.048,.6,.022,C.zinc)
        d.box(x,2.346,.786,.158,.063,.02,C.steel)
        if(detail){
          d.box(x,4.31,.774,.032,2.873,.021,C.zinc)
          d.box(x,5.972,.77,.077,.051,.016,C.yellow)
        }
      }
      d.box(.201,.681,.951,.298,.725,.033,C.window)
      d.box(.201,.681,.978,.202,.686,.034,C.yellow)
      block(.207,.627,1.398,5.992,.394,.177,C.white,.421,.183,.031)
      if(j===0||j===1){
        d.box(.212,5.621,.744,.384,.423,.025,C.fog)
        stencil(d,number,.212,5.636,.766,.263,C.graphite)
      }
      if(detail){
        for(let i=1;i<10;i++){
          const y=1.186+i*.496
          d.line([.05,y,.736],[.39,y,.736],C.grey)
          d.box(-.172,y,.743,.148,.018,.015,i===8?C.yellow:C.zinc)
        }
        slats(d,.183,7.178,.678,.298,.283,5,C.graphite)
      }
    })
  }
  for(const k of [-1,1]){
    block(k*.426,0,7.459,8.732,.26,.766,C.white,.158,.521,.055)
    d.box(k*.424,8.123,.372,.174,.113,.052,C.yellow)
    d.column(k*.426,9.046,0,.037,.711,C.zinc,9,.683)
    d.column(k*.426,9.42,0,.018,.133,C.graphite,8)
    for(const side of [-1,1])d.box(k*.346,7.708,side*.492,.089,.394,.088,C.silver)
  }
  // 中继桅由三段收细的套筒、绝缘环和顶针构成。
  d.column(0,8.437,0,.153,1.66,C.white,12,.704)
  d.column(0,9.516,0,.062,.765,C.grey,12,.697)
  d.column(0,10.095,0,.037,.828,C.fog,10,.5)
  for(const h of [8.47,9.205,9.738,10.017]){
    const radius=h<9.3?.162:.073
    d.column(0,h,0,radius,.068,C.yellow,12)
    d.column(0,h-.074,0,radius,.083,C.steel,12)
  }
  if(detail){
    // 两组悬挑维护台高低相错，在主视角能读到塔壁背后的扶手。
    for(const s of [-1,1]){
      const y=s===1?4.908:3.345
      const x=1.493*s
      d.box(x,y-.213,0,1.916,.165,.849,C.zinc)
      d.box(x,y-.098,0,2.006,.092,1.074,C.yellow)
      d.box(x,y-.03,0,2.01,.074,1.095,C.chalk)
      for(const side of [-1,1]){
        fence(d,[.781*s,y,side*.503],[2.453*s,y,side*.503],.164,C.steel,.34)
        d.beam([s*.619,y-1.284,side*.35],[2.297*s,y-.249,side*.35],.095,C.silver)
        d.beam([s*.619,y-.974,side*.35],[1.471*s,y-.25,side*.35],.078,C.white)
      }
      d.column(2.181*s,y+.42,0,.027,.821,C.fog,8)
      d.column(2.181*s,y+.805,0,.029,.069,C.yellow,8)
    }
  }
  return d.finish({ink:.64})
}

// 连接两个不同标高的平台。底梁、遮阳顶和短腹杆的交点由同一里程求得。
export function galleryLink(d,a,b,width=.484,roof=true){
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)
  const nx=-dz/l,nz=dx/l
  const at=(t,x=0,y=0)=>[a[0]+t*dx+nx*x,a[1]+t*(b[1]-a[1])+y,a[2]+t*dz+nz*x]
  const side=width*.481,k=Math.max(2,Math.ceil(l/.421))
  const slab=(y,w,h,c)=>{
    const ring=k=>[at(0,-w/2,k),at(0,w/2,k),at(1,w/2,k),at(1,-w/2,k)]
    d.solid(ring(y-h/2),ring(y+h/2),c,C.zinc)
  }
  slab(0,width,.137,C.silver)
  if(roof)slab(.439,width+.074,.1,C.white)
  for(const s of [-side,side]){
    d.beam(at(0,s,.048),at(1,s,.048),.062,C.white)
    d.beam(at(0,s,.179),at(1,s,.179),.036,C.yellow)
    d.beam(at(0,s,-.193),at(1,s,-.193),.047,C.steel)
    for(let i=0;i<=k;i++){
      if(roof||i%2===0)d.beam(at(i/k,s,.052),at(i/k,s,roof?.44:.18),.032,C.zinc)
      if(i<k)d.beam(at(i/k,s,i%2?-.193:-.02),at((i+1)/k,s,i%2?-.02:-.193),.042,C.steel)
    }
  }
}
