import * as T from 'three'

// 按真实三角形面积分配采样。先将表面顶点变换到零件坐标，
// 这样分解时点云和实体始终使用同一份位移和旋转。
export function sampleSurface(root) {
  let seed=8281
  const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const batches=[]
  let total=0
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),edge=new T.Vector3(),norm=new T.Vector3()
  for(const part of root.children){
    // 同一行程的网格共用一批采样。先还原装配零位，之后点和实体用相同的行程。
    const layers=new Map()
    for(const mesh of part.children){
      if(!mesh.isMesh||mesh.material.userData.flat&&mesh.material.alphaTest)continue
      const travel=mesh.userData.travel,key=travel?.toArray().join(',')||''
      if(!layers.has(key))layers.set(key,{part,travel,area:0,spans:[]})
      const layer=layers.get(key)
      let area=layer.area
      const geometry=mesh.geometry,index=geometry.index?.array
      mesh.updateMatrix()
      const matrix=mesh.userData.zero?mesh.matrix.clone().setPosition(mesh.userData.zero):mesh.matrix
      const positions=geometry.attributes.position.clone().applyMatrix4(matrix)
      const count=(index?.length||positions.count)/3,ends=new Float32Array(count)
      const triangle=(i)=>{
        const j=i*3
        a.fromBufferAttribute(positions,index?index[j]:j)
        b.fromBufferAttribute(positions,index?index[j+1]:j+1)
        c.fromBufferAttribute(positions,index?index[j+2]:j+2)
        norm.crossVectors(edge.subVectors(b,a),c.sub(a))
      }
      const mat=mesh.material
      const weight=mat.transparent?.49:(mat.name==='yellow'?1.8:1)
      for(let i=0;i<count;i++){
        triangle(i);area+=norm.length()*.5*weight
        ends[i]=area
      }
      layer.spans.push({triangle,ends,material:mat})
      layer.area=area
    }
    for(const layer of layers.values())if(layer.area>0){batches.push(layer);total+=layer.area}
  }
  for(const {part,area,spans,travel} of batches){
    const n=Math.round(122000*area/total)
    const pos=new Float32Array(n*3),normal=new Float32Array(n*3),tint=new Float32Array(n*2)
    let s=0,i=0
    for(let k=0;k<n;k++){
      const desired=(k+rand())*area/n
      while(desired>=spans[s].ends[i]){
        if(++i===spans[s].ends.length){
          if(s+1>=spans.length){i--;break}
          s++;i=0
        }
      }
      const {triangle,material}=spans[s]
      triangle(i)
      let u=rand(),v=rand()
      if(u+v>1){u=1-u;v=1-v}
      // c 已在计算叉积时转换成边向量。a 是三角形的第一个顶点。
      a.addScaledVector(edge,u).addScaledVector(c,v).toArray(pos,k*3)
      norm.normalize().toArray(normal,k*3)
      const bright=['yellow','light','accent','brass'].includes(material.name)
      tint[2*k]=bright?1:0
      tint[2*k+1]=.38+.58*rand()+.17*Math.sqrt(material.color.r)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    identify(geo,root.children.indexOf(part))
    geo.setAttribute('normal',new T.BufferAttribute(normal,3))
    geo.setAttribute('tint',new T.BufferAttribute(tint,2))
    const particles=new T.Points(geo,root.userData.particleShader)
    particles.renderOrder=3
    if(travel){particles.userData.travel=travel;particles.userData.zero=new T.Vector3()}
    part.add(particles)
  }
  root.userData.sampled=true
}

