import {$,animate,p,popup,route} from './runtime.js'
import {clips,relief,resolution,bayLevel} from './altitude.js'
import {interpolate} from './natural.js'
import {frames} from './atlas-plate.js'
import {sample} from './harmonics.js'
import {blade,opening,arc,hub} from './aperture.js'
import {limit,runner,settle,snap} from './kinetics.js'

const {cos,sin,atan2,hypot,PI}=Math
// 放大主图的取样规律，在固定网点间距上用点径再现灰度，不拷贝整张印样。
function screen(n,site,row){
  const iris=n===3?blade(opening(2.8)):null
  const cut=n===2&&row!=null
  const shape=n===0||n===2?relief(site,cut?clips[site]:frames[site]):null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1152
  const ctx=canvas.getContext('2d')
  if(!ctx)return canvas
  ctx.fillStyle=['#151a1d','#17191a','#983027','#0f3ca8','#0d344e','#c65536','#154297','#793326'][n]
  ctx.beginPath()
  const disk=(x,y,r)=>{
    if(r<.45)return
    ctx.moveTo(x+r,y)
    ctx.arc(x,y,r,0,2*PI)
  }
  for(let j=-72;j<=72;j++)for(let i=-72;i<=72;i++){
    const x=(i+(j&1)*.5)/72,y=j/72,d=hypot(x,y)
    if(d>1)continue
    const a=atan2(y,x)
    let amount
    if(n===0){
      const h=interpolate(shape.heights,x,y)
      amount=.12+.25*h+.75*Math.pow(.5+.5*cos(h*43),3)
    }else if(n===1){
      const band=d+.133*sample(site,a)-.11*sample(site,a+PI/2)
      amount=.2+.8*Math.pow(.5+.5*sin(band*55),1.8)
    }else if(n===2){
      const z=cut?(y+1)*row/resolution-1:y
      const h=interpolate(shape.heights,x,z)
      const band=y+.71*((site===1?Math.max(bayLevel,h):h)-.43)
      amount=band<-.21?(d<.71?1:.11):.16+.8*Math.pow(.5+.5*sin(band*60),1.7)
    }else if(n===4){
      const arc=Math.sqrt(1-y*y),shine=limit((x+arc*.56)*12+.44,0,1)
      amount=.092+.73*shine*(.58+.34*cos(13*x+7*sin(8*y+x*11)))
      if(Math.abs(d-.85)<.019)amount=1
    }else if(n===5){
      amount=Math.min(1,.136+.53*(.5+.5*sin(25*a-d*33))+.283*(cos(43*d)>.26))
      if((d>.66&&d<.69)||d<.21)amount=.96
    }else if(n===6){
      const u=Math.abs(Math.hypot(x+.15,3*y+.93*x)-.77)
      amount=u<.026?.97:.28+.36*(.5+.5*sin(15*x+site+3*cos(y*19)))
    }else if(n===7){
      amount=.23+.69*(.5+.5*cos((y-.124*cos(x*7.5+site)-.075*sin(21*x))*49))
      if(Math.abs(y)<.021)amount=1
    }else{
      // 放大 ƒ/2.8 时的直刃排线。沿半径反求该处的搭接角，保留九枚固定的铰钉。
      const pin=a-iris.pin
      const nearest=pin-Math.round(pin/arc)*arc
      const head=hypot(d*cos(nearest)-hub,d*sin(nearest))
      const turn=(a-iris.angle+PI/2-Math.acos(Math.min(1,iris.h/d)))/arc
      const u=turn-Math.floor(turn)
      amount=d<opening(2.8)?.15:.21+.62*u
      if(u<.077||u>.949)amount=1
      if(u>.22&&u<.62)amount=.32+.56*(.5+.5*cos(10*PI*(u-.22)/.4))
      if(head<.05)amount=head>.032||head<.016?1:.1
    }
    disk(576+576*x,576+576*y,(.34+3.86*amount)*limit((1-d)*7,0,1))
  }
  ctx.fill()
  return canvas
}

export function screenprint(){
  const bank=new Map()
  const wall=$('.press-film')
  let current
  function update(index,site,row){
    const key=index===3?'iris':index+'-'+site+(index===2&&row!=null?'-'+row:'')
    if(current===key)return
    const initial=current===undefined
    current=key
    // 一个类别只保留当前底网，连续试印剖面不会累积整屏画布。
    if(bank.get(index)?.key!==key)bank.set(index,{key,canvas:screen(index,site,row)})
    const {canvas}=bank.get(index)
    wall.replaceChildren(canvas)
    if(!initial){
      animate(canvas,[{opacity:0,scale:'.82',rotate:'-18deg'},{opacity:1,scale:'1',rotate:'0deg'}],817,0,settle)
      animate($('.press-legend'),[{translate:'0 -18px',opacity:.03},{translate:'0 0',opacity:1}],603,0,snap)
    }
  }
  return update
}

// 十字针在每一版的同一纸面位置。只在拆版和相机移动时读取它们的投影。
export function registerPlates(deck){
  const host=$('.registration-rays')
  host.innerHTML='<path/><path/>'
  let active,until=0
  const draw=runner((_,time)=>{
    if(route()!=='ideas'||popup())return false
    const front=$('.sheet[data-order="0"]',deck)
    const points=front?.querySelectorAll('.press-pin')
    if(!points?.length)return false
    const bounds=host.getBoundingClientRect()
    const xy=Array.from(points,el=>{
      const b=el.getBoundingClientRect()
      return (b.x+.5*b.width-bounds.x).toFixed(1)+' '+(b.y+.5*b.height-bounds.y).toFixed(1)
    })
    const path=[0,1,2,3].map(k=>'M'+xy[k]+'L'+xy[k+4]+'L'+xy[k+8]).join('')
    for(const line of host.children)line.setAttribute('d',path)
    return !p.reduce&&time<until
  })
  function refresh(ms=0){
    if(!active)return
    until=Math.max(until,performance.now()+ms)
    draw()
  }
  for(const ev of ['resize','fieldview','fieldstate'])addEventListener(ev,()=>refresh())
  return (show,delay)=>{
    if(show!==active){
      active=show
      host.classList.toggle('on',show)
      deck.classList.toggle('linked',show)
    }
    if(show)refresh(delay)
    else draw.stop()
  }
}
export const marks='<i class="press-pin"></i>'.repeat(4)
