import {$,p,eye,route,clean,popup,animate} from '../runtime.js'
import {Spring,runner,limit,settle} from '../kinetics.js'
import {altitude,isolines,printMap,resolution} from '../altitude.js'
import {positions} from '../section-plane.js'
import {settings} from './camera.js'

const TAU=Math.PI*2
const make=(count,job)=>Array.from({length:count},(_,i)=>job(i)).join('')
const fix=n=>+n.toFixed(2)
const polar=(r,a)=>fix(r*Math.sin(a))+','+fix(-r*Math.cos(a))

// 太阳遮在真实模型后方。点和刻线按方位放样，四根粗臂随相机回转。
function scope(){
  const face=$('.heliograph svg')
  face.innerHTML='<g fill="none" stroke="currentColor">'+
    '<circle r="189" stroke-width=".84"/><circle r="241" stroke-width=".68" opacity=".27"/>'+
    '<circle r="268" stroke-width=".8" stroke-dasharray=".72 4.2" opacity=".63"/>'+
    '<g class="rotor">'+make(120,i=>{
      const a=TAU*i/120
      return '<path d="M'+polar(194,a)+'L'+polar(i%10===0?220:i%5===0?208:201,a)+'" stroke-width="'+(i%10===0?2.3:.73)+'" opacity="'+(i%10===0?.72:.54)+'"/>'
    })+
    make(4,i=>'<path transform="rotate('+(i*90+21)+')" d="M-4 -237L0 -249L4 -237Z" fill="currentColor" stroke="none"/>')+
    '<circle r="223" stroke-dasharray="66 125 2 5 2 5 2 5 111 370" stroke-width="2.8"/></g>'+
    make(12,i=>{
      const a=TAU*i/12
      return '<text transform="translate('+polar(231,a)+')" text-anchor="middle" fill="currentColor" stroke="none" dy="2.5" font-size="7">'+String(i*30).padStart(3,'0')+'</text>'
    })+'</g>'
  return $('.rotor',face)
}

function lattice(w,h){
  const mobile=w/h<.86
  const r=Math.max(34,Math.round(h*.081))
  const gw=Math.ceil(w/r),gh=Math.ceil(h/r)
  const box=$('.registration')
  box.innerHTML='<defs><pattern id="atlas-grid" width="'+r+'" height="'+r+'" patternUnits="userSpaceOnUse">'+
    '<path d="M0 0H'+r+'V'+r+'H0Z" fill="none" stroke="currentColor" stroke-width=".47" opacity=".14"/>'+
    '<path d="M-3 0H3M0-3V3M'+(r-3)+' 0h3M'+r+' -3v6M-3 '+r+'h6M0 '+(r-3)+'v3M'+(r-3)+' '+r+'h3m0-3v3" fill="none" stroke="currentColor" stroke-width=".93" opacity=".68"/>'+
    '<circle cx="'+r*.5+'" cy="'+r*.5+'" r=".9" fill="currentColor" opacity=".43"/></pattern></defs>'+
    '<rect width="100%" height="100%" fill="url(#atlas-grid)"/>'+
    '<g stroke="currentColor" fill="none">'+
    make(4,i=>{
      const x=Math.round((i%2?.976:.024)*w),y=Math.round((i>=2?.898:.134)*h)
      return '<path transform="translate('+x+' '+y+')" d="M-7 0H7 M0-7V7"/>'
    })+
    (!mobile?make(gh*2,i=>'<path d="M'+(.024*w-1)+' '+(r*i*.5)+'h'+(i%5?3.5:9)+'" opacity=".46"/>'):'')+
    make(gw,i=>'<path d="M'+(r*i)+' '+(.134*h)+'v'+(i%5?3:9)+'" opacity=".3"/>')+
    '</g>'
}

const sheets=new Map()
function print(n){
  if(sheets.has(n))return sheets.get(n)
  const root=document.createElement('div')
  root.className='contour-sheet'
  const canvas=document.createElement('canvas')
  printMap(canvas,n,{size:1220,width:1.18,levels:26,dots:false})
  const flow=isolines(n,26).filter((_,i)=>i%4===3).flatMap(({paths})=>paths)
    .filter(path=>path.length>25).map(path=>'M'+path.map(pt=>pt.map(v=>fix(v*610+610)).join(',')).join('L')).join('')
  root.innerHTML='<svg viewBox="0 0 1220 1220"><path d="'+flow+'" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-dasharray="28 378 5 40 96 280"/></svg>'
  root.prepend(canvas)
  sheets.set(n,root)
  return root
}