// 用一个一字节的附加通道索引展品的装配组。不同组共用材质和着色器，
// 同形状在不同组中复用时也只共享顶点属性，不互相改写编号。
function identify(geo,id){
  const ids=new Uint8Array(geo.attributes.position.count).fill(id)
  geo.setAttribute('assemblyId',new T.BufferAttribute(ids,1))
}
export function prepareMaterials(model,threshold,shades){
  model.children.forEach((part,id)=>{
    for(const mesh of part.children){
      if(!mesh.isMesh)continue
      const source=mesh.geometry
      if(source.attributes.assemblyId&&source.attributes.assemblyId.getX(0)!==id){
        const copy=new T.BufferGeometry()
        for(const [key,attr] of Object.entries(source.attributes))copy.setAttribute(key,attr)
        copy.setIndex(source.index)
        mesh.geometry=copy
      }
      if(!mesh.geometry.attributes.assemblyId||mesh.geometry.attributes.assemblyId.getX(0)!==id)identify(mesh.geometry,id)
      scanMaterial(mesh.material,threshold,shades)
    }
  })
}

const assembly='attribute float assemblyId; uniform float fades[8];'
function scanMaterial(mat,threshold,shades){
  if(mat.userData.scan)return
  mat.userData.scan=true
  const previous=mat.onBeforeCompile,program=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>program+'/scan'
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    shader.uniforms.threshold=threshold
    shader.uniforms.fades=shades
    shader.vertexShader=assembly+' varying float scanHeight; varying float vapor; varying float rim;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nscanHeight=(modelMatrix*vec4(transformed,1.0)).y;vapor=fades[int(assemblyId)]; rim=pow(1.-min(1.,abs(normalize(normalMatrix*normal).z)),4.);')
    shader.fragmentShader='uniform float threshold; varying float scanHeight; varying float vapor; varying float rim;\n'+shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vapor>.001 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<vapor)discard;')
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\nif(scanHeight>threshold+.026){float v=dot(gl_FragColor.rgb,vec3(.22,.71,.07));gl_FragColor.rgb=vec3(.049,.077,.103)+vec3(.178,.206,.236)*v+vec3(.064,.116,.156)*rim;}')
      .replace('#include <tonemapping_fragment>','if(abs(scanHeight-threshold)<0.027)gl_FragColor=vec4(1.6,1.2,0.02,1.);\n#include <tonemapping_fragment>')
  }
}
export function particleShader(threshold,dotSize,shades,burst){
  return new T.ShaderMaterial({
    uniforms:{threshold,dotSize,fades:shades,burst},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:assembly+`
      uniform float threshold,dotSize,burst;
      attribute vec2 tint;
      varying vec4 shade;
      varying float split;
      void main(){
        float fade=fades[int(assemblyId)];
        vec3 world=(modelMatrix*vec4(position,1.)).xyz;
        vec3 N=normalize(normalMatrix*normal);
        float delta=world.y-threshold;
        float glow=smoothstep(0.,.10,abs(delta));
        float wake=burst*exp(-abs(delta)*4.);
        float view=clamp(.28+.49*N.z+.26*N.y,.08,1.);
        float edge=pow(1.-min(abs(N.z),1.),4.);
        float brightness=(view+.54*edge)*(.24+tint.y*1.12);
        vec3 col=mix(vec3(.73,.901,1.),vec3(1.39,1.025,.02),tint.x);
        col=mix(vec3(1.42,1.31,.09),col,glow);
        float scatter=sin(dot(position,vec3(28.91,98.162,43.238))*27.);
        world+=N*wake*(.24+.22*scatter);
        world.x+=wake*scatter*.176;
        split=scatter*wake;
        col=mix(col,scatter<0.?vec3(.09,.99,1.):vec3(1.,.17,.05),abs(split)*.84);
        shade=vec4(mix(col,vec3(.38,.58,.79),fade),brightness*mix(1.18,.173,fade));
        gl_PointSize=max(1.1,dotSize*(.58+tint.y*.68+edge*.29+wake*.95))*(1.-fade*.24);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        gl_Position.z-=.0012;
        if(delta<0.)shade.a*=fade;
      }`,
    fragmentShader:`
      varying vec4 shade;
      varying float split;
      void main(){
        vec2 d=gl_PointCoord-vec2(.5);
        d.y*=1.+abs(split)*.98;
        float falloff=1.-smoothstep(.24,.50,length(d));
        gl_FragColor=vec4(shade.rgb,shade.a*falloff);
      }`
  })
}
