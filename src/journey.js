import {stations} from './region.js'
import {cycle} from './runtime.js'

// 站点是一趟浏览里的位置，栏目是视角。仅保存站号供刷新时恢复，
// 私人文字、草稿和编辑状态不进入路由或浏览历史。
const initial=history.state?.station
export const scenicAddress=()=>!location.hash||location.hash==='#home/route'
let current=Number.isInteger(initial)&&stations[initial]?initial:scenicAddress()?1:0
const listeners=new Set()
export const here=()=>current
export function onStation(listener){
  listeners.add(listener)
  listener(current,0)
  return ()=>listeners.delete(listener)
}
function rememberStation(){
  if(history.state?.station===current)return
  try{history.replaceState({...history.state,station:current},'')}catch{}
}
export function arrive(index,delta=index-current){
  if(!Number.isInteger(index))return
  const next=cycle(index,stations.length)
  if(current===next)return
  current=next
  rememberStation()
  for(const refresh of listeners)refresh(current,delta)
}
export function wayfinding(){
  // 前进与后退只换栏目。把沿用的站号记到这一个历史条目，避免刷新后跳回旧站。
  addEventListener('hashchange',rememberStation)
  onStation(index=>{
    const stop=stations[index]
    for(const el of document.querySelectorAll('[data-location-name]')){
      el.textContent=el.dataset.locationName==='short'?stop.short:stop.name
    }
    for(const el of document.querySelectorAll('[data-location-id]'))el.textContent=stop.code
    document.body.dataset.station=stop.code
  })
}
