import assert from 'node:assert/strict'
import {wheels,frontYaw,rollRatio,steering,tracks} from '../src/ephemeris.js'
import {transmission as train,gearing,pitchRadius,axle,outline} from '../src/gear-train.js'

const close=(a,b,d=1e-9)=>assert(Math.abs(a-b)<d,[a,b].join(' ≠ '))
const {PI,hypot,tan,cos,sin}=Math
const h=wheels.width*.5,b=wheels.base
let maxYaw=0
for(let j=0;j<=200;j++){
  const a=steering(j/200),k=tan(a)/b
  for(const s of [-1,1]){
    const f=frontYaw(a,s),front=rollRatio(a,s,1),rear=rollRatio(a,s,-1)
    close(tan(f)*(1-s*k*h),b*k)
    close(front*cos(f),rear)
    close(front*sin(f),b*k)
    maxYaw=Math.max(maxYaw,Math.abs(f)*180/PI)
    if(j!==100)close(b/tan(f)+s*h,1/k)
    for(let d=0;d<5;d+=.5){
      const [x,y,t]=tracks(a,s,d),[u,v]=tracks(a,s,d+1e-4)
      close(t,k*d)
      close(hypot(x-u,y-v)*1e4,rear,1e-7)
    }
  }
}
assert(maxYaw>24&&maxYaw<34)
console.log('PASS 201 个转角共用转弯圆心，4020 段车辙弧长，与前轴内轮最大偏角',maxYaw.toFixed(3))

// 两轮各转过一齿，检查啮合带内每个线段之间的实际间隙，不能只核对角速度。
const center=hypot(axle.x,axle.z)
const large=outline(train.teeth),small=outline(train.pinion)
const pitch=pitchRadius(train.teeth)
const orientation=Math.atan2(-axle.z,axle.x)
close(center,pitch+pitchRadius(train.pinion))
function band(path,rot,origin){
  const angle=rot-orientation,C=cos(angle),S=sin(angle)
  const pts=path.map(([u,v])=>[origin+C*u-S*v,S*u+C*v])
  const edges=[]
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length]
    if(Math.abs(a[0]-pitch)>.12&&Math.abs(b[0]-pitch)>.12)continue
    edges.push([a,b])
  }
  return edges
}
function pointDistance(a,b,p){
  const u=b[0]-a[0],v=b[1]-a[1],x=p[0]-a[0],y=p[1]-a[1]
  const factor=Math.max(0,Math.min(1,(x*u+y*v)/(u*u+v*v)))
  return Math.hypot(x-factor*u,y-factor*v)
}
const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])
let lo=Infinity,hi=0
for(let i=0;i<=96;i++){
  const t=i/(96*train.teeth),{ring,pinion,angle}=gearing(t)
  close(angle,t*PI*2)
  close((ring-gearing(0).ring)*train.teeth+(pinion-gearing(0).pinion)*train.pinion,0)
  const A=band(large,ring,0),B=band(small,pinion,center)
  let nearest=Infinity
  for(const [a,b] of A)for(const [p,q] of B){
    if(Math.min(a[1],b[1])-Math.max(p[1],q[1])>.06||Math.min(p[1],q[1])-Math.max(a[1],b[1])>.06)continue
    assert(!(side(a,b,p)*side(a,b,q)<0&&side(p,q,a)*side(p,q,b)<0),'两齿廓相交 '+i)
    nearest=Math.min(nearest,pointDistance(a,b,p),pointDistance(a,b,q),pointDistance(p,q,a),pointDistance(p,q,b))
  }
  lo=Math.min(lo,nearest);hi=Math.max(hi,nearest)
}
console.log('97 个啮合相位，轮廓间隙',lo,hi)
assert(lo>2*train.bevel&&hi<.024)
console.log('PASS 两轮外啮合、方位、转动比及齿廓间距')
