import * as T from 'three'
import {worklight} from './worklight.js'
import { frame } from './models/frame.js'
import { tape } from './models/tape.js'
import {cueDuration} from './models/reel-path.js'
import { node } from './models/node.js'
import {rover} from './models/rover.js'
import {orrery} from './models/orrery.js'
import {sweepDuration} from './models/scope.js'
import { particleShader, prepareMaterials, sampleSurface } from './surface.js'
import {Spring,nearestAngle,limit,mix,smooth} from './kinetics.js'
import {articulate} from './solids.js'
import {components} from './components.js'
import {contact} from './leader.js'
import {demoTurn,demoPhase} from './ephemeris.js'

const formats=[
  {build:frame,extent:6.13,unfolded:8.14,x:.308,y:.43,z:-.03,open:[.433,.82]},
  {build:tape,extent:5.95,unfolded:7.86,x:.22,y:-.48,z:-.135,open:[.474,-.763]},
  {build:node,extent:6.19,unfolded:8.22,x:.17,y:.51,z:-.18,open:[.272,.822]},
  {build:rover,extent:6.24,unfolded:8.44,x:.37,y:.593,z:-.037,open:[.448,.621]},
  {build:orrery,extent:5.61,unfolded:7.86,x:.402,y:-.34,z:-.052,open:[.513,-.625]}
]
const tau=2*Math.PI
function analyse(model,id){
  const boxes=model.children.map(part=>new T.Box3().setFromObject(part))
  const enclose=(at,group,i)=>at.union(boxes[i].clone().translate(group.userData.axis))
  model.userData.bounds=boxes.reduce((box,piece)=>box.union(piece),new T.Box3())
  model.userData.spread=model.children.reduce(enclose,new T.Box3())
  model.userData.contacts=components[id].map(({groups,tip})=>contact(model.children[groups[0]],tip))
  model.userData.pick=components[id].map(({groups})=>{
    const box=new T.Box3()
    for(const n of groups){
      const group=model.children[n]
      box.union(boxes[n].clone().translate(group.userData.axis))
      for(const piece of group.children){
        if(!piece.userData.travel)continue
        const target=new T.Box3().setFromObject(piece)
        box.union(target.translate(piece.userData.travel).translate(group.userData.axis))
      }
    }
    const sphere=box.getBoundingSphere(new T.Sphere())
    return {box,center:sphere.center,extent:Math.max(3.04,sphere.radius*2.51)}
  })
}

