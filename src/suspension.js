import {limit,Spring} from './kinetics.js'

// 单位为卡身高度。卡身有平动和绕中心的转动惯量，扣眼是卡身上的一个固定点。
// 两条软带各用九段定长链求解；每次迭代都交换次序，避免末端向同一侧偏移。
const {sin,cos,hypot}=Math
const links=9,dt=1/120,gravity=9.34
const invInertia=12/(1+.69*.69)
const bead=(x,y,inv=1)=>({x,y,bx:x,by:y,inv})
export const hook=.545
function move(p,drag){
  const x=p.x,y=p.y
  p.x+=(x-p.bx)*drag
  p.y+=(y-p.by)*drag+gravity*dt*dt
  p.bx=x;p.by=y
}
function project(a,b,len,weight=1){
  const dx=b.x-a.x,dy=b.y-a.y
  const d=hypot(dx,dy)||1e-7
  const s=weight*(d-len)/((a.inv+b.inv)*d)
  a.x+=a.inv*dx*s;a.y+=a.inv*dy*s
  b.x-=b.inv*dx*s;b.y-=b.inv*dy*s
}
function attach(node,body,len){
  const sn=sin(body.angle),cs=cos(body.angle)
  const x=body.x+sn*hook-node.x,y=body.y-cs*hook-node.y
  const d=hypot(x,y)||1e-7,nx=x/d,ny=y/d
  const da=hook*(nx*cs+ny*sn)
  const shift=(d-len)/(node.inv+1+invInertia*da*da)
  node.x+=node.inv*nx*shift;node.y+=node.inv*ny*shift
  body.x-=nx*shift;body.y-=ny*shift
  body.angle-=invInertia*da*shift
}

export class Suspension{
  constructor(){
    this.body=Object.assign(bead(0,0),{angle:0,ba:0})
    this.rail=new Spring(0,3.1,.7,.00025)
    this.feed=new Spring(0,3.45,.78,.00025)
    this.reset(.88,1.2)
  }
  reset(top,space){
    this.time=0;this.age=0;this.grip=null
    this.space=space
    this.top=Math.max(.708,top+.16)
    this.span=Math.min(limit((this.top-hook)*.57,.177,.45),space*.677)
    this.length=hypot(this.span,this.top-hook)
    this.rail.snap(0);this.feed.snap(0)
    Object.assign(this.body,bead(0,0),{angle:0,ba:0})
    this.cords=[-1,1].map(dir=>Array.from({length:links},(_,i)=>{
      const ratio=i/links
      return bead(dir*this.span*(1-ratio),-this.top+(this.top-hook)*ratio,i?12:0)
    }))
    this.awake=false
  }
  pin(){
    const b=this.body
    return {x:b.x+hook*sin(b.angle),y:b.y-hook*cos(b.angle)}
  }
  grab(x,y){
    this.rail.hz=3.1;this.rail.damping=.7;this.feed.hz=3.45
    const b=this.body,dx=x-b.x,dy=y-b.y
    const u=dx*cos(b.angle)+dy*sin(b.angle),v=dy*cos(b.angle)-dx*sin(b.angle)
    this.grip={x,y,u,v}
    this.follow(x,y)
  }
  follow(x,y){
    const g=this.grip
    if(!g)return
    this.awake=true;this.age=0
    g.x=limit(x-g.u,-this.space,this.space)+g.u
    g.y=limit(y-g.v,-.49,.29)+g.v
    this.rail.target=(g.x-g.u)*.775
    const pull=g.y-g.v
    this.feed.target=Math.max(-.44*this.length,pull*(pull<0?.77:.88))+.09*Math.abs(g.x-g.u)
  }
  release(){
    if(!this.grip)return
    this.grip=null;this.age=0;this.awake=true
    // 松手后，挂点回中慢于手指拖动，防止织带瞬时绷紧抬走卡片。
    this.rail.hz=1.4-Math.min(.57,.56*Math.abs(this.rail.value))
    this.rail.damping=.77;this.feed.hz=1.97
    this.rail.target=0;this.feed.target=0
    const b=this.body
    b.bx=b.x-limit(b.x-b.bx,-.031,.031)
    b.by=b.y-limit(b.y-b.by,-.024,.024)
    b.ba=b.angle-limit(b.angle-b.ba,-.049,.049)
  }
  bounce(velocity=1){
    if(this.grip)return
    this.awake=true;this.age=0
    const b=this.body
    b.bx=b.x-dt*velocity
    b.by=b.y-dt*.22
    b.ba=b.angle+dt*velocity*1.68
  }
  integrate(){
    const b=this.body,g=this.grip,angle=b.angle
    const slider=this.rail.step(dt),feed=this.feed.step(dt)
    move(b,g?.713:.977)
    b.angle+=(angle-b.ba)*(g?.824:.97)
    b.ba=angle
    if(g){
      const u=g.u*cos(b.angle)-g.v*sin(b.angle),v=g.v*cos(b.angle)+g.u*sin(b.angle)
      const dx=g.x-u-b.x,dy=g.y-v-b.y
      // 按住边缘产生的力矩大于按住中心。手指附近附加阻尼，松手后保留角速度。
      b.x+=.049*dx
      b.y+=.049*dy
      b.angle+=.137*(u*dy-v*dx)-.006*b.angle
    }
    for(let j=0;j<2;j++){
      const cord=this.cords[j]
      cord[0].x=(j?1:-1)*this.span+slider
      for(let i=1;i<links;i++)move(cord[i],.95)
    }
    const step=(this.length+feed)/links
    for(let pass=0;pass<15;pass++){
      for(let j=0;j<2;j++){
        const cord=this.cords[(j+pass)%2]
        // 轻微抵抗相邻段反折，模拟厚织带的弯曲刚度。
        if(pass%3===0)for(let i=2;i<links;i++)project(cord[i-2],cord[i],step*2,.38)
        if(pass%2){
          attach(cord[links-1],b,step)
          for(let i=links-1;i>0;i--)project(cord[i-1],cord[i],step)
        }else{
          for(let i=1;i<links;i++)project(cord[i-1],cord[i],step)
          attach(cord[links-1],b,step)
        }
      }
      b.angle=limit(b.angle,-.86,.86)
      b.x=limit(b.x,-this.space,this.space)
      b.y=limit(b.y,-.565,.395)
    }
  }
  step(seconds){
    if(!this.awake)return
    this.time+=Math.min(.071,seconds);this.age+=seconds
    while(this.time>=dt){this.integrate();this.time-=dt}
    const b=this.body
    if(!this.grip&&this.age>1.3&&(
      (hypot(b.x,b.y,b.angle)<.0045&&hypot(b.x-b.bx,b.y-b.by,b.angle-b.ba)<.00016)||this.age>6.6
    ))this.reset(this.top-.16,this.space)
  }
}
