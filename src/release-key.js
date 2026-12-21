import {route,p,popup} from './runtime.js'
import {Spring,limit,runner} from './kinetics.js'
import {opening,wide} from './aperture.js'
import {paths} from './iris-symbol.js'
import {fNumber} from './print-settings.js'

// 常态和展台光圈一致，指针靠近时预览全开状态。独立弹簧只负责图形，不拦截快门。
export function releaseKey(button){
  const petals=Array.from(button.querySelectorAll('[data-icon=exposure] svg path'))
  const ring=new Spring(opening(fNumber),4,.84,.00025)
  let over=false,held=false,prior
  const update=()=>{
    const value=limit(ring.value,0,wide)
    if(value===prior)return
    prior=value
    paths(value).forEach((d,i)=>petals[i].setAttribute('d',d))
  }
  const run=runner(dt=>{ring.step(dt);update();return ring.moving})
  function aim(){
    if(p.reduce||document.hidden||route()!=='gallery'||popup()||button.disabled){
      over=held=false
      run.stop();ring.snap(opening(fNumber));update()
      return
    }
    ring.target=held?0:over?wide:opening(fNumber)
    if(ring.moving)run()
    else update()
  }
  const clear=()=>{held=false;over=false;aim()}
  button.addEventListener('pointerenter',e=>{over=e.pointerType!=='touch';aim()})
  button.addEventListener('pointerdown',e=>{if(!e.button){held=true;aim()}})
  button.addEventListener('pointerup',()=>{held=false;aim()})
  for(const event of ['pointerleave','pointercancel','blur'])button.addEventListener(event,clear)
  for(const event of ['fieldstate','fieldsettings'])addEventListener(event,aim)
  document.addEventListener('visibilitychange',clear)
  new MutationObserver(aim).observe(button,{attributes:true,attributeFilter:['disabled']})
  aim()
}
