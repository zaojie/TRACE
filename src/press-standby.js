import source from 'virtual:press-worker'
import {preparedPlate} from './atlas-plate.js'
import {preparedRidge} from './ridge-plate.js'
import {route} from './runtime.js'

export const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn):setTimeout(fn,64)

// 只在首页画完、站点停稳后准备它的两张印版。直接打开手记或提前切页时，
// 常规制版路径依然同步可用，不会把纸架留空等后台线程。
export function standby(site,complete){
  if(typeof Worker!=='function'||navigator.deviceMemory<=2)return ()=>{}
  const printed=new Set()
  const cancel=id=>{
    printed.add(id)
    if(pending)pending.stop()
  }
  let pending,timer
  const available=id=>!printed.has(id)&&!document.hidden&&route()==='home'&&site()===id
  function press(id){
    if(!available(id)||pending)return
    let thread,timeout
    function stop(){
      if(pending?.stop!==stop)return
      clearTimeout(timeout)
      thread?.terminate()
      pending=null
    }
    try{
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      try{thread=new Worker(url,{name:'地形印版'})}
      finally{URL.revokeObjectURL(url)}
      pending={id,stop}
      timeout=setTimeout(stop,4200)
      thread.onerror=e=>{e.preventDefault();stop()}
      thread.onmessage=({data})=>{
        if(pending?.stop!==stop)return
        stop()
        if(printed.has(id))return
        preparedPlate(id,data.atlas)
        preparedRidge(id,data.ridge)
        printed.add(id)
        complete(id)
      }
      thread.postMessage(id)
    }catch{stop()}
  }
  addEventListener('drawingready',()=>{
    const id=site()
    clearTimeout(timer)
    if(pending&&pending.id!==id)pending.stop()
    if(available(id))timer=setTimeout(()=>idle(()=>press(id)),148)
  })
  return cancel
}
