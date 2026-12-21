import {Vector3,Box3,Ray} from 'three'

// 对静止部分只建一次包围盒树。对运动件的每条棱测试是否穿入固定面的内部。
// 这是抽样的装配审查，不能用来判定共面接触、全包裹或两个采样时刻之间的间隙。
function triangles(model,zone){
  const output=[]
  model.updateWorldMatrix(true,true)
  model.traverse(mesh=>{
    if(!mesh.isMesh)return
    const {attributes:{position},index}=mesh.geometry
    for(let i=0;i<(index?.count??position.count);i+=3){
      const p=[i,i+1,i+2].map(j=>new Vector3().fromBufferAttribute(position,index?.getX(j)??j).applyMatrix4(mesh.matrixWorld))
      const box=new Box3().setFromPoints(p)
      if(!zone||zone(box))output.push({p,box,c:box.getCenter(new Vector3())})
    }
  })
  return output
}

function tree(faces){
  const box=new Box3()
  for(const face of faces)box.union(face.box)
  if(faces.length<=12)return {box,faces}
  const {x,y,z}=box.getSize(new Vector3())
  const axis=x>y?(x>z?'x':'z'):(y>z?'y':'z')
  faces.sort((a,b)=>a.c[axis]-b.c[axis])
  const mid=faces.length>>1
  return {box,left:tree(faces.slice(0,mid)),right:tree(faces.slice(mid))}
}

const probe=new Ray(),spot=new Vector3(),dir=new Vector3()
function pierces(fixed,moving,contact){
  for(let i=0;i<3;i++){
    const a=moving[i],b=moving[(i+1)%3]
    const length=dir.subVectors(b,a).length()
    if(length<1e-6)continue
    probe.set(a,dir.normalize())
    const intercept=probe.intersectTriangle(...fixed,false,spot)
    if(!intercept)continue
    const dist=a.distanceTo(spot)
    if(dist>1e-6&&dist<length-1e-6&&!contact(spot))return spot.clone()
  }
}

function collision(target,face,contact){
  if(!target.box.intersectsBox(face.box))return
  if(!target.faces)return collision(target.left,face,contact)||collision(target.right,face,contact)
  for(const other of target.faces){
    if(!other.box.intersectsBox(face.box))continue
    const p=pierces(other.p,face.p,contact)||pierces(face.p,other.p,contact)
    if(p)return p
  }
}

export function clearance(model,zone){
  const index=tree(triangles(model,zone))
  if(index.box.isEmpty())throw Error('检查范围内没有三角面')
  return (part,contact=()=>false)=>{
    const faces=triangles(part)
    if(!faces.length)throw Error('运动件没有三角面')
    for(const face of faces){
      const point=collision(index,face,contact)
      if(point)return point.toArray().map(v=>+v.toFixed(5))
    }
  }
}
