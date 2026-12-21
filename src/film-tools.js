import {$,$$,clean,route,popup,animate,p,beep,say,clamp} from './runtime.js'
import {Spring,runner,settle,snap} from './kinetics.js'

export function initFilmTools(view,film,setImage){
  const track=$('.light-track'),handle=$('.compare-grip'),af=$('.af-lock')
  const modes=$$('[data-film]')
  const seam=new Spring(.43,2.65,.79,.0002)
  let mode=null,previous='raw',last=.43,width,span,offset,drag=null
  let sub=0,anim,roll
  function position(left,size,screen){
    if(screen){width=screen;span=size;offset=left}
    if(!width)return
    if(mode==='press'){film.style.setProperty('--mask','0%');return}
    if(mode!=='compare')return
    const t=clamp(seam.value,0,1),pixel=width*t
    film.style.setProperty('--mask',((pixel-offset)/span*100).toFixed(5)+'%')
    track.style.setProperty('--cut',pixel+'px')
    track.style.setProperty('--grab',clamp(pixel,25,width-25)+'px')
    const number=Math.round((1-t)*100)
    handle.setAttribute('aria-valuenow',number)
    handle.setAttribute('aria-valuetext','剪影 '+number+'%，彩色 '+(100-number)+'%')
  }
  const tick=runner(dt=>{
    if(p.reduce)seam.snap();else seam.step(dt)
    position()
    return seam.moving
  })
  function move(t,immediate=false){
    if(t>.015&&t<.985)last=t
    seam.target=clamp(t,0,1)
    if(immediate||p.reduce){seam.snap();position()}
    else tick()
  }
  let illustration=false
  function caption(active=illustration){
    illustration=active
    const label=$('#stock-name')
    label.textContent={raw:active?'海岸原画':'虚构地景',depth:active?'原画景深':'多层景深',compare:active?'原画对照':'原片对照',press:'全幅剪影'}[mode]
    label.title=active?'2.1 海岸环线原画':'AI 生成的虚构地景'
  }
  function set(modeName,first=false){
    if(modeName===mode)return
    if(mode&&mode!=='compare')previous=mode
    mode=modeName
    film.classList.toggle('raw',mode==='raw')
    film.classList.toggle('compare',mode==='compare'||mode==='press')
    $('#gallery').dataset.stock=mode
    caption()
    track.hidden=mode!=='compare'
    drag=null
    modes.forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.film===mode))
    if(mode==='press'){
      tick.stop()
      setImage.sensitise()
      position()
      say('全幅剪影')
    }else if(mode==='compare'){
      setImage.sensitise()
      seam.snap(first?last:1);position()
      move(last)
      if(!first)say('剪影对照，左右拖动分界线，双击切换全幅')
    }else{
      tick.stop()
      setImage.sensitise()
      for(const target of $$('.distance,.instruments,.near,.scene-art',film)){
        if(target.closest('.etch'))continue
        if(mode==='depth'||target.classList.contains('scene-art'))animate(target,[{opacity:.42},{opacity:1}],308,0,settle)
      }
      say(mode==='depth'?'四层景深':illustration?'海岸原画':'虚构地景')
    }
    if(!first)reset()
  }
  for(const button of modes)button.onclick=()=>{
    const next=button.dataset.film
    set(next)
  }
  function reset(){
    clearTimeout(sub)
    anim?.cancel();roll?.cancel()
    af.hidden=true
  }
  function lock(x,y){
    reset()
    af.hidden=false
    af.style.left=(view.clientWidth/2+x)+'px'
    af.style.top=(view.clientHeight/2+y)+'px'
    anim=animate(af,[{scale:'1.64',opacity:.22},{scale:'1',opacity:1}],482,0,snap)
    roll=animate(af.firstElementChild,[{rotate:'-60deg'},{rotate:'0deg'}],496,0,snap)
    sub=setTimeout(()=>{
      const fade=animate(af,[{opacity:1},{opacity:0}],170)
      const clear=()=>{af.hidden=true}
      if(fade){anim=fade;fade.finished.then(clear,()=>{})}
      else clear()
    },895)
    beep('hover')
  }
  af.innerHTML='<i></i>'
  handle.onpointerdown=e=>{
    if(e.button||!e.isPrimary||drag!==null)return
    drag={id:e.pointerId,x:e.clientX,t:seam.value}
    tick.stop()
    handle.setPointerCapture(drag.id)
    track.classList.add('gripped')
  }
  handle.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    move(drag.t+(e.clientX-drag.x)/width,true)
  }
  function release(e){
    if(e.pointerId!==drag?.id)return
    track.classList.remove('gripped')
    drag=null
    if(seam.target<.04)move(0)
    if(seam.target>.96)move(1)
  }
  handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=release
  handle.ondblclick=()=>move(seam.target===0?last:0)
  handle.onkeydown=e=>{
    const inc=e.shiftKey?.01:.05
    const steps={ArrowLeft:seam.target-inc,ArrowRight:seam.target+inc,
      ArrowUp:seam.target-inc,ArrowDown:seam.target+inc,Home:1,End:0,Enter:seam.target===0?last:0}
    if(!(e.key in steps))return
    e.stopPropagation();e.preventDefault()
    move(steps[e.key])
  }
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||route()!=='gallery'||popup()||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
    if(e.target.matches('input')||clean())return
    const key=e.key.toLowerCase()
    if(key==='c')set(mode==='compare'?previous:'compare')
    else if(key==='l')set(mode==='raw'?'depth':'raw')
    else if(key==='b'&&!$('[data-action=artwork]').hidden)$('[data-action=artwork]').click()
    else if(key==='v')$('.stack-key').click()
    else if(key==='s')$('.shutter').click()
    else if(key==='g')$('.view-tools [data-action=grid]').click()
    else if(key==='r')$('[data-action=resetZoom]').click()
    else return
    e.preventDefault()
  })
  addEventListener('fieldstate',()=>{
    reset()
    if(route()!=='gallery'||clean()||popup()){
      if(drag){drag=null;track.classList.remove('gripped')}
      tick.stop();seam.snap()
    }
  })
  set('raw',true)
  return {position,lock,reset,caption}
}
