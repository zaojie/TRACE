import site from '../site.config.json' with {type:'json'}
import {$,$$,animate,number,p,route} from './runtime.js'
import {accelerate,glide,snap,settle,mix} from './kinetics.js'
import {icon} from './icons.js'
import {apertureGate,printGate,ridgeGate,receiptGate} from './gates.js'
import logo from '../media/icons/wordmark.svg'

const channels=['home','projects','ideas','gallery','log']
const order=key=>channels.indexOf(key)

export function initChapters(){
  const curtain=$('.wipe'),rail=$('.rail-items')
  const pass=document.createElement('div')
  pass.className='travel-stamp';pass.hidden=true
  pass.setAttribute('aria-hidden','true');document.body.append(pass)
  const logotype=$('#home-h')
  logotype.setAttribute('aria-label',site.name+' '+site.tagline)
  logotype.insertAdjacentHTML('afterbegin',logo)
  const mark=$('svg',logotype)
  mark.setAttribute('aria-hidden','true');mark.classList.add('word-art')
  logotype.classList.add('lettered')
  for(const [i,el] of $$('.section-head i').entries()){
    el.innerHTML=icon(channels[i+1]||({profile:'user',projections:'drawing',negatives:'layers',capture:'aperture'})[el.closest('dialog')?.id]||'hub')
    el.dataset.section=number(el.closest('#log')?5:el.closest('#profile')?4:i+1)
    el.setAttribute('aria-hidden','true')
  }
  let animations=[],first=[],destroy
  function clearGate(){
    destroy?.();destroy=null
    $('.process-gate',curtain)?.remove()
    curtain.style.display='none'
  }
  const play=(...args)=>{
    const job=animate(...args)
    if(job)animations.push(job)
    return job
  }
  function stop(){
    for(const job of [...animations,...first])job.cancel()
    animations=[];first=[]
    clearGate();pass.hidden=true
  }
  function logoIn(delay=0){
    const logoParts=$$('.word-art path')
    for(const [i,glyph] of logoParts.entries()){
      play(glyph,[
        {transform:'translate(0,110px) skewX(-9deg) scaleY(.72)'},
        {transform:'translate(0,0) skewX(0deg) scaleY(1)'}
      ],565,delay+i*39,settle)
    }
    play($('.byline .signal'),[{opacity:0,translate:'-15px 0'},{opacity:1,translate:'0 0'}],340,delay,glide)
    play($('.byline'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],520,delay+112,accelerate)
    play($('.launch'),[{opacity:0,translate:'-58px 0'},{opacity:1,translate:'0 0'}],540,delay+192,snap)
    play($('.scene-picker'),[{opacity:0,translate:'48px 0'},{opacity:1,translate:'0 0'}],485,delay+265,settle)
    $$('.rail-items [data-link]').forEach((tile,i)=>{
      play(tile,[{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0'}],414,delay+120+i*43,snap)
    })
  }
  function initial(){
    const screen=$('#home')
    screen.classList.add('is-entered')
    if(p.reduce||route()!=='home')return
    logoIn(72)
    play($('.scene-viewport'),[{scale:'1.055'},{scale:'1'}],1280,0,glide)
    for(const [i,entry] of $$('.nav>.mark,.nav-trigger').entries())
      play(entry,[{opacity:0,translate:'-20px 0'},{opacity:1,translate:'0 0'}],415,i*32,settle)
    play($('.utilities'),[{opacity:0,translate:'0 -14px'},{opacity:1,translate:'0 0'}],420,180,settle)
    first=animations;animations=[]
  }
  // 在旧页面或弹窗被隐藏前，记住被按下的元素在屏幕里的实际位置。
  function origin(id,source){
    const from=source?.closest('[data-place],.launch,.profile-links a,[data-link],.mark,#imprint')||$('[data-link="'+id+'"]',rail)
    if(!from)return null
    const box=($('i:not(.corner)',from)||from).getBoundingClientRect()
    const sourceBox=box.width?box:$('.nav-trigger').getBoundingClientRect()
    return sourceBox.width?{x:sourceBox.left+sourceBox.width/2,y:sourceBox.top+sourceBox.height/2}:null
  }
  function transfer(id,from){
    const end=id==='home'?$('.byline .signal'):$('#'+id+' .section-head i')
    if(!from||!end)return
    const box=end.getBoundingClientRect()
    if(!box.width)return
    const x=box.x+box.width*.5,y=box.y+box.height*.5
    const dx=x-from.x,dy=y-from.y,d=Math.hypot(dx,dy)
    if(d<22)return
    const arc=Math.min(94,d*.21)*(from.x<x?1:-1)
    pass.hidden=false
    pass.innerHTML=icon(id)+'<span>'+number(id==='log'?5:order(id))+'</span>'
    const point=(t,s,r)=>'translate3d('+(mix(from.x,x,t)+Math.sin(Math.PI*t)*arc*.5)+'px,'+(mix(from.y,y,t)-Math.sin(Math.PI*t)*Math.min(64,d*.12))+'px,0) translate(-50%,-50%) rotate('+r+'deg) scale('+s+')'
    const a=play(pass,[
      {transform:point(0,.5,0),opacity:0},
      {transform:point(.07,1.16,dx<0?-7:7),opacity:1,offset:.11},
      {transform:point(.48,1.07,dx<0?-3:3),opacity:1,offset:.44},
      {transform:point(.93,.94,0),opacity:1,offset:.88},
      {transform:point(1,.56,0),opacity:0}
    ],475,0,'cubic-bezier(.39,.02,.12,1)')
    a?.finished.then(()=>pass.hidden=true,()=>{})
    play(end,[{scale:'.3 1'},{scale:'1 1'}],445,345,snap)
  }

  function machineGate(target,dir,duration){
    const to=dir===1?100:0
    const mark=(value,skew)=>{
      const other=dir===1?100:0
      return 'polygon('+(value+skew)+'% 0,'+other+'% 0,'+other+'% 100%,'+(value-skew)+'% 100%)'
    }
    // 同一条斜向边界控制窗口与前导色带，避免两个图层在中途露出底色。
    const slope=dir
    const bias=Math.min(9,9*target.clientHeight/target.clientWidth)*slope
    const start=to+dir*(Math.abs(bias)+9),finish=100-to-dir*(Math.abs(bias)+9)
    const layer=play(target,[{clipPath:mark(start,bias)},{clipPath:mark(finish,bias)}],duration,0,accelerate)
    const tilt=Math.atan(2*bias*.01*target.clientWidth/target.clientHeight)*180/Math.PI
    curtain.style.setProperty('--slice',tilt+'deg')
    $('.cut-symbol',curtain).innerHTML=icon('projects')
    $('.cut-code',curtain).textContent='01 / PROJECTS'
    play(curtain,[{transform:'translateX('+start+'%)'},{transform:'translateX('+finish+'%)'}],duration,0,accelerate)
    play($('.cut-band',curtain),[
      {scale:'.12 1',opacity:0},{scale:'.58 1',opacity:1,offset:.21},
      {scale:'1 1',opacity:1,offset:.49},{scale:'.75 1',opacity:1,offset:.73},
      {scale:'.1 1',opacity:0}
    ],duration,0,accelerate)
    play($('.cut-symbol',curtain),[{rotate:-dir*55+'deg'},{rotate:dir*33+'deg'}],duration)
    return layer
  }
  function run(existing,target,dir,from,done){
    const key=target.id
    const mode=order(key),duration=[528,485,535,548,526][mode]
    curtain.dataset.route=key
    curtain.style.display='block'
    const layer=mode===0?ridgeGate(play,curtain,target,duration)
      :mode===1?machineGate(target,dir,duration)
      :mode===2?printGate(play,curtain,target,dir,duration)
      :mode===4?receiptGate(play,curtain,target,duration)
      :apertureGate(play,curtain,target,duration,fn=>destroy=fn)
    play(existing,[{opacity:1,translate:'0 0',scale:'1'},{opacity:.68,translate:-dir*6+'% 0',scale:'.971'}],duration,0,'cubic-bezier(.64,0,.18,1)')
    const items=[
      [],['.axis','.model-info','.model-bottom'],
      ['.idea-panel','.idea-bottom'],
      ['.filmstrip','.tray-key','.shot-index','.shutter'],
      ['.log-device','.log-stop','.log-content']
    ][mode]
    items.forEach((sel,i)=>{
      const node=$(sel,target)
      if(sel==='.axis')play(node,[{opacity:0,scale:'.68',rotate:'-32deg'},{opacity:1,scale:'1',rotate:'0deg'}],720,120,settle)
      else play(node,[{opacity:0,translate:dir*54+'px 16px'},{opacity:1,translate:'0 0'}],500,188+32*i,settle)
    })
    const title=$('.section-head',target)
    if(title){
      play(title,[{clipPath:'inset(-6px 104% -6px 0)'},{clipPath:'inset(-6px -4% -6px 0)'}],395,248,glide)
      play(title,[{translate:'-19px 0'},{translate:'0 0'}],445,246,settle)
    }
    if(mode===0)logoIn(142)
    if(mode===1)play($('.model-stage'),[{scale:'.77',translate:'6% -2%'},{scale:'1',translate:'0% 0%'}],680,70,settle)
    if(mode===2)play($('.poster-deck'),[{translate:dir*19+'% 12%',rotate:dir*14+'deg'},{translate:'0% 0%',rotate:'0deg'}],660,103,snap)
    if(mode===3)play($('#viewfinder'),[{scale:'1.1'},{scale:'1'}],663,125,glide)
    transfer(key,from)
    layer.finished.then(()=>{
      clearGate();done()
    },()=>{})
  }
  return {stop,initial,run,origin}
}
