import assert from 'node:assert/strict'
import {castSheet} from '../src/map-light.js'
import {valleyMesh,columns,rows,surveyAxes} from '../src/region-mesh.js'
import {grade} from '../src/region.js'
import {railZ,trackHeight,strait,shoal,waypoints,lift,ocean,inspection,dishes,massif,plain,lookout} from '../src/corridor.js'
import {axles,stops} from '../src/railway.js'
import {Miniature,dishMini} from '../src/miniature.js'
import {chartPose,chartFrame,landmarkTip,restPitch} from '../src/region-view.js'
import {camera} from '../src/relief-render.js'

const [v,t,count,train,normals]=valleyMesh()
const [xs,zs]=surveyAxes()
const stride=columns+1,roof=stride*(rows+1)*4
const pos=(a,b)=>4*(a+b*stride)
const mix=(a,b,k)=>a+(b-a)*k
let samples=0
// 按实际交给 WebGL 的测点而非原有矩形边界寻找三角面。
function locate(a,x){
  let lo=0,hi=a.length-1
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(a[mid]<=x)lo=mid
    else hi=mid
  }
  return lo
}
function ground(x,z){
  samples++
  const col=locate(xs,x),row=locate(zs,z)
  const face=(row*columns+col)*6
  for(const k of [face,face+3]){
    const p=t[k]*4,q=t[k+1]*4,r=t[k+2]*4
    const ax=v[q]-v[p],az=v[q+2]-v[p+2],bx=v[r]-v[p],bz=v[r+2]-v[p+2]
    const dx=x-v[p],dz=z-v[p+2],d=ax*bz-az*bx
    const m=(dx*bz-dz*bx)/d,n=(dz*ax-dx*az)/d
    if(m>=-.00005&&n>=-.00005&&m+n<=1.00005)return v[p+1]+m*(v[q+1]-v[p+1])+n*(v[r+1]-v[p+1])
  }
  throw Error('超出地台 '+x+' '+z)
}
let joints=0
for(let i=0;i<roof;i+=4){
  assert(Math.abs(v[i+1]-grade(v[i],v[i+2]))<.000004)
}
const end=roof
assert(xs[0]<-2.9&&xs.at(-1)>2.9&&zs[0]<-2.9&&zs.at(-1)>2.9)
assert([xs,zs].every(axis=>axis.every((x,i)=>!i||axis[i-1]<x)))
// 连续网格的所有单元共享四个角，不保留贴在边缘的黑色立墙。
for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){
  const k=pos(j,i),n=(j+i*columns)*6,a=k/4
  assert(t[n]===a&&t[n+1]===a+1&&t[n+2]===a+stride&&t[n+3]===a+1&&t[n+4]===a+stride&&t[n+5]===a+stride+1)
  assert(Math.abs(v[k+3])<1.52&&normals[k+1]>0)
  assert(Math.abs(Math.hypot(normals[k],normals[k+1],normals[k+2])-127)<.91)
  joints++
}
let maxSlope=0,minRadius=Infinity,clearance=1,roadGap=0,roadSeat=1,padError=0
for(let j=0;j<=9200;j++){
  const x=stops[0]+(stops[2]-stops[0])*j/9200,d=.0001
  const z=railZ(x),a=railZ(x-d),b=railZ(x+d)
  const slope=lift*(trackHeight(x+d)-trackHeight(x-d))/Math.hypot(2*d,b-a)
  const radius=Math.hypot(1,(b-a)/(2*d))**3/Math.abs((b-2*z+a)/(d*d))
  maxSlope=Math.max(maxSlope,Math.abs(slope))
  minRadius=Math.min(minRadius,radius)
  if(Math.abs(x)<=strait.end){
    assert.equal(z,strait.line)
    assert.equal(trackHeight(x),strait.deck)
    assert(Math.abs(ground(x,z)-ocean)<.0001)
  }
  for(const p of axles(x))for(const s of [-.016,.016])for(const u of [-.011,.011]){
    const y=p.y+s*p.dy,below=ground(p.x+p.dx*s-p.dz*u,p.z+p.dz*s+p.dx*u)
    clearance=Math.min(clearance,y-below)
  }
}
for(const [i,path] of inspection.entries())for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[a,b]=path[j],dx=a-x,dz=b-z
  const len=Math.hypot(dx,dz)
  const top=plain+.006,first=i===0&&j===1?trackHeight(x)+.011:top
  for(let k=0;k<=100;k++)for(const off of [-.0055,0,.0055]){
    const t=k/100
    const u=mix(x,a,t)+off*dz/len,v=mix(z,b,t)-off*dx/len
    const gap=mix(first,top,t)-ground(u,v)
    roadSeat=Math.min(roadSeat,gap);roadGap=Math.max(roadGap,gap)
  }
}
for(const {x,z,k} of dishes){
  for(let i=0;i<180;i++){
    const a=i*Math.PI/90
    const h=ground(x+Math.cos(a)*1.791*k,z+Math.sin(a)*1.791*k)
    padError=Math.max(padError,Math.abs(h-plain))
  }
}
console.log('图上地面采样',samples,'次，连续网格',joints,'处', {maxSlope,minRadius,clearance,roadGap,roadSeat,padError})
assert(maxSlope<.042&&minRadius>.105)
assert(clearance>.01)
assert(roadGap<.025&&roadSeat>.0005)
assert(padError<.0025)

