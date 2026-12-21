import * as T from 'three'
import {bakeShell,cavitySample} from './cavities.js'

import {sizes,unpackTent} from './tent-data.js'

// 六个方向的每一级都来自同一间九面灯棚。全分辨率保留窄高光，最小一级表示漫反射。
// Three.js 的压缩立方体容器允许用原始 RGBA 指定每一面的完整 mip 链。
function lightTent(scene,sky){
  const rgba=unpackTent(sky)
  let cursor=0
  const images=Array.from({length:6},()=>{
    const mipmaps=sizes.map(n=>{
      const data=rgba.subarray(cursor,cursor+4*n*n)
      cursor+=data.length
      return {width:n,height:n,data}
    })
    return {width:sizes[0],height:sizes[0],mipmaps}
  })
  const texture=new T.CompressedCubeTexture(images,T.RGBAFormat,T.HalfFloatType)
  texture.colorSpace=T.LinearSRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.isPMREMTexture=true
  texture.needsUpdate=true
  scene.environment=texture
  scene.environmentIntensity=.72
}

// 单张可平铺的工艺纹理。RG 为细砂起伏，B 为拉丝，A 为不规则的握把颗粒。
// 用 mip 收掉远处纸面以下的细节，近看时才看得见压纹。
function grain(){
  const n=512,data=new Uint8Array(n*n*4)
  let seed=9081
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216
  const fine=()=>Math.round(255*(rand()+rand())*.5)
  const patch=32,w=n/patch
  const center=Array.from({length:patch*patch},()=>[.2+rand()*.6,.2+rand()*.6,rand()])
  const cell=(u,v)=>center[(u+patch)%patch+(v+patch)%patch*patch]
  for(let j=0,k=0;j<n;j++){
    const ridge=fine()
    for(let i=0;i<n;i++){
      const a=i/w,b=j/w
      let first=3,second=3,c=0
      for(let v=Math.floor(b)-1;v<=Math.floor(b)+1;v++)for(let u=Math.floor(a)-1;u<=Math.floor(a)+1;u++){
        const [x,y,r]=cell(u,v),d=(u+x-a)**2+(v+y-b)**2
        if(d<first){second=first;first=d;c=r}
        else if(d<second)second=d
      }
      const pebble=Math.min(1,(second-first)*5.95)
      data[k++]=fine();data[k++]=fine()
      data[k++]=Math.round(.68*ridge+.32*fine())
      data[k++]=Math.round(209*pebble*(.78+.22*c)*(1-first*.39)+.18*fine())
    }
  }
  const field=new T.DataTexture(data,n,n)
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
  field.generateMipmaps=true;field.anisotropy=4;field.needsUpdate=true
  return field
}

// 喷砂强度、金属拉丝、皮革压纹和实物纹距分别可调。镜片、透明罩和显示屏保持光滑。
const profile={
  polar:[.44,.08,0,1.26],ceramic:[.24,.04,0,1.1],ivory:[.39,0,0,1.1],
  steel:[.35,.61,0,.74],titanium:[.39,.62,0,.67],alum:[.37,.78,0,.81],
  chrome:[.13,.1,0,.92],brass:[.32,.3,0,1.08],
  charcoal:[.47,.34,0,1.04],dark:[.47,.1,0,1.2],black:[.32,.06,0,1],
  rubber:[.86,0,.29,1.65],grip:[.88,0,1,.66],yellow:[.31,0,0,1.2],
  vinyl:[.45,.32,0,.71],magnet:[.39,.48,0,.91],enamel:[.19,.06,0,1.09]
}

const grind=`
  vec3 axis=abs(gearNormal);
  vec2 grainUV=axis.z>max(axis.x,axis.y)?gearCoord.xy:(axis.y>axis.x?gearCoord.xz:gearCoord.zy);
  vec4 grit=texture2D(wearMap,grainUV*finish.w);
  float satin=grit.b-.5;
  float stamp=grit.a-.48;
  float fleck=grit.r-.5;
  vec2 shift=vec2(grit.rg-.5)*finish.x*.192;
  shift.y+=satin*finish.y*.139;
  vec2 relief=vec2(dFdx(stamp),dFdy(stamp));
  normal=normalize(normal+vec3(shift-relief*finish.z*.32,0.));
  diffuseColor.rgb*=1.+finish.x*.42*fleck+finish.y*.49*satin+finish.z*.52*stamp;
  roughnessFactor=clamp(roughnessFactor+finish.x*.22*fleck+finish.y*.37*satin+finish.z*.19*stamp,.052,.98);
`

