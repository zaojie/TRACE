// 地形采样不依赖渲染器。在网页里可提前测量，静态制版和无工作线程的浏览器
// 直接执行同一个函数。预备数据只有三个测窗的高度，不传递页面或作者信息。
import {heights} from './hinterland.js'
import {snow} from './landmarks.js'

const frames=[
  [-.875,13.75,229,.56,9.24,193],
  [-15.663,31.91,311,-12.4,22.83,212],
  [-2.56,25.877,254,-6.4,22.768,213]
]
function scale(mid,r,n,vertical){
  const line=Array.from({length:n+1},(_,k)=>mid+r*(k*2/n-1))
  for(const s of [-1,1]){
    let d=2*r/n,x=mid+s*r
    const end=vertical&&s>0?55:198
    while(s*x<end){
      d=Math.min(1.43+.006*Math.abs(x),d*1.143)
      x+=d*s
      if(s<0)line.unshift(x);else line.push(x)
    }
  }
  return line
}

function coordinates(id){
  const [x,w,n,z,d,m]=frames[id]
  const east=scale(x,w,n,false)
  if(!id){
    const west=snow.west
    const a=east.findIndex(u=>u>west-3.16),b=east.findIndex(u=>u>west+3.11)
    east.splice(a,b-a,...Array.from({length:57},(_,k)=>west-3.1+k*.11))
  }
  const south=scale(z,d,m,true)
  if(!id)for(let i=0;i<south.length;i++){
    const t=south[i]-1.86
    south[i]-=.72*t*Math.exp(-t*t/2.04)
  }
  return {east,south}
}
const matrix=[0,1,2].map(coordinates)
export const gridAt=id=>matrix[id]
const cache=new Map()
export function storeSamples(id,field){
  if(cache.has(id)||!Number.isInteger(id)||id<0||id>2||!(field instanceof Float32Array))return
  const {east,south}=matrix[id]
  if(field.length===east.length*south.length)cache.set(id,field)
}
export function measure(id){
  if(cache.has(id))return cache.get(id)
  const height=heights(id),{east,south}=matrix[id]
  const field=new Float32Array(east.length*south.length)
  for(let j=0,k=0;j<south.length;j++)for(let i=0;i<east.length;i++)field[k++]=height(east[i],south[j])
  storeSamples(id,field)
  return field
}
