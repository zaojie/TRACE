import {$,$$,clamp,p,animate,route,popup} from './runtime.js'
import {Spring,runner,bounce,snap,settle} from './kinetics.js'

function surfaceTilt(node){
  const x=new Spring(0,4.3,.68,.002),y=new Spring(0,4.3,.68,.002)
  let hovering=false
  const tick=runner(dt=>{
    const u=x.step(dt),v=y.step(dt)
    if(!node.offsetWidth||!(hovering||x.moving||y.moving)){
      clear();return false
    }
    node.style.transform='perspective(680px) rotateX('+(-v*9)+'deg) rotateY('+(u*8)+'deg)'
    node.style.setProperty('--shine',50+u*52+'%')
    node.style.setProperty('--pitch',50+v*65+'%')
    return x.moving||y.moving
  })
  function clear(){
    x.snap(0);y.snap(0);hovering=false
    node.style.removeProperty('transform')
    node.style.removeProperty('--shine');node.style.removeProperty('--pitch')
    tick.stop()
  }
  node.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||p.reduce||!p.parallax||e.buttons)return
    const b=node.getBoundingClientRect()
    hovering=true
    x.target=clamp(((e.clientX-b.left)/b.width-.5)*2,-1,1)
    y.target=clamp(((e.clientY-b.top)/b.height-.5)*2,-1,1)
    tick()
  })
  node.addEventListener('pointerleave',()=>{
    hovering=false
    if(!x.moving&&!y.moving&&!x.value&&!y.value)return
    x.target=y.target=0
    tick()
  })
  for(const event of ['blur','fieldsettings','fieldstate'])addEventListener(event,clear)
}

export function initTactile(){
  for(const n of $$('.launch,.model-buttons button,.action'))surfaceTilt(n)
  // 利用独立 scale 通道反馈按压，同时保留各部件自己的世界坐标和倾斜角。
  const taps=new WeakMap()
  const pressTarget=el=>el?.closest?.('button,a')
  let pressed=null
  function fire(el,down){
    if(!el||el.disabled||p.reduce||!el.offsetWidth||el.matches('.sheet,.id-badge,[data-place],.dial-active,.nav-trigger'))return
    const scale=el.matches('.icon-button,.close,.round-set button')?.82:.945
    const current=getComputedStyle(el).scale
    const before=current==='none'?1:parseFloat(current)
    taps.get(el)?.cancel()
    const a=down?animate(el,[{scale:String(before)},{scale:String(scale)}],112,0,settle)
      :animate(el,[{scale:String(Math.min(scale+.03,before))},{scale:'1'}],460,0,bounce)
    if(a){
      if(down)a.effect.updateTiming({fill:'forwards'})
      taps.set(el,a)
    }
  }
  const press=target=>{pressed=pressTarget(target);fire(pressed,true)}
  const release=()=>{
    if(!pressed)return
    if(p.reduce||!pressed.offsetWidth||pressed.disabled)taps.get(pressed)?.cancel()
    else fire(pressed,false)
    pressed=null
  }
  document.addEventListener('pointerdown',e=>{if(e.button===0)press(e.target)},{passive:true})
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,release,{passive:true})
  document.addEventListener('keydown',e=>{
    if(!e.repeat&&(e.key===' '||e.key==='Enter'))press(e.target)
  })
  document.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')release()})

  // 快捷入口与栏目共用一个图形。文字可一直阅读，图标只偏转一次。
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||p.reduce||!p.parallax)return
    const node=pressTarget(e.target)
    if(!node||node.contains(e.relatedTarget))return
    const glyph=$('[data-icon] .icon',node)
    if(glyph&&node.matches('.launch,.rail-items a,.rail-items button,.model-buttons button,.orbit [data-place]'))
      animate(glyph,[{translate:'0 2px',rotate:'-13deg',scale:'.75'},{translate:'0 0',rotate:'0deg',scale:'1'}],460,0,snap)
  },{passive:true})
  addEventListener('fieldsettings',release)
  // 操作进入弹层或切页时不能留下按下状态。
  addEventListener('fieldstate',()=>{
    if(popup()||route()!=='home')release()
  })
}
