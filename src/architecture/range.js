// 远景使用同一张非等距三角网。测窗和施工面内加密，外侧缓慢放开采样步长。
// 转动镜头时只改相机。山体、等高线和碎石都留在最初那一组世界坐标。
import * as T from 'three'
import {measure,gridAt} from './samples.js'
import {heights} from './hinterland.js'
import {tunnels,harbor,snow} from './landmarks.js'
import {grove} from './grove.js'
import {settlement} from './clifftown.js'
import {outcrops} from './mineral.js'
import {stratum} from './stratum.js'

function bracket(points,x){
  let a=0,b=points.length-1
  while(b-a>1){
    const mid=(a+b)>>1
    if(x<points[mid])b=mid;else a=mid
  }
  return a
}
// 从渲染网格内插脚点，在稀疏的海岬和中景也不会把房子架到空中。
function drape(east,south,pts){
  const n=east.length
  return (x,z)=>{
    const i=bracket(east,x),j=bracket(south,z)
    const u=(x-east[i])/(east[i+1]-east[i]),v=(z-south[j])/(south[j+1]-south[j])
    const k=3*(j*n+i)+1,a=pts[k],b=pts[k+3],c=pts[k+3*n],e=pts[k+3*n+3]
    if(Math.abs(a-e)<Math.abs(b-c))
      return u>v?a+(b-a)*u+(e-b)*v:a+(e-c)*u+(c-a)*v
    return u+v<=1?a+(b-a)*u+(c-a)*v:e+(c-e)*(1-u)+(b-e)*(1-v)
  }
}
function cut(a,b,c,xyz,site){
  const x=(xyz[3*a]+xyz[3*b]+xyz[3*c])/3
  const z=(xyz[3*a+2]+xyz[3*b+2]+xyz[3*c+2])/3
  if(!site)return x<snow.west+.095&&x>snow.west-snow.tunnel&&Math.abs(z-snow.line)<.731
    &&(xyz[3*a+1]+xyz[3*b+1]+xyz[3*c+1])/3<snow.rail+1.313
  const gate=tunnels[x< -24?0:1]
  const along=gate.inside(x,z)
  if(along<-.171||along>harbor.tunnel||gate.across(x,z)>1.078)return false
  const y=(xyz[3*a+1]+xyz[3*b+1]+xyz[3*c+1])/3
  return y>harbor.deck-1.474&&y<harbor.deck+2.406
}

export function landscape(id){
  const height=heights(id)
  const {east,south}=gridAt(id)
  const field=measure(id)
  const cols=east.length,rows=south.length
  const pts=new Float32Array(cols*rows*3)
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=east[i],v=south[j]
    pts[k++]=u;pts[k++]=field[j*cols+i];pts[k++]=v
  }
  const idx=new Uint32Array((cols-1)*(rows-1)*6)
  let count=0
  const add=(a,b,c)=>{
    if(id!==2&&cut(a,b,c,pts,id))return
    idx[count++]=a;idx[count++]=b;idx[count++]=c
  }
  for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){
    const e=i+j*cols,a=e-cols-1,b=a+1,c=e-1
    // 优先选高差较小的一条对角线，固定点位不会随画幅改变。
    if(Math.abs(pts[3*a+1]-pts[3*e+1])<Math.abs(pts[3*b+1]-pts[3*c+1])){
      add(a,c,e);add(a,e,b)
    }else{add(a,c,b);add(b,c,e)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pts,3))
  geo.setIndex(new T.BufferAttribute(idx.subarray(0,count),1))
  geo.computeVertexNormals()
  const {material,move}=stratum(id)
  const earth=new T.Mesh(geo,material)
  earth.castShadow=earth.receiveShadow=true
  const group=new T.Group()
  group.add(earth)
  const at=drape(east,south,pts)
  const pieces=outcrops(id,at,material)
  group.add(pieces)
  const town=id===1?settlement(at):null
  if(town)group.add(town)
  const wood=id===1?grove(at,town.userData.anchors):null
  if(wood)group.add(wood)
  return {height,layers:[group],move,at,pieces,wood}
}
