import * as T from 'three'
import {shift} from '../solids.js'
import {drum,ring,mesh,m,TAU,HALF,PI} from '../solids.js'
import {leaves,arc,blade,at,opening} from '../aperture.js'

// 与印版、换页共用直刃光圈。内沿共线，外缘贴合圆框。
// 搭接角由金属高度差表现。动画复用已有顶点，只改变叶片在固定支点上的摆角。
function aperture(part,x,y,z,r){
  const outer=1.09*r,indices=[],slices=12
  // 每边越过接缝千分之二的扇区，使用高度差真实搭接。刃边仍沿原来的直线。
  const along=j=>-.002+Math.min(j/slices,1)*1.004
  // 上片的外露刃口向下折至下片背面。给端面独立的法线，转动镜头时侧光落在刃线上。
  const rows=slices+3
  const iris=new T.BufferGeometry()
  const points=new T.BufferAttribute(new Float32Array(leaves*rows*6),3)
  points.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<leaves;i++)for(let j=0;j<rows;j++){
    const start=2*(i*rows+j)
    if(j!==slices&&j<rows-1)indices.push(start,start+2,start+1,start+1,start+2,start+3)
  }
  iris.setAttribute('position',points)
  const grind=new T.BufferAttribute(new Float32Array(leaves*rows*4),2)
  grind.setUsage(T.DynamicDrawUsage)
  iris.setAttribute('uv',grind)
  iris.setIndex(indices)
  let last
  function adjust(value){
    if(value===last)return
    last=value
    const radius=opening(value)
    for(let i=0,n=0;i<leaves;i++){
      const a=blade(radius,i),b=blade(radius,i+1)
      // 把纹理原点钉在叶片上。磨纹与刃边平行，开合时随叶片转动。
      const dx=Math.cos(a.angle),dy=Math.sin(a.angle)
      const stamp=(X,Y,h)=>{
        const u=X-a.pivot[0],v=Y-a.pivot[1]
        grind.setXY(n,outer*(u*dx+v*dy),outer*(v*dx-u*dy))
        points.setXYZ(n++,outer*X,-outer*Y,h)
      }
      for(let j=0;j<rows;j++){
        const u=along(j)
        const X=(1-u)*a.tip[0]+u*b.tip[0],Y=(1-u)*a.tip[1]+u*b.tip[1]
        const [R,S]=at(a.outer+arc*u,1)
        const high=j===rows-1?-.0014:.0116*u+.0037*Math.sin(PI*u)
        stamp(X,Y,high);stamp(R,S,high)
      }
    }
    grind.needsUpdate=true;points.needsUpdate=true
    iris.computeVertexNormals()
    iris.computeBoundingBox();iris.computeBoundingSphere()
  }
  adjust(2.8)
  const steel=new T.MeshStandardMaterial({color:0x485765,metalness:.79,roughness:.37,side:T.DoubleSide})
  steel.name='titanium';steel.userData.iris=true
  mesh(part,iris,steel,x,y,z).name='diaphragm'
  return adjust
}

// 以球冠弧高反算曲率半径。三面不同曲率的玻璃共享灯棚环境，
// 菲涅耳反射在掠射角增强。内层与外层投影分离，倾斜镜身时高光相对移动。
function element(part,x,y,z,r,sag,tint,strength,order){
  const R=(r*r+sag*sag)/(2*sag)
  const geometry=new T.SphereGeometry(R,80,18,0,TAU,0,Math.asin(r/R))
  const coat=new T.MeshStandardMaterial({
    color:tint,metalness:.64,roughness:.075,transparent:true,depthWrite:false,
    envMapIntensity:strength,opacity:.44
  })
  coat.customProgramCacheKey=()=> 'optic-reflections'
  coat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence=clamp(dot(normal,geometryViewDir),0.,1.);
      float fresnel=pow(1.-incidence,3.);
      vec3 film=mix(vec3(.012,.084,.069),vec3(.088,.036,.17),.5+.5*cos(incidence*33.2));
      vec3 glint=reflectedLight.indirectSpecular*.68+reflectedLight.directSpecular*.42;
      float reflectance=dot(glint,vec3(.231,.651,.118));
      outgoingLight=glint+film*(.38+.87*fresnel);
      diffuseColor.a=clamp(.13+reflectance*1.34+.39*fresnel,.14,.82);
      #include <opaque_fragment>`)
  }
  const glass=mesh(part,geometry,coat,x,y,z+sag-R,HALF)
  glass.renderOrder=order
}

export function coating(part,x,y,z,r){
  const wall=new T.MeshStandardMaterial({color:0x0a141c,metalness:.45,roughness:.44})
  drum(part,wall,x,y,z-.245,.59,.039)
  ring(part,m.black,x,y,z-.128,.607,.497,.228,.008)
  for(let j=0;j<6;j++)ring(part,m.charcoal,x,y,z-.203+j*.031,.505,.478+j*.003,.014,.003)
  shift(part,0,0,-.247)
  ring(part,m.alum,x,y,z-.219,r*.834,r*.795,.018,.003)
  element(part,x,y,z-.219,r*.805,.06,0x5b48b9,.97,1)
  shift(part,0,0,.127)
  const adjust=aperture(part,x,y,z-.147,r)
  ring(part,m.black,x,y,z-.112,.521,.427,.025)
  ring(part,m.steel,x,y,z-.102,.456,.435,.012,.003)
  shift(part,0,0,.401)
  ring(part,m.titanium,x,y,z-.091,r*.891,r*.865,.017,.003)
  element(part,x,y,z-.091,r*.876,.078,0x396b91,1.3,2)
  shift(part,0,0,.654)
  ring(part,m.alum,x,y,z-.009,r*.984,r*.957,.021,.004)
  element(part,x,y,z-.009,r*.967,.119,0x7fcfd8,1.19,3)
  return adjust
}
