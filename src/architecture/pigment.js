import * as T from 'three'

// 色板决定白模表面的反射类型。相同色彩的檐口、钢梁和窗格合成一次绘制。
// 粒径跟着模型的本地坐标走，放大的阴影面会比缩小时显得略粗。
const distribute=`
    vec3 grainPos=sampleCoord*133.;
    vec3 g=fract(floor(grainPos)*.1031);
    g+=dot(g,g.yxz+33.33);
    float fleck=fract((g.x+g.y)*g.z)-.5;
    float sizeOnFilm=max(length(dFdx(grainPos)),length(dFdy(grainPos)));
    fleck*=min(1.,3.61/max(.01,sizeOnFilm));
    float level=dot(diffuseColor.rgb,vec3(.279,.6,.121));
    float trim=1.-smoothstep(.045,.156,level);
    float frame=smoothstep(.07,.37,level)*(1.-smoothstep(.4,.65,level));
    float paint=smoothstep(.16,.48,min(diffuseColor.g,diffuseColor.r)-diffuseColor.b);
    float windowPane=smoothstep(.009,.034,diffuseColor.b-diffuseColor.r)*trim;
    float soil=LOCAL_PAPER;
    float gloss=(1.-soil)*smoothstep(.004,.01,level)*clamp(trim*.73+frame*.56+paint*.36+windowPane*.22,0.,1.);
    diffuseColor.rgb*=1.+fleck*mix(.072,.123,soil);
    metalnessFactor=.013+(1.-soil)*(.29*frame+.18*trim);
    roughnessFactor=clamp(.785-gloss*.56+fleck*.12,.21,.91);
`

const reflection=`
    vec3 localNormal=transformDirectionByInverseViewMatrix(normal,viewMatrix);
    vec3 worldRay=transformDirectionByInverseViewMatrix(-geometryViewDir,viewMatrix);
    vec3 horizon=reflect(worldRay,localNormal);
    // 斜窗上端映亮天空，近水平面保留地平线的深蓝色。
    float skyline=smoothstep(-.15,.09,horizon.y+.054*sin(horizon.x*16.2)+.032*cos(horizon.z*34.));
    float sheen=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
    vec3 skyTint=mix(vec3(.053,.072,.088),vec3(.51,.677,.852),skyline);
    skyTint+=vec3(.45,.49,.516)*exp(-16.*abs(horizon.y-.148));
    float reflectionStrength=(.056+.37*sheen)*gloss+windowPane*.095*(1.-soil);
    reflectedLight.indirectSpecular+=reflectionStrength*skyTint;
`

export function pigment(ground=false){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7})
  material.customProgramCacheKey=()=>ground?'surface-topography':'surface-architecture'
  material.onBeforeCompile=s=>{
    const varying='varying vec3 sampleCoord;\n'
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsampleCoord=position;')
    s.fragmentShader=varying+s.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+distribute.replace('LOCAL_PAPER',ground?'1.':'0.'))
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+reflection)
  }
  return material
}

// 洞内的列车随进入的距离逐步熄光，逐片元计算，不让整节车厢一起跳暗。
// 暗处包含细描线和玻璃反光。列车彻底被遮住后才回到另一端。
export function tunnelLight(train,holes){
  const planes=holes.map(({x,z,dx,dz})=>new T.Vector4(x,z,dx,dz))
  while(planes.length<2)planes.push(planes[0])
  const patched=new Set()
  train.traverse(({material:m})=>{
    if(!m||patched.has(m))return
    patched.add(m)
    const base=m.onBeforeCompile
    m.customProgramCacheKey=()=>(m.isMeshStandardMaterial?'rail-body-':'rail-outline-')+planes.length
    m.onBeforeCompile=(shader,renderer)=>{
      base.call(m,shader,renderer)
      const varying='varying vec2 railWestEast;\n'
      shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nrailWestEast=(modelMatrix*vec4(position,1.)).xz;')
      shader.uniforms.portalPlane={value:planes}
      shader.fragmentShader=varying+'uniform vec4 portalPlane['+planes.length+'];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float along=-1.;
        for(int j=0;j<${planes.length};j++){
          vec2 t=railWestEast-portalPlane[j].xy,axis=portalPlane[j].zw;
          float offset=abs(dot(t,vec2(axis.y,-axis.x)));
          float u=dot(t,axis);
          if(offset<1.361&&u<9.11)along=max(along,u);
        }
        outgoingLight*=mix(1.,.00071,smoothstep(-.32,1.418,along));
        #include <opaque_fragment>
        `)
    }
  })
}
