import {$,p,animate,number} from './runtime.js'
import {Spring,runner,limit,bounce,glide,settle} from './kinetics.js'
import clamp from './print-clamp.svg'

// 相纸被夹在中央，四角离开桌面时只移动纸面上的反射，不改显影或下载所用的画布。
export function mountPrint(dialog,paper){
  const card=$('.instant',dialog),surface=$('.emulsion',card)
  const holder=$('.paper-clamp',card),ink=$('.ink-number',dialog)
  holder.innerHTML=clamp
  const x=new Spring(0,2.93,.71),y=new Spring(0,3.15,.74),lift=new Spring(0,2.51,.68)
  const sway=new Spring(0,2.04,.34)
  const gloss=new Spring(0,3.03,.82)
  const axes=[x,y,lift,sway,gloss],entry=[]
  let start=null,moved=false,distance=1700,level=1
  function clear(){
    card.style.removeProperty('transform')
    surface.style.removeProperty('transform')
    surface.style.removeProperty('--specular')
    surface.style.removeProperty('--reflection')
  }
  const draw=runner(dt=>{
    if(!dialog.open||card.hidden||p.reduce){clear();return}
    for(const a of axes)a.step(dt)
    if(!axes.some(a=>a.moving||a.target)){clear();return}
    card.style.transform='rotate('+sway.value+'deg)'
    surface.style.transform='perspective('+distance+'px) rotateX('+(-lift.value*3.2-y.value*.85)+'deg) rotateY('+x.value*2.46+'deg)'
    surface.style.setProperty('--specular',((.5-x.value*.75+y.value*.22)*100)+'%')
    surface.style.setProperty('--reflection',Math.max(0,.082*gloss.value+.062*lift.value))
    return axes.some(a=>a.moving)
  })
  function reset(){
    draw.stop()
    for(const a of axes)a.snap(0)
    for(const a of entry.splice(0))a?.cancel()
    start=null;moved=false
    clear()
  }
  function close(){
    reset()
    card.hidden=paper.hidden=true
    ink.textContent=''
  }
  function show(n,trim){
    reset()
    ink.textContent=number(n+1)
    const rest=['-1.65deg','1.46deg','-1.38deg'][n]
    card.style.setProperty('--rest',rest)
    card.style.setProperty('--proportion',paper.width/paper.height)
    card.style.setProperty('--bite',76*trim/paper.height+'%')
    card.hidden=paper.hidden=false
    entry.push(
      animate(ink,[{opacity:0,translate:'0 5%'},{opacity:.45,translate:'0 0'}],572,0,glide),
      animate(card,[{opacity:.48,scale:'.96',rotate:n===1?'-4deg':'4deg'},{opacity:1,scale:'1',rotate:rest}],802,0,bounce),
      animate(holder,[{translate:'-50% -140%',opacity:0},{translate:'-50% -100%',opacity:1}],252,55,settle),
      animate(paper,[{filter:'brightness(.58) saturate(.38)'},{filter:'brightness(1) saturate(1)'}],632,0,glide)
    )
  }
  function track(e){
    if(p.reduce||card.hidden||!dialog.open||(!start&&(!p.parallax||e.pointerType!=='mouse'))||!e.isPrimary)return
    const b=card.getBoundingClientRect()
    distance=Math.max(640,Math.max(b.height,b.width)*2.81)
    level=Math.min(1,b.height/b.width)
    x.target=limit((e.clientX-b.x)/b.width*2-1,-1,1)
    y.target=limit((e.clientY-b.y)/b.height*2-1,-1,1)
    gloss.target=.76+Math.abs(x.target)*.24
    if(start){
      const dx=e.clientX-start.x,dy=e.clientY-start.y
      if(Math.hypot(dx,dy)>6)moved=true
      if(moved){
        sway.target=limit(-Math.atan(dx/Math.max(90,start.y-b.top)*.38)*10,-3.85,3.85)*level
        lift.target=limit(.43+Math.hypot(dx,dy)*.005,0,1)
      }
    }
    draw()
  }
  function release(){
    start=null
    for(const a of axes)a.target=0
    if(!p.reduce)draw()
  }
  card.addEventListener('pointerdown',e=>{
    moved=false
    if(p.reduce||e.button!==0||!e.isPrimary)return
    start={x:e.clientX,y:e.clientY}
    card.setPointerCapture(e.pointerId)
    track(e)
  })
  card.addEventListener('pointermove',track)
  card.addEventListener('pointerleave',()=>{if(!start)release()})
  for(const type of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(type,release)
  card.addEventListener('click',()=>{if(!moved&&dialog.open)$('.close',dialog).click()})
  addEventListener('fieldsettings',reset)
  return {show,close}
}
