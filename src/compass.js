import {$,$$,route,clean,popup,animate,beep,p} from './runtime.js'
import {limit,Spring,runner,snap,settle} from './kinetics.js'

const R=175
const radians=a=>a*Math.PI/180
const point=(r,a)=>[r*Math.sin(radians(a)),r*Math.cos(radians(a))]
const q=(r,a)=>point(r,a).map(v=>v.toFixed(2)).join(',')
function disc(){
  const arc=(r,start,end)=>'M'+q(r,start)+'A'+r+','+r+' 0 0 0 '+q(r,end)
  const targets=Array.from({length:5},(_,i)=>-68+i*34)
  const face=arc(215,-86,86)+'L'+q(22,86)+'A22,22 0 0 1 '+q(22,-86)+'Z'
  const marks=Array.from({length:83},(_,i)=>{
    const t=(i-41)*2,major=i%5===1
    return '<path d="M'+q(major?117:122,t)+'L'+q(130,t)+'" stroke-width="'+(major?1.68:.8)+'"/>'
  }).join('')
  return '<path d="'+face+'" fill="#121517" opacity=".974"/>'+
    '<g stroke="#9da1a3" fill="none" stroke-width=".75">'+
    '<path opacity=".54" d="'+arc(208,-81,81)+arc(107,-79,79)+arc(79,-70,70)+'"/>'+
    '<path d="'+arc(38,-81,81)+'" stroke="#ffeb00" stroke-width="2"/>'+
    '<path d="'+arc(111,-77,77)+'" stroke-dasharray=".6 4.2"/>'+marks+
    targets.map((t,i)=>'<path d="M'+q(137,t-17)+'L'+q(208,t-17)+'" opacity="'+(i?.6:0)+'"/>').join('')+
    '</g>'
}

