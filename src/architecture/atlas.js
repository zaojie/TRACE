import {$,$$,p,route,clean,popup,eye,beep,animate,fileUrl,loadStudio,say,number,cycle} from '../runtime.js'
import {prepareRelief} from '../relief.js'
import {initCartography} from '../cartography.js'
import {limit,resist,glide,settle,nearestAngle} from '../kinetics.js'
import {surveyQueue} from './survey-queue.js'
import {initPlot} from './plot.js'
import {surveyProbe} from './transit.js'
import {magnifier} from './magnifier.js'
import {initRuler} from './ruler.js'
import {composition,settings,still,framingOffset,sheetShape,spread,sliceView,sliceStill} from './camera.js'

export const siteImage=(site,ink=false,sliced=false)=>{
  const prefix=sliced?(ink?'scan-':'slice-'):(ink?'ink-':'site-')
  return fileUrl('./media/models/'+prefix+number(site+1)+'.webp')
}

export function initAtlas(frames,select){
  const stage=$('#home'),view=$('.diorama'),drawing=$('.site-drawing'),curtain=$('.proof-shutter')
  const folio=$('.station-letter')
  const preprint=$('.site-still'),modes=['white','ink','map','cut'].map(key=>$('[data-shade='+key+']',stage)),head=$('.site-tools span')
  const ruler=initRuler(frames,select),plot=initPlot()
  const chart=initCartography(angle=>plot.orbit(angle),select,()=>camera)
  let site=0,width=0,height=0,camera,api,ready=false,loading=false,failed=false
  let ink=false,active=false,lastScene=-1,drag,tx=0,ty=0,cut=[],liveState=''
  const assembly=$('.slice-rule'),amount=$('#stratum-gap'),readout=$('.slice-rule output'),distance=2.048
  let sliced=false,space=spread
  function setGap(v,held=false){
    space=limit(v,0,distance)
    amount.value=Math.round(100*space/distance)
    readout.value=amount.value+'%'
    amount.style.setProperty('--ratio',readout.value)
    if(sliced)send('separate',space,held)
  }
  amount.oninput=()=>setGap(+amount.value/100*distance,true)
  amount.onchange=()=>setGap(+amount.value/100*distance)
  const send=(...args)=>api?.send(...args)
  const bank=surveyQueue((id,field)=>{
    if(!api||failed)return false
    send('samples',id,field)
    return true
  })
  const scope=magnifier(view,()=>({site,w:width,h:height,camera,cut:sliced,still:failed,
    enabled:active&&width&&height&&link()&&!chart.expanded}),({power,x,y},tracking)=>{
      send('dolly',power,x,y,tracking)
      if(!ready&&width&&height)projectDrawing()
    },()=>{drag=null;view.classList.remove('spinning')})
  const state=()=>({reduced:p.reduce,trace:ink})
  const link=()=>route()==='home'&&!stage.classList.contains('scenic')&&!document.hidden&&!popup()
  const transit=surveyProbe($('.plot'))
  const sky=()=>transit(site,width,height,stage.dataset.shape==='portrait',link()&&!chart.expanded&&!sliced,p.reduce,clean())
  function projectDrawing(){
    const framing=scope.lens
    const ratio=height*framing.power/camera.height
    const base=sliced?sliceView[site]:settings[site]
    const paper=sliced?sliceStill:still
    const scale=ratio*(sliced?base.height:still.height)/paper.lines,w=paper.width*scale,h=paper.lines*scale
    const x=(camera.x+framing.x)*width-paper.x*w,y=(camera.y+framing.y)*height-paper.y*h+(camera.focus-base.focus)*ratio*(sliced?Math.cos(base.up):framingOffset(site))
    // 浏览器布局会把四条边分别吸附到像素，细拉索在首帧交接时容易错半根线。
    // 只变换一次，保留同一相机的亚像素落点。
    preprint.style.cssText='left:0;top:0;width:'+paper.width+'px;height:'+paper.lines+'px;transform-origin:0 0;transform:matrix('+[scale,0,0,scale,x,y]+')'
    plot.orbit(base.yaw)
    bearing(base.yaw)
  }
  function stillFrame(){
    const label=frames[site][0]+(sliced?'分层':'')+(ink?'线稿':'白模')
    preprint.alt=label
    const key=site+'/'+ink+'/'+sliced
    if(preprint.dataset.plate!==key){
      const src=siteImage(site,ink,sliced)
      if(preprint.getAttribute('src')!==src)preprint.src=src
      preprint.dataset.plate=key
    }
    view.classList.remove('rendered')
    preprint.hidden=false
    if(width&&height)projectDrawing()
  }
  function bearing(yaw){
    const str=String(cycle(Math.round(yaw*180/Math.PI),360)).padStart(3,'0')+'°'
    if(head.textContent!==str)head.textContent=str
  }
  function lost(){
    failed=true;ready=false;bank.stop()
    view.dataset.renderer='still'
    scope.label()
    view.removeAttribute('aria-busy')
    stage.classList.add('print-only');assembly.hidden=true
    stillFrame()
    window.dispatchEvent(new Event('drawingready'))
  }
  function receive(data){
    if(data.site!==site||data.cut!==sliced||!active||!data.frame)return
    if(!ready||data.ready){
      ready=true;view.removeAttribute('aria-busy')
      view.classList.add('rendered')
      prepareRelief()
      preprint.hidden=true
      window.dispatchEvent(new Event('drawingready'))
    }
    plot.orbit(data.angle)
    bearing(data.angle)
  }
  // 优先交付文字、首帧模型和可操作入口，再逐层显影日轮、测图和实时照明。
  // 在没有 PerformancePaintTiming 的内核里用两次 rAF，页面不会等待网络或计时器。
  let firstPaint=false
  function print(){
    if(firstPaint)return
    firstPaint=true
    if(active)measure()
    stage.classList.add('printed')
    window.dispatchEvent(new Event('drawingpaper'))
    if(active){
      animate($('.plot'),[{opacity:.05},{opacity:1}],512,0,glide)
      animate($('.sun'),[{scale:'.57',rotate:'-14deg'},{scale:'1',rotate:'0deg'}],792,0,settle)
      run();install()
    }
  }
  if(window.PerformanceObserver?.supportedEntryTypes?.includes('paint')){
    const observer=new PerformanceObserver(list=>{
      if(list.getEntries().length){observer.disconnect();print()}
    })
    observer.observe({type:'paint',buffered:true})
    // 有些嵌入式浏览器不回报首屏时间，保留一个按照可见帧计数的后备路径。
    let remaining=7
    requestAnimationFrame(function again(){
      if(firstPaint)return
      if(--remaining>0)requestAnimationFrame(again)
      else{observer.disconnect();print()}
    })
  }else requestAnimationFrame(()=>requestAnimationFrame(print))
  let installed=false
  function install(){
    if(!firstPaint||!api||failed||installed)return
    installed=true
    bank.flush()
    send('resize',width,height,devicePixelRatio||1,camera)
    send('setState',state())
    send('show',site,1,true)
    if(sliced)send('separate',space)
    const {power,x,y}=scope.lens
    if(power>1)send('dolly',power,x,y,true)
    send('activate',active)
    rotate()
  }
  function run(){
    // 只预先创建离屏上下文。完整几何的装配仍从纸面出现后开始。
    if(!firstPaint&&(!window.Worker||!window.OffscreenCanvas||!HTMLCanvasElement.prototype.transferControlToOffscreen))return
    if(api||loading||failed)return
    loading=true
    view.setAttribute('aria-busy','true')
    loadStudio().then(()=>{
      try{
        api=window.FieldArchitecture(view,lost,receive)
        install()
      }catch{lost()}
    },lost)
  }
  function rotate(){
    if(!active||!api||failed)return
    const parallax=p.parallax&&!p.reduce&&!clean()&&!drag&&scope.lens.power===1
    const dx=parallax?-eye.x*.053:0
    const dy=parallax?-eye.y*.028:0
    send('rotate',tx+dx,ty+dy,!!drag)
  }
  const value=(v,lo,hi)=>v<lo?lo+resist(v-lo,.167):v>hi?hi+resist(v-hi,.167):v
  const release=e=>{
    if(scope.up(e))return
    if(!drag||drag.id!==e.pointerId)return
    if(!p.reduce&&e.type==='pointerup'&&e.timeStamp-drag.time<75){
      tx+=sliced?limit(drag.vx*.131,-1.466,1.466):limit(drag.vx*.076,-.136,.136)
      if(!sliced)ty+=limit(drag.vy*.062,-.074,.074)
    }
    if(sliced)setGap(space)
    else{tx=limit(tx,-.644,.651);ty=limit(ty,-.145,.294)}
    const tap=!drag.moved&&e.type==='pointerup'
    drag=null;view.classList.remove('spinning');rotate()
    if(clean()&&tap)window.dispatchEvent(new Event('showcontrols'))
  }
  function reset(){
    scope.recenter()
    tx=sliced?nearestAngle(tx,0,Math.PI*2):0;ty=0
    if(sliced)setGap(spread)
    drag=null;view.classList.remove('spinning');rotate()
  }
  view.onpointerdown=e=>{
    if(scope.down(e))return
    if(!active||e.button||!e.isPrimary||drag)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,time:e.timeStamp,vx:0,vy:0,a:tx,b:ty,gap:space}
    view.setPointerCapture(e.pointerId)
  }
  view.onpointermove=e=>{
    if(scope.drag(e))return
    if(failed||!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<3)return
    if(!drag.moved)view.classList.add('spinning')
    drag.moved=true
    const k=(sliced?5.91:1.54)/Math.max(277,Math.min(width,height)*.823)
    const dt=Math.max(.006,(e.timeStamp-drag.time)*.001)
    if(sliced){
      tx=drag.a-dx*k
      setGap(drag.gap-dy/Math.max(106,height*.275),true)
    }else{
      tx=value(drag.a-dx*k,-.644,.651)
      ty=value(drag.b+dy*k*.742,-.145,.294)
    }
    drag.vx=(drag.px-e.clientX)*k/dt
    drag.vy=(e.clientY-drag.py)*k*.742/dt
    drag.px=e.clientX;drag.py=e.clientY;drag.time=e.timeStamp
    rotate()
  }
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=release
  view.ondblclick=reset
  $('.reset-site').onclick=reset
  view.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!active)return
    const key=e.key.toLowerCase()
    const delta={a:[-.115,0],d:[.115,0],w:[0,.064],s:[0,-.064]}[key]
    if(delta){
      if(sliced){tx+=delta[0]*2.4;setGap(space+delta[1]*2.523)}
      else{tx=limit(tx+delta[0],-.644,.651);ty=limit(ty+delta[1],-.145,.294)}
      e.preventDefault();rotate()
    }else if(key==='home'){e.preventDefault();reset()}
  }

  function measure(size){
    // 初次布置等到容器给出尺寸，避免导航和立体总图分别触发一次整页排版。
    if(!size&&!firstPaint&&!width){
      // 在首帧或字体尚未到位时先定工具栏朝向。读取视口即可，
      // 不用为尚未安装的三维画布强制整页排版。
      if(!stage.hidden)stage.dataset.shape=sheetShape(innerWidth,innerHeight)
      return
    }
    const w=size?.width??view.clientWidth,h=size?.height??view.clientHeight
    if(!w||!h)return
    const shape=sheetShape(w,h)
    if(stage.dataset.shape!==shape)stage.dataset.shape=shape
    const next=composition(site,w,h,clean(),sliced)
    if(w!==width||h!==height||camera?.height!==next.height||camera?.x!==next.x||camera?.focus!==next.focus||camera.cut!==next.cut){
      width=w;height=h;camera=next
      send('resize',width,height,devicePixelRatio||1,camera)
      scope.resize()
    }
    sky()
    if(!ready)projectDrawing()
  }
  function updateMode(){
    const map=chart.expanded,negative=ink&&!map,key=map?'map':ink?'ink':'white'
    const change=stage.dataset.mode!==key||stage.classList.contains('sliced')!==(sliced&&!map)
    stage.dataset.mode=key
    stage.classList.toggle('sliced',sliced&&!map)
    assembly.hidden=!sliced||map||failed
    scope.label()
    document.body.classList.toggle('night-plan',negative&&route()==='home'&&!stage.classList.contains('scenic'))
    modes.forEach((el,i)=>el.setAttribute('aria-pressed',i===3?sliced&&!map:i===(map?2:ink?1:0)))
    if(change){
      plot.change(site,negative)
      for(const el of modes)if(el.getAttribute('aria-pressed')==='true')
        animate($('i',el),[{rotate:'-16deg',scale:'.45'},{rotate:'0deg',scale:'1'}],490,0,settle)
    }
    drawing.inert=map
    $('.site-tools').hidden=map
    $('[data-tray="building"]').hidden=map
  }
  function mode(next){
    const isMap=chart.expanded
    if(next===ink&&!isMap)return
    ink=next
    if(isMap)chart.view(false)
    updateMode();send('setState',state())
    if(!ready||failed)stillFrame()
    say((ink?'线稿':'白模')+'视图')
  }
  function layers(){
    if(chart.expanded){chart.view(false);if(sliced)return}
    scope.recenter(true)
    sliced=!sliced;ready=false;drag=null;tx=ty=0
    updateMode();measure()
    stillFrame()
    send('show',site,sliced?-1:1,false,Date.now())
    setGap(spread)
    reveal(sliced?1:-1)
    say(sliced?(failed?'地形分层静态预览':'地形分层，横拖旋转，竖拖调整层间距'):'返回完整建筑')
  }
  modes[3].onclick=layers
  modes[0].onclick=()=>mode(false)
  modes[1].onclick=()=>mode(true)
  document.addEventListener('keydown',e=>{
    if(route()!=='home'||stage.classList.contains('scenic')||popup()||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.target.matches('input'))return
    if(e.key.toLowerCase()==='c'){e.preventDefault();layers();beep();return}
    if(e.key.toLowerCase()==='l'){
      e.preventDefault();mode(chart.expanded?true:!ink);beep()
    }
  })
  function sync(){
    const visible=link()
    updateMode()
    const enabled=visible&&!chart.expanded
    const next=[enabled,p.reduce,p.parallax,ink,sliced,site,clean()].join('/')
    if(!visible||!enabled){
      scope.pause()
      if(chart.expanded||route()!=='home')scope.recenter(true)
      if(drag){drag=null;view.classList.remove('spinning')}
    }
    if(visible)measure()
    else sky()
    if(enabled&&!failed)bank.start(site)
    if(enabled){run();install()}
    if(liveState===next)return
    liveState=next
    active=enabled
    send('setState',state());send('activate',active)
    if(active)rotate()
  }
  function reveal(direction){
    cut.forEach(job=>job.cancel())
    cut=[]
    if(p.reduce||chart.expanded)return
    const s=direction<0?-1:1
    const slide=animate(curtain,[
      {transform:'translateX('+(-s*98)+'%) skewX(-13deg)',opacity:0},
      {transform:'translateX('+(-s*46)+'%) skewX(-13deg)',opacity:.9,offset:.38},
      {transform:'translateX('+(s*76)+'%) skewX(-13deg)',opacity:0}
    ],704,0,glide)
    const reveal=animate(view,[
      {clipPath:s>0?'polygon(0 0,0 0,0 100%,0 100%)':'polygon(100% 0,100% 0,100% 100%,100% 100%)',translate:(s*12)+'% 0'},
      {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',translate:'0% 0'}
    ],566,0,glide)
    cut=[slide,reveal].filter(Boolean)
  }
  function show(n,delta=0){
    if(lastScene===n)return
    scope.recenter(true)
    site=n;lastScene=n
    stage.dataset.climate=number(n+1)
    folio.textContent=number(n+1)
    if(delta&&!sliced&&!chart.expanded&&!clean()){
      const sign=Math.sign(delta)
      animate(folio,[{translate:sign*26+'% 7%',opacity:.04},{translate:-sign*1.2+'% -.5%',offset:.79},{translate:'0 0'}],727,0,glide)
    }
    tx=ty=0;drag=null;ready=false
    measure()
    stillFrame()
    plot.change(site,ink&&!chart.expanded)
    ruler(site);chart.show(site)
    send('show',site,Math.sign(delta),!delta,Date.now())
    if(sliced)send('separate',space)
    if(delta){reveal(delta);rotate()}
  }
  show(0)
  // 类型切换也会改变同层标题、工具条和过境线的尺寸。在观察回调里直接
  // 写 data-shape 会让 WebKit 在同一轮布局里再次排这些元素。
  let fitting=0
  // 窗口本身的横竖切换在浏览器分发 resize 时就更新，避免把竖版标题
  // 留在横屏的第一帧。容器单独变化由后面的观察器兜底。
  addEventListener('resize',()=>{
    if(!stage.hidden){
      cancelAnimationFrame(fitting)
      measure()
    }
  })
  new ResizeObserver(([box])=>{
    cancelAnimationFrame(fitting)
    const size=box.contentRect
    if(!size.width||!size.height)return
    if(stage.dataset.shape===sheetShape(size.width,size.height))measure(size)
    else fitting=requestAnimationFrame(()=>measure(size))
  }).observe(view)
  window.addEventListener('fieldstate',sync)
  window.addEventListener('fieldsettings',sync)
  window.addEventListener('fieldview',()=>{if(!drag)rotate()})
  document.addEventListener('visibilitychange',sync)
  queueMicrotask(sync)
  return {show,openMap(){
    chart.view(true)
    $('.map-signs [aria-pressed=true]')?.focus({preventScroll:true})
  }}
}
