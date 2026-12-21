import siteConfig from '../site.config.json' with {type:'json'}
import {$,p,number,animate,beep,popup,say} from './runtime.js'
import {studies} from './printworks.js'
import {Spring,limit,runner,snap} from './kinetics.js'
import {download,rasterize} from './print-export.js'

export function lightTable(detail,change){
  const frame=$('#poster'),lens=$('.loupe'),glass=$('.lens-paper'),key=$('.loupe-key')
  const save=$('.print-save'),note=$('.save-result'),line=$('.proof-line')
  const sx=new Spring(.5,6.1,.77),sy=new Spring(.5,6.1,.77)
  let using=false,drag,hold,bounds,radius,touch=false,fileName,hideNote,serial=0
  function geometry(){
    if(!frame.open)return
    const w=detail.offsetWidth,h=detail.offsetHeight
    const x=detail.offsetLeft,y=detail.offsetTop
    bounds={x,y,w,h}
    line.style.width=w+'px';line.style.height=h+'px'
    glass.style.width=w*3+'px';glass.style.height=h*3+'px'
    radius=lens.offsetWidth*.5
    if(using)paint()
  }
  function paint(){
    const {x,y,w,h}=bounds
    const u=x+w*sx.value,v=y+h*sy.value
    const cx=limit(u,radius+6,innerWidth-radius-6)
    const shift=touch?((v<radius*1.5)?1:-1)*(radius+37):0
    const cy=limit(v+shift,radius+9,innerHeight-radius-9)
    lens.style.transform='translate3d('+(cx-radius)+'px,'+(cy-radius)+'px,0)'
    const half=glass.parentElement.offsetWidth*.5
    glass.style.transform='translate3d('+(half-w*3*sx.value)+'px,'+(half-h*3*sy.value)+'px,0)'
    line.style.setProperty('--px',sx.value*100+'%');line.style.setProperty('--py',sy.value*100+'%')
  }
  const tick=runner(dt=>{
    if(!using)return false
    sx.step(dt);sy.step(dt)
    paint()
    return sx.moving||sy.moving
  })
  function aim(x,y){
    sx.target=limit(x,0,1);sy.target=limit(y,0,1)
    if(p.reduce||touch){sx.snap();sy.snap();paint()}
    else tick()
  }
  function locate(e){aim((e.clientX-bounds.x)/bounds.w,(e.clientY-bounds.y)/bounds.h)}
  function toggle(active=!using,event){
    using=active
    clearTimeout(hold)
    frame.classList.toggle('examining',using)
    key.setAttribute('aria-pressed',using)
    lens.hidden=!using
    if(!using){
      glass.replaceChildren();tick.stop()
      return
    }
    touch=event?.pointerType==='touch'
    const print=$('svg',detail).cloneNode(true)
    print.setAttribute('class','enlarged')
    glass.replaceChildren(print)
    sx.snap(.5);sy.snap(.5)
    geometry()
    if(event)locate(event)
    animate(lens,[{scale:'.48',opacity:0},{scale:'1',opacity:1}],399,0,snap)
    say('三倍校样镜。可拖动或按 W、A、S、D 调整。')
  }
  key.onclick=()=>toggle()
  detail.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    detail.setPointerCapture(e.pointerId)
    if(using){
      touch=e.pointerType==='touch';locate(e)
    }else if(e.pointerType==='touch'){
      hold=setTimeout(()=>{if(drag){drag.held=true;toggle(true,e);beep()}},304)
    }
  })
  detail.addEventListener('pointermove',e=>{
    if(drag&&drag.id!==e.pointerId)return
    if(drag&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>6)clearTimeout(hold)
    if(using){
      touch=e.pointerType==='touch'
      locate(e)
    }
  })
  function drop(e){
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,held=drag.held
    drag=null;clearTimeout(hold)
    if(held){toggle(false);return}
    if(e.type!=='pointerup')return
    if(Math.hypot(dx,dy)<8){toggle(!using,e);beep();return}
    if(!using&&Math.abs(dx)>43&&Math.abs(dx)>Math.abs(dy)*1.25){change(dx<0?1:-1);beep()}
  }
  for(const evt of ['pointerup','pointercancel','lostpointercapture'])detail.addEventListener(evt,drop)
  new ResizeObserver(geometry).observe(detail)
  addEventListener('resize',geometry)
  addEventListener('fieldstate',()=>{
    if(!frame.open){
      drag=null;clearTimeout(hold);toggle(false)
      note.hidden=true
      detail.replaceChildren()
      serial++
    }
  })
  document.addEventListener('keydown',e=>{
    if(popup()!==frame||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return
    const s=e.key.toLowerCase()
    if(s==='z'&&!e.repeat){e.preventDefault();key.click()}
    if(!using)return
    if(s==='escape'){e.preventDefault();toggle(false);return}
    if('wasd'.includes(s)){
      e.preventDefault();touch=false
      const step=e.shiftKey?.008:.043
      aim(sx.target+(s==='a'?-step:s==='d'?step:0),sy.target+(s==='w'?-step:s==='s'?step:0))
    }
  })
  function message(text){
    clearTimeout(hideNote)
    note.hidden=false;note.textContent=text
    hideNote=setTimeout(()=>note.hidden=true,2600)
  }
  save.onclick=async()=>{
    if(save.ariaBusy==='true')return
    const id=serial,name=fileName
    save.setAttribute('aria-busy','true')
    try{
      const blob=await rasterize($('svg',detail))
      download(blob,name)
      if(serial===id)message('已生成 2000 × 2800 PNG')
    }catch{
      if(serial===id)message('生成图片失败，请重试')
    }finally{save.removeAttribute('aria-busy')}
  }
  function load(i,v,site){
    const item=studies[i]
    serial++;note.hidden=true
    $('.proof-tag b').textContent=item.zh
    $('.proof-tag small').textContent=number(i+1)+'  /  '+item.en
    fileName=siteConfig.name+'-'+item.en+'-'+(site?site+'-':'')+Math.round(v)+'.png'
    geometry()
    if(using)toggle(true)
  }
  return {load}
}
