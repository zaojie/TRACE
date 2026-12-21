import {rendererFactory} from 'virtual:renderer'

// Worker 和主线程共用同一份构建产物，支持 file:// 离线运行。
function workerMain(api,key){
  let engine
  self.onmessage=({data})=>{
    try{
      if(data.op==='init')engine=api[key](data.canvas,m=>self.postMessage(m),data.sky)
      else if(engine)engine[data.op](...data.args)
    }catch(err){self.postMessage({error:err.message})}
  }
}
function newCanvas(){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.style.visibility='hidden'
  return canvas
}

let engineModule
// 各视图只保持自己的最后一次参数。创建工作线程失败时，换一张画布在主线程重播。
function mount(view,key,onLost,onMessage){
  let canvas=newCanvas(),worker,objectUrl,local,dead=false,ready=false
  const sky=key==='createDiorama'?undefined:window.fieldLights
  const last=new Map()
  function releaseWorker(){
    worker?.terminate();worker=null
    if(objectUrl)URL.revokeObjectURL(objectUrl)
    objectUrl=null
  }
  function fail(){
    if(dead)return
    dead=true;releaseWorker();canvas.remove()
    view.dataset.renderer='still'
    onLost()
  }
  function report(message){
    if(dead)return
    if(message==='lost'||message.lost){fail();return}
    if(message.error){fallbackToMain();return}
    if(!ready&&(message==='ready'||message.frame)){
      if(objectUrl)URL.revokeObjectURL(objectUrl)
      objectUrl=null;ready=true
      canvas.style.visibility='visible'
      view.dataset.renderer=worker?'worker':'main'
    }
    onMessage(message)
  }
  function send(op,...args){
    if(dead)return
    if(['resize','setState','show','activate'].includes(op))last.set(op,args)
    if(worker)worker.postMessage({op,args},op==='samples'?[args[1].buffer]:[])
    else if(local){
      try{local[op](...args)}catch{fail()}
    }
  }
  function fallbackToMain(){
    if(dead)return
    if(local||ready){fail();return}
    releaseWorker()
    const previous=canvas
    canvas=newCanvas()
    previous.replaceWith(canvas)
    try{
      engineModule??=rendererFactory()
      local=engineModule[key](canvas,report,sky)
      for(const op of ['resize','setState','show','activate'])if(last.has(op))local[op](...last.get(op))
    }catch{fail()}
  }
  view.append(canvas)
  view.dataset.renderer='starting'
  if(typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&canvas.transferControlToOffscreen){
    try{
      const code=['(',workerMain.toString(),')((',rendererFactory.toString(),')(),',JSON.stringify(key),');']
      objectUrl=URL.createObjectURL(new Blob(code,{type:'text/javascript'}))
      const thread=new Worker(objectUrl,{name:key==='createDiorama'?'建筑总图':key==='createRecorder'?'纸带记录仪':'三维展台'})
      worker=thread
      worker.onmessage=e=>{if(thread===worker)report(e.data)}
      worker.onerror=e=>{e.preventDefault();if(thread===worker)fallbackToMain()}
      const remote=canvas.transferControlToOffscreen()
      worker.postMessage({op:'init',canvas:remote,sky},[remote])
    }catch{fallbackToMain()}
  }else fallbackToMain()
  return {send,get dead(){return dead}}
}

