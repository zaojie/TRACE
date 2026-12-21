import * as T from 'three'
import {V,mesh,drum,ring,box,HALF,TAU,cos,sin,m} from '../solids.js'

const unit=V(0,1,0)
// 两点之间的真实圆杆。长度和旋转均由两个装配座推得。
export function strut(part,mat,start,end,r=.021,sides=9,top=r){
  const p=V(...start),q=V(...end),dir=q.clone().sub(p)
  const center=p.add(q).multiplyScalar(.5)
  const rod=drum(part,mat,center.x,center.y,center.z,top,dir.length(),0,sides,r)
  rod.quaternion.setFromUnitVectors(unit,dir.normalize())
  return rod
}
export function pivot(part,x,y,z){
  const center=V(x,y,z),offset=V()
  // 总装的散开量由展台提供，角度只改变铰点两侧的局部姿态。
  return (rx,ry,rz,order='YXZ')=>{
    part.rotation.set(rx,ry,rz,order)
    offset.copy(center).applyQuaternion(part.quaternion)
    part.position.add(center).sub(offset)
  }
}
export function relocate(part,start,x,y,z,rx=0,ry=0,rz=0){
  const r=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const pose=new T.Matrix4().makeRotationFromQuaternion(r).setPosition(x,y,z)
  for(let i=start;i<part.children.length;i++){
    const el=part.children[i]
    el.applyMatrix4(pose)
    if(el.userData.travel)el.userData.travel=el.userData.travel.clone().applyQuaternion(r)
  }
}
export function skin(part,mat,cols,rows,sample){
  const v=[],idx=[],u=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=v.length/3,a=i/cols,b=j/rows
    v.push(...sample(a,b,i,j));u.push(a,b)
    if(i<cols&&j<rows)idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(u,2))
  geo.computeVertexNormals()
  return mesh(part,geo,mat,0,0,0)
}
export function studs(part,x,h,z,r,n,s=.025,mat=m.steel){
  for(let j=0;j<n;j++){
    const a=TAU*j/n
    drum(part,mat,x+r*sin(a),h,z+r*cos(a),s,s*.72,0,6)
    drum(part,m.black,x+r*sin(a),h+s*.37,z+r*cos(a),s*.42,s*.067,0,6)
  }
}
export function spindle(part,x,y,z,r,h,k=m.titanium){
  drum(part,k,x,y,z,r,h,0,32)
  for(const sign of [-1,1])ring(part,m.alum,x,y+sign*h*.421,z,r*1.28,r*.989,r*.25,.005,0,32)
}
