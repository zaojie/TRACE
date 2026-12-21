// 只接收站内快门生成的那一帧。保留一张缩略图，不保留全幅像素，也不写入存储。
import {icon} from './icons.js'
import {stations} from './corridor.js'
export let lastReview
const w=900,h=450,black='#111519',yellow='#ffdf00'
export function levels(pixels){
  const bins=Array.from({length:3},()=>new Uint32Array(64))
  // 在背屏上实际可见的图像范围统计，不把相纸、工具或黑边算进去。
  for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)bins[k][pixels[i+k]>>2]++
  return bins
}
function histogram(ctx,bins,x,y,width,height){
  const peak=Math.max(...bins.flatMap(row=>[...row]))
  const u=width/64
  ctx.save()
  ctx.translate(x,y)
  ctx.fillStyle='#20262c';ctx.fillRect(0,0,width,height)
  ctx.strokeStyle='#56626a';ctx.lineWidth=1
  ctx.strokeRect(.5,.5,width-1,height-1)
  for(let j=1;j<4;j++)ctx.strokeRect(width*.25*j,.5,.32,height-1)
  ctx.globalCompositeOperation='lighter'
  for(const [k,color] of ['#ec4530','#18ad30','#205cec'].entries()){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(0,height)
    for(let j=0;j<64;j++){
      // 平方根压缩让窄小的暗部也保留一格。
      const top=height*(1-.94*Math.sqrt(bins[k][j]/peak))
      ctx.lineTo(u*j,top)
      ctx.lineTo(u*(j+1),top)
    }
    ctx.lineTo(width,height)
    ctx.fill()
  }
  ctx.restore()
}
// 长边适配剩余空间。竖画幅时，右侧直方图随空隙变宽。
export function viewBox(frame){
  const scale=Math.min(h/frame.height,693/frame.width)
  const width=Math.max(1,Math.round(frame.width*scale)),height=Math.max(1,Math.round(frame.height*scale))
  const chart=Math.max(155,Math.min(322,Math.round(.56*(w-width))))
  const start=Math.round((w-width-26-chart)*.5)
  const place=start+width+26,top=Math.round((h-height)*.5)
  return {width,height,chart,start,top,place}
}

export function developReview(frame,site,style,mag,fNumber){
  const plate=document.createElement('canvas')
  plate.width=w;plate.height=h
  const c=plate.getContext('2d',{alpha:false,willReadFrequently:true})
  if(!c)return
  const {width,height,chart,start,top,place}=viewBox(frame)
  c.fillStyle=black;c.fillRect(0,0,w,h)
  c.imageSmoothingQuality='high'
  c.drawImage(frame,start,top,width,height)
  const bins=levels(c.getImageData(start,top,width,height).data)
  c.fillStyle=yellow;c.fillRect(place,26,46,34)
  c.fillStyle=black;c.beginPath();c.moveTo(place+17,33);c.lineTo(place+33,43);c.lineTo(place+17,53);c.fill()
  c.fillStyle='#fff';c.font='bold 28px Consolas, monospace';c.textBaseline='middle'
  c.fillText('0'+(site+1),place+65,43)
  c.fillText(style,place,105)
  c.fillStyle='#b8bfc6'
  c.fillText(mag,place,145)
  histogram(c,bins,place,199,chart,Math.min(156,Math.round(chart*.69)))
  c.fillStyle='#fff';c.font='bold 24px Consolas, monospace'
  c.fillText(frame.width+'×'+frame.height,place,405,chart)
  lastReview={site,fNumber,serial:(lastReview?.serial||0)+1,box:{start,top,width,height},pixels:c.getImageData(0,0,w,h)}
}

export function flipReview(label,turn){
  const chip=document.createElement('button')
  chip.className='screen-turn';chip.type='button'
  chip.innerHTML='<span class="screen-frame"><canvas aria-hidden="true"></canvas></span>'+
    '<span><small>最近取景</small><b></b></span><strong><i>'+icon('spin')+'</i><span></span></strong>'
  const canvas=chip.querySelector('canvas'),action=chip.querySelector('strong span')
  let saved,back=false
  const caption=()=>{
    action.textContent=back?'转回正面':'查看背屏'
    chip.setAttribute('aria-label',action.textContent+(back?'':'，最近取景 '+chip.querySelector('b').textContent))
  }
  caption()
  chip.onclick=()=>turn(back?0:-Math.PI)
  function show(text,eligible){
    label.classList.toggle('has-review',!!(eligible&&lastReview))
    if(!eligible||!lastReview){
      label.textContent=text
      return
    }
    if(saved!==lastReview.serial){
      saved=lastReview.serial
      const {width,height,start,top}=lastReview.box
      canvas.width=width;canvas.height=height
      canvas.getContext('2d')?.putImageData(lastReview.pixels,-start,-top)
      chip.querySelector('b').textContent=stations[lastReview.site].name
      caption()
    }
    if(chip.parentNode!==label)label.replaceChildren(chip)
  }
  function pose({angle,elevation}){
    const shown=Math.cos(angle)*Math.cos(elevation)<-.92
    if(back===shown)return
    back=shown;caption()
  }
  return {show,pose}
}
