import * as T from 'three'
import {worklight} from './worklight.js'
import {recorder} from './models/recorder.js'
import {Transport} from './models/transport.js'
import {Spring,runner} from './kinetics.js'

export function createRecorder(canvas,report,sky){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!context)throw new Error('WebGL 2')
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.956
  renderer.setClearColor(0,0)
  const cam=new T.OrthographicCamera(-3,3,3,-3,.1,40)
  cam.position.set(0,0,12)
  const scene=new T.Scene(),pivot=new T.Group()
  const lights=worklight(renderer,scene,sky,true)
  const {model,screen,sheet,pose}=recorder()
  lights.install(model)
  model.position.set(-.071,-.406,0)
  scene.add(pivot);pivot.add(model)
  let awake=false,still=false,ready=false,dead=false,index=0,dirty=true
  let demonstrating=false,mobile=false,announced=false
  const mechanism=new Transport(sheet.mark,sound=>{
    if(sound==='issue')demonstrating=true
    if(sound==='brake')demonstrating=false
    if(awake&&!still)report({sound})
  })
  const yaw=new Spring(0,2.16,.79),tilt=new Spring(0,2.28,.86),closer=new Spring(0,2.19,.85)
  const springs=[yaw,tilt,closer]
  function stop(){
    mechanism.reset()
    sheet.setSite(index)
    closer.snap(0);demonstrating=false
    dirty=true
    if(announced){report({busy:false});announced=false}
  }
  const draw=runner(dt=>{
    if(!awake||dead||lights.develop(cam,wake))return
    const moving=mechanism.moving
    if(still){
      for(const s of springs)s.snap(0)
    }else{
      if(moving)mechanism.step(dt)
      if(!mechanism.moving)demonstrating=false
      closer.target=demonstrating?1:0
      for(const s of springs)s.step(dt)
    }
    const focus=closer.value
    pivot.rotation.set(.349+tilt.value*.105+focus*.064,-.479+yaw.value*.174+focus*.152,-.073-yaw.value*.017+focus*.04,'ZXY')
    pivot.scale.setScalar(1+focus*(mobile?.006:.066))
    pivot.position.y=-focus*(mobile?.043:.092)
    if(dirty||moving){
      pose(mechanism)
      screen(index,mechanism)
      dirty=false
    }
    lights.expose(model)
    renderer.render(scene,cam)
    if(!ready){ready=true;report('ready')}
    const active=mechanism.moving||springs.some(s=>s.moving)
    if(announced&&!mechanism.moving){announced=false;report({busy:false})}
    return active
  })
  const wake=()=>{if(awake&&!dead)draw()}
  function resize(w,h,dpr){
    if(!w||!h)return
    mobile=h<240
    const unit=Math.max(4.81/w,4.07/h)
    cam.left=-w*.5*unit;cam.right=-cam.left
    cam.top=h*.5*unit;cam.bottom=-cam.top
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2.4,Math.max(dpr,mobile?2.1:w>=1040?1:1.27),1580/Math.max(w,h)))
    renderer.setSize(w,h,false);wake()
  }
  function setState({reduced}){
    still=reduced
    if(still)stop()
    wake()
  }
  function show(n){
    if(n!==index){index=n;stop()}
    wake()
  }
  function point(x,y){
    if(still)return
    yaw.target=x;tilt.target=y
    wake()
  }
  function tap(kind,steps=1){
    if(still||!awake||dead)return
    if(kind==='proof'){
      if(mechanism.moving)return
      demonstrating=true
    }
    mechanism.push(kind,steps)
    if(!announced){announced=true;report({busy:true})}
    wake()
  }
  function activate(on){
    awake=on
    if(on)wake()
    else{
      draw.stop()
      if(mechanism.moving||demonstrating)stop()
    }
  }
  canvas.addEventListener('webglcontextlost',()=>{dead=true;draw.stop();report('lost')})
  return {resize,setState,activate,show,point,tap}
}