// 陆地的光照底片不应记录会走动的列车。微缩塔楼与桥梁的投影分别检查。
// 还要核对开出扇区后，三站引线确实绑定到有几何的地方。
const {sheet,width,height}=castSheet(v,t,count-train.indices.length)
assert.equal(sheet.length,4*width*height)
for(const p of shoal){
  const h=p.y+6.324*p.k/lift
  const cast=readSheet(p.x+.224*h,p.z+.183*h,0)
  assert(cast>=h-.013)
  assert(readSheet(p.x,p.z,1)>h-.012)
  assert(Math.abs(readSheet(p.x,p.z,2)-p.y)<.004)
  assert(Math.abs(ground(p.x,p.z)-p.y)<.003)
}
let rampClearance=Infinity
for(let k=0;k<waypoints.length-1;k++){
  const a=waypoints[k],b=waypoints[k+1],dx=b[0]-a[0],dz=b[2]-a[2],r=k?.0089:.016
  for(let j=0;j<=100;j++)for(const off of [-r,0,r]){
    const t=j/100,x=mix(a[0],b[0],t)+off*dz/Math.hypot(dx,dz),z=mix(a[2],b[2],t)-off*dx/Math.hypot(dx,dz)
    rampClearance=Math.min(rampClearance,mix(a[1],b[1],t)-ground(x,z))
  }
}
console.log('海岸接驳通道最小离地量',rampClearance)
assert(rampClearance>.006)
for(const x of strait.piers){
  assert(Math.abs(readSheet(x,strait.line,2)-ocean)<.004)
  assert(Math.abs(readSheet(x,strait.line,1)-strait.deck)<.004)
}
assert(readSheet(lookout.x-.955*lookout.k,lookout.z-.462*lookout.k,1)>.765)
function readSheet(x,z,index){
  const px=Math.floor((x+.971)*width/2.16),py=Math.floor((z+.616)*width/2.16)
  return sheet[(px+py*width)*4+index]/255
}
for(let j=0;j<3;j++){
  const [u,d,h]=landmarkTip(j,(x,z,y)=>[x,z,y])
  let near=Infinity
  // 跨中引线落在一条边的中心，取相邻分段的最近顶点。
  for(let n=end;n<train.offset/4;n+=4)near=Math.min(near,Math.hypot(v[n]-u,(v[n+1]-h)*lift,v[n+2]-d))
  assert(near<(j===1?.008:.005))
}
let minSpacing=9
for(const [w,h] of [[1680,1050],[994,909],[390,844],[320,568]]){
  const frame=chartFrame(w,h,81,143,h-127)
  const {project}=camera(chartPose(w,h,frame,1,0,restPitch))
  const heads=dishes.map(({x,z,k},i)=>{
    const d=new Miniature((a,b,c)=>[a,b/lift,c])
    dishMini(d,x,plain*lift,z,k,i===0)
    let x0=w,y0=h,x1=0,y1=0
    const vv=d.vertices
    for(let j=0;j<vv.length;j+=4){
      if((vv[j+1]-plain)*lift/k<3.3)continue
      const p=project(vv[j],vv[j+2],vv[j+1])
      x0=Math.min(x0,p.x*w);x1=Math.max(x1,p.x*w)
      y0=Math.min(y0,p.y*h);y1=Math.max(y1,p.y*h)
    }
    return {x:(x0+x1)*.5,y:(y0+y1)*.5,r:(x1-x0)*.5,v:(y1-y0)*.5}
  })
  for(let j=1;j<5;j++)for(let i=0;i<j;i++){
    const a=heads[i],b=heads[j]
    minSpacing=Math.min(minSpacing,Math.hypot((a.x-b.x)/(a.r+b.r),(a.y-b.y)/(a.v+b.v)))
  }
}
assert(minSpacing>.886)
console.log('全线地形、桥下净空、路床、引线、投影与四种取景的五台天线间距通过。最小相对距离',minSpacing)