// 这部分只处理图形和时间，不访问 HTML 元素。可在 Worker 或主线程运行。
export function createRenderer(canvas,report,sky){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'})
  if(!context)throw new Error('WebGL 2')
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.91
  renderer.setClearColor(0,0)
  let ready=false
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,50)
  cam.position.set(0,0,12)
  const lights=worklight(renderer,scene,sky)
  const pivot=new T.Group()
  scene.add(pivot)
  const threshold={value:4},dotSize={value:2},shades={value:new Float32Array(8)},burst={value:0}
  const shader=particleShader(threshold,dotSize,shades,burst)
  const cache=[]
  let active=-1,model,shape,visible=false,dead=false,frameId=0
  let auto=false,reduced=false,cloud=false,parts=false,focus=-1
  let setting=2.8,preview=Infinity,winding=0
  let mission=0,steer=null,orbit=null,drive=null
  let frequencySite=2,level=.44,sweeping=Infinity
  let width=0,height=0,lastTime=0,resume=0,drag=false
  const center=new T.Vector3(),frameBox=new T.Box3(),layoutBox=new T.Box3(),spinZ=new Spring(0,3.55,.748)
  const spinX=new Spring(0,3.81,.77),spinY=new Spring(0,3.81,.77)
  const lens=new Spring(1,3.72,.77),shiftX=new Spring(),shiftY=new Spring()
  const entry=new Spring(1,2.32,.72),spread=new Spring(0,2.13,.688)
  const pieces=Array.from({length:8},(_,i)=>new Spring(0,2.09+(i%3)*.231,.576+(i%2)*.055))
  const isolate=Array.from({length:3},()=>new Spring(0,2.424,.796))
  const travel=new Spring(1,3.27,.766,.0003)
  const release=new Spring(0,1.94,1,.0003)
  let fixed=0
  const scan=new Spring(0,1.21,.91,.0002)
  const springs=[spinX,spinY,spinZ,lens,shiftX,shiftY,entry,spread,scan,travel,release,...pieces,...isolate]
  const ndc=new T.Vector3()
  function request(){
    if(!visible||dead||frameId||!model)return
    frameId=requestAnimationFrame(draw)
  }
  function orient(x,y,roll=shape.z){
    spinZ.target=roll
    spinX.target=nearestAngle(spinX.value,x,tau)
    spinY.target=nearestAngle(spinY.value,y,tau)
    spinX.velocity=spinY.velocity=0
    resume=0
  }
  function pose(){
    if(!model)return
    const preferred=components[active][focus]?.pose
    const [x,y]=preferred|| (parts?shape.open:[shape.x,shape.y])
    orient(x,y)
  }
  function prepare(){
    if(!model)return
    if(active===0){
      const lens=model.userData
      lens.aperture(setting)
      if(lens.fNumber!==setting){
        lens.fNumber=setting;lens.reading(setting)
        // 旧点云里的叶片不再位于这个孔径。只在下一次需要时重新采样。
        if(lens.sampled){
          for(const group of model.children)for(const part of [...group.children]){
            if(part.isPoints){part.removeFromParent();part.geometry.dispose()}
          }
          lens.sampled=false
        }
      }
    }
    if(active===2)model.userData.tune(frequencySite,level)
    if((cloud||focus>=0)&&!model.userData.sampled)sampleSurface(model)
    spread.target=+parts
    for(const s of pieces)s.target=spread.target
    scan.target=+cloud
    isolate.forEach((s,i)=>s.target=+(focus===i))
  }
  function show(i){
    if(dead||active===i)return
    if(model)pivot.remove(model)
    active=i;shape=formats[i]
    if(!cache[i]){
      model=shape.build()
      analyse(model,active)
      model.userData.particleShader=shader
      lights.install(model)
      prepareMaterials(model,threshold,shades)
      cache[i]=model
    }
    model=cache[i];pivot.add(model)
    focus=-1;drag=false;preview=Infinity;winding=0;mission=0;drive=null;release.snap(0)
    sweeping=i===2&&!reduced&&!parts&&!cloud?0:Infinity
    prepare();pose()
    for(const s of springs)s.snap()
    if(!reduced&&ready){
      entry.snap(0);entry.target=1
      if(parts)for(const s of pieces){s.snap(.19);s.target=1}
    }
    request()
  }
  function resize(w,h,ratio){
    if(!(w&&h))return
    width=w;height=h
    const density=Math.min(2,ratio,1550/Math.max(w,h))
    if(renderer.getPixelRatio()!==density)renderer.setPixelRatio(density)
    renderer.setSize(w,h,false)
    dotSize.value=Math.max(1.22,Math.min(w,h)/352*density)
    request()
  }
  function setState(next){
    if(dead)return
    if(Number.isFinite(next.travel)){
      travel.target=limit(next.travel,0,1)
      if(next.tracking)travel.snap()
    }
    const selected=next.parts?(next.focus??-1):-1
    const poseChanged=parts!==next.parts||selected!==focus
    if(Number.isFinite(next.fNumber))setting=limit(next.fNumber,1.4,22)
    if(next.reduced||next.cloud||active!==0||selected!==2)preview=Infinity
    else if(poseChanged)preview=0
    const held=active===3?steer:active===4?orbit:null
    steer=Number.isFinite(next.turn)?next.turn:null
    orbit=Number.isFinite(next.phase)?next.phase:null
    const command=active===3?steer:orbit
    if(held!=null&&command==null){
      // 松手后沿短弧回到当前演示位置，避免角度跨过零点时倒转一大圈。
      fixed=held;release.snap(1);release.target=0
    }else if(command!=null)release.snap(0)
    const current=next.signal
    const changed=current&&(frequencySite!==current.station||level!==current.level)
    if(changed){frequencySite=current.station;level=current.level}
    if(next.reduced||next.cloud||active!==2||(next.parts&&selected!==1))sweeping=Infinity
    else if(changed||poseChanged)sweeping=0
    if(!auto&&next.auto)resume=0
    auto=next.auto;reduced=next.reduced;cloud=next.cloud;parts=next.parts;focus=selected
    if(poseChanged){drag=false;pose()}
    prepare();request()
  }
  // 主线程只在回到相机时发来背屏的小样，图形线程无需保存额外副本。
  function review(pixels,aperture){
    if(active!==0||dead)return
    model.userData.review(pixels,aperture)
    request()
  }
  function activate(on){
    if(dead||on===visible)return
    visible=on
    if(on){lastTime=0;request()}
    else{
      cancelAnimationFrame(frameId);frameId=0;drag=false;preview=Infinity
      if(active===0)model.userData.aperture(setting)
    }
  }
  function dolly(zoom,x,y,live=false){
    lens.target=zoom;shiftX.target=x;shiftY.target=y
    if(live||reduced){lens.snap();shiftX.snap();shiftY.snap()}
    request()
  }
  function align(x,y){
    if(!model)return
    drag=false;orient(x,y,0);request()
  }
  function reset(){
    drag=false;orient(shape.x,shape.y);request()
  }
  function telemetry(spacing){
    const marks=model.userData.contacts.map(({mesh,point})=>{
      ndc.copy(point).applyMatrix4(mesh.matrixWorld).project(cam)
      return [.5+.5*ndc.x,.5-.5*ndc.y,ndc.z]
    })
    const guide=[]
    for(let i=0;i<8;i++){
      const {min,max}=frameBox
      ndc.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z)
      ndc.applyMatrix4(model.matrixWorld).project(cam)
      guide.push([.5+.5*ndc.x,.5-.5*ndc.y,ndc.z])
    }
    report({model:active,marks,guide,angle:pivot.rotation.y,elevation:pivot.rotation.x,roll:pivot.rotation.z,
      level:(cam.top-threshold.value)/(cam.top-cam.bottom),scan:scan.value,spacing,focus,travel:travel.value,steer,orbit,drive})
  }
  function draw(time){
    frameId=0
    if(!(width&&height&&visible&&model)||dead||lights.develop(cam,request))return
    const dt=lastTime?limit((time-lastTime)*.001,.001,.074):1/60
    lastTime=time
    if(preview<1.36){
      // 镜组到位后进行一次光圈预览，然后回到手动设定。全开时反向收一次。
      preview+=dt
      const travel=smooth((preview-.31)/.375)*(1-smooth((preview-.805)/.55))
      const limitStop=setting<2.4?5.6:1.4
      model.userData.aperture(1/mix(1/setting,1/limitStop,travel))
    }
    if(active===2){
      if(sweeping<sweepDuration)sweeping+=dt
      model.userData.sweep(sweeping,!parts)
    }
    if(auto&&!drag){
      resume+=dt
      spinY.target-=dt*.222*smooth((resume-.91)*1.07)
    }
    spinX.hz=spinY.hz=drag?9.51:3.81
    spinX.damping=spinY.damping=drag?.91:.77
    for(const s of springs)reduced?s.snap():s.step(dt)
    pivot.rotation.set(spinX.value,spinY.value-(1-entry.value)*.76,spinZ.value,'ZXY')
    let distance=mix(shape.extent,shape.unfolded,spread.value)
    center.set(0,0,0)
    frameBox.copy(model.userData.bounds)
    frameBox.min.lerp(model.userData.spread.min,spread.value)
    frameBox.max.lerp(model.userData.spread.max,spread.value)
    layoutBox.copy(frameBox)
    const normal=distance
    for(let i=0;i<isolate.length;i++){
      const weight=isolate[i].value
      if(!weight)continue
      const pick=model.userData.pick[i]
      center.addScaledVector(pick.center,weight)
      for(const property of ['min','max']){
        ndc.subVectors(pick.box[property],layoutBox[property])
        frameBox[property].addScaledVector(ndc,weight)
      }
      distance+=weight*(pick.extent-normal)
    }
    model.position.copy(center).multiplyScalar(-1)
    const partTable=components[active]
    model.children.forEach((group,n)=>{
      group.position.copy(group.userData.axis).multiplyScalar(pieces[n].value)
      let opacity=0
      for(let k=0;k<3;k++)if(!partTable[k].groups.includes(n))opacity+=isolate[k].value
      const fade=shades.value[n]=limit(opacity,0,1)
      const separation=limit(isolate[0].value+isolate[1].value+isolate[2].value-opacity,0,1)
      articulate(group,separation*travel.value*limit((spread.value-.26)/.74,0,1))
      for(const v of group.children){
        v.visible=v.isPoints?scan.value>.0004||fade>.0004:fade<.999
      }
    })
    if(active===1){
      // 停下自转、拆开外壳或切换点云时，机械在同一处停住，避免松脱的卷盘自己走带。
      if(auto&&!reduced&&!drag&&!parts&&!cloud&&spread.value<.0001&&scan.value<.0001){
        winding=Math.min(cueDuration,winding+dt)
      }
      model.userData.wind(winding)
    }
    if(model.userData.pose){
      if(auto&&!drag&&!reduced&&!parts&&!cloud&&spread.value<.0001&&scan.value<.0001)mission+=dt
      let value=active===3?steer:orbit
      if(value==null&&release.value>0){
        const aim=active===3?demoTurn(mission):demoPhase(mission)
        value=mix(aim,active===3?fixed:nearestAngle(aim,fixed,1),release.value)
        if(active===4)value=(value+1)%1
      }
      drive=model.userData.pose(mission,value,limit(spread.value,0,1))
    }
    distance*=1.23-entry.value*.23
    distance/=lens.value
    const pixel=distance/Math.min(width,height)
    dotSize.value=Math.max(1.38,Math.min(width,height)/340*renderer.getPixelRatio())*limit(Math.sqrt(shape.extent/distance),.94,1.48)
    cam.left=-width*(.5+shiftX.value)*pixel;cam.right=cam.left+width*pixel
    cam.top=height*(.5+shiftY.value)*pixel;cam.bottom=cam.top-height*pixel;cam.updateProjectionMatrix()
    threshold.value=(1-2*scan.value)*4.17
    burst.value=reduced?0:Math.min(1,Math.abs(scan.velocity)*.58)
    lights.expose(model,1-smooth(spread.value*1.9))
    renderer.render(scene,cam)
    if(!ready){ready=true;report('ready')}
    telemetry(spread.value)
    if(auto||preview<1.36||sweeping<sweepDuration||springs.some(s=>s.moving))request()
  }
  function rotate(dx,dy,held){
    drag=held
    spinY.target+=dx;spinX.target+=dy;resume=0
    request()
  }
  canvas.addEventListener('webglcontextlost',()=>{
    dead=true;cancelAnimationFrame(frameId)
    report('lost')
  })
  return {setState,show,activate,review,reset,resize,rotate,align,dolly}
}
