import site from '../site.config.json' with {type:'json'}
import {$,$$,p,animate,route,clean,beep,cycle,number,clamp,say,fileUrl,addSwipe} from './runtime.js'
import {initAtlas,siteImage} from './architecture/atlas.js'
import {here,arrive,onStation} from './journey.js'
import {stations} from './region.js'
import {continueAt} from './bookmark.js'
import {initLocations} from './locations.js'
import {initLandscapes} from './landscape.js'
import {initFilmTools} from './film-tools.js'
import {setupCapture} from './exposure.js'
import {opticalTrack} from './lens.js'
import {setupNegatives} from './negatives.js'

// 同一组底片在窄屏上对齐穹顶、黄车和主天线的俯仰支架。
const frames=[
  [stations[0].name,site.gallery[0],.703,.459],
  [stations[1].name,site.gallery[1],.776,.491],
  [stations[2].name,site.gallery[2],.729,.466]
]
const full = n => fileUrl('./media/visual/scene-'+number(n+1)+'.webp')
const thumb = n => fileUrl('./media/visual/thumb-'+number(n+1)+'.webp')

const views=[
  ['SNOW OBSERVATORY','晨光翻过雪脊，穹顶在第一班列车抵达前开启。','山巅穹顶'],
  ['COASTAL LOOP','列车沿着海湾转弯，驶向云层下的白色塔群。','跨海高架'],
  ['RED SAND ARRAY','最后一缕日光离开台地，天线转向深空。','深空天线']
]

function initRoute(change){
  const view=$('.route-view')
  addSwipe(view,change)
  view.onclick=()=>{if(clean())window.dispatchEvent(new Event('showcontrols'))}
  const cards=stations.map(({code,name},i)=>{
    const button=document.createElement('button')
    button.innerHTML='<img src="'+thumb(i)+'" alt=""><small>'+code+'</small><b>'+name+'</b>'
    button.onclick=()=>change(i-here())
    $('.route-stops').append(button)
    return button
  })
  onStation((index,delta)=>{
    const [label,story,landmark]=views[index]
    $('.route-code [lang]').textContent=label
    $('.route-story').textContent=story
    $('.route-pin span').textContent=landmark
    cards.forEach((card,i)=>card.setAttribute('aria-pressed',i===index))
    if(delta&&route()==='home'&&$('#home').classList.contains('scenic')){
      animate($('#route-title'),[{opacity:0,translate:Math.sign(delta)*34+'px 0'},{opacity:1,translate:'0 0'}],390)
    }
  })
}

