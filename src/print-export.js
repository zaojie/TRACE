// 本地以 4 倍尺寸冲印。先光栅化路径，再按页面中排出的字宽绘字，
// 这样无需额外读取字体文件，离线版也不必将字库塞进导出的图片。
function takeLetter(el){
  const css=getComputedStyle(el)
  const size=parseFloat(el.getAttribute('font-size'))
  const string=el.textContent.replace(/\s+/g,' ')
  const requested=Number(el.getAttribute('textLength'))
  const width=requested||el.getComputedTextLength()
  const positions=requested?Array.from(string,(_,i)=>el.getStartPositionOfChar(i).x):null
  return {
    x:el.getStartPositionOfChar(0).x,y:Number(el.getAttribute('y')),
    fill:css.fill==='currentcolor'?css.color:css.fill,
    positions,
    font:css.fontWeight+' '+size+'px '+css.fontFamily,
    spacing:css.letterSpacing!=='normal'?css.letterSpacing:'0px',
    text:string,width
  }
}

async function imageSource(svg,plane){
  const copy=svg.cloneNode(true)
  copy.setAttribute('width',2000)
  copy.setAttribute('height',2800)
  if(plane)for(const part of copy.querySelectorAll('[data-pass-ink]')){
    if((part.dataset.passInk==='0')!==(plane==='paper'))part.remove()
  }
  copy.querySelectorAll('text').forEach(el=>el.remove())
  const data=new XMLSerializer().serializeToString(copy)
  const url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml;charset=utf-8'}))
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    return image
  }finally{URL.revokeObjectURL(url)}
}

export async function rasterize(svg){
  const letters=Array.from(svg.querySelectorAll('text:not([data-underprint])'),takeLetter)
  const back=Array.from(svg.querySelectorAll('text[data-underprint]'),takeLetter)
  const [image,art]=await Promise.all(back.length?[imageSource(svg,'paper'),imageSource(svg,'marks')]:[imageSource(svg)])
  const canvas=document.createElement('canvas')
  canvas.width=2000;canvas.height=2800
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw Error('没有可用的绘图环境')
  function stamp(picture,words){
    ctx.setTransform(1,0,0,1,0,0)
    ctx.drawImage(picture,0,0,canvas.width,canvas.height)
    ctx.scale(4,4)
    for(const word of words)imprint(word)
  }
  function imprint({x,y,width,spacing,font,fill,positions,text}){
    ctx.save()
    ctx.font=font
    ctx.fillStyle=fill
    ctx.letterSpacing=spacing
    if(positions&&positions.length>1){
      // 不同引擎将末端负字距计入 textLength 的方式不同。保留原图各字母的落点。
      const advance=ctx.measureText(text.slice(0,-1)).width
      const ratio=(positions.at(-1)-positions[0])/advance
      ctx.scale(ratio,1)
      ctx.letterSpacing='0px'
      for(const [i,char] of Array.from(text).entries())ctx.fillText(char,positions[i]/ratio,y)
    }else{
      ctx.translate(x,y)
      const measured=ctx.measureText(text).width
      if(width>0&&measured>0)ctx.scale(width/measured,1)
      ctx.fillText(text,0,0)
    }
    ctx.restore()
  }
  // 同时在第一张底纸与最上方的字版排字。中间一张保留透明度，遮住底字的局部。
  stamp(image,art?back:letters)
  if(art)stamp(art,letters)
  const file=await new Promise(ok=>canvas.toBlob(ok,'image/png'))
  canvas.width=canvas.height=0
  if(!file)throw Error('图片生成失败')
  return file
}

export function download(file,name){
  const link=document.createElement('a')
  const url=URL.createObjectURL(file)
  link.href=url
  link.download=name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),45000)
}
