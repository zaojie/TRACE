// 白色表面需要接触处的暗部才能分开。以场地为单位把建筑外壳烘进一张单通道体纹理，
// 沿法线查三个距离。转动镜头与实时阴影时不用重建。活动件只读取静态环境。
import * as T from 'three'

const boxes=[
  [0,4.2,.37,20.8],
  [-2.291,7.622,-7.973,38.4],
  [-2.414,4.1,-3.761,32.24]
]
const size=160,step=size*size
const sampler=/* glsl */`
  vec3 atWorld=(modelSpot-volumePos.xyz)*volumePos.w+.5;
  vec3 faceUp=normalize(transformDirectionByInverseViewMatrix(nonPerturbedNormal,viewMatrix));
  vec3 voxel=faceUp/160.;
  vec3 lateral=normalize(cross(faceUp,abs(faceUp.y)>.91?vec3(1.,0.,0.):vec3(0.,1.,0.)))/160.;
  vec3 across=cross(lateral,faceUp);
  float lip=textureLod(shadeField,atWorld+voxel*1.82,1.09).r;
  float niche=textureLod(shadeField,atWorld+voxel*3.76,2.32).r;
  vec3 seat=atWorld+voxel*2.8;
  float bed=textureLod(shadeField,seat+lateral*3.17,2.21).r+
            textureLod(shadeField,seat-lateral*3.17,2.21).r+
            textureLod(shadeField,seat+across*3.17,2.21).r+
            textureLod(shadeField,seat-across*3.17,2.21).r;
  vec3 insetEdge=abs(atWorld-.5);
  float w=1.-smoothstep(.374,.478,max(insetEdge.x,max(insetEdge.y,insetEdge.z)));
  float contactTint=w*min(.749,max(0.,lip-.026)*.658+max(0.,niche-.022)*1.138+max(0.,bed-.253)*.393);
  reflectedLight.indirectDiffuse*=vec3(1.)-vec3(1.071,1.,.925)*contactTint;
  reflectedLight.indirectSpecular*=1.-contactTint*.819;
  reflectedLight.directDiffuse*=1.-contactTint*.448;
  reflectedLight.directSpecular*=1.-contactTint*.193;
`

function raster(root,exclude,base){
  const texels=new Uint8Array(size*step)
  const origin=new T.Matrix4().makeScale(size*base.w,size*base.w,size*base.w)
  origin.setPosition(size*(.5-base.x*base.w),size*(.5-base.y*base.w),size*(.5-base.z*base.w))
  const toGrid=new T.Matrix4()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  function bake(node){
    if(!node.isMesh||!node.material?.isMeshStandardMaterial||node.material.transparent||node.isReflector)return
    const pos=node.geometry.attributes.position,index=node.geometry.index?.array
    toGrid.multiplyMatrices(origin,node.matrixWorld)
    const m=index?.length??pos.count
    for(let i=0;i<m;i+=3){
      a.fromBufferAttribute(pos,index?index[i]:i).applyMatrix4(toGrid)
      b.fromBufferAttribute(pos,index?index[i+1]:i+1).applyMatrix4(toGrid)
      c.fromBufferAttribute(pos,index?index[i+2]:i+2).applyMatrix4(toGrid)
      if(Math.max(a.x,b.x,c.x)<0||Math.min(a.x,b.x,c.x)>=size||
         Math.max(a.y,b.y,c.y)<0||Math.min(a.y,b.y,c.y)>=size||
         Math.max(a.z,b.z,c.z)<0||Math.min(a.z,b.z,c.z)>=size)continue
      b.sub(a);c.sub(a)
      const count=Math.ceil(1.71*b.length())||1
      const rows=1.71*c.length()
      for(let k=0;k<=count;k++){
        const u=k/count,x=a.x+b.x*u,y=a.y+b.y*u,z=a.z+b.z*u
        const n=Math.ceil((1-u)*rows)||1
        const dy=(1-u)/n
        for(let j=0;j<=n;j++){
          const t=j*dy
          const p=Math.floor(x+t*c.x),q=Math.floor(y+t*c.y),r=Math.floor(z+t*c.z)
          if(p>=0&&p<size&&q>=0&&q<size&&r>=0&&r<size)texels[p+q*size+r*step]=255
        }
      }
    }
  }
  const visit=node=>{
    if(exclude.has(node))return
    if(node.isMesh)bake(node)
    node.children.forEach(visit)
  }
  root.updateMatrixWorld(true)
  visit(root)
  const texture=new T.Data3DTexture(texels,size,size,size)
  texture.format=T.RedFormat
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function ambient(root,id,parts){
  const [x,y,z,span]=boxes[id]
  const base=new T.Vector4(x,y,z,1/span)
  const exclude=new Set(id===0?
    [parts.roof.ring,parts.high,parts.west,parts.coach.group,parts.elevator]:
    id===1?[parts.train.group,...parts.floats.map(f=>f.unit),...parts.town.pods.map(p=>p.rig)]:
      parts.units.map(u=>u.pan))
  const sky=raster(root,exclude,base)
  const used=new Set()
  root.traverse(object=>{
    const m=object.material
    if(!m?.isMeshStandardMaterial||used.has(m))return
    const prior=m.onBeforeCompile,key=m.customProgramCacheKey()
    used.add(m)
    m.customProgramCacheKey=()=>key+'-occluded'
    m.onBeforeCompile=(shader,renderer)=>{
      prior.call(m,shader,renderer)
      shader.uniforms.shadeField={value:sky}
      shader.uniforms.volumePos={value:base}
      const v='varying vec3 modelSpot;\n'
      shader.vertexShader=v+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nmodelSpot=(modelMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader=v+'uniform highp sampler3D shadeField;uniform vec4 volumePos;\n'+shader.fragmentShader
        .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+sampler)
    }
  })
  return sky
}
