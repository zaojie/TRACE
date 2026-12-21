import site from '../site.config.json' with {type:'json'}
import {fillIcons,icon} from './icons.js'
import {$,$$,p,animate,say,route,popup,clean,cycle,beep,enableAudio,syncSettings,trackTilt,soundAvailable} from './runtime.js'
import {initJournal} from './journal/view.js'
import {initProfile} from './profile.js'
import {initTerminal} from './terminal.js'
import {initScenes} from './scenes.js'
import {initIdeas} from './ideas.js'
import {initExhibit} from './exhibit.js'
import {initTactile} from './tactile.js'
import {initChapters} from './chapters.js'
import {initManual} from './manual.js'
import {initTrays} from './trays.js'
import {initCompass} from './compass.js'
import {here,arrive,wayfinding,scenicAddress} from './journey.js'
import {initTransect} from './transect.js'
import {destination,leaveOverlay} from './bookmark.js'

// 普通翻页只经过作品。随记需要显式打开，避免浏览影像时误翻出私人文字。
const exhibits=['home','projects','ideas','gallery']
const pages=[...exhibits,'log']
const names=['首页','项目档案','灵感手记','影像记录','信息终端']
const home=$('#home')
home.classList.toggle('scenic',scenicAddress())
fillIcons()
wayfinding()
syncSettings()
const chapters=initChapters()
initTactile()
initCompass(()=>openPanel('terminal'))
initTrays()
trackTilt()
// These shortcuts need the model surface before the atlas handles the key.
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.repeat||popup()||clean()||route()!=='home'||!scenicAddress())return
  if(['c','l','g','+','='].includes(e.key.toLowerCase()))navigate('home',$('.enter-site'))
})
const openTerminal=initTerminal(),openSettings=initManual()
const scenes=initScenes(), ideas=initIdeas(scenes.site), exhibit=initExhibit()
initJournal(openPanel,closePanel)
initProfile(scenes.site)
initTransect(scenes.site,(site,row)=>{ideas.imprint(site,row);navigate('ideas',$('#imprint'))})
const activity=()=>window.dispatchEvent(new Event('fieldstate'))
const time=$('#time')
function clock(){
  const now=new Date()
  time.dateTime=now.toISOString();time.textContent=now.toTimeString().slice(0,5)
}
clock();setInterval(clock,10000)
const returnFocus=new WeakMap()
let cleanTimer=0,cleanFocus=null,transitionId=0
function updateSound(){
  $('#audio').checked=p.sound
  const button=$('.route-sound')
  button.disabled=!soundAvailable
  button.setAttribute('aria-pressed',p.sound)
  $('i',button).innerHTML=icon(p.sound?'sound':'muted')
}
function toggleSound(next){
  if(!soundAvailable)return
  p.sound=next
  if(p.sound)enableAudio()
  syncSettings(true)
  if(p.sound)setTimeout(()=>beep('menu'),40)
}
updateSound()
window.addEventListener('fieldsettings',updateSound)
$('.route-sound').onclick=()=>toggleSound(!p.sound)
$('#audio').onchange=e=>toggleSound(e.target.checked)
$('#reduce').onchange=e=>{p.reduce=e.target.checked;syncSettings(true)}
$('#parallax').onchange=e=>{p.parallax=e.target.checked;syncSettings(true)}
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{p.reduce=e.matches;syncSettings()})

