import {Box3,Matrix4,Triangle,Vector3} from 'three'

// 图签的 tip 是装配坐标的意图点，并不保证恰好落在实体上。
// 在零行程下贴到最近的三角面一次，之后只需用零件矩阵投影。
// 批量网格、非均匀缩放的球面、会绕转轴运动的轮组都沿用同一套计算。
export function contact(part,tip){
  const seed=new Vector3(...tip),hit=new Vector3(),point=new Vector3()
  const triangle=new Triangle(),bounds=new Box3(),inverse=new Matrix4()
  let owner=null,minimum=Infinity
  for(const mesh of part.children){
    if(!mesh.isMesh||mesh.material.userData.flat)continue
    const {geometry}=mesh,index=geometry.index?.array,positions=geometry.attributes.position
    mesh.updateMatrix()
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    bounds.copy(geometry.boundingBox).applyMatrix4(mesh.matrix)
    if(bounds.distanceToPoint(seed)**2>=minimum)continue
    const n=index?.length??positions.count
    for(let i=0;i<n;i+=3){
      triangle.a.fromBufferAttribute(positions,index?index[i]:i).applyMatrix4(mesh.matrix)
      triangle.b.fromBufferAttribute(positions,index?index[i+1]:i+1).applyMatrix4(mesh.matrix)
      triangle.c.fromBufferAttribute(positions,index?index[i+2]:i+2).applyMatrix4(mesh.matrix)
      triangle.closestPointToPoint(seed,hit)
      const d=hit.distanceToSquared(seed)
      if(d<minimum){
        owner=mesh;minimum=d;point.copy(hit)
        if(d<1e-12)break
      }
    }
  }
  if(!owner)throw Error('图签缺少可附着的实体')
  point.applyMatrix4(inverse.copy(owner.matrix).invert())
  return {mesh:owner,point}
}
