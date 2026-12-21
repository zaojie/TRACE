import {$,$$} from './runtime.js'
import {glide} from './kinetics.js'
import {altitude} from './altitude.js'
import {stations} from './region.js'
import {sight} from './focal.js'
import {paintGate} from './iris-gate.js'

const fold='cubic-bezier(.39,.065,.33,.973)'
const press='cubic-bezier(.346,.06,.34,.94)'
const bind=(host,className,markup)=>{
  const gate=document.createElement('div')
  gate.className='process-gate '+className
  gate.innerHTML=markup
  host.append(gate)
  return gate
}
const seq=(count,make)=>Array.from({length:count},(_,i)=>make(i)).join('')

// 一次采样同时驱动两套坐标。百分比裁开新页面，SVG 只画山口的一条窄带。
export function ridgeGate(play,host,target,duration){
  const site=Number(target.dataset.climate||'01')-1
  const z=[-.19,.07,-.28][site]
  const profile=Array.from({length:101},(_,i)=>altitude(site,i*.02-1,z))
  const min=Math.min(...profile),max=Math.max(...profile)
  const scale=Math.min(1,target.clientWidth/target.clientHeight*1.18)
  const heights=profile.map(v=>+((.5-(v-min)/(max-min||1))*16.8*scale).toFixed(3))
  const path=(offset,width=0)=>'M'+heights.map((v,i)=>i*10+','+(offset+v*10+width)).join('L')
  const trench=(height,width)=>path(height)+'L'+heights.map((v,i)=>i*10+','+(height+v*10+width)).reverse().join('L')+'Z'
  const svg='<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">'+
    '<path d="'+trench(-37,90)+'" fill="#161b20"/>'+
    '<path d="'+trench(-21,53)+'" fill="#ffec00"/>'+
    seq(14,i=>'<path d="'+path(-119+i*7.4)+'" vector-effect="non-scaling-stroke" fill="none" stroke="'+(i===0?'#0ea3ad':i===2?'#ef5545':i<10?'#14191c':'#f8f8f2')+'" stroke-width="'+(i%5===0?2.7:1)+'" opacity="'+(.38+i*.04)+'"/>')+
    seq(12,i=>'<path d="'+path(59+i*7)+'" vector-effect="non-scaling-stroke" fill="none" stroke="'+(i===0?'#e84934':i===1?'#29b5ba':'#15191e')+'" stroke-width="'+(i%4===0?3:1)+'" opacity="'+(.79-i*.047)+'"/>')+
    '<path d="'+path(-7)+'" vector-effect="non-scaling-stroke" fill="none" stroke="#15171a" stroke-width="2" stroke-dasharray="1.5 6"/>'+
    seq(101,i=>'<path d="M'+(i*10)+' '+(heights[i]*10+12)+'v'+(i%10?9:28)+'" vector-effect="non-scaling-stroke" stroke="#181b20" stroke-width="1.2"/>')+
    '</svg>'
  const gate=bind(host,'drawing-gate',svg+
    '<strong style="--summit:'+heights[23]+'%">00 / INDEX</strong>'+
    '<b style="--summit:'+heights[76]+'%">'+stations[site].en+'</b>')
  const edge=y=>'polygon(0% 100%,'+heights.map((v,i)=>i+'% '+(y+v)+'%').join(',')+',100% 100%)'
  const bottom=parseFloat(getComputedStyle(document.querySelector('.screen:not(.hero)')).bottom)||0
  const start=bottom?99-bottom*100/target.clientHeight-8.4*scale:126
  play(gate,[{transform:'translateY('+start+'%)'},{transform:'translateY(-26%)'}],duration,0,fold)
  return play(target,[{clipPath:edge(start)},{clipPath:edge(-26)}],duration,0,fold)
}

// 三个挡片共用一条阶梯形裁剪线，纸、图、字各沿自己的部分显影。
export function printGate(play,host,target,direction,duration){
  const up=direction<0
  const phases=up?[2,1,0]:[0,1,2]
  const beg=phases.map(n=>up?122+n*18:-22-n*18)
  const end=phases.map(n=>up?-58+n*18:158-n*18)
  const polygon=v=>{
    const edge=up?100:0
    return 'polygon(0% '+edge+'%,100% '+edge+'%,100% '+v[2]+'%,66.6667% '+v[2]+'%,66.6667% '+v[1]+'%,33.3333% '+v[1]+'%,33.3333% '+v[0]+'%,0% '+v[0]+'%)'
  }
  const gate=bind(host,'printing-gate',['PAPER','INK','TYPE'].map((word,i)=>
    '<div class="press-track"><div class="gate-proof"><i></i><strong>'+word+'</strong><span>'+['底纸','图形','字版'][i]+'</span></div></div>'
  ).join(''))
  $$('.press-track',gate).forEach((el,i)=>{
    play(el,[{transform:'translateY('+beg[i]+'%)'},{transform:'translateY('+end[i]+'%)'}],duration,0,press)
    play($('strong',el),[{translate:'-25% 0'},{translate:'8% 0'}],duration,0,glide)
    play($('i',el),[{rotate:'-37deg'},{rotate:'135deg'}],duration,0,press)
  })
  return play(target,[{clipPath:polygon(beg)},{clipPath:polygon(end)}],duration,0,press)
}

// 叶片与画面共享换页时间轴。换片瞬间完全闭拢，返回影像时对准当前画面中的地标。
export function apertureGate(play,host,target,duration,dispose){
  const gate=bind(host,'lens-gate','<canvas></canvas>')
  const canvas=$('canvas',gate),ctx=canvas.getContext('2d')
  const w=target.clientWidth,h=target.clientHeight
  const view=$('#viewfinder',target),film=$('.film',view)
  const site=Number(document.body.dataset.station)-1
  const {x,y,origin}=sight(site,film.getBoundingClientRect(),view.getBoundingClientRect(),target.getBoundingClientRect())
  view.style.transformOrigin=origin
  const density=Math.min(1.5,devicePixelRatio,2160/Math.max(w,h))
  canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)
  ctx?.scale(density,density)
  const layer=play(target,[
    {clipPath:'inset(51%)'},{clipPath:'inset(51%)',offset:.331},
    {clipPath:'inset(0%)',offset:.35},{clipPath:'inset(0%)'}
  ],duration,0,'linear')
  let id
  function step(){
    if(!ctx||!layer||layer.playState==='idle'||layer.playState==='finished')return
    const t=(layer.currentTime||0)/duration
    paintGate(ctx,w,h,t,x,y)
    id=requestAnimationFrame(step)
  }
  dispose(()=>{cancelAnimationFrame(id);canvas.width=1;canvas.height=1})
  step()
  return layer
}

// 纸带从下方穿过压纸条。让定位孔与纸边同速，短暂停顿再送出最后一段。
export function receiptGate(play,host,target,duration){
  const band=bind(host,'receipt-gate','<div><i></i><b>05 / LOGBOOK</b><span></span></div>')
  const clamp='cubic-bezier(.55,0,.21,1)'
  const stops=[{offset:0,y:110},{offset:.55,y:28},{offset:.65,y:25},{offset:1,y:-11}]
  play(band,stops.map(({offset,y})=>({offset,transform:'translateY('+y+'%)'})),duration,0,clamp)
  return play(target,stops.map(({offset,y})=>({offset,clipPath:'inset('+y+'% 0 0)'})),duration,0,clamp)
}
