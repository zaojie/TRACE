import {$,route,popup,clean,p,beep,say,cycle,eye,animate} from './runtime.js'
import {Spring,runner,limit,mix,nearestAngle,snap,smooth} from './kinetics.js'
import {createRelief} from './relief.js'
import {leaveOverlay} from './bookmark.js'
import {stations} from './region.js'
import {chainage,trackX,stops} from './railway.js'
import {stationLabels} from './region-labels.js'

import {approach,chartFrame,chartPose,restPitch} from './region-view.js'

const TAU=Math.PI*2

export function initCartography(onProject,select,buildingCamera){
  const stage=$('#home'),open=$('.terrain-toggle'),wrapper=$('#ground-map')
  const drawing=$('.site-drawing'),mast=$('.home-info')
  const area=$('.landform'),grip=$('.map-touch'),signs=$('.map-signs'),tools=$('.map-tools')
  const angleLabel=$('.map-tools span'),title=$('.chart-head')
  const cameraKey=$('.sat-view'),overhead=1.405
  function incidence(target){
    slope.target=target
    const vertical=target>1.25
    if(cameraKey.getAttribute('aria-pressed')===String(vertical))return
    cameraKey.setAttribute('aria-pressed',String(vertical))
    $('b',cameraKey).textContent=vertical?'斜视':'俯视'
    cameraKey.title=vertical?'返回斜视 (O)':'切换航测俯视 (O)'
  }
  cameraKey.onclick=()=>{
    if(!expanded||!active)return
    incidence(slope.target>1.25?restPitch:overhead)
    say(slope.target>1.25?'航测俯视':'地形斜视')
    wake()
  }
  const labels=stationLabels(signs,i=>{
    if(i===n){view(false);open.focus({preventScroll:true})}
    else select(i-n)
  })

  const rise=new Spring(0,1.52,.739,.0007),azimuth=new Spring(0,2.85,.61,.0008)
  const slope=new Spring(restPitch,2.9,.7),train=new Spring(chainage(stops[0]),.8,1,.00028)
  let n=0,w=0,h=0,time=0,prior=0,spin=null,active=false,expanded=false
  let engine,lastHeading=-1,closing=false,anchor=0,focus=null,blend=-1,flight=0
  const frame={}
  const busy=()=>rise.moving||azimuth.moving||slope.moving||train.moving
  function fit(){
    const head=$('.utilities')
    const obstacles=[...title.children].map(el=>{
      const {left,top,width:ww,height:hh}=el.getBoundingClientRect()
      return {x:left+ww*.5,y:top+hh*.5,ww,hh}
    })
    Object.assign(frame,chartFrame(w,h,head.offsetTop+head.offsetHeight,
      title.offsetTop+title.offsetHeight,$('.studio-tools').offsetTop,clean(),obstacles))
    const {top,span}=frame
    grip.style.cssText='left:0;top:'+top+'px;right:0;bottom:auto;width:100%;height:'+span+'px'
  }
  function pose(){
    // 表面受光跟随鼠标，只有主动拖动才改变镜头和站牌坐标。
    const tracked=!p.reduce&&p.parallax
    const map=chartPose(w,h,frame,rise.value,azimuth.value,slope.value)
    const view=approach(map,anchor,focus,limit(1-rise.value,0,1))
    const ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(1936000/(w*h)))
    return {...view,site:n,time,lightX:tracked?eye.x:0,lightY:tracked?eye.y:0,stroke:ratio*limit(view.sx*w/530,.677,1.33),train:trackX(train.value)}
  }
  function composite(){
    // 先从地标向后退一步。真实长卷就绪后才交接透明度，避免镜头先推到一张空白纸上。
    const amount=limit(rise.value,0,1)
    if(amount===blend)return
    blend=amount
    const ink=smooth((amount-.087)/.408)
    wrapper.style.opacity=ink
    drawing.style.opacity=1-ink
    drawing.style.transform='scale('+(1-.398*amount)+')'
    drawing.style.maskImage='linear-gradient(270deg,transparent,#000 '+(amount*32)+'%)'
    if(!expanded)mast.style.opacity=1-smooth(amount/.218)
  }
  function rest(){
    closing=false;blend=-1
    stage.classList.remove('in-flight')
    for(const el of [mast,drawing,wrapper])el.style.removeProperty('opacity')
    drawing.style.removeProperty('transform')
    drawing.style.removeProperty('transform-origin')
    drawing.style.removeProperty('mask-image')
    if(!expanded){
      active=false;prior=0;tick.stop()
      azimuth.snap(0);incidence(restPitch);slope.snap();rise.snap(0);train.snap()
    }
  }
  function draw(){
    if(!w||!h||!engine)return
    const params=pose(),stamp=flight,width=w,height=h
    if(closing||rise.moving)composite()
    // 牌和引线必须等对应的三维画面到达。工作线程繁忙时不能让牌先越过山脊。
    const sync=project=>{
      if(!active||stamp!==flight||w!==width||h!==height)return
      if(!expanded)return
      onProject(params.yaw)
      if(!clean()){
        labels.layout(project,w,h,frame,params.sx*w)
        const opacity=smooth((params.unfold-.918)/.082)
        signs.style.opacity=opacity
        signs.toggleAttribute('data-aligning',opacity<.25&&!p.reduce)
      }
    }
    const draft=engine.mode==='line'&&busy()&&!p.reduce
    const budget=engine.mode==='line'?(draft?806400:3096576):1936000
    const project=engine.paint(params,w,h,budget,p.reduce?null:sync)
    if(!expanded)return
    if(p.reduce)sync(project)
    const head=cycle(Math.round(azimuth.value*360/TAU),360)
    if(head!==lastHeading){
      lastHeading=head
      angleLabel.textContent=String(head).padStart(3,'0')+'°'
      grip.setAttribute('aria-valuenow',head)
      grip.setAttribute('aria-valuetext',head+' 度')
    }
  }
  const tick=runner((dt,now)=>{
    if(!active||p.reduce)return false
    if(expanded&&!area.dataset.surface){
      if(rise.value<.087){
        rise.target=.081
        rise.step(dt)
        rise.target=1
        composite()
      }
      prior=0
      return true
    }
    const ink=engine.mode==='line'
    const interval=ink?40:busy()?16:40
    if(now-prior<interval-1)return true
    const d=prior?Math.min(.082,(now-prior)*.001):dt
    prior=now
    time+=d
    rise.step(d);azimuth.step(d);slope.step(d);train.step(d)
    draw()
    if(closing&&rise.value<.035){rest();return false}
    if(!rise.moving&&blend!==-1)rest()
    // 线稿没有时钟材质。车停稳后休眠，指针、姿态、换站或布局变化时再唤醒。
    if(ink&&!busy()){prior=0;return false}
    return true
  })
  function wake(){
    if(!active)return
    if(p.reduce){
      tick.stop()
      rise.snap();azimuth.snap();slope.snap();train.snap()
      if(closing||blend!==-1)rest()
      if(active)draw()
    }else tick()
  }
  function redraw(){
    w=wrapper.clientWidth;h=wrapper.clientHeight
    if(!w||!h||!active)return
    if(!closing)fit()
    if(!engine)engine=createRelief(area,redraw)
    draw()
    wake()
  }
  function refresh(){
    if(expanded&&(route()!=='home'||stage.classList.contains('scenic')))view(false,true)
    const live=(expanded||closing)&&route()==='home'&&!document.hidden&&!popup()
    if(!live){
      spin=null;prior=0;active=false;tick.stop()
      grip.classList.remove('turning')
      if(closing)rest()
      return
    }
    active=true;redraw()
  }
  function reset(){
    azimuth.target=nearestAngle(azimuth.value,0,TAU)
    incidence(restPitch)
    wake()
  }
  function caption(){
    const label=expanded?'进入站点':'全线地形'
    $('b',open).textContent=label
    open.setAttribute('aria-label',expanded?'进入'+stations[n].name:label)
    open.title=(expanded?'进入'+stations[n].name:'全线地形')+' (G)'
  }
  function view(on,silent=false){
    if(on===expanded)return
    flight++
    const moving=!silent&&!p.reduce&&route()==='home'&&!document.hidden&&!popup()
    focus=buildingCamera()
    const fly=moving&&focus&&!!(on||area.dataset.surface)
    spin=null;expanded=on;rise.target=+on
    if(!on)leaveOverlay('map')
    closing=!on&&fly
    anchor=n
    if(fly){
      blend=-1
      stage.classList.add('in-flight')
      drawing.style.transformOrigin=(focus.x*100)+'% '+(focus.y*100)+'%'
      composite()
    }else{
      rise.snap()
      rest()
    }
    open.setAttribute('aria-pressed',on)
    caption()
    stage.classList.toggle('mapped',on)
    signs.hidden=title.hidden=tools.hidden=grip.hidden=!on
    if(on){
      signs.style.opacity=0
      signs.toggleAttribute('data-aligning',!!fly)
      animate(tools,[{opacity:0,translate:'0 27px'},{opacity:1,translate:'0 0px'}],468,186,snap)
    }else if(closing){
      train.snap();azimuth.snap(azimuth.value);slope.snap(slope.value)
    }
    if(silent)return
    say(on?'全线地形，拖动旋转，点击站标选择，再次点击进入':stations[n].name+'建筑视图')
    window.dispatchEvent(new Event('fieldstate'))
    wake()
  }
  open.onclick=()=>view(!expanded)
  $('.reset-landform').onclick=reset
  grip.ondblclick=reset
  grip.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return
    grip.setPointerCapture(e.pointerId)
    grip.classList.add('turning')
    spin={moved:false,id:e.pointerId,x:e.clientX,y:e.clientY,a:azimuth.value,b:slope.value,last:e.timeStamp,px:e.clientX,v:0}
    azimuth.snap(azimuth.value);slope.snap(slope.value)
  }
  grip.onpointermove=e=>{
    if(e.pointerId!==spin?.id)return
    if(Math.hypot(e.clientX-spin.x,e.clientY-spin.y)>5)spin.moved=true
    const gain=3.26/Math.max(240,grip.offsetWidth)
    azimuth.target=spin.a+(e.clientX-spin.x)*gain
    incidence(limit(spin.b+(spin.y-e.clientY)/240,.21,overhead))
    const dt=Math.max(.005,(e.timeStamp-spin.last)/1000)
    spin.v=mix(spin.v,(e.clientX-spin.px)*gain/dt,.61)
    spin.px=e.clientX;spin.last=e.timeStamp
    if(!p.reduce){
      azimuth.hz=6.6;slope.hz=6.6
      azimuth.damping=.79
    }
    wake()
  }
  grip.onpointercancel=grip.onpointerup=grip.onlostpointercapture=e=>{
    if(e.pointerId!==spin?.id)return
    if(!p.reduce&&e.type==='pointerup'&&e.timeStamp-spin.last<90){
      azimuth.target+=limit(spin.v*.107,-1.12,1.12)
      azimuth.velocity=limit(spin.v,-12,12)
    }
    if(e.type==='pointerup'&&!spin.moved&&clean())window.dispatchEvent(new Event('showcontrols'))
    spin=null;azimuth.hz=2.85;azimuth.damping=.61;slope.hz=2.9
    grip.classList.remove('turning')
    wake()
  }
  grip.onkeydown=e=>{
    const dx={ArrowLeft:-1,ArrowRight:1}[e.key],dy={ArrowUp:1,ArrowDown:-1}[e.key]
    if(dx||dy){
      e.preventDefault()
      if(dx)azimuth.target+=dx*TAU/24
      if(dy)incidence(limit(slope.target+dy*.112,.21,overhead))
      wake()
    }else if(e.key==='Home'){reset();e.preventDefault()}
  }
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat||route()!=='home'||clean()||popup()||e.target.matches('input'))return
    const key=e.key.toLowerCase()
    if(key==='o'&&expanded){e.preventDefault();cameraKey.click();return}
    if(key==='g'||(key==='escape'&&expanded)){
      e.preventDefault();view(!expanded);beep()
      if(!expanded)open.focus({preventScroll:true})
    }
  })
  addEventListener('fieldstate',refresh)
  addEventListener('fieldsettings',refresh)
  document.addEventListener('visibilitychange',refresh)
  const measure=new ResizeObserver(redraw)
  for(const el of [wrapper,$('.utilities'),$('.studio-tools')])measure.observe(el)
  function show(index){
    n=index
    labels.show(n)
    train.target=chainage(stops[n])
    if(!expanded||p.reduce)train.snap()
    caption()
    wake()
  }
  return {show,view,reset,refresh,get expanded(){return expanded}}
}
