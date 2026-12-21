import site from '../site.config.json' with {type:'json'}
import {Spring,runner} from './kinetics.js'
import {noteBuffer} from './harmonics.js'

export const $ = (selector, root=document) => root.querySelector(selector)
export const $$ = (selector, root=document) => [...root.querySelectorAll(selector)]
export const clamp = (value, a, b) => Math.min(b, Math.max(a, value))
export const number = value => String(value).padStart(2,'0')
export const cycle = (v,n) => (v%n+n)%n
// 普通站点直接读取相对地址。单文件发行版从文档内嵌的资源表取值。
export const fileUrl = path => window.fieldArchive?.[path] || path
export const timeCurve = 'cubic-bezier(.17,.77,.17,1)'
export const p = { reduce:matchMedia('(prefers-reduced-motion: reduce)').matches, ...site.preferences }
const storage='field-terminal.v2'
const AudioEngine=window.AudioContext||window.webkitAudioContext
export let soundAvailable=!!AudioEngine
try{
  const stored=JSON.parse(localStorage.getItem(storage))
  for(const k in p) if(typeof stored?.[k]==='boolean')p[k]=stored[k]
}catch{}
export function syncSettings(save=false){
  if(!soundAvailable){
    p.sound=false
    $('#audio').disabled=true
    $('#sound-label').textContent='界面音效不可用'
  }
  document.documentElement.dataset.motion=p.reduce?'off':'live'
  $('#audio').checked=p.sound
  $('#reduce').checked=p.reduce
  $('#parallax').checked=p.parallax
  $('#parallax').disabled=p.reduce
  if(bus&&audio)bus.gain.setTargetAtTime(p.sound ? .19 : 0,audio.currentTime,.009)
  if(save) try{localStorage.setItem(storage,JSON.stringify(p))}catch{}
  window.dispatchEvent(new Event('fieldsettings'))
}
const live=new Set()
export const animate = (node,frames,duration=300,delay=0,easing=timeCurve)=>{
  if(p.reduce || !node?.animate) return
  const animation=node.animate(frames,{duration,delay,easing,fill:'backwards'})
  live.add(animation)
  const clear=()=>live.delete(animation)
  animation.finished.then(clear,clear)
  return animation
}
// 关闭动态时完成旧动作，不能把界面留在切到一半的位置。
addEventListener('fieldsettings',()=>{
  if(p.reduce)for(const animation of live){
    if(animation.playState!=='idle')animation.finish()
  }
})
export const say=message=>{$('#announce').textContent=message}
export const route = () => document.body.dataset.page
export const popup = () => $$('dialog[open]').at(-1)
export const clean = () => document.body.classList.contains('clean')

// 界面合成音只在用户打开声音后、对操作做出响应时播放。
let audio, bus, noise, last=0,lastPin=-1
export function enableAudio(){
  if(!p.sound) return
  try{
    if(!audio){
      audio=new AudioEngine()
      bus=audio.createGain();bus.gain.value=.19;bus.connect(audio.destination)
      noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.24),audio.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }catch{soundAvailable=false;p.sound=false;syncSettings()}
}
function ping(start,freq,end,duration,volume,noiseType=false){
  const src=noiseType?audio.createBufferSource():audio.createOscillator()
  const envelope=audio.createGain(),filter=audio.createBiquadFilter()
  if(noiseType){
    src.buffer=noise;filter.type='bandpass';filter.Q.value=1.65
    filter.frequency.setValueAtTime(freq,start);filter.frequency.exponentialRampToValueAtTime(end,start+duration)
    src.connect(filter);filter.connect(envelope)
  }else{
    src.frequency.setValueAtTime(freq,start)
    src.frequency.exponentialRampToValueAtTime(end,start+duration)
    src.connect(envelope)
  }
  envelope.connect(bus)
  envelope.gain.setValueAtTime(0,start)
  envelope.gain.linearRampToValueAtTime(volume,start+.003)
  envelope.gain.exponentialRampToValueAtTime(.0001,start+duration)
  src.start(start);src.stop(start+duration+.02)
  src.onended=()=>{src.disconnect();filter.disconnect();envelope.disconnect()}
}
// 只在手动改变信号采集的振幅后试听一次。自动翻印和静音都不播。
let previous
export function soundSignal(site,t){
  if(!audio||audio.state!=='running'||!p.sound||document.hidden)return
  const now=audio.currentTime
  if(previous){
    const level=previous.env.gain
    if(level.cancelAndHoldAtTime)level.cancelAndHoldAtTime(now)
    else{level.cancelScheduledValues(now);level.setValueAtTime(level.value,now)}
    level.linearRampToValueAtTime(0,now+.014)
    previous=null
  }
  if(!t)return
  const env=audio.createGain(),src=audio.createBufferSource()
  const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.37),audio.sampleRate)
  noteBuffer(buffer.getChannelData(0),buffer.sampleRate,site,t)
  src.buffer=buffer
  src.connect(env);env.connect(bus)
  env.gain.setValueAtTime(0,now)
  env.gain.linearRampToValueAtTime(.44,now+.015)
  env.gain.setValueAtTime(.44,now+.116)
  env.gain.exponentialRampToValueAtTime(.0001,now+.345)
  previous={env,src}
  src.onended=()=>{if(previous?.src===src)previous=null;src.disconnect();env.disconnect()}
  src.start(now)
}
export function beep(kind='click',section=''){
  if(!p.sound||!audio||audio.state!=='running')return
  const now=audio.currentTime
  if(kind==='type'){
    // 以实际机构的动作边界触发。即使连续输入也不预排整串声音。
    if(document.hidden)return
    if(section==='strike'||section==='back'){
      if(now-lastPin<.066)return
      lastPin=now
      const back=section==='back'
      ping(now,back?2250:3830,795,.041,.50,true)
      ping(now+.004,back?292:420,137,.048,.22)
      ping(now+.035,1810,2650,.037,.19,true)
    }else if(section==='issue'){
      ping(now,3887,1100,.043,.42,true)
      ping(now,183,68,.114,.54)
      ping(now+.091,242,127,.137,.18)
    }else if(section==='line'||section==='scan'||section==='out'){
      const n=section==='line'?3:section==='out'?6:5
      const interval=section==='out'?.064:.044
      for(let i=0;i<n;i++){
        const t=now+interval*i
        ping(t,section==='scan'?4160:1420,634,.061,.29,true)
        ping(t,207+i*11,105,.062,.16)
      }
    }else if(section==='brake'){
      ping(now,2350,741,.069,.34,true)
      ping(now+.015,211,83,.093,.36)
    }
    return
  }
  if(kind==='hover'){
    if(now-last<.105) return
    last=now
    ping(now,1680,1710,.036,.095);ping(now,4000,2200,.02,.15,true)
    return
  }
  // 一次反馈由短促的机械触点、低频共振和可选的纸面摩擦组成。
  if(kind==='shutter'||section==='gallery'){
    const t=now+(section ? .125 : 0)
    ping(now,3650,1000,.053,.53,true)
    ping(t,1820,430,.091,.72,true);ping(t,185,69,.089,.63)
    ping(t+.067,5280,1200,.041,.64,true);ping(t+.068,369,134,.058,.44)
    ping(t+.118,2450,3900,.026,.28,true)
    return
  }
  if(kind==='plates'||section==='ideas'){
    const count=kind==='plates'?4:3
    ping(now,585,3990,.218,.53,true)
    for(let i=0;i<count;i++){
      const t=now+.055+i*.055
      ping(t,4010,1770,.043,.28,true)
      ping(t,445+i*118,340+i*117,.064,.135)
    }
    return
  }
  if(section==='home'){
    ping(now,965,400,.21,.37,true);ping(now+.03,136,79,.258,.38)
    ping(now+.065,647,648,.156,.17);ping(now+.121,970,971,.28,.097)
    return
  }
  ping(now,3400,700,.066,.44,true)
  if(kind==='page'||kind==='menu'){
    ping(now,4300,290,.22,.41,true);ping(now,105,55,.28,.42)
    ping(now+.045,830,840,.13,.18);ping(now+.083,1240,1260,.19,.12)
  }else if(kind==='back'){
    ping(now,831,610,.13,.21);ping(now+.04,417,366,.13,.22)
  }else{
    ping(now,765,1010,.075,.18);ping(now+.028,1420,1520,.08,.15)
  }
}

