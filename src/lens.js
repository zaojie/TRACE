import {Spring,runner,limit} from './kinetics.js'
import {p,route,popup} from './runtime.js'

// 放大和位移使用相同的弹簧曲线，使焦点在每一帧都停在指尖下。
// 松手后短暂保留速度，允许轻微越过目标，但不能把图幅外的空白带进取景器。
export function opticalTrack(film,tools){
  const z=new Spring(1,4.86,.776,.00017),x=new Spring(0,4.86,.776,.04),y=new Spring(0,4.86,.776,.04)
  const pushX=new Spring(0,2.81,.61,.0007),pushY=new Spring(0,2.81,.61,.0007)
  const active=[z,x,y,pushX,pushY]
  let bounds
  function paint(){
    const {w,h,rw,rh}=bounds
    const mag=limit(z.value,1,3)
    const dx=(rw*mag-w)*.5,dy=(rh*mag-h)*.5
    const a=limit(x.value,-dx,dx),b=limit(y.value,-dy,dy)
    film.style.transform='translate(-50%,-50%) translate('+a.toFixed(3)+'px,'+b.toFixed(3)+'px) scale('+Number(mag.toFixed(6))+')'
    if(film.dataset.optical!==mag.toFixed(1))film.dataset.optical=mag.toFixed(1)
    tools.position(-dx+a,rw*mag,w)
    film.style.setProperty('--push-x',pushX.value.toFixed(4))
    film.style.setProperty('--push-y',pushY.value.toFixed(4))
  }
  const tick=runner(dt=>{
    const instant=p.reduce||route()!=='gallery'||popup()
    for(const v of active)if(instant)v.snap();else v.step(dt)
    paint()
    return !instant&&active.some(v=>v.moving)
  })
  function move(dimensions,direction,soft=false){
    bounds=dimensions
    const [cx,cy,mag]=direction
    z.target=mag;x.target=cx;y.target=cy
    if(soft&&!p.reduce)tick()
    else{z.snap();x.snap();y.snap();paint()}
  }
  function pressure(dx,dy){
    pushX.target=p.reduce||!p.parallax?0:limit(dx*.009,-1,1)
    pushY.target=p.reduce||!p.parallax?0:limit(dy*.009,-1,1)
    if(pushX.moving||pushY.moving)tick()
  }
  const rest=()=>{
    if(!bounds)return
    tick.stop()
    pushX.target=pushY.target=0
    for(const v of active)v.snap()
    paint()
  }
  return {move,pressure,rest}
}