export function initScenes(){
  const view=$('#viewfinder'), film=$('.film'),strip=$('.filmstrip')
  const {show:setScene,openMap}=initAtlas(frames,wallpaper)
  const range=$('#zoom'), value=$('#zoom-value')
  let photo=0, zoom=1, x=0,y=0, ix=0,iy=0,drag=null
  const original=$('[data-action=artwork]')
  let galleryInit=false,painted=false
  const contacts=new Map()
  let pinch=null
  // 平移与缩放共享同一基准坐标，避免倍率切换时焦点跳回画面中央。
  const focusOf=e=>{
    const bounds=view.getBoundingClientRect()
    return [e.clientX-bounds.left-bounds.width/2,e.clientY-bounds.top-bounds.height/2]
  }
  const setImage=initLandscapes(film)
  const tools=initFilmTools(view,film,setImage)
  const lens=opticalTrack(film,tools)
  setupCapture(view,film,frames,()=>photo)
  setupNegatives(film,frames,()=>photo)
  function wallpaper(delta){
    arrive(here()+delta,delta)
    say(frames[here()][0])
  }
  function position(soft=false){
    const w=view.offsetWidth,h=view.offsetHeight
    if(!w||!h)return
    const rw=Math.max(w,h*1672/941),rh=rw*941/1672
    const [, ,baseX,baseY]=frames[photo]
    // 竖幅尽量把圆顶和右侧中继塔同时留在取景器里，超宽幅给最高的天线让出天际。
    const fx=photo===0?Math.max(baseX,Math.min(.7425,.929-w/(2*rw))):baseX
    const fy=photo!==2?Math.min(baseY,h/(2*rh)+(photo===1?.024:.042)):baseY
    ix=clamp((.5-fx)*rw,-(rw-w)*.5,(rw-w)*.5)
    iy=clamp((.5-fy)*rh,-(rh-h)*.5,(rh-h)*.5)
    const limitX=(rw*zoom-w)/2,limitY=(rh*zoom-h)/2
    x=clamp(x+ix,-limitX,limitX)-ix
    y=clamp(y+iy,-limitY,limitY)-iy
    film.style.width=rw+'px';film.style.height=rh+'px'
    lens.move({w,h,rw,rh},[x+ix,y+iy,zoom],soft===true)
    view.classList.toggle('can-drag',rw-w>4||rh-h>4||zoom>1)
  }
  function changeZoom(newValue,reset=false,focus=[0,0],soft=true){
    const next=clamp(Math.round(Number(newValue)*10)/10,1,3)
    const ratio=next/zoom
    x=focus[0]-(focus[0]-x-ix)*ratio-ix
    y=focus[1]-(focus[1]-y-iy)*ratio-iy
    zoom=next
    range.value=zoom;value.textContent=zoom.toFixed(1)+'×'
    range.style.setProperty('--amount',((zoom-1)/2)*100+'%')
    if(reset)x=y=0
    position(soft)
    for(const btn of $$('.zoom-control button')) btn.disabled=Number(btn.dataset.zoom)>0?zoom>=3:zoom<=1
  }
  // 同一机位的两张海岸底片切换时保持倍率、焦点和景深选择。
  function expose(direction){
    const illustration=photo===1&&painted
    original.hidden=photo!==1
    original.setAttribute('aria-pressed',String(illustration))
    original.title=illustration?'返回摄影稿 (B)':'查看 2.1 原画 (B)'
    original.setAttribute('aria-label',illustration?'返回海岸摄影稿':'查看海岸原画')
    const url=illustration?fileUrl('./media/visual/coast-art.webp'):full(photo)
    const description=frames[photo][1]
    setImage(photo,url,(illustration?'海岸原画。':'')+description,direction,illustration)
    tools.caption(illustration)
  }
  original.onclick=()=>{
    if(photo!==1)return
    painted=!painted
    expose(painted?1:-1)
    say(painted?'海岸环线，2.1 原画':'海岸环线，摄影稿')
  }
  function show(n,direction=1){
    contacts.clear();drag=pinch=null;view.classList.remove("dragging")
    photo=cycle(n,frames.length)
    arrive(photo,direction)
    continueAt('gallery',photo)
    tools.reset()
    expose(direction)
    $('#photo-num').textContent=number(photo+1)+' / '+number(frames.length)
    $('#photo-name').textContent=frames[photo][0]
    animate($('.shot-index'),[{opacity:0,translate:'-14px 0'},{opacity:1,translate:'0 0'}])
    $$('.filmstrip button').forEach((b,i)=>b.setAttribute('aria-pressed',i===photo))
    lens.rest()
    changeZoom(1,true,[0,0],false)
    say(frames[photo][0])
  }
  frames.forEach(([title],i)=>{
    const btn=document.createElement('button')
    btn.setAttribute('aria-label',title)
    btn.innerHTML='<img src="'+thumb(i)+'" alt="" width="368" height="207" loading="lazy"><small>'+number(i+1)+'</small>'
    strip.append(btn);btn.onclick=()=>show(i,i>photo?1:-1)
  })
  $('.view-tools [data-action=grid]').onclick=e=>{
    const lines=$('.grid-lines')
    lines.hidden=!lines.hidden
    e.currentTarget.setAttribute('aria-pressed',!lines.hidden)
  }
  $('[data-action=resetZoom]').onclick=()=>changeZoom(1,true)
  $$('[data-zoom]').forEach(b=>b.onclick=()=>changeZoom(zoom+Number(b.dataset.zoom)*.2))
  range.oninput=()=>changeZoom(range.value,false,[0,0],false)
  const gap=()=>{
    const [a,b]=[...contacts.values()]
    return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))
  }
  const midpoint=()=>{
    const [a,b]=[...contacts.values()]
    return [(a[0]+b[0])/2,(a[1]+b[1])/2]
  }
  view.onpointerdown=e=>{
    if(e.button||contacts.size>=2)return
    lens.rest()
    view.setPointerCapture(e.pointerId)
    const focus=focusOf(e)
    contacts.set(e.pointerId,focus)
    if(contacts.size===2){
      pinch={gap:gap(),zoom,focus:midpoint()};drag=null
    }else drag={x,y,focus,swipe:!view.classList.contains('can-drag'),moved:false,vx:0,vy:0,last:focus,t:e.timeStamp}
    view.classList.add('dragging')
  }
  view.onpointermove=e=>{
    if(!contacts.has(e.pointerId))return
    const current=focusOf(e)
    contacts.set(e.pointerId,current)
    if(pinch){
      const mid=midpoint()
      x+=mid[0]-pinch.focus[0];y+=mid[1]-pinch.focus[1]
      changeZoom(pinch.zoom*gap()/pinch.gap,false,mid,false)
      pinch.focus=mid
    }else if(drag){
      const dx=current[0]-drag.focus[0],dy=current[1]-drag.focus[1]
      if(Math.hypot(dx,dy)>6)drag.moved=true
      const elapsed=Math.max(e.timeStamp-drag.t,6)
      drag.vx=drag.vx*.44+.56*(current[0]-drag.last[0])/elapsed
      drag.vy=drag.vy*.44+.56*(current[1]-drag.last[1])/elapsed
      drag.t=e.timeStamp;drag.last=current
      if(e.pointerType==='touch'&&drag.moved)lens.pressure(-dx,-dy)
      x=drag.x+dx;y=drag.y+dy;position()
    }
  }
  function release(e){
    if(!contacts.delete(e.pointerId))return
    lens.pressure(0,0)
    if(e.type==='pointerup'&&drag){
      const dx=focusOf(e)[0]-drag.focus[0]
      if(drag.swipe&&Math.abs(dx)>60){const step=dx>0?-1:1;show(photo+step,step);beep()}
      else if(!drag.moved){
        if(clean())window.dispatchEvent(new Event('showcontrols'))
        else tools.lock(...drag.focus)
      }else if(!p.reduce&&!drag.swipe&&e.timeStamp-drag.t<63){
        x+=clamp(drag.vx*89,-132,132)
        y+=clamp(drag.vy*89,-109,109)
        position(true)
      }
    }
    pinch=null
    if(contacts.size===1){
      const focus=[...contacts.values()][0]
      drag={x,y,focus,swipe:false,moved:true,vx:0,vy:0,last:focus,t:e.timeStamp}
    }
    else{drag=null;view.classList.remove('dragging')}
  }
  view.onpointerup=release
  view.onlostpointercapture=release
  view.onpointercancel=release
  view.ondblclick=e=>{if(!clean())changeZoom(zoom>1?1:2,zoom>1,focusOf(e))}
  window.addEventListener('keydown',e=>{
    if(route()!=='gallery'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
    if(['+','=','-','0'].includes(e.key)){
      e.preventDefault()
      if(e.key==='0')changeZoom(1,true)
      else changeZoom(zoom+(e.key==='-'?-.2:.2))
    }
  })
  new ResizeObserver(position).observe(view)
  initRoute(wallpaper)
  const updateLocations=initLocations(frames,n=>siteImage(n),wallpaper)
  onStation((index,delta)=>{
    const direction=route()==='home'?delta:0
    setScene(index,direction)
    updateLocations(index,Math.sign(direction))
    if(photo!==index)galleryInit=false
  })
  function refresh(){
    lens.rest()
    if(route()==='gallery'){
      if(!galleryInit){show(here());galleryInit=true}
      position()
    }
  }
  addEventListener('fieldstate',refresh)
  addEventListener('fieldsettings',refresh)
  document.addEventListener('visibilitychange',refresh)
  return {home:wallpaper,openMap,gallery:delta=>show(photo+delta,delta),site:here}
}
