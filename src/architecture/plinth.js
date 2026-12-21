import {C,Drawing,rectangle,rand} from './drawing.js'

// 底座的倒角和场地边界共用一个有符号距离。切片向下收边，露出纸层。
export const platforms=[
  {x:-.783,z:.288,w:16.43,d:11.971,c:1.683},
  {x:-1.68,z:-7.321,w:31.371,d:29.453,c:2.431},
  {x:-.958,z:-.988,w:18.424,d:13.736,c:1.806}
]
export function bound(n,x,z){
  const b=platforms[n],u=Math.abs(x-b.x)-.5*b.w,v=Math.abs(z-b.z)-.5*b.d
  return Math.max(u,v,(u+v+b.c)*.707107)
}
export function chassis(id){
  const d=new Drawing(),l=new Drawing()
  const {x,z,w, d:depth,c}=platforms[id]
  const section=(y,r=0)=>rectangle(x,y,z,w+2*r,depth+2*r,c+.5*r)
  const plate=(y,h,r,top,wall)=>d.solid(section(y,r),section(y+h,r),top,wall)
  plate(-2.561,.194,.122,C.white,[C.fog,C.grey,C.white,C.chalk])
  plate(-2.625,.068,.094,C.ink,C.graphite)
  plate(-2.728,.106,-.093,C.steel,C.silver)
  plate(-2.867,.125,.002,C.silver,C.graphite)
  plate(-2.936,.074,-.003,C.yellow,C.yellow)
  plate(-3.042,.112,-.116,C.steel,C.coal)
  const south=z+depth*.5
  for(let i=0;i<29;i++){
    const a=x-w*.5+c+(w-2*c)*i/28
    d.box(a,-2.754,south+.029,.046,.243,.062,i%5?C.white:C.yellow)
    l.line([a,-2.91,south+.5],[a,-2.91,south+(i%5?.594:.794)],i%5?C.steel:C.coal)
  }
  // 丝网印出的注册边与向下的投影带。
  for(const [i,r] of [.256,.312,.475,.912].entries()){
    const edge=section(-2.434-(i===3?.892:0),r)
    for(let k=0;k<8;k++){
      const a=edge[k],b=edge[(k+1)%8]
      if(i!==2)l.line(a,b,[C.steel,C.grey,C.silver,C.grey][i])
      else for(let j=0;j<32;j+=2)l.line(a.map((v,u)=>v+(b[u]-v)*j/32),a.map((v,u)=>v+(b[u]-v)*(j+1)/32),C.grey)
      if(i===3){
        l.line(a,[a[0],-2.14,a[2]],C.steel)
        d.box(...a,.094,.051,.094,C.ink)
        d.box(a[0],-2.14,a[2],.068,.061,.068,C.yellow)
      }
    }
  }
  const gen=rand(572+id)
  for(let s=0;s<2;s++)for(let j=0;j<88;j++){
    const t=gen()-.5,v=gen()
    const long=j%13===0
    const xx=s?x+w*.5+.39+v*.88:x+(w-c*2)*t
    const zz=s?z+(depth-2*c)*t:south+.43+v*.832
    const h=(gen()+.17)*(long?1.28:.53)
    const shade=long?C.graphite:j%4?C.grey:C.silver
    l.line([xx,-2.48,zz],[xx,-2.48-h,zz],shade)
    if(j%3===0)d.box(xx,-2.54-h,zz,.045,.069,.045,long?C.yellow:C.grey)
  }
  const mesh=d.finish({cast:false})
  mesh.add(l.finish({cast:false,ink:.73}))
  return mesh
}

// 套准用的十字和剖面引导线直接画在每一层纸面上；接近断口时停止。
export function registerPlate(id,draw,index,y,level,height){
  const b=platforms[id]
  const {x:cx,z:cz,w,d}=b
  const pin=index===1?C.yellow:C.steel
  const tick=index===2?C.fog:index===1?C.silver:C.grey
  const line=(x,z,u,v,ink=tick)=>{
    const mx=(x+u)/2,mz=(z+v)/2
    if(height(mx,mz)<level||height(x,z)<level||height(u,v)<level)return
    draw.line([x,y,z],[u,y,v],ink)
  }
  for(let r=-6;r<=6;r++)for(let c=-9;c<=9;c++){
    const x=cx+c*w/20,z=cz+r*d/14
    if(index===1){
      line(x-.229,z-.139,x+.229,z+.139,tick)
      if(r%3===0)line(x-.221,z-.226,x+.238,z+.052,tick)
    }else{
      const step=(r%4===1||!c)?.122:.05
      line(x-step,z,x+step,z)
      line(x,z-step,x,z+step)
    }
  }
  for(const sign of [-1,1]){
    const z=cz+(d/2-1.236)*sign
    for(let c=-23;c<=23;c++){
      const x=cx+c*(w-2*b.c)/51
      const depth=c%4===0?.285:.159
      line(x,z,x,z-depth*sign,c%4===0?pin:tick)
    }
  }
  for(let j=-6;j<6;j++){
    for(let k=-12;k<12;k++){
      const x=cx+k*w/29,z=cz+j*.24+Math.sin(k*.39+j*.38)*.38+Math.sin(k*.66-j*.14)*.604
      const u=cx+(k+1)*w/29,v=cz+j*.24+Math.sin((k+1)*.39+j*.38)*.38+Math.sin((k+1)*.66-j*.14)*.604
      line(x,z,u,v,!j?pin:tick)
    }
  }
}
