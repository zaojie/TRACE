import {$,$$,fileUrl,number,p,animate} from './runtime.js'
import {installMasks,cutMask} from './skyline.js'
import {prepareEtch} from './darkroom.js'
import {glide,settle} from './kinetics.js'

import {subjects,fullWidth as width,fullHeight as height} from './focal.js'
const polar=(r,a)=>[Math.cos(a*Math.PI/180)*r,Math.sin(a*Math.PI/180)*r].map(v=>v.toFixed(2))
const arc=(r,a,b)=>'M'+polar(r,a)+'A'+r+' '+r+' 0 '+Number(b-a>180)+' 1 '+polar(r,b)
const stack=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const line=(d,tag='')=>'<path d="'+d+'" class="'+tag+'"/>'

function clockwork(x,y,r,color,start,end,n=96){
  const ticks=stack(n,i=>{
    const a=start+(end-start)*i/n
    return 'M'+polar(r,a)+'L'+polar(r+(i%8?6:19),a)
  })
  return '<g transform="translate('+x+' '+y+')" class="scheme-'+color+'">'+
    line(ticks,'marks')+line(arc(r-9,start,end),'orbit-edge')+
    line(arc(r-18,start+31,start+58),'bold')+
    line(arc(r-18,start+61,start+66),'bold')+
    line(arc(r-33,start+20,end-21),'beaded')+
    line(arc(r+29,start-8,end+9),'sweeper')+'</g>'
}
function pin(x,y){
  return '<g transform="translate('+x+' '+y+')" class="sky-pin">'+
    '<circle r="9"/><circle r="3.1"/><path d="M-16 0h8m16 0h8M0-16v8m0 16v8"/></g>'
}
// 仪表分别依附圆顶、海岸上空的月弧与天线的共同指向。
// 只在景深、剪影和拆片工具中印出这一层。标绘永远位于真实设施之后。
function diagram(n){
  if(n===0)return '<g class="tower-chart">'+
    clockwork(...subjects[0],197,'snow',-203,16,80)+
    '<g transform="translate(1031 389)">'+
    '<path class="vector fine" d="M-471 0H562M0-286V174M-170-173L202 201"/>'+
    '<path class="vector" d="M-173-42H-144V-71 M173-42H144V-71 M-170 49H-144V75 M170 49H144V75"/>'+
    '<ellipse rx="131" ry="131" class="orbit-edge"/>'+
    '<ellipse rx="154" ry="154" class="orrery"/>'+
    stack(4,i=>'<ellipse rx="'+(328+i*5)+'" ry="'+(47+i*2)+'" cy="'+(i*4)+'" class="band-'+i+'"/>')+
    '</g>'+pin(693,394)+pin(1031,165)+pin(1369,395)+'</g>'
  if(n===1)return '<g class="coast-chart">'+
    '<g transform="translate(1322 261) rotate(-21)">'+
    stack(8,i=>'<ellipse rx="'+(520-i*7)+'" ry="'+(87+i*5)+'" cy="'+(i*6-12)+'" class="band-'+i+'"/>')+
    '<ellipse rx="552" ry="145" class="orrery"/><path class="orbit-line" d="M-628 0H684M-610 5H388"/>'+
    '</g>'+clockwork(1338,390,402,'sea',-177,-54,96)+pin(1120,188)+pin(1511,314)+'</g>'
  return '<g class="array-chart">'+
    '<g transform="translate(1155 324) rotate(-23)">'+
    '<path class="vector" d="M-308 33H302L-14-454Z"/>'+
    '<path class="orbit-line" d="M0 371V-408M8 371V-408"/>'+
    stack(8,i=>'<ellipse rx="'+(301-i*14)+'" ry="'+(80-i*4)+'" cy="'+(24-i*35)+'" class="band-'+i+'"/>')+
    '<ellipse rx="314" ry="84" cy="-13" class="orrery"/>'+
    '</g>'+clockwork(...subjects[2],297,'sand',-222,-83,72)+
    '<path class="vector fine" d="M250 265L378 535M533 414L616 591M642 389L738 579"/>'+
    pin(1078,148)+pin(250,265)+'</g>'
}
function sky(n){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.classList.add('instruments')
  svg.setAttribute('viewBox','0 0 1672 941')
  svg.setAttribute('aria-hidden','true')
  svg.innerHTML=diagram(n)
  return svg
}