function finishMaterial(mat,uniforms){
  if(!mat.isMeshStandardMaterial)return
  const mill=profile[mat.name],first=mat.onBeforeCompile
  const key=mat.customProgramCacheKey()+(mat.userData.iris?'/iris':'')
  const position=mat.userData.iris?'gearCoord=vec3(uv,0.);gearNormal=vec3(0.,0.,1.);':'gearCoord=position;gearNormal=normal;'
  mat.customProgramCacheKey=()=>key+(mill?'/knurl':'/smooth')
  mat.onBeforeCompile=function(shader,renderer){
    first.call(this,shader,renderer)
    Object.assign(shader.uniforms,uniforms)
    if(mill)shader.uniforms.finish={value:new T.Vector4(...mill)}
    const surface='varying vec3 gearPoint;'+(mill?' varying vec3 gearCoord; varying vec3 gearNormal;':'')+'\n'
    shader.vertexShader=surface+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gearPoint=(modelMatrix*vec4(transformed,1.)).xyz;'+(mill?position:''))
    shader.fragmentShader=surface+'uniform highp sampler3D casing;uniform mat4 gearLocal;uniform float whole;\n'+
      (mill?'uniform sampler2D wearMap;uniform vec4 finish;\n':'')+shader.fragmentShader
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(mill?grind:''))
        .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+cavitySample)
  }
}

export function worklight(renderer,scene,sky,small=false){
  lightTent(scene,sky)
  function light(color,strength,x,y,z){
    const source=new T.DirectionalLight(color,strength)
    source.position.set(x,y,z);scene.add(source)
    return source
  }
  const key=light(0xfff7e9,small?1.86:1.93,-4.1,6.8,5.1)
  light(0xd9e9ff,.863,4,1.92,2.71)
  light(0xc9dfff,2.26,1.61,3.86,-4.5)
  light(0xffefcd,.43,-3.4,-2,-1.37)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  key.castShadow=true
  const n=small?1024:1536
  key.shadow.mapSize.set(n,n)
  key.shadow.bias=-.00019;key.shadow.normalBias=.007;key.shadow.radius=2.6
  const side=small?2.96:3.92
  Object.assign(key.shadow.camera,{left:-side,right:side,top:side,bottom:-side,near:3,far:16})
  key.shadow.camera.updateProjectionMatrix()
  const palette=new Map(),uniforms={
    wearMap:{value:grain()},gearLocal:{value:new T.Matrix4()},whole:{value:1},casing:{value:null}
  }
  function install(model){
    model.userData.shell=bakeShell(model)
    model.traverse(node=>{
      if(!node.isMesh)return
      const source=node.material
      // 主线程降级时展台与记录仪可能共用引擎。每个场景各用一份材质和遮蔽纹理。
      if(!palette.has(source)){
        const mat=source.clone()
        mat.onBeforeCompile=source.onBeforeCompile
        mat.customProgramCacheKey=source.customProgramCacheKey
        finishMaterial(mat,uniforms)
        palette.set(source,mat)
      }
      node.material=palette.get(source)
      node.receiveShadow=!source.userData.flat&&!source.transparent
      node.castShadow=node.receiveShadow
    })
  }
  function expose(model,whole=1){
    model.updateWorldMatrix(true,false)
    uniforms.gearLocal.value.copy(model.matrixWorld).invert()
    uniforms.whole.value=whole
    uniforms.casing.value=model.userData.shell
  }
  // 后台画布的第一次曝光可以和页面入场重叠。没有扩展时沿用首帧同步编译，
  // 主线程也保留同步路径，便于固帧出图。预编译失败仍然尝试普通渲染。
  let started=false,pending=false
  function develop(camera,again){
    if(!started){
      started=true
      if(typeof document==='undefined'&&renderer.extensions.has('KHR_parallel_shader_compile')){
        pending=true
        const finish=()=>{pending=false;again()}
        try{renderer.compileAsync(scene,camera).then(finish,finish)}
        catch{pending=false}
      }
    }
    return pending
  }
  return {install,expose,develop}
}