// 只把视点写进当前画面需要视差的少数节点，避免每帧使整份文档的样式失效。
export const eye={x:0,y:0}
export function trackTilt(){
  const sx=new Spring(0,3.6,.79,.001),sy=new Spring(0,3.6,.79,.001)
  let active=[]
  function paint(nodes,x,y){
    for(const el of nodes){
      el.style.setProperty('--mx',x.toFixed(4))
      el.style.setProperty('--my',y.toFixed(4))
    }
  }
  const wake=runner(dt=>{
    eye.x=sx.step(dt);eye.y=sy.step(dt)
    paint(active,eye.x,eye.y)
    window.dispatchEvent(new Event('fieldview'))
    return sx.moving||sy.moving
  })
  function update(x,y){
    if(sx.target===x&&sy.target===y)return
    sx.target=x;sy.target=y;wake()
  }
  function rebuild(){
    const root=popup()||$('#'+route())
    const nodes=clean()?[]:$$('[data-tilt],.scene-media,.home-info,.terminal-world,.tick-ring,.poster-deck',root)
    paint(active.filter(el=>!nodes.includes(el)),0,0)
    active=nodes
    paint(nodes,eye.x,eye.y)
  }
  window.addEventListener('fieldstate',rebuild)
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||p.reduce||!p.parallax||!active.length)return
    update(clamp(e.clientX/innerWidth*2-1,-1,1),clamp(e.clientY/innerHeight*2-1,-1,1))
  },{passive:true})
  const neutral=()=>update(0,0)
  for(const evt of ['blur','resize'])window.addEventListener(evt,neutral)
  window.addEventListener('fieldsettings',()=>{
    if(!p.reduce&&p.parallax)return
    wake.stop()
    eye.x=sx.snap(0);eye.y=sy.snap(0)
    paint(active,0,0);window.dispatchEvent(new Event('fieldview'))
  })
  document.documentElement.addEventListener('pointerleave',neutral)
  rebuild()
}

export function addSwipe(node,change){
  let anchor
  node.addEventListener('pointerdown',e=>{
    if(e.button || e.target.closest('input,button,a'))return
    anchor={x:e.clientX,y:e.clientY,id:e.pointerId}
  })
  node.addEventListener('pointercancel',()=>{anchor=null})
  node.addEventListener('pointerup',e=>{
    if(!anchor || anchor.id!==e.pointerId)return
    const dx=e.clientX-anchor.x,dy=e.clientY-anchor.y
    if(Math.abs(dx)>55&&Math.abs(dx)>1.4*Math.abs(dy))change(dx>0?-1:1)
    anchor=null
  })
}

const programs=new Map()
function loadProgram(name){
  if(!programs.has(name))programs.set(name,new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src=fileUrl('./dist/'+name+'.js')
    script.onload=()=>resolve()
    script.onerror=()=>{programs.delete(name);reject(new Error('三维程序无法加载'))}
    document.head.append(script)
  }))
  return programs.get(name)
}
export function loadStudio(lighting=false){
  const scene=loadProgram('studio')
  return lighting?Promise.all([scene,loadProgram('reflections')]):scene
}
