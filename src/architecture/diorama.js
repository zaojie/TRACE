import * as T from 'three'
import {Spring,limit} from '../kinetics.js'
import {air,aerialUniforms,sunPath,sight} from './air.js'
import {contourSite} from './strata.js'
import {observatory} from './station.js'
import {coast} from './coast.js'
import {array} from './array.js'
import {settings,sliceView,spread,still,framingOffset} from './camera.js'
import {chassis} from './plinth.js'
import {storeSamples} from './samples.js'
import {ambient} from './ambient.js'

const designs=[observatory,coast,array]

// 从深度纹理提取剖切边。相邻平面的纵深差比纸面笔触大时才分色。
// 色版偏移只落在建筑和等距线的边缘，页面标题、可读数字和按钮不进入着色器。
const screenFragment=`
uniform sampler2D plate;
uniform sampler2D depthPlate;
uniform vec4 printingArea;
uniform vec2 pixel;
uniform float registerShift,weight,trace,drift,optic,horizon;
varying vec2 page;
${air}
float metric(float d){return 136./(340.-339.6*d);}
float z(vec2 delta){
  float d=texture2D(depthPlate,page+delta*pixel).r;
  if(optic<=0.)return d;
  float range=metric(d)-optic;
  return clamp(.36+.01*range/(1.+.012*max(range,0.)),0.,1.);
}
float contact(float d,float other){
  float h=100.*(d-other);
  return smoothstep(.027,.22,h)*(1.-smoothstep(.24,1.2,h));
}
void main(){
  vec4 film=texture2D(plate,page);
  float center=z(vec2(0.));
  vec2 u=vec2(.94,.34),v=vec2(-.34,.94);
  float reach=mix(.84,1.3,smoothstep(.36,.86,page.y))*registerShift;
  float slip=smoothstep(.84,2.78,registerShift/weight);
  float right=z(u*reach),left=z(-u*(reach+.06+slip*.28));
  float warm=smoothstep(.005,.034,center-left);
  float cold=smoothstep(.005,.034,center-right);
  warm=warm*.48+.26*(smoothstep(.004,.022,center-z(-u*reach-v*.56))+smoothstep(.004,.022,center-z(-u*reach+v*.56)));
  cold=cold*.48+.26*(smoothstep(.004,.022,center-z(u*(reach+.17)-v*.56))+smoothstep(.004,.022,center-z(u*(reach+.17)+v*.56)));
  float ink=max(warm,cold);
  if(film.a<=.01 && ink<=.01)discard;
  vec3 rgb=film.rgb/max(.01,film.a);
  float width=weight*.89;
  float a=z(vec2(width,0)),b=z(vec2(0,width));
  float c=z(vec2(-width,0)),e=z(vec2(0,-width));
  float rough=abs(a+c-2.*center)+abs(b+e-2.*center);
  float detail=smoothstep(.0009,.004,rough);
  // 成对取样消掉斜坡自身的深度梯度。落差处的 occlusion 才是真正的接触暗面。
  float ao=0.;
  for(int i=0;i<3;i++){
    float radius=weight*(2.71+float(i*i)*2.72);
    vec2 axis=i==0?u:i==1?vec2(.071,.997):vec2(.739,.674);
    vec2 d=axis*radius,h=vec2(-d.y,d.x);
    float r=1./(.47+radius*.181);
    vec4 heights=100.*r*(vec4(center)-vec4(z(d),z(-d),z(h),z(-h)));
    vec4 slope=heights+clamp(heights.yxwz,-.097,.0);
    vec4 mass=smoothstep(vec4(.012),vec4(.125),slope)*(1.-smoothstep(vec4(.26),vec4(1.72),heights));
    ao+=dot(mass,vec4(i==0?.119:i==1?.077:.048));
  }
  rgb*=1.-clamp(ao,0.,.55);
  rgb=mix(rgb,vec3(.016,.021,.029),detail*.141);
  float strength=mix(.172,.68,slip)*mix(.78,1.26,step(.936,fract(gl_FragCoord.y*.018)));
  rgb=mix(rgb,vec3(.023,.59,.74),cold*strength);
  rgb=mix(rgb,vec3(1.,.124,.043),warm*strength);
  // 用深度的二阶差值找到硬边，材料的梯度保留窗框、刻字和表面的线条。
  // 负片按两条分开落下的版边展开，远山用点阵，近处保留黄色实体。
  vec3 material=film.rgb/max(.02,film.a);
  float luminance=dot(material,vec3(.26,.66,.08));
  float edge=length(vec2(dFdx(luminance),dFdy(luminance)));
  float alpha=max(film.a,mix(.164,.82,max(slip,trace))*ink);
  if(trace>.0001){
    float f=page.x-.104*page.y+.137-trace*1.166;
    float mark=1.-smoothstep(.0011,.003,abs(f));
    float traceWeight=1.-smoothstep(-.024,.003,f);
    vec2 sp=gl_FragCoord.xy;
    float row=fract(.016*sp.y+.012*sp.x+drift*.16);
    float stagger=step(.933,row);
    float field=1.-smoothstep(.419,.53,center);
    float weave=1.-smoothstep(.12,.236,length(fract(sp*.198)-.5));
    float structural=smoothstep(.000112,.00138,rough);
    vec3 l=texture2D(plate,page-vec2(pixel.x*width,0.)).rgb;
    vec3 r=texture2D(plate,page+vec2(pixel.x*width,0.)).rgb;
    vec3 t=texture2D(plate,page+vec2(0.,pixel.y*width)).rgb;
    vec3 btm=texture2D(plate,page-vec2(0.,pixel.y*width)).rgb;
    float etch=length(2.*material-l-r)+length(2.*material-t-btm);
    float local=smoothstep(.081,.95,etch)*(.225+.26*stagger)+smoothstep(.061,.53,edge)*.147;
    float bright=(max(local,structural*.74)+.272*detail)*(.5+.5*field);
    vec3 base=vec3(.008,.012,.015)+vec3(.045,.054,.06)*luminance*field;
    vec3 contour=mix(vec3(.242,.308,.366),vec3(.79,.874,.874),field);
    vec3 lines=mix(base,contour,min(1.,bright));
    float gold=smoothstep(.128,.36,min(material.g-material.b,material.r-material.b));
    lines+=vec3(.053,.074,.086)*weave*max(0.,1.-field*.95);
    lines=mix(lines,vec3(.005,.574,1.),cold*(.48+field*.361));
    lines=mix(lines,vec3(1.,.093,.027),warm*(.48+field*.361));
    lines=mix(lines,vec3(1.,.823,.005),gold);
    lines+=vec3(.14,.191,.143)*smoothstep(.983,1.,row)*structural;
    rgb=mix(rgb,lines,traceWeight)+mark*vec3(.81,.72,.075);
  }
  if(optic>0.){
    float path=metric(texture2D(depthPlate,page).r);
    float km=max(0.,path-optic+2.3);
    vec4 point=filmToField*vec4(page*2.-1.,texture2D(depthPlate,page).r*2.-1.,1.);
    vec3 airColor=skyLight(rgb,path,km,horizon,point.xyz/point.w,drift);
    rgb=mix(airColor,rgb,trace*.938);
    alpha*=1.-smoothstep(153.,227.,path);
    // 印样与实时相机共用一个宽幅底版。只在最外一圈收边，超宽窗口也不会看到直切边。
    vec2 paper=(vec2(page.x,1.-page.y)-printingArea.xy)*printingArea.zw+vec2(${still.x},${still.y});
    vec2 cutoff=smoothstep(vec2(.0),vec2(.071,.089),min(paper,1.-paper));
    alpha*=cutoff.x*cutoff.y;
  }
  gl_FragColor=vec4(rgb,alpha);
  #include <colorspace_fragment>
}`