export function FieldStudio(view,onLost,onReady,onFrame){
  let active=false,drag=null,observer,pinch=null
  const points=new Map()
  const framing={scale:1,x:0,y:0}
  const restore=()=>setZoom(1,0,0)
  function setZoom(scale,x,y,live=false){
    if(!view.clientWidth||!view.clientHeight)scale=1
    const w=view.clientWidth||1,h=view.clientHeight||1
    const max=.485*(scale-1)*Math.min(w,h)
    const clamp=(v,r)=>Math.max(-r,Math.min(r,v))
    framing.scale=scale
    framing.x=clamp(x,max/w);framing.y=clamp(y,max/h)
    api.send('dolly',scale,framing.x,framing.y,live)
    view.dispatchEvent(new CustomEvent('modelzoom',{detail:scale}))
  }
  const relative=(x,y)=>{
    const b=view.getBoundingClientRect()
    return [(x-b.x)/b.width-.5,(y-b.y)/b.height-.5]
  }
  // 保持指下的投影点不动。两指中点在屏幕中移动时同时平移画面。
  const zoom=(source,amount,from=[0,0],to=from,live=false)=>{
    const next=Math.max(1,Math.min(2.8,source.scale*amount))
    if(next>1)stopAuto()
    setZoom(next,to[0]-(from[0]-source.x)*next/source.scale,to[1]-(from[1]-source.y)*next/source.scale,live)
  }
  const measurePair=()=>{
    const [a,b]=points.values()
    return {center:relative((a.x+b.x)*.5,(a.y+b.y)*.5),gap:Math.max(7,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  const touch=(e,pending=false)=>({x:e.clientX,y:e.clientY,id:e.pointerId,t:e.timeStamp,vx:0,vy:0,pending,moved:pending})
  let state={auto:false,reduced:false,parts:false,cloud:false}
  const api=mount(view,'createRenderer',()=>{observer?.disconnect();onLost()},message=>{
    if(message==='ready')onReady()
    else onFrame?.(message)
  })
  const {send}=api
  function resize(){
    const w=view.clientWidth,h=view.clientHeight
    if(w&&h){
      send('resize',w,h,devicePixelRatio||1)
      if(framing.scale!==1)setZoom(framing.scale,framing.x,framing.y,true)
    }
  }
  const setState=next=>{state=next;send('setState',next)}
  const show=i=>send('show',i)
  function activate(on){
    if(api.dead||active===on)return
    active=on
    if(on)resize()
    else{drag=pinch=null;points.clear()}
    send('activate',on)
  }
  function stopAuto(){
    if(state.auto)view.dispatchEvent(new Event('manualrotate'))
  }
  view.addEventListener('pointerdown',e=>{
    if(e.button||!active||api.dead||points.size>1)return
    const item=touch(e)
    points.set(e.pointerId,item)
    view.setPointerCapture(e.pointerId)
    if(points.size===2){
      pinch={...measurePair(),start:{...framing}}
      drag=null;send('rotate',0,0,false)
      return
    }
    drag=item
  })
  view.addEventListener('pointermove',e=>{
    const item=points.get(e.pointerId)
    if(!item)return
    const dx=e.clientX-item.x,dy=e.clientY-item.y
    if(pinch){
      item.x=e.clientX;item.y=e.clientY;item.moved=true
      const next=measurePair()
      zoom(pinch.start,next.gap/pinch.gap,pinch.center,next.center,true)
      return
    }
    if(item!==drag||Math.abs(dx)+Math.abs(dy)<(drag.moved?1:3))return
    drag.moved=true
    stopAuto()
    if(framing.scale>1&&(e.shiftKey||drag.pending)){
      setZoom(framing.scale,framing.x+dx/view.clientWidth,framing.y+dy/view.clientHeight,true)
      drag.vx=drag.vy=0
    }else{
      const k=(Math.PI*1.8)/Math.min(view.clientWidth,view.clientHeight)/Math.sqrt(framing.scale)
      send('rotate',dx*k,dy*k,true)
      const dt=Math.max(7,e.timeStamp-drag.t)
      drag.vx=.44*drag.vx+.56*dx*k/dt
      drag.vy=.44*drag.vy+.56*dy*k/dt
    }
    drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp
  })
  const letGo=e=>{
    if(!points.delete(e.pointerId))return
    if(pinch){
      pinch=null
      drag=points.values().next().value
      if(drag){drag.pending=drag.moved=true;drag.vx=drag.vy=0}
      return
    }
    if(!drag||drag.id!==e.pointerId)return
    const speed=Math.hypot(drag.vx,drag.vy)
    const momentum=!state.reduced&&e.type==='pointerup'&&e.timeStamp-drag.t<88
    const gain=momentum?Math.min(115,1.12/(speed+.0001)):0
    send('rotate',drag.vx*gain,drag.vy*gain,false)
    if(!drag.moved&&e.type==='pointerup'&&document.body.classList.contains('clean'))window.dispatchEvent(new Event('showcontrols'))
    drag=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,letGo)
  view.addEventListener('wheel',e=>{
    if(!active||api.dead||e.metaKey||e.ctrlKey||!e.deltaY)return
    e.preventDefault()
    const amount=Math.min(180,Math.max(-180,e.deltaY*(e.deltaMode?30:1)))
    zoom(framing,Math.exp(-amount*.00222),relative(e.clientX,e.clientY))
  },{passive:false})
  view.addEventListener('keydown',e=>{
    if(!active||api.dead||e.metaKey||e.altKey||e.ctrlKey)return
    const key=e.key.toLowerCase()
    if(key==='+'||key==='='||key==='-'||key==='0'){
      e.preventDefault()
      if(key==='0')restore();else zoom(framing,key==='-'?1/1.2:1.2)
      return
    }
    if(!['w','a','s','d'].includes(key))return
    stopAuto();e.preventDefault()
    send('rotate',key==='a'?-.23:key==='d'?.23:0,key==='w'?-.23:key==='s'?.23:0,false)
  })
  if(!api.dead){
    observer=new ResizeObserver(resize)
    observer.observe(view)
  }
  return {setState,show,activate,restore,review:(pixels,setting)=>send('review',pixels,setting),reset:()=>{restore();send('reset')},
    align:(x,y)=>{restore();send('align',x,y)}}
}

window.FieldStudio=FieldStudio
window.FieldArchitecture=(view,onLost,onFrame)=>mount(view,'createDiorama',onLost,onFrame)
window.FieldRecorder=(view,onLost,onFrame)=>mount(view,'createRecorder',onLost,onFrame)