function sectionCut(){
  const cut=document.createElement('button')
  cut.className='cross-section'
  cut.dataset.open='transect'
  cut.title='剖面制图 (V)'
  cut.setAttribute('aria-label',cut.title)
  cut.innerHTML='<div><span>A</span><canvas width="730" height="146"></canvas><span>A′</span></div><b>剖面制图　↗</b>'
  $('.home-hud').prepend(cut)
  const source=$('canvas',cut),ctx=source.getContext('2d')
  let n=0
  const depth=new Spring(0,2.5,.82,.001)
  const bearing=new Spring(0,2.6,.82,.001)
  let negative=false,active=false
  function paint(){
    if(!active||!ctx||!source.offsetWidth)return
    const line=negative?'#fafbf8':'#13181d'
    ctx.clearRect(0,0,730,146)
    ctx.strokeStyle=line;ctx.fillStyle=line
    ctx.globalAlpha=.44
    for(let i=0;i<32;i++)ctx.fillRect(1+i*23.43,128,1.45,i%5===0?12:6)
    ctx.fillRect(0,127,730,1.5)
    const yaw=(bearing.value-settings[n].yaw)*.73
    const u=Math.cos(yaw),v=Math.sin(yaw)
    for(let i=11;i>=0;i--){
      const z=2*positions[n]/resolution-1-i*.0625+depth.value
      ctx.beginPath()
      for(let j=0;j<=128;j++){
        const x=j/64-1
        const y=122-altitude(n,x*u+z*v,-x*v+z*u)*94-i*2
        if(j===0)ctx.moveTo(0,y)
        else ctx.lineTo(j/128*729,y)
      }
      ctx.strokeStyle=i===4?'#00a0af':i===6?'#fb5a32':line
      ctx.globalAlpha=i===0?.94:i===6||i===4?.65:.296
      ctx.lineWidth=i===0?3.86:i%2===0?2.12:1.21
      ctx.stroke()
    }
    ctx.globalAlpha=1
  }
  const update=runner(dt=>{
    if(route()!=='home'||popup()||clean()||document.hidden)return false
    depth.step(dt);bearing.step(dt);paint()
    return depth.moving||bearing.moving
  })
  function change(site,angle,inv){
    const y=p.reduce?0:limit(eye.y*.34,-.263,.282)
    if(n===site&&Math.abs(bearing.target-angle)<.003&&Math.abs(depth.target-y)<.002&&inv===negative)return
    n=site;negative=inv
    depth.target=y;bearing.target=angle
    if(p.reduce){depth.snap();bearing.snap();paint()}
    else update()
  }
  window.addEventListener('drawingpaper',()=>{
    active=true;paint()
  },{once:true})
  new ResizeObserver(paint).observe(source)
  addEventListener('fieldstate',paint)
  return change
}

export function initPlot(){
  const root=$('.plot'),paper=$('.chart-paper')
  const rotor=scope(),crossSection=sectionCut()
  let n=0,angle=0,dark=false,ticket=0,primed=false
  const refresh=()=>crossSection(n,angle,dark)
  const place=()=>{
    if(!primed||!root.clientWidth||!root.clientHeight)return
    lattice(root.clientWidth,root.clientHeight)
    refresh()
  }
  function change(site,neg){
    n=site;dark=neg;refresh()
    if(!primed)return
    const serial=++ticket
    const swap=()=>{
      if(serial!==ticket||paper.firstElementChild===sheets.get(n))return
      paper.replaceChildren(print(n))
      animate(paper.firstElementChild,[{opacity:0,rotate:'-11deg'},{opacity:1,rotate:'0deg'}],684,0,settle)
    }
    if(sheets.has(n))swap()
    else requestAnimationFrame(()=>requestAnimationFrame(swap))
  }
  function orbit(value){
    angle=value
    rotor.style.rotate=fix(-angle*57.2958)+'deg'
    refresh()
  }
  window.addEventListener('drawingpaper',()=>{
    primed=true;place();change(n,dark)
  },{once:true})
  new ResizeObserver(place).observe(root)
  addEventListener('fieldview',refresh)
  return {change,orbit}
}
