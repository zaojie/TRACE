import {$,p,beep} from '../runtime.js'
import {limit,Spring,runner} from '../kinetics.js'

// 档距直接映射到三处场景。拖过中线时预选，松手后换景，避免途经的画面逐一构建。
export function initRuler(frames,select){
  const bar=$('.site-ruler'),cursor=$('.site-ruler span')
  // 每两站之间排 19 根里程刻线，中心加长。五格一组，余量随画面宽度等分。
  const tickCount=20
  let marks=''
  for(let k=1;k<tickCount;k++){
    const strength=(Math.sin(Math.PI*k/tickCount)**1.2*.49+.04).toFixed(2)
    const d=k===10?'M'+k+' 0v7':k%5?'M'+k+' 1.5v4':'M'+k+' .5v6'
    marks+='<path d="'+d+'" stroke="currentColor" vector-effect="non-scaling-stroke" opacity="'+strength+'"/>'
  }
  $('div',bar).insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 40 7" preserveAspectRatio="none">'+marks+'<g transform="translate(20)">'+marks+'</g></svg>')
  const position=new Spring(0,3.14,.54,.0004)
  const stops=frames.length-1
  let current=0,drag=null,preview=-1
  const draw=()=>{
    cursor.style.left=position.value*100/stops+'%'
    cursor.style.setProperty('--lean',limit(position.velocity*1.7,-19,19)+'deg')
  }
  const tick=runner(dt=>{
    position.step(dt);draw()
    return position.moving
  })
  function to(value){
    position.target=value
    if(p.reduce){position.snap();draw()}else tick()
  }
  function slide(e){
    if(!drag||e.pointerId!==drag.id)return
    const t=limit((e.clientX-drag.left)/drag.width*stops,0,stops)
    to(t)
    const next=Math.round(t)
    if(preview===next)return
    preview=next
    bar.dataset.preview=frames[next][0]
    bar.style.setProperty('--target',preview*100/stops+'%')
    if(next!==current)beep('hover')
  }
  bar.onpointerdown=e=>{
    if(e.button||!e.isPrimary||drag)return
    const b=$('div',bar).getBoundingClientRect()
    drag={id:e.pointerId,left:b.left,width:b.width}
    position.hz=8;position.damping=.75
    preview=-1
    bar.setPointerCapture(e.pointerId)
    bar.classList.add('adjusting')
    slide(e)
  }
  bar.onpointermove=slide
  bar.onlostpointercapture=bar.onpointercancel=bar.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return
    drag=null;position.hz=3.14;position.damping=.54
    bar.classList.remove('adjusting')
    if(e.type==='pointerup'&&preview!==current){beep();select(preview-current)}
    to(current)
  }
  bar.onkeydown=e=>{
    let n=({Home:0,End:stops})[e.key]
    const step=({ArrowRight:1,ArrowLeft:-1,ArrowUp:1,ArrowDown:-1})[e.key]
    if(!step&&n===undefined)return
    e.preventDefault()
    if(n===undefined)n=limit(current+step,0,stops)
    if(n!==current){select(n-current);beep()}
  }
  bar.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return
    e.stopPropagation();e.preventDefault()
    const time=performance.now()
    if(bar.lastEvent&&time-bar.lastEvent<380)return
    bar.lastEvent=time
    const dir=Math.sign(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)
    if(dir){beep();select(dir)}
  },{passive:false})
  return index=>{
    current=index
    to(index)
    bar.setAttribute('aria-valuenow',index+1)
    bar.setAttribute('aria-valuetext',frames[index][0])
  }
}
