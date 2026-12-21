import {C,Drawing,TAU} from './drawing.js'

// 局部 +Y 指向天空。轮缘、焦点、桁架和三组馈源支架共用同一条抛物线。
// 这里的长度仅用于模型的相对比例，单位与站台一致。
export const radius=3.538,focus=3.121,offset=1.127
const around=(r,h,a)=>[r*Math.cos(a),h,r*Math.sin(a)]
export const dishPoint=(t,a,h=0)=>{
  const r=radius*t
  return around(r,r*r/(4*focus)+h,a)
}

function skin(d,fine){
  const n=fine?72:36,rings=fine?12:7
  const paints=[0xe1e4e4,0xe6e8e7,0xedede8,0xeff0ea,0xe6e7e0,0xe8e9e7]
  const r=i=>.095+.905*i/rings
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    for(let j=0;j<rings;j++){
      const t=r(j),u=r(j+1)
      const panel=paints[(Math.floor(i/(j<5?4:2))+Math.floor(j/2)*5)%paints.length]
      d.face([dishPoint(t,a),dishPoint(t,b),dishPoint(u,b),dishPoint(u,a)],j===0?C.silver:panel)
      if(!fine)continue
      const along=(j<5?6:j<9?4:2)
      if(i%along===0)d.line(dishPoint(t,a,.005),dishPoint(u,a,.005),j%5?C.silver:C.grey)
      if(j%2===1)d.line(dishPoint(t,a,.007),dishPoint(t,b,.007),C.zinc)
    }
    const p=dishPoint(1,a),q=dishPoint(1,b)
    const u=dishPoint(1,a,-.079),v=dishPoint(1,b,-.079)
    d.face([p,q,v,u],C.grey)
    if(fine){
      d.beam(p,q,.041,C.white)
      d.beam(u,v,.049,i%18<4?C.yellow:C.graphite)
      if(i%6===1)d.box(...u,.071,.092,.079,C.zinc)
    }
  }
  d.column(0,-.008,0,.365,.111,C.ink,32)
  d.column(0,.096,0,.193,.201,C.steel,24,.854)
  d.column(0,.224,0,.173,.094,C.silver,24,.783)
  d.column(0,.308,0,.135,.125,C.chalk,24)
  d.column(0,.389,0,.098,.067,C.ink,16)
}

function truss(d,fine){
  const n=fine?18:9,cells=fine?4:2
  // 内圈承力毂靠近俯仰轴，外缘逐渐收薄。每片径向桁架共用环梁。
  const back=(r,a)=>dishPoint(r,a,-.809+.604*r)
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    for(let j=0;j<cells;j++){
      const r=.203+.797*j/cells,t=.203+.797*(j+1)/cells
      const u=dishPoint(r,a,-.043),v=dishPoint(t,a,-.043),e=back(r,a),f=back(t,a)
      d.beam(u,v,.065,C.silver)
      d.beam(e,f,.056,C.steel)
      d.beam(e,u,.052,C.grey)
      d.beam(e,back(r,b),.057,C.zinc)
      d.beam(j%2?u:e,j%2?f:v,.036,C.zinc)
      if(fine){
        d.beam(f,back(r,b),.026,C.grey)
        d.beam(e,dishPoint(r,b),.03,C.silver)
      }
    }
    d.beam(dishPoint(1,a,-.061),back(1,a),.054,C.grey)
    d.beam(back(1,a),back(1,b),.039,C.zinc)
  }
  d.column(0,-.316,0,.778,.679,C.zinc,36,1.067)
  d.column(0,-.58,0,.839,.085,C.graphite,36)
  d.column(0,-.698,0,.696,.166,C.fog,24)
  d.box(0,-offset+.091,0,.984,.627,1.219,C.steel)
  d.column(0,-offset,0,.311,2.141,C.graphite,32,1,Math.PI/2)
  d.box(.793,-offset-.103,0,.662,.557,1.018,C.fog,0,0,.095)
  if(!fine)return
  for(let k=0;k<6;k++)d.box(.614+.084*k,-offset-.104,.515,.039,.39,.035,C.zinc,0,0,.095)
  for(const side of [-1,1]){
    d.beam([1.133,-offset-.074,side*.431],back(.572,side*.234),.143,C.grey)
    d.box(1.029,-offset-.177,side*.52,.092,.251,.042,C.yellow)
    // 双侧弧形导轨与白色大轴盖同心，外缘由回转架上的摩擦轮驱动。
    const mark=a=>[1.41*Math.sin(a),-offset-1.41*Math.cos(a),side*.651]
    const step=2.034/36
    for(let j=0;j<36;j++){
      const a=-.906+j*step
      d.box(...mark(a+step/2),.083,.089,.078,j%6===0?C.grey:C.steel,0,0,a+step/2)
      if(j%6===0)d.beam(mark(a),[0,-offset,side*.646],.063,C.silver)
    }
    d.beam(mark(1.128),[0,-offset,side*.646],.064,C.zinc)
  }
}

function feed(d,fine){
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.258
    const top=around(.148,focus+.036,a)
    const u=dishPoint(.837,a-.054),v=dishPoint(.837,a+.054)
    d.beam(u,v,.072,C.grey)
    d.beam(u,top,.044,C.silver)
    d.beam(v,top,.046,C.zinc)
    if(!fine)continue
    for(let k=0;k<5;k++){
      const lead=k%2?u:v,follow=k%2?v:u
      const from=(p,t)=>p.map((x,j)=>x+(top[j]-x)*t)
      d.beam(from(lead,k*.179),from(follow,(k+1)*.179),.022,C.grey)
    }
    d.line(dishPoint(.906,a+.235),top,C.steel)
    d.line(dishPoint(.906,a-.235),top,C.steel)
    for(const p of [u,v])d.column(...p,.055,.129,C.graphite,8)
  }
  d.column(0,focus-.177,0,.151,.203,C.ink,14,.844)
  d.column(0,focus-.097,0,.213,.071,C.yellow,14)
  d.column(0,focus+.026,0,.24,.199,C.silver,14)
  d.column(0,focus+.136,0,.255,.061,C.white,14)
  d.column(0,focus+.193,0,.129,.088,C.steel,14)
  if(fine){
    d.column(0,focus+.265,0,.042,.144,C.ink,8)
    for(let i=0;i<6;i++)d.box(...around(.215,focus+.027,i*TAU/6),.072,.232,.065,C.zinc)
    d.box(-.13,focus-.013,.222,.147,.078,.131,C.graphite)
  }
}

export function reflector(fine=true){
  const d=new Drawing()
  skin(d,fine)
  truss(d,fine)
  feed(d,fine)
  return d.finish({ink:.468})
}
