import source from 'virtual:etch-worker'
import {develop} from './etch.js'

// 所有版都用同一组像素和轮廓。支持离屏绘制时把套印放到后台，不能交给工作线程时就地显影。
const requests=new Map()
let worker,id=0,cooldown,fail=false
function stop(){
  clearTimeout(cooldown)
  worker?.terminate()
  worker=null
  for(const done of requests.values())done(null)
  requests.clear()
}
function start(){
  if(worker)return worker
  if(fail||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap!=='function')return
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  try{
    worker=new Worker(url,{name:'底片显影'})
    worker.onmessage=({data:{id,parts}})=>{
      const done=requests.get(id)
      if(done)done(parts)
      else parts?.forEach(v=>v.close())
      requests.delete(id)
      if(!requests.size)cooldown=setTimeout(stop,30000)
    }
    worker.onerror=e=>{e.preventDefault();fail=true;stop()}
    return worker
  }finally{URL.revokeObjectURL(url)}
}
async function process(n,back,front){
  const printer=start()
  if(!printer)return
  clearTimeout(cooldown)
  const [distance,object]=await Promise.all([back.naturalWidth?createImageBitmap(back):null,createImageBitmap(front)])
  const list=distance?[distance,object]:[object]
  if(printer!==worker){list.forEach(v=>v.close());return}
  return new Promise(resolve=>{
    const ticket=++id
    const timer=setTimeout(()=>{if(requests.has(ticket)){fail=true;stop()}},4500)
    requests.set(ticket,value=>{clearTimeout(timer);resolve(value)})
    try{
      worker.postMessage({n,distance,object,id:ticket},list)
    }catch{
      list.forEach(v=>v.close());fail=true;stop()
    }
  })
}
function plate(bitmap,kind){
  let node=bitmap
  if(!(node instanceof HTMLCanvasElement)){
    node=document.createElement('canvas')
    node.width=bitmap.width;node.height=bitmap.height
    const zeroCopy=node.getContext('bitmaprenderer')
    if(zeroCopy)zeroCopy.transferFromImageBitmap(bitmap)
    else{node.getContext('2d').drawImage(bitmap,0,0);bitmap.close()}
  }
  node.className=kind
  return node
}
const history=new WeakMap()
async function make(n,layer){
  const back=layer.querySelector('.distance'),front=layer.querySelector('.scene-art')
  let sheets
  try{sheets=await process(n,back,front)}catch{fail=true;stop()}
  if(!layer.isConnected){
    sheets?.forEach(v=>v.close())
    return
  }
  layer.dataset.develop=sheets?'worker':'main'
  if(!sheets)sheets=develop(n,back,front)
  const holder=document.createElement('div')
  holder.className='etch'
  holder.setAttribute('aria-hidden','true')
  const orbits=layer.querySelector('.instruments').cloneNode(true)
  holder.append(plate(sheets[0],'map-tint'),orbits,plate(sheets[1],'map-face'),plate(sheets[2],'map-toe'))
  layer.append(holder)
  return holder
}
export function prepareEtch(n,layer){
  if(!history.has(layer))history.set(layer,make(layer.dataset.mask==null?n:+layer.dataset.mask,layer))
  return history.get(layer)
}