// 每层都有完整底片坐标，任何裁切与倍率都不会令建筑和轨道相互脱节。
// 支持原片失效时保留上张底片，或在远山未到达时先显示单层原片。
// 桥墩与海面相接的窄带沿用原片反光，外缘向远景羽化，随桥一起运动。
// 独立取景时和相纸上用同一张透光版，拆片时它留在水面，不混进硬轮廓。
function moorings(source){
  const glass=document.createElement('canvas')
  glass.className='tide'
  glass.width=width;glass.height=height
  glass.setAttribute('aria-hidden','true')
  const ctx=glass.getContext('2d')
  if(!ctx)return
  const piers=source.parentNode.dataset.source==='painting'?[
    [278,777,94,32],[433,786,66,32],[473,805,44,46],[555,804,44,47],[690,806,49,51],
    [887,816,59,44],[1135,817,67,62],[1396,807,67,64],[1529,808,93,43]
  ]:[
    [250,759,40,25],[361,761,46,22],[466,775,60,30],[568,779,58,28],
    [702,780,62,37],[909,783,60,41],[1133,788,70,44],[1380,787,62,44]
  ]
  for(const [x,y,dx,dy] of piers){
    ctx.save()
    ctx.translate(x,y);ctx.scale(dx,dy)
    const fog=ctx.createRadialGradient(0,0,0,0,0,1)
    fog.addColorStop(0,'#000');fog.addColorStop(.47,'#000a');fog.addColorStop(1,'#0000')
    ctx.fillStyle=fog;ctx.fillRect(-1,0,2,1)
    ctx.scale(1,.31);ctx.fillRect(-1,-1,2,1)
    ctx.restore()
  }
  ctx.globalCompositeOperation='source-in'
  ctx.drawImage(source,0,0,width,height)
  source.before(glass)
}
export function initLandscapes(holder){
  installMasks(holder.parentNode)
  const shutter=$('.shutter')
  let current,serial=0
  const pending=()=>holder.classList.contains('compare')
  function ready(){
    if(!current)return
    const printing=pending()&&!current.querySelector('.etch')
    holder.classList.toggle('developing',printing)
    shutter.disabled=printing||!current.classList.contains('in-place')
    $('.stack-key').disabled=shutter.disabled||!current.classList.contains('depth-ready')
  }
  function sensitise(){
    ready()
    const layer=current
    if(layer?.dataset.site==='1'&&layer.classList.contains('depth-ready')&&
      !holder.classList.contains('raw')&&!layer.querySelector('.tide'))moorings(layer.querySelector('.scene-art'))
    if(!layer||!pending()||!layer.classList.contains('loaded')||layer.querySelector('.etch'))return
    prepareEtch(+layer.dataset.site,layer).then(etch=>{
      if(etch&&current===layer){
        const opening=pending()&&animate(etch,[
          {clipPath:'inset(0 0 0 100%)'},
          {clipPath:'inset(0 0 0 var(--mask))'}
        ],411,0,settle)
        if(opening)opening.finished.then(ready,ready)
        else ready()
      }
    })
  }
  const set=(n,url,alt,direction=1,original=false)=>{
    const source=original?'painting':'still'
    if(current?.dataset.site===String(n)&&current.dataset.source===source)return current
    const layer=document.createElement('div')
    const distance=new Image(),object=new Image(),near=new Image()
    const initial=!current,ticket=++serial
    layer.className='plate'
    layer.dataset.site=n;layer.dataset.source=source
    layer.style.visibility='hidden'
    distance.className='distance'
    object.className='scene-art frame-art'
    near.className='near'
    for(const im of [distance,object,near]){
      im.width=width;im.height=height
      im.alt=im===object?alt:''
      im.draggable=false
    }
    layer.append(distance,sky(n),object,near)
    const mask=original?3:n
    layer.dataset.mask=mask
    layer.style.setProperty('--ridge',cutMask(mask))
    layer.style.setProperty('--slope',cutMask(mask,1))
    current=layer
    ready()
    holder.append(layer)
    const display=()=>{
      if(current!==layer){layer.remove();return}
      if(distance.naturalWidth)layer.classList.add('depth-ready')
      layer.classList.add('loaded')
      layer.style.visibility=''
      const before=$$('.plate',holder).filter(item=>item!==layer)
      const done=()=>{
        layer.classList.add('in-place')
        if(ticket===serial)ready()
        before.forEach(item=>item.remove())
      }
      const opening=!initial&&animate(layer,[
        {clipPath:direction>0?'inset(0 100% 0 0)':'inset(0 0 0 100%)'},
        {clipPath:'inset(0 0% 0 0%)'}
      ],412,0,'cubic-bezier(.55,.01,.18,1)')
      if(!p.reduce)animate($('.instruments',layer),[{opacity:0},{opacity:1}],488,73,glide)
      if(opening){
        const lock=animate(layer,[{translate:(direction>0?4:-4)+'% 0'},{translate:'0 0'}],511,0,settle)
        lock.finished.then(done,done)
      }else done()
      sensitise()
    }
    distance.src=fileUrl(original?'./media/visual/coast-art-back.webp':'./media/visual/distance-'+number(n+1)+'.webp')
    object.src=near.src=url
    Promise.allSettled([distance.decode(),object.decode(),near.decode()]).then(()=>{
      if(object.naturalWidth)display()
      else{
        if(current===layer)current=$$('.plate',holder).at(-2)
        layer.remove();ready()
      }
    })
    return layer
  }
  set.sensitise=sensitise
  return set
}
