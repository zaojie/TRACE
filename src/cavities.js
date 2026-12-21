import * as T from 'three'

// 装配状态的局部遮蔽。按三角面扫过的网格标出薄壳，透明罩、印字和运动件不进入体积。
// 纹理固定在物体坐标里。转动时不会像屏幕空间阴影一样从边缘淡出。
const size=128,span=5.84
const voxels=size/span
const stride=size*size
export function bakeShell(root){
  const grid=new Uint8Array(size*size*size)
  const matrix=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const local=new T.Matrix4().makeScale(voxels,voxels,voxels).setPosition(size/2,size/2,size/2)
  function triangle(){
    b.sub(a);c.sub(a)
    const nu=1+Math.trunc(b.length()*1.45)
    for(let i=0;i<=nu;i++){
      const u=i/nu
      const x=a.x+u*b.x,y=a.y+u*b.y,z=a.z+u*b.z
      const nv=1+Math.trunc(c.length()*(1-u)*1.45),step=(1-u)/nv
      for(let j=0;j<=nv;j++){
        const t=j*step
        const ix=Math.floor(x+t*c.x),iy=Math.floor(y+t*c.y),iz=Math.floor(z+t*c.z)
        if(ix>=0&&ix<size&&iy>=0&&iy<size&&iz>=0&&iz<size)grid[iz*stride+iy*size+ix]=255
      }
    }
  }
  function sample(node,parent){
    if(node.userData.moving)return
    node.updateMatrix()
    if(!node.isMesh){
      const transform=parent.clone().multiply(node.matrix)
      for(const child of node.children)sample(child,transform)
      return
    }
    if(node.material.transparent||node.material.userData.flat)return
    const geo=node.geometry,p=geo.getAttribute('position'),idx=geo.index?.array
    matrix.multiplyMatrices(parent,node.matrix)
    const n=idx?.length??p.count
    for(let i=0;i<n;i+=3){
      a.fromBufferAttribute(p,idx?idx[i]:i).applyMatrix4(matrix)
      b.fromBufferAttribute(p,idx?idx[i+1]:i+1).applyMatrix4(matrix)
      c.fromBufferAttribute(p,idx?idx[i+2]:i+2).applyMatrix4(matrix)
      triangle()
    }
  }
  for(const part of root.children)sample(part,local)
  const tex=new T.Data3DTexture(grid,size,size,size)
  tex.format=T.RedFormat
  tex.type=T.UnsignedByteType
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

// 在法线方向的两个尺度查询邻近零件的覆盖率。退开分解时逐渐让位给实时投影。
export const cavitySample=`
  vec3 samplePoint = (gearLocal * vec4(gearPoint,1.)).xyz/${span.toFixed(2)}+.5;
  vec3 shellN=normalize(mat3(gearLocal)*transformDirectionByInverseViewMatrix(nonPerturbedNormal,viewMatrix));
  float detail = textureLod(casing,samplePoint+shellN*${(1.85/size).toFixed(6)},1.3).r;
  float seat = textureLod(casing,samplePoint+shellN*${(3.9/size).toFixed(6)},2.61).r;
  float contact = min(.76,max(detail-.066,0.)*.76+max(seat-.054,0.)*1.25)*whole;
  reflectedLight.indirectDiffuse *= 1.-contact;
  reflectedLight.indirectSpecular *= 1.-contact*.92;
  reflectedLight.directDiffuse *= 1.-contact*.51;
  reflectedLight.directSpecular *= 1.-contact*.27;
`
