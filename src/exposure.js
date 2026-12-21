import siteConfig from '../site.config.json' with {type:'json'}
import {$,$$,number,animate,popup,beep} from './runtime.js'
import {glide} from './kinetics.js'
import {download} from './print-export.js'
import {developReview} from './frame-review.js'
import {releaseKey} from './release-key.js'
import {mountPrint} from './contact.js'
import {fNumber} from './print-settings.js'
import {dyes} from './etch.js'
import {ridge,slope} from './skyline.js'

// 光圈闭合前记下每张版的实际投影和 SVG 虚线相位。把取景器工具排除在成片之外。
async function freeze(svg){
  const copy=svg.cloneNode(true)
  copy.setAttribute('width',3344);copy.setAttribute('height',1882)
  const old=[svg,...svg.querySelectorAll('*')]
  const nodes=[copy,...copy.querySelectorAll('*')]
  const names=['opacity','stroke','stroke-width','stroke-dasharray','stroke-dashoffset','fill','stroke-linejoin','stroke-linecap']
  for(let i=0;i<old.length;i++){
    const style=getComputedStyle(old[i])
    for(const property of names)nodes[i].setAttribute(property,style.getPropertyValue(property))
  }
  const body=new XMLSerializer().serializeToString(copy)
  const uri=URL.createObjectURL(new Blob([body],{type:'image/svg+xml;charset=utf-8'}))
  try{
    const image=new Image()
    image.src=uri;await image.decode()
    return image
  }finally{URL.revokeObjectURL(uri)}
}

async function expose(view,film){
  const plate=film.querySelector('.plate:last-child'),bounds=view.getBoundingClientRect()
  const scale=1920/Math.max(bounds.width,bounds.height)
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(bounds.width*scale);canvas.height=Math.round(bounds.height*scale)
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.imageSmoothingQuality='high'
  const world=plate.getBoundingClientRect()
  const raw=film.classList.contains('raw')||!plate.classList.contains('depth-ready')
  const split=film.classList.contains('compare')
  const from=Math.round((world.left-bounds.left+world.width*parseFloat(film.style.getPropertyValue('--mask'))/100)*scale)
  const keep=split?from:canvas.width
  const stack=[]
  function snapshot(which,ink){
    const source=plate.querySelector(which)
    if(!source)return
    const pos=source.getBoundingClientRect()
    const x=(pos.left-bounds.left)*scale,y=(pos.top-bounds.top)*scale
    const w=pos.width*scale,h=pos.height*scale
    const graphic=source instanceof SVGElement
    const store=graphic?freeze(source):source
    const mask=source.classList.contains('scene-art')?ridge:source.classList.contains('near')?slope:null
    stack.push({image:store,x,y,w,h,ink,mask:!raw&&mask?mask[plate.dataset.mask]:''})
  }
  if(keep>0){
    if(!raw){
      snapshot(':scope>.distance')
      snapshot(':scope>.instruments')
      snapshot(':scope>.tide')
    }
    snapshot(':scope>.scene-art')
    if(!raw)snapshot(':scope>.near')
  }
  if(keep<canvas.width){
    for(const layer of ['.map-tint','.instruments','.map-face','.map-toe'])snapshot('.etch '+layer,true)
  }
  const sources=await Promise.all(stack.map(item=>item.image))
  for(const [i,{x,y,w,h,ink,mask}] of stack.entries()){
    const image=sources[i]
    ctx.save()
    if(ink){ctx.beginPath();ctx.rect(keep,0,canvas.width-keep,canvas.height);ctx.clip()}
    ctx.translate(x,y);ctx.scale(w/1672,h/941)
    if(mask)ctx.clip(new Path2D(mask),'nonzero')
    ctx.drawImage(image,0,0,1672,941)
    ctx.restore()
  }
  return canvas
}
function emboss(el,image,n,title,crop,mode){
  const dark='#171b20',trim=Math.round(Math.min(image.width,image.height)*.042)
  const stamp=Math.round(.148*image.width)
  el.width=image.width+2*trim;el.height=image.height+trim+stamp
  const ctx=el.getContext('2d',{alpha:false})
  ctx.fillStyle='#f9f8f3';ctx.fillRect(0,0,el.width,el.height)
  ctx.drawImage(image,trim,trim)
  ctx.translate(trim,trim+image.height)
  ctx.scale(image.width/1000,image.width/1000)
  ctx.fillStyle=dyes[n]
  ctx.fillRect(0,31,83,86)
  ctx.fillStyle=dark
  ctx.font='780 40px Anybody, Arial'
  ctx.textBaseline='middle';ctx.textAlign='center'
  ctx.fillText(number(n+1),41.5,80,70)
  ctx.textAlign='left'
  const zh=getComputedStyle(document.body).getPropertyValue('--zh').trim()
  ctx.font='820 37px '+zh
  ctx.fillText(title,109,53,440)
  ctx.font='600 21px Martian,monospace'
  ctx.fillText('FIELD NOTES  /  '+mode+'  /  '+crop,109,100,540)
  ctx.textAlign='right'
  ctx.font='900 52px Anybody,Arial'
  ctx.fillText(siteConfig.name,1000,58,265)
  const code=title+mode+crop
  for(let i=0;i<71;i++){
    const bar=code.charCodeAt(i%code.length)
    ctx.fillRect(786+i*3,91,bar%3?1:2.2,bar%2?18:22)
  }
  return trim
}

