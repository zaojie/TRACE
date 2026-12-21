import {$,$$,animate,beep,p,say,route,popup} from './runtime.js'
import {registerPlates} from './screenprint.js'
import {runner,Spring,limit,resist,settle,snap} from './kinetics.js'

// 最前面、后两张和上一张各有自己的叠放位置。只有最前一张能沿印版法线拆开，切换时从当前姿态出发。
export function paperRack(deck,change){
  const page=$('#ideas'),splitKey=$('.ink-split'),group=$('.press-sections')
  const keys=$$('[data-ink]',group),wires=registerPlates(deck)
  const spread=new Spring(0,2.28,.68),tug=new Spring(0,3.24,.64)
  let drag,pending,split=false,solo=-1,jobs=[]
  const set=(k,value)=>deck.style.setProperty(k,value.toFixed(4))
  const draw=runner(dt=>{
    set('--spread',spread.step(dt))
    set('--pull',tug.step(dt))
    wires(spread.value>.28&&solo<0)
    return tug.moving||spread.moving
  })
  function update(){
    if(p.reduce){
      draw.stop()
      set('--spread',spread.snap());set('--pull',tug.snap())
      wires(spread.value>.28&&solo<0)
    }else draw()
  }
  function focus(i=-1){
    solo=i===solo?-1:i
    deck.dataset.plate=solo
    wires(split&&solo<0,720)
    keys.forEach((b,n)=>b.setAttribute('aria-pressed',n===solo))
    if(solo>=0)say(keys[solo].textContent+'单独显示')
  }
  function toggle(next=!split){
    const entering=next&&!split
    split=next
    if(!split&&group.contains(document.activeElement))$('[data-tray="press-controls"]').focus({preventScroll:true})
    group.hidden=!split
    page.classList.toggle('opened-press',split)
    splitKey.setAttribute('aria-pressed',split)
    splitKey.title=(split?'合拢印版':'拆分印版')+' (C)'
    $('span',splitKey).textContent=split?'合拢印版':'拆分印版'
    spread.target=Number(split);update();focus()
    if(entering){
      keys.forEach((b,i)=>animate(b,[{opacity:0,translate:'0 25px'},{opacity:1,translate:'0 0'}],516,135+i*45,snap))
      say('已拆版。选择底纸、图形或字版可单独查看。')
    }
  }
  keys.forEach((b,i)=>b.onclick=()=>focus(i))
  splitKey.onclick=e=>{
    toggle()
    const tool=$('[data-tray="press-controls"]')
    if(tool.getAttribute('aria-expanded')==='true'){
      tool.click()
      if(!e.detail)(split?keys[0]:tool).focus({preventScroll:true})
    }
  }
  $('.join-plates').onclick=()=>toggle(false)
  function cancel(){
    for(const job of jobs)job.cancel()
    jobs=[]
  }
  function sort(current,by=0){
    const stack=Array.from(deck.children)
    const styles=by&&!p.reduce?stack.map(el=>getComputedStyle(el).transform):[]
    const old=stack.find(el=>el.dataset.order==='0')
    cancel()
    for(const [i,sheet] of stack.entries()){
      const distance=(i-current+stack.length)%stack.length
      const slot=distance===stack.length-1?3:distance<3?distance:-1
      sheet.dataset.order=slot
      sheet.hidden=slot<0
    }
    tug.snap(0);set('--pull',0)
    wires(split&&solo<0,920)
    if(!styles.length)return
    const sign=by>0?1:-1
    const poses=stack.map(el=>getComputedStyle(el).transform)
    const breadth=deck.offsetWidth
    for(const [i,sheet] of stack.entries()){
      if(sheet.hidden)continue
      const leaving=sheet===old,front=i===current
      const frames=[{transform:styles[i]==='none'?poses[i]:styles[i]},{transform:poses[i]}]
      if(leaving){
        const offset=-sign*breadth*(split?.56:.69)
        frames.splice(1,0,{transform:'translate3d('+offset+'px,-3%,86px) rotateY('+sign*51+'deg) rotateZ('+sign*8+'deg)',offset:.38,easing:settle})
        frames[0].easing='cubic-bezier(.29,.12,.37,1)'
      }
      const job=animate(sheet,frames,leaving?741:578,front?28:0,leaving?'linear':snap)
      if(job)jobs.push(job)
    }
  }
  function resetDrag(){
    if(!drag)return
    drag=null
    deck.classList.remove('turning')
    tug.target=0;spread.target=Number(split);update()
  }
  deck.addEventListener('pointerdown',e=>{
    pending=null
    if(e.button!==0||drag||popup())return
    const sheet=e.target.closest('.sheet')
    if(!sheet)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,index:+sheet.dataset.order,width:deck.offsetWidth,time:e.timeStamp}
    deck.setPointerCapture(e.pointerId)
  })
  deck.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.axis&&Math.hypot(dx,dy)<7)return
    if(!drag.axis){
      drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
      deck.classList.add('turning')
    }
    if(drag.axis==='x')tug.snap(p.reduce?0:resist(dx/drag.width,1.7))
    else spread.snap(limit(Number(split)-dy/(drag.width*.58),0,1))
    set('--pull',tug.value);set('--spread',spread.value)
    wires(spread.value>.28&&solo<0)
  })
  function release(e){
    if(drag?.id!==e.pointerId)return
    const {axis,x,y,width,time,index}=drag
    const dx=e.clientX-x,dy=e.clientY-y
    resetDrag()
    if(e.type!=='pointerup')return
    if(axis==='x'){
      if(Math.abs(dx)>Math.min(75,width*.2)||(e.timeStamp-time<240&&Math.abs(dx)>24)){
        change(dx<0?1:-1);beep()
      }
    }else if(axis==='y'){
      if(Math.abs(dy)>Math.min(72,width*.22)){toggle(dy<0);beep()}
    }else if(Math.hypot(dx,dy)<10){
      pending={index,x:e.clientX,y:e.clientY,time:e.timeStamp}
    }
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])deck.addEventListener(type,release)
  // 等触摸产生的 click 到达纸面后再开窗，避免松手后的同一次点击落在新弹出的遮罩上。
  deck.addEventListener('click',e=>{
    const hit=pending
    pending=null
    if(!hit||e.timeStamp-hit.time>600||Math.hypot(hit.x-e.clientX,hit.y-e.clientY)>12||popup())return
    if(hit.index!==0){change(hit.index===3?-1:hit.index);beep()}
    else if(split&&solo>=0)focus()
    else $('#poster-open').click()
  })
  addEventListener('fieldstate',()=>{
    if(route()!=='ideas'||popup()){
      resetDrag();cancel()
      spread.snap();tug.snap();draw.stop()
      set('--spread',spread.value);set('--pull',tug.value)
    }
  })
  addEventListener('fieldsettings',update)
  addEventListener('blur',resetDrag)
  document.addEventListener('keydown',e=>{
    if(route()!=='ideas'||popup()||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||$('.rail').dataset.opened==='true')return
    const key=e.key.toLowerCase()
    if(key==='c'){e.preventDefault();splitKey.click()}
    if(split&&/^[123]$/.test(key)){e.preventDefault();keys[+key-1].click()}
    if(split&&key==='escape'){e.preventDefault();if(solo>=0)focus();else toggle(false)}
    if(key==='x'){e.preventDefault();$('#poster-open').focus({preventScroll:true});$('#poster-open').click()}
  })
  focus()
  return {sort}
}