export function initCompass(openDial){
  const nav=$('.rail'),btn=$('.nav-trigger'),list=$('.rail-items'),items=$$('a,button',list)
  const arm=$('.arm'),face=$('.wings'),label=$('.hub-readout')
  const angle=new Spring(-68,4.44,.595,.018)
  const names=['首页','项目档案','灵感手记','影像记录','信息终端']
  const width=()=>face.offsetWidth
  const current=()=>Math.max(0,items.findIndex(el=>el.dataset.link===route()))
  const upward=()=>getComputedStyle(nav).getPropertyValue('--direction').trim()==='-1'
  const axis=t=>t*34-68
  const ring=$('.protractor'),needle=$('.navigator i',btn)
  let expanded=false,selected=0,grip=null,defer=0,openMove=[],released=null,lastPage=route()
  function mark(){
    arm.style.rotate=-angle.value+'deg'
    // 上下两套弧共用方向变量。指针跟随短边翻转，不在每一帧强制读取布局。
    needle.style.rotate='calc(90deg + var(--direction) * '+(90-angle.value)+'deg)'
  }
  const tick=runner(dt=>{
    angle.step(dt);mark()
    return angle.moving
  })
  function focus(i,audio=false){
    if(audio&&selected!==i)beep('hover')
    selected=i
    items.forEach((el,k)=>el.classList.toggle('armed',k===i))
    label.textContent=names[i]
    angle.target=axis(i)
    if(p.reduce||!expanded){tick.stop();angle.snap();mark()}else tick()
  }
  function layout(){
    if(!expanded)return
    const size=width()/440,dir=upward()?-1:1
    items.forEach((el,i)=>{
      const [x,y]=point(R,axis(i))
      el.style.setProperty('--fan-x',x*size+'px')
      el.style.setProperty('--fan-y',y*dir*size+'px')
    })
    mark()
    return {size,dir}
  }
  function cancel(){
    openMove.forEach(a=>a.cancel());openMove=[]
  }
  function show(keyboard=false){
    if(expanded||clean()||popup())return
    document.querySelector('#scene-reel:not([hidden])')&&document.querySelector('[data-locations][aria-pressed="true"]').click()
    cancel()
    expanded=true
    nav.dataset.opened='true'
    btn.setAttribute('aria-expanded',true);btn.title='收起导航'
    if(!ring.firstElementChild)ring.innerHTML=disc()
    const {size:r,dir}=layout()
    focus(current())
    if(grip){
      // 收起时按钮在整排左侧，展开后以实际扇心接管拖动命中。
      const origin=list.getBoundingClientRect()
      grip.x=origin.x+origin.width/2;grip.y=origin.y+origin.height/2;grip.dir=dir
    }
    openMove=[animate(face,[{scale:'.23 .12',opacity:0},{scale:'1 1',opacity:1}],481,0,settle),
      ...items.map((el,i)=>{
        const [x,y]=point(R,axis(i))
        return animate(el,[{opacity:0,translate:-x*r*.855+'px '+(-y*dir*r*.855)+'px',rotate:axis(i)*.5+'deg'},
          {opacity:1,translate:'0px 0px',rotate:'0deg'}],533,Math.abs(i-selected)*29,snap)
      })].filter(Boolean)
    if(keyboard)items[selected].focus({preventScroll:true})
  }
  function shut(back=false){
    clearTimeout(defer);grip=null
    if(!expanded)return
    cancel();expanded=false
    btn.setAttribute('aria-expanded',false);btn.title='栏目转盘 (T) · 拖动快速选择 (N)'
    nav.dataset.opened='false'
    const needsReturn=back&&(!popup()||popup().contains(btn))
    if(needsReturn)btn.focus({preventScroll:true})
    focus(current())
  }
  function pick(e){
    if(!grip||e.pointerId!==grip.id)return
    const dx=e.clientX-grip.x,dy=(e.clientY-grip.y)*grip.dir
    const span=Math.hypot(dx,dy)
    if(span<6&&!grip.moved)return
    grip.moved=true
    const deg=limit(Math.atan2(dx,Math.max(.01,dy))*180/Math.PI,-68,68)
    const r=width()/440
    grip.chosen=span>r*64&&span<r*302&&dy>-5
    if(grip.chosen)focus(limit(Math.round((deg+68)/34),0,4),true)
    else focus(current())
  }
  btn.onpointerdown=e=>{
    if(e.button||!e.isPrimary||grip)return
    const opened=expanded
    const b=btn.getBoundingClientRect()
    if(!opened)defer=setTimeout(()=>{
      if(!grip)return
      show()
      beep('menu')
    },286)
    grip={id:e.pointerId,x:b.left+b.width*.5,y:b.top+b.height*.5,dir:upward()?-1:1,
      moved:false,chosen:false,opened,originX:e.clientX,originY:e.clientY}
    btn.setPointerCapture(e.pointerId)
  }
  btn.onpointermove=e=>{
    if(grip&&!grip.moved&&Math.hypot(e.clientX-grip.originX,e.clientY-grip.originY)<6)return
    if(grip&&!expanded){
      clearTimeout(defer);show()
    }
    pick(e)
  }
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
    if(!grip||e.pointerId!==grip.id)return
    const prev=grip
    grip=null;clearTimeout(defer)
    if(e.type!=='pointerup'){shut();return}
    released={x:e.clientX,y:e.clientY,time:e.timeStamp}
    if(prev.moved&&prev.chosen)items[selected].click()
    else if(prev.opened||prev.moved)shut(true)
    else if(!expanded)openDial()
  }
  // 松手已完成选择。指针下方刚弹出的扇片不应接到这一次触摸补发的点击。
  document.addEventListener('pointerdown',()=>released=null,true)
  document.addEventListener('click',e=>{
    if(!released||!e.isTrusted||!e.detail)return
    const last=released
    released=null
    if(e.timeStamp-last.time>700||Math.hypot(e.clientX-last.x,e.clientY-last.y)>12)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(expanded){
      focus(current())
      btn.focus({preventScroll:true})
    }
  },true)
  btn.onclick=e=>{
    e.stopPropagation()
    if(expanded){shut(true);beep('back')}
    else openDial()
  }
  btn.onkeydown=e=>{
    if(!expanded&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
      e.preventDefault();show(true)
    }
  }
  items.forEach((item,i)=>{
    item.addEventListener('pointermove',e=>{
      if(expanded&&e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents&&!grip&&(e.movementX||e.movementY)&&selected!==i)focus(i,true)
    })
    item.addEventListener('focus',()=>{if(expanded&&!released)focus(i)})
    item.addEventListener('click',()=>queueMicrotask(()=>shut()))
  })
  $('.nav-shade').onpointerdown=e=>{e.preventDefault();e.stopPropagation()}
  $('.nav-shade').onclick=e=>{e.stopPropagation();shut(true);beep('back')}
  document.addEventListener('focusin',e=>{if(expanded&&!e.target.closest('.compass'))shut()})
  document.addEventListener('keydown',e=>{
    released=null
    if(e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented||popup()||clean()||e.isComposing||e.keyCode===229||e.target.closest?.('textarea,input,[contenteditable]'))return
    if(e.key.toLowerCase()==='n'&&!e.repeat&&!e.target.matches('input')){
      e.preventDefault()
      if(expanded)shut(true)
      else show(true)
      beep('menu');return
    }
    if(!expanded)return
    if(e.key==='Escape'){shut(true);beep('back');e.preventDefault();return}
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]
    if(step||e.key==='End'||e.key==='Home'){
      e.preventDefault()
      const i=step?(selected+step+items.length)%items.length:e.key==='Home'?0:items.length-1
      focus(i,true);items[i].focus({preventScroll:true})
    }
    if(/^[0-4]$/.test(e.key)){
      e.preventDefault()
      items[Number(e.key)].click()
    }
  },true)
  nav.addEventListener('wheel',e=>{
    if(e.metaKey||e.ctrlKey||!expanded)return
    e.stopPropagation();e.preventDefault()
    const now=performance.now()
    if(now-(nav.lastStep||0)<88)return
    focus(limit(selected+Math.sign(e.deltaY||e.deltaX),0,4),true)
    items[selected].focus({preventScroll:true})
    nav.lastStep=now
  },{passive:false})
  addEventListener('fieldstate',()=>{
    if(route()!==lastPage||popup()||clean())shut()
    lastPage=route()
    if(!expanded)focus(current())
    layout()
  })
  addEventListener('fieldsettings',()=>{
    if(p.reduce){cancel();angle.snap();tick.stop();mark()}
  })
  addEventListener('resize',layout)
  new ResizeObserver(layout).observe(btn)
  focus(current())
}
