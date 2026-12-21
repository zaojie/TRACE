import {$,clean,say,beep} from '../runtime.js'
import {detailFrame} from './camera.js'
import {limit} from '../kinetics.js'

// 位移以画幅的宽高为单位。双指之间的地标在缩放前后落在同一个屏幕位置。
// 围绕当前取景点变焦，移轴相机和预印图使用同一组偏移。
export function aim({power,x,y},target,from=[0,0],to=from){
  const z=limit(target,1,3.36),r=z/power
  const k=z-1
  return {power:z,x:limit(to[0]-(from[0]-x)*r,-.433*k,.371*k),
    y:limit(to[1]-(from[1]-y)*r,-.409*k,.353*k)}
}
const initial=()=>({power:1,x:0,y:0})
export function magnifier(view,read,display,drop){
  const button=$('.inspect-site'),help=$('.site-tools b')
  const contacts=new Map()
  let lens=initial(),grab,linked,preset=false
  const position=e=>{
    const {camera,w,h}=read()
    const box=view.getBoundingClientRect()
    return [((e.clientX-box.left)/w)-camera.x,((e.clientY-box.top)/h)-camera.y]
  }
  function pair(){
    const [a,b]=contacts.values(),{w,h}=read()
    const gap=Math.hypot(w*(a[0]-b[0]),h*(a[1]-b[1]))
    return {gap:Math.max(gap,8),center:[(a[0]+b[0])*.5,(a[1]+b[1])*.5]}
  }
  function label(){
    const {cut,still}=read(),inset=lens.power>1
    button.hidden=cut
    button.setAttribute('aria-pressed',String(inset))
    $('.inspect-site b').textContent=inset?'全景':'近观'
    button.title=inset?'返回全景 (0)':'放大查看建筑 (+)'
    view.classList.toggle('inspecting',inset)
    help.textContent=inset?'拖动平移':still?'静态预览':cut?'竖拖分层':'拖动旋转'
    $('.reset-site').hidden=still&&!inset
    view.setAttribute('aria-label',cut?'地形切片，横向拖动旋转，竖向拖动改变层间距。按 A、D 旋转，W、S 调节间距，Home 回正':
      (still?'建筑静态预览':'立体建筑总图，按 W A S D 转向')+'。双指或加减键变焦，按住 Shift 滚轮缩放。放大后拖动平移，按 0 返回全景。')
  }
  function move(value,tracking=false,auto=false){
    preset=auto
    const change=(lens.power>1)!==(value.power>1)
    lens=value
    if(change)label()
    display(value,tracking)
  }
  function recenter(immediate=false){
    grab=linked=null;contacts.clear()
    if(lens.power!==1)move(initial(),immediate)
  }
  function enlarging(value){
    const {site,w,h}=read()
    // 三个预设分别落在穹顶与井道、列车与站城之间、馈源与俯仰轴。
    const center=[[.005,-.071],[.149,-.013],[.042,-.011]][site]
    move(aim(lens,value,[center[0]*Math.min(1.41,1.56*h/w),center[1]]))
  }
  function fit(immediate=false){
    const {site,w,h,camera}=read()
    const frame=detailFrame(site,camera,w,h,clean())
    move(aim(initial(),frame.power,[0,0],[frame.x,frame.y]),immediate,true)
  }
  button.onclick=()=>{
    if(lens.power>1)recenter()
    else fit()
    say(lens.power>1?'近观，拖动平移，按零返回全景':'返回全景')
  }
  view.addEventListener('wheel',e=>{
    const {cut,enabled}=read()
    if(!enabled||cut||!e.deltaY||e.ctrlKey||e.metaKey||contacts.size)return
    if(lens.power<=1&&!e.shiftKey&&!clean())return
    e.preventDefault()
    const amount=limit(e.deltaY*(e.deltaMode?34:1),-186,186)
    move(aim(lens,lens.power*Math.exp(-amount*.00238),position(e)))
  },{passive:false})
  document.addEventListener('keydown',e=>{
    const {cut,enabled}=read()
    if(!enabled||cut||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return
    if(!['-','+','=','0'].includes(e.key))return
    e.preventDefault()
    if(e.key==='0')recenter()
    else enlarging(lens.power*(e.key==='-'?1/1.244:1.244))
    if(!e.repeat)beep('hover')
  })
  function down(e){
    const {cut,enabled}=read()
    if(!enabled||cut||e.button||contacts.size>=2)return false
    const point=position(e)
    contacts.set(e.pointerId,point)
    if(contacts.size===2){
      view.setPointerCapture(e.pointerId)
      drop();grab=null;linked={...pair(),start:lens}
      return true
    }
    if(lens.power===1||e.shiftKey&&!read().still)return false
    view.setPointerCapture(e.pointerId)
    grab={id:e.pointerId,point,start:lens}
    return true
  }
  function drag(e){
    if(!contacts.has(e.pointerId))return false
    const now=position(e)
    contacts.set(e.pointerId,now)
    if(linked){
      const next=pair(),z=linked.start.power*next.gap/linked.gap
      move(aim(linked.start,z,linked.center,next.center),true)
      return true
    }
    if(grab?.id===e.pointerId){
      move(aim(grab.start,grab.start.power,grab.point,now),true)
      return true
    }
    return false
  }
  function up(e){
    if(!contacts.delete(e.pointerId))return false
    if(!linked&&grab?.id!==e.pointerId)return false
    linked=grab=null
    if(contacts.size){
      const [id,point]=contacts.entries().next().value
      grab={id,point,start:lens}
    }
    move(lens)
    return true
  }
  function pause(){contacts.clear();grab=linked=null}
  return {down,drag,up,label,recenter,pause,resize(){if(preset)fit(true)},get lens(){return lens}}
}
