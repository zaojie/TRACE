// 平面环路上等相位放置 156 枚截面。正负采样改变长轴和左右位置，
// 四分之一周期后的值控制短轴、纵向起伏。零振幅回到没有调制的环路。
import {phases,voltage} from './harmonics.js'
const {sin,cos,PI,hypot}=Math
const turn=2*PI
const fixed=n=>Number(n.toFixed(3))
const point=(x,y)=>fixed(x)+' '+fixed(y)
export function coil(site,t){
  const sections=[]
  const spin=(-9-21*t)*PI/180
  const sx=cos(spin),sy=sin(spin)
  let l=Infinity,h=Infinity,r=-Infinity,b=-Infinity
  for(let i=0;i<phases;i++){
    const f=i/phases,u=turn*f
    const wave=voltage(site,t,f),next=voltage(site,t,f+.25)
    const x=151*cos(u)+20*wave
    const y=94*sin(u)+36*cos(2*u-1.9)+30*next*sin(u)
    const cx=x*sx-y*sy,cy=x*sy+y*sx
    const angle=u+.65*sin(2*u)-.48*t+spin
    const rx=76+58*wave,ry=50+31*next
    const c=cos(angle),s=sin(angle)
    const ex=hypot(rx*c,ry*s),ey=hypot(rx*s,ry*c)
    l=Math.min(l,cx-ex);r=Math.max(r,cx+ex)
    h=Math.min(h,cy-ey);b=Math.max(b,cy+ey)
    sections.push({cx,cy,c,s,rx,ry,wave,next})
  }
  const scale=Math.min(446/(r-l),350/(b-h))
  return {sections,scale,x:(r+l)/2,y:(b+h)/2,span:(b-h)*scale}
}

// 每个截面同向闭合，先涂纸色遮住后方大字，再用黑线套印所有交叠的轮廓。
const handle=.55228475
function section({cx,cy,c,s,rx,ry}){
  const x=rx*c,y=rx*s,v=-ry*s,w=ry*c
  const p=(a,b)=>point(cx+x*a+v*b,cy+y*a+w*b)
  const k=handle
  return 'M'+p(1,0)+'C'+p(1,k)+' '+p(k,1)+' '+p(0,1)+'S'+p(-1,k)+' '+p(-1,0)+'S'+p(-k,-1)+' '+p(0,-1)+'S'+p(1,-k)+' '+p(1,0)+'Z'
}
export function wind(root){
  const body=root.querySelector('[data-wave]')
  const trace=root.querySelector('[data-trace]')
  const site=Number(body.dataset.wave)
  const meter=root.querySelector('[data-meter]')
  return t=>{
    const {sections,scale,x,y,span}=coil(site,t)
    const mid=325+.08*(350-span)
    meter.setAttribute('width',fixed(56*t))
    body.setAttribute('transform','translate(250 '+fixed(mid)+') scale('+fixed(scale)+') translate('+point(-x,-y)+')')
    body.setAttribute('d',sections.map(section).join(''))
    trace.setAttribute('d',sections.map(({wave},i)=>(i?'L':'M')+point(25+450*i/phases,538-19.2*wave)).join('')+'L'+point(475,538-19.2*sections[0].wave))
  }
}