function openPanel(name,guide=false){
  const next=$('dialog#'+name)
  if(!next || next.open)return
  returnFocus.set(next,document.activeElement)
  next.showModal()
  if(name==='terminal')openTerminal()
  else if(name==='settings')openSettings(guide)
  else if(!['projections','profile','capture','negatives'].includes(name))animate(next,[{opacity:0,translate:'12px 0'},{opacity:1,translate:'0 0'}],280)
  if(name==='poster')ideas.showLarge()
  beep(name==='capture'?'shutter':name==='negatives'?'plates':'menu');activity()
}
function closePanel(all=false,quiet=false){
  const dialogs=$$('dialog[open]')
  if(!dialogs.length)return
  const lastFocus=returnFocus.get(dialogs.at(-1))
  for(const panel of all ? dialogs.reverse() : [dialogs.at(-1)]){
    returnFocus.delete(panel)
    panel.close()
    if(panel.id==='terminal')leaveOverlay('dial')
  }
  if(!quiet)beep('back')
  if(!all&&lastFocus?.isConnected&&(!popup()||popup().contains(lastFocus)))lastFocus.focus({preventScroll:true})
  activity()
}
for(const panel of $$('dialog')){
  panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
  let pressed=false
  panel.addEventListener('pointerdown',e=>{pressed=e.target===panel})
  panel.addEventListener('pointercancel',()=>pressed=false)
  panel.addEventListener('close',()=>pressed=false)
  panel.addEventListener('click',e=>{
    // 全幅证件的专色与挂绳也是可见内容，只有退出键才关闭它。
    if(panel.id==='profile'||e.target!==panel||!pressed)return
    pressed=false
    const b=panel.getBoundingClientRect()
    if(['terminal','poster','projections','capture','negatives'].includes(panel.id)||e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel()
  })
}
function exposeRestore(){
  const b=$('.restore');b.classList.remove('quiet')
  clearTimeout(cleanTimer)
  cleanTimer=setTimeout(()=>b.classList.add('quiet'),1700)
}
function setClean(on){
  if(on&&!['home','projects','gallery'].includes(route()))return
  const b=$('.restore')
  document.body.classList.toggle('clean',on)
  b.hidden=!on
  for(const target of $$('.nav>.mark,.rail,.utilities,.home-hud,.gallery-hud,.model-info,.model-bottom,.assembly-index'))target.inert=on
  if(on){cleanFocus=document.activeElement;$(route()==='projects'&&!$('#model-view').classList.contains('fallback')?'#model-view':'#main').focus({preventScroll:true});exposeRestore()}
  else{clearTimeout(cleanTimer);cleanFocus?.focus({preventScroll:true});cleanFocus=null}
  activity()
}
window.addEventListener('showcontrols',()=>setClean(false))
window.addEventListener('pointermove',e=>{if(clean()&&e.pointerType!=='touch'&&!e.buttons)exposeRestore()},{passive:true})
window.addEventListener('pointerdown',e=>{
  enableAudio()
},{passive:true})
const fullscreenButton=$('[data-action=fullscreen]')
if(!document.fullscreenEnabled) fullscreenButton.hidden=true
document.addEventListener('fullscreenchange',()=>{
  $('i',fullscreenButton).innerHTML=icon(document.fullscreenElement?'exitfull':'full')
  const label=document.fullscreenElement?'退出全屏':'进入全屏'
  fullscreenButton.title=label+' (F)'
  $('span',fullscreenButton).textContent=label
})
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen()
  }catch{say('浏览器没有允许全屏显示')}
}
function selectPage(id,immediate=false,source){
  if(!pages.includes(id))id='home'
  const prev=route(),existing=$('#'+prev),target=$('#'+id)
  const from=!immediate&&!p.reduce?chapters.origin(id,source):null
  if(clean())setClean(false)
  closePanel(true,true)
  if(id==='home'){
    const scenic=scenicAddress()
    const changed=home.classList.contains('scenic')!==scenic
    home.classList.toggle('scenic',scenic)
    home.setAttribute('aria-labelledby',scenic?'route-title':'home-h')
    if(changed&&prev===id&&!immediate){
      $('#main').focus({preventScroll:true})
      activity()
      animate($(scenic?'.route-view':'.scene-viewport'),[{opacity:.25,scale:1.035},{opacity:1,scale:1}],480)
    }
  }
  if(prev===id&&!immediate)return
  const serial=++transitionId,dir=pages.indexOf(id)<pages.indexOf(prev)?-1:1
  chapters.stop()
  document.body.dataset.page=id
  document.title=names[pages.indexOf(id)]+' · '+site.name+' 个人终端'
  for(const s of $$('.screen')){
    s.inert=s!==target;s.hidden=s!==existing&&s!==target;s.classList.toggle('current',s===target)
  }
  for(const a of $$('[data-link]')){
    if(a.dataset.link===id)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  if(existing.contains(document.activeElement))$('#main').focus({preventScroll:true})
  const done=()=>{
    if(transitionId!==serial)return
    for(const el of $$('.screen'))el.hidden=el!==target
  }
  activity()
  if(immediate||p.reduce||!target.animate)done()
  else{
    beep('page',id)
    chapters.run(existing,target,dir,from,done)
    say(names[pages.indexOf(id)])
  }
}
function navigate(page,source){
  if(page==='home'&&home.classList.contains('scenic')&&!source?.matches('.enter-site,[data-atlas]'))page='home/route'
  const target=page==='home/route'||page==='home/map'?'home':page
  if(!pages.includes(target))return
  if(target!==route()||target==='home'&&location.hash!=='#'+page)history.pushState({station:here()},'','#'+page)
  selectPage(target,false,source)
  if(page==='home/map')scenes.openMap()
}
function change(delta){
  const fn={...scenes,ideas:ideas.change,projects:exhibit.change}[route()]
  if(fn){beep();fn(delta)}
}
function followAddress(initial=false){
  const fragment=location.hash.slice(1),entry=destination(fragment)
  if(!entry){selectPage(fragment,initial);return}
  const {page,index,name}=entry
  const same=page===route()
  if(page==='projects')exhibit.present(index)
  if(page==='gallery')arrive(index)
  selectPage(page,initial)
  if(page==='ideas')ideas.select(index)
  if(page==='gallery'&&same&&!initial)activity()
  if(page==='home'){
    if(name==='map')scenes.openMap()
    if(name==='dial')openPanel('terminal')
  }
}
window.addEventListener('hashchange',()=>followAddress())
document.addEventListener('click',e=>{
  const target=e.target.closest('a,button')
  if(!target||target.disabled||e.defaultPrevented)return
  if(target.matches('a[href^="#"]')){
    if(e.metaKey||e.ctrlKey||e.shiftKey)return
    const page=target.hash.slice(1)
    if(page==='projects'&&target.hasAttribute('data-item')){
      ideas.take()
      exhibit.present(+target.dataset.item)
    }
    if(page==='ideas'&&target.hasAttribute('data-study'))ideas.present(+target.dataset.study,+$('#travel').value)
    if(page==='main'){e.preventDefault();$('#main').focus({preventScroll:true});return}
    e.preventDefault()
    if(target.hasAttribute('data-atlas')&&page==='home'){
      const stop=target.dataset.atlas
      if(/^[012]$/.test(stop))arrive(Number(stop))
      navigate('home',target)
      scenes.openMap()
    }else navigate(page,target)
    return
  }
  const {action,open,cycle}=target.dataset
  if(open){openPanel(open);return}
  if('close' in target.dataset){closePanel();return}
  if(cycle){change(+cycle);return}
  if(action==='fullscreen')fullscreen()
  if(action==='clean')setClean(!clean())
  if(target.id==='poster-open'){openPanel('poster');return}
  beep()
})
document.addEventListener('pointerover',e=>{
  const el=e.target.closest('button,a')
  if(e.pointerType==='mouse'&&el&&!el.contains(e.relatedTarget))beep('hover')
},{passive:true})
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||e.isComposing||e.keyCode===229)return
  if(e.target.closest?.('textarea,input:not([type=checkbox]):not([type=range]),select,[contenteditable]')){
    if(e.key==='Escape'&&!popup()){e.preventDefault();e.target.blur()}
    return
  }
  enableAudio()
  const key=e.key.toLowerCase()
  if(e.repeat&&['x','t','escape','f','m'].includes(key))return
  if(key==='escape'){
    if(popup())return
    if(clean())setClean(false)
    else if(route()!=='home')navigate('home')
    else if(!scenicAddress())navigate('home/route')
    return
  }
  if(e.target.matches('input'))return
  if(key==='?'&&!popup()&&!clean()&&!e.repeat){e.preventDefault();openPanel('settings',true);return}
  if(key==='t'&&(!popup()||popup().id==='terminal')&&!clean()){
    if(popup())closePanel();else openPanel('terminal')
    return
  }
  if(popup()&&popup().id!=='poster')return
  if(!popup()&&!clean()&&!e.repeat&&key==='j'){navigate('log',e.target);return}
  if(!popup()&&key==='v'&&route()==='home'&&!clean()&&!e.repeat){openPanel('transect');return}
  if(!popup()&&key==='f'&&document.fullscreenEnabled)fullscreen()
  if(!popup()&&key==='x')setClean(!clean())
  if(clean()){
    if(['home','projects','gallery'].includes(route())&&(key==='arrowleft'||key==='arrowright')){e.preventDefault();change(key==='arrowleft'?-1:1)}
    return
  }
  if(key==='m')toggleSound(!p.sound)
  if(route()==='log')return
  if(key==='arrowleft'||key==='arrowright'){e.preventDefault();change(key==='arrowleft'?-1:1)}
  if(!popup()&&['arrowdown','arrowup','pagedown','pageup'].includes(key)){
    e.preventDefault();navigate(exhibits[exhibits.indexOf(route())+(['arrowdown','pagedown'].includes(key)?1:-1)])
  }
})
let wheelSum=0,lastWheel=0,lastNav=-Infinity
window.addEventListener('wheel',e=>{
  if(e.defaultPrevented||clean()||popup()||e.ctrlKey||e.metaKey||e.buttons||route()==='log'||e.target.closest('#model-view,input,.compass,.map-touch,[data-tray-panel]')||Math.abs(e.deltaY)<Math.abs(e.deltaX))return
  const now=performance.now()
  if(now-lastWheel>190||Math.sign(e.deltaY)!==Math.sign(wheelSum))wheelSum=0
  lastWheel=now
  if(now-lastNav<740)return
  wheelSum+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1)
  if(Math.abs(wheelSum)<64)return
  // 四个展示页首尾相接，随记仍然只从明确的入口打开。
  navigate(exhibits[cycle(exhibits.indexOf(route())+Math.sign(wheelSum),exhibits.length)])
  wheelSum=0;lastNav=now
},{passive:true})
followAddress(true)
chapters.initial()