export function setupCapture(view,film,frames,site){
  const dialog=$('#capture'),paper=$('#contact-print'),status=$('.print-status')
  const buttons=$$('[data-save]',dialog)
  const meta=$('.print-meta'),mount=mountPrint(dialog,paper)
  let active=false,serial=0,downloads={},name,latent
  // 在打开对话框、停掉鼠标视差之前记录曝光位置。
  const button=$('.shutter')
  releaseKey(button)
  button.addEventListener('click',()=>{
    latent={frame:expose(view,film),mag:film.dataset.optical,fNumber}
  })
  const output=canvas=>new Promise((ok,fail)=>canvas.toBlob(file=>file?ok(file):fail(Error('未生成图片')),'image/png'))
  async function print(){
    const ticket=++serial
    const n=site(),title=frames[n][0]
    const key=$('#gallery').dataset.stock
    const style={raw:'STILL',depth:'DEPTH',compare:'SPLIT',press:'PRINT'}[key]
    const mag=(latent?.mag||film.dataset.optical)+'×',setting=latent?.fNumber??fNumber
    name=siteConfig.name+'-'+number(n+1)+'-'+style.toLowerCase()
    mount.close();meta.textContent='';downloads={}
    buttons.forEach(btn=>btn.disabled=true)
    status.hidden=false;status.textContent='正在显影'
    try{
      const waiting=latent?.frame;latent=null
      const frame=await (waiting||expose(view,film))
      await document.fonts.ready
      if(serial!==ticket)return
      const trim=emboss(paper,frame,n,title,mag,style)
      meta.textContent=title+'  /  '+frame.width+' × '+frame.height
      paper.setAttribute('aria-label',title+'，取景倍率 '+mag)
      mount.show(n,trim);status.hidden=true
      animate($('.capture-foot'),[{opacity:0,translate:'0 28%'},{opacity:1,translate:'0 0'}],393,139,glide)
      const [plain,mounted]=await Promise.all([output(frame),output(paper)])
      if(serial!==ticket)return
      // 回放预览不可用时，已经生成的两个 PNG 仍可独立保存。
      try{developReview(frame,n,style,mag,setting)}catch{}
      frame.width=1;frame.height=1
      downloads={plain,mounted}
      buttons.forEach(btn=>btn.disabled=false)
    }catch{
      if(serial!==ticket)return
      status.textContent='此窗口无法导出图片，请用离线单页或本地预览打开。'
      status.hidden=false
    }
  }
  for(const btn of buttons){
    btn.onclick=()=>{
      const id=btn.dataset.save
      if(!downloads[id])return
      download(downloads[id],name+(id==='mounted'?'-print':'')+'.png')
      beep('hover')
    }
  }
  addEventListener('fieldstate',()=>{
    const open=popup()===dialog
    if(active===open)return
    active=open
    if(open)print()
    else{
      ++serial;downloads={}
      mount.close();paper.width=paper.height=1
    }
  })
}