function createInkLayer(output){
  const target=new T.WebGLRenderTarget(16,16,{
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,
    samples:Math.min(output.capabilities.maxSamples,4),depthTexture:new T.DepthTexture(16,16)
  })
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const scene=new T.Scene()
  const uniforms={
    ...aerialUniforms(),printingArea:{value:new T.Vector4()},
    plate:{value:target.texture},depthPlate:{value:target.depthTexture},optic:{value:0},horizon:{value:0},
    pixel:{value:new T.Vector2(1/16,1/16)},registerShift:{value:2.1},weight:{value:1},trace:{value:0},drift:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 page; void main(){ page=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:screenFragment
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false;scene.add(quad)
  return {
    resize(w,h,weight=1){
      target.setSize(w,h)
      uniforms.pixel.value.set(1/w,1/h)
      uniforms.weight.value=limit(h*weight/987,.76,1.68)
    },
    render(stage,eye,shift,amount,time){
      sight(uniforms,eye)
      uniforms.optic.value=eye.userData.distance||0
      if(eye.userData.print)uniforms.printingArea.value.copy(eye.userData.print)
      uniforms.horizon.value=eye.userData.horizon||0
      uniforms.trace.value=amount;uniforms.drift.value=time
      uniforms.registerShift.value=shift*uniforms.weight.value
      output.setRenderTarget(target);output.render(stage,eye)
      output.setRenderTarget(null);output.render(scene,camera)
    }
  }
}

function construct(n,cut=false){
  const site=contourSite(n,cut)
  const parts=designs[n](site.height,cut)
  const group=new T.Group()
  const {layers}=site,top=layers.at(-1)
  top.add(parts.group)
  if(cut)layers.unshift(chassis(n))
  group.add(...layers)
  function separate(amount){
    if(!cut)return
    for(const [i,tier] of layers.entries()){
      const d=i-2.31
      tier.position.y=d*amount
      tier.position.x=(i-4)*amount*.423
      tier.position.z=(i-4)*amount*-.18
    }
  }
  const anchors=parts.anchors.map(a=>new T.Vector3(...a))
  const shadowField=cut?null:ambient(group,n,parts)
  return {group,anchors,parts,separate,top,cut,lightSweep:site.move,shadowField}
}

export function createDiorama(canvas,report){
  const context=canvas.getContext('webgl2',{antialias:false,alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:false})
  if(!context)throw Error('无三维绘制上下文')
  const output=new T.WebGLRenderer({canvas,context,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false})
  output.setClearColor(0x000000,0)
  output.shadowMap.enabled=true
  output.shadowMap.type=T.PCFShadowMap
  output.shadowMap.autoUpdate=false
  const ink=createInkLayer(output)
  const stage=new T.Scene()
  const ortho=new T.OrthographicCamera(-12,8,8,-6,.1,100),lens=new T.PerspectiveCamera(39,1,.4,340)
  const sky=new T.HemisphereLight(0xeaf4ff,0x929da8,1.335)
  const light=new T.DirectionalLight(0xfff2df,2.366)
  light.position.set(-12.7,13.4,6.2);light.castShadow=true
  light.shadow.mapSize.set(2048,2048)
  Object.assign(light.shadow.camera,{top:13,bottom:-13,left:-13,right:13,near:.5,far:48})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.00026;light.shadow.normalBias=.008;light.shadow.radius=2.26
  const bounce=new T.DirectionalLight(0xdcecff,.581)
  bounce.position.set(9,8,-8)
  stage.add(sky,light,bounce)
  const built=new Map(),sample=new T.Vector3()
  const frustum=new T.Frustum(),clip=new T.Matrix4()
  let inTransit=false
  const enter=new Spring(1,1.42,.78,.001),trace=new Spring(0,1.13,.92,.0007)
  const split=new Spring(0,2.81,.641,.001)
  const lensMotion=[new Spring(1,3.21,.853),new Spring(0,3.21,.853,.000059),new Spring(0,3.21,.853,.000059)]
  function dolly(zoom,x,y,tracking=false){
    for(const [i,k] of lensMotion.entries()){
      k.target=[zoom,x,y][i]
      if(reduced||tracking)k.snap()
    }
    needsFrame=true;request()
  }
  const azimuth=new Spring(0,2.67,.73),tilt=new Spring(0,2.86,.79)
  let n=-1,current,active=false,reduced=false,dead=false,needsFrame=false
  let w=0,h=0,layout={},frameId=0,previous=0,elapsed=0,shadow=0,ready=false
  function request(){
    if(!frameId&&active&&!dead&&current&&w&&h)frameId=requestAnimationFrame(draw)
  }
  let switchAt=0
  function show(next,direction=1,silent=false,stamp=0){
    const cut=!!layout.cut
    if(n===next&&current?.cut===cut)return
    const first=n===-1
    if(current)stage.remove(current.group)
    n=next
    sunPath(sky,light,bounce,n,cut)
    const key=n+(cut?3:0)
    if(!built.has(key)&&built.size>=3){
      const oldest=built.keys().next().value
      const old=built.get(oldest)
      old.shadowField?.dispose()
      old.group.traverse(obj=>{
        if(obj.isReflector)obj.dispose()
        else obj.material?.dispose()
        obj.geometry?.dispose()
      })
      built.delete(oldest)
    }
    current=built.get(key)||construct(n,cut)
    built.delete(key);built.set(key,current)
    split.snap(0);split.target=cut?(layout.split??.89):0
    if(first||silent||reduced)split.snap()
    stage.add(current.group)
    if(first||silent||reduced)enter.snap(1)
    else{enter.snap(0);enter.target=1}
    switchAt=first||silent||reduced?0:stamp
    layout.direction=direction
    output.shadowMap.needsUpdate=true
    ready=false;previous=0;elapsed=0;needsFrame=true;inTransit=false
    azimuth.snap(0);tilt.snap(0)
    lensMotion.forEach((s,i)=>s.snap(i===0?1:0))
    request()
  }
  function resize(width,height,dpr,view){
    if(!width||!height)return
    w=width;h=height;layout={...layout,...view}
    const ratio=view.proof?1:Math.min(dpr,2,Math.sqrt(2700000/w/h))
    const x=Math.round(width*ratio),y=Math.round(height*ratio)
    output.setSize(x,y,false);ink.resize(x,y,view.proof&&!view.cut?.704:1)
    needsFrame=true;request()
  }
  function setState(options){
    reduced=!!options.reduced
    trace.target=options.trace?1:0
    if(reduced){
      // 操作系统的减弱模式停在零秒。离线细部打样也可停在指定时刻。
      const at=options.exposure??0
      if(elapsed!==at||shadow!==at)output.shadowMap.needsUpdate=true
      enter.snap(1);trace.snap();azimuth.snap();tilt.snap();split.snap()
      elapsed=at;shadow=at
      lensMotion.forEach(s=>s.snap())
    }
    needsFrame=true;request()
  }
  function activate(on){
    if(dead||active===on)return
    active=on;previous=0
    if(on){needsFrame=true;request()}
    else{cancelAnimationFrame(frameId);frameId=0}
  }
  function rotate(x,y,held=false){
    if(dead)return
    azimuth.hz=held?6.4:2.9;tilt.hz=held?6.1:2.94
    azimuth.target=x;tilt.target=y
    if(reduced){azimuth.snap();tilt.snap();needsFrame=true}
    request()
  }
  function separate(value,held=false){
    if(!current?.cut)return
    split.target=value;split.hz=held?6.78:2.975
    if(reduced){split.snap();needsFrame=true}
    request()
  }
  function draw(now){
    frameId=0
    if(!active||dead||!current)return
    const moving=split.moving||enter.moving||azimuth.moving||tilt.moving||trace.moving||lensMotion.some(v=>v.moving)
    if(!needsFrame&&previous&&now-previous<(moving||inTransit?12:29)){request();return}
    const dt=previous?Math.min(.08,(now-previous)*.001):1/60
    if(!reduced&&previous)elapsed+=dt
    previous=now
    if(switchAt){
      // 等候几何体时纸上入场已经开始。按同一起点推进，避免慢设备上成型后再跳回去。
      const age=limit((Date.now()-switchAt)*.001-dt,0,1.37)
      if(age>.035){enter.step(age);split.step(age)}
      switchAt=0
    }
    const p=enter.step(dt),tx=azimuth.step(dt),ty=tilt.step(dt),layer=trace.step(dt)
    const base=current.cut?sliceView[n]:settings[n]
    const yaw=base.yaw+tx+(layout.direction||1)*.38*(1-p)+(reduced?0:.014*Math.sin(elapsed*.204))
    const flat=n===1&&!current.cut&&layout.depth!==0
    const up=limit((flat?0:base.up)+ty+.14*(1-p),flat?-.013:.045,1.05)
    const exploded=split.step(dt)
    const expand=current.cut?1+(exploded-spread)*.1297:1
    const [mag,shiftX,shiftY]=lensMotion.map(v=>v.step(dt))
    const extent=(layout.height||base.height)*(1+(1-p)*.125)*expand/mag
    const cx=(layout.x??.69)+shiftX-(flat?.122*Math.max(0,tx)*mag:0),cy=(layout.y??.52)+shiftY,focus=layout.focus??base.focus
    const depth=layout.depth??base.depth??0
    const cos=Math.cos(up),distance=depth||36
    const eye=depth?lens:ortho
    const origin=flat?base.focus+distance*Math.sin(base.up):depth?base.focus:focus
    const aim=depth?cy+(focus-origin)*cos/extent:cy
    eye.position.set(distance*cos*Math.sin(yaw),distance*Math.sin(up)+origin,distance*cos*Math.cos(yaw))
    eye.lookAt(0,origin,0)
    if(depth){
      // 偏轴透视。移动图心时不改变镜头高度，保持桌面、手机和静态印样的消失点。
      const v=extent*eye.near/depth,u=v*w/h
      eye.projectionMatrix.makePerspective(-cx*u,(1-cx)*u,aim*v,(aim-1)*v,eye.near,eye.far)
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      eye.userData.distance=depth
      eye.userData.horizon=n
      eye.userData.print??=new T.Vector4()
      eye.userData.print.set(cx,cy+(focus-base.focus)*framingOffset(n)/extent,extent*w/h*still.lines/(still.width*still.height),extent/still.height)
    }else{
      eye.left=-cx*extent*w/h;eye.right=eye.left+extent*w/h
      eye.top=cy*extent;eye.bottom=eye.top-extent
      eye.updateProjectionMatrix()
    }
    const trainMoved=current.parts.update(elapsed,p)===true
    current.lightSweep?.(elapsed)
    current.separate(exploded)
    if(current.cut&&(moving||needsFrame))output.shadowMap.needsUpdate=true
    // 车移动时本帧的几何与投影必须配对，否则旧阴影会每隔几帧扫过车门。
    // 停车和无列车的站点沿用低频环境更新，减弱动态模式仍可休眠。
    if(trainMoved||(!reduced&&(elapsed<shadow||elapsed-shadow>.107||enter.moving))){
      output.shadowMap.needsUpdate=true;shadow=elapsed
    }
    ink.render(stage,eye,.996+Math.max(0,1-p)*6.4+Math.min(3.2,Math.abs(azimuth.velocity)*1.67)+.714*layer,layer,elapsed)
    // 仅车在视野内行进时提高采样频率，停靠后恢复环境节奏。
    inTransit=!reduced&&trainMoved&&(current.parts.coach??current.parts.train).inView(
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)))
    if(needsFrame||moving||!ready||!reduced&&now%100<34){
      const anchors=current.anchors.map(pin=>{
        sample.copy(pin).add(current.top.position).project(eye)
        return [(1+sample.x)*.5,(1-sample.y)*.5]
      })
      report({frame:true,site:n,zoom:mag,cut:current.cut,split:split.value,anchors,ready:!ready,angle:yaw,elevation:up,layer})
    }
    needsFrame=false;ready=true
    if(!reduced||moving)request()
  }
  canvas.addEventListener('webglcontextlost',()=>{
    dead=true;cancelAnimationFrame(frameId);report({lost:true})
  })
  return {resize,activate,setState,show,rotate,separate,dolly,samples:storeSamples}
}
