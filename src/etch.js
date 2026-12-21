import {ridge,slope} from './skyline.js'
import {printMap} from './altitude.js'

// 底片和图稿必须同幅、同视点。每处地景的四张版只在首次拉开遮片时制备。
const W=1672,H=941
export const dyes=['#ffdf00','#50d2ea','#ff6435']
const paper='#f7f6f0',ink='#191d22'
function surface(){
  return typeof document==='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas')
}
function sheet(){
  const el=surface()
  el.width=W;el.height=H
  return el.getContext('2d',{willReadFrequently:true})
}

function intensity(image){
  if(!(image?.naturalWidth||image?.width))return
  const origin=sheet()
  origin.drawImage(image,0,0,W,H)
  let pixels
  try{pixels=origin.getImageData(0,0,W,H).data}catch{return}
  const values=new Uint8Array(W*H)
  for(let k=0,j=0;k<values.length;k++,j+=4){
    values[k]=(54*pixels[j]+183*pixels[j+1]+19*pixels[j+2])>>8
  }
  return values
}

function underlay(n,field){
  const ctx=sheet()
  const [x,y,r]=[[1031,379,238],[1322,261,373],[1153,331,284]][n]
  ctx.fillStyle=paper;ctx.fillRect(0,0,W,H)
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.globalAlpha=.35;ctx.lineWidth=.82
  for(let b=18;b<H;b+=36)for(let a=8;a<W;a+=36){
    ctx.fillRect(a-.9,b-.9,1.8,1.8)
    if(!((a-8)%144)&&!((b-18)%144)){
      ctx.fillRect(a-6,b-.48,12,1);ctx.fillRect(a-.48,b-6,1,12)
    }
  }
  const lines=surface()
  printMap(lines,n,{size:1800,levels:36,color:ink,accent:false,width:1.38,dots:false})
  ctx.save()
  ctx.translate(816,473)
  ctx.rotate(-.235-n*.45)
  ctx.globalAlpha=.38
  ctx.drawImage(lines,-1028,-1028,2056,2056)
  ctx.restore()
  ctx.save()
  ctx.globalAlpha=1
  ctx.translate(x,y)
  ctx.fillStyle=dyes[n]
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
  ctx.beginPath();ctx.arc(0,0,r+15,0,Math.PI*2);ctx.stroke()
  ctx.lineWidth=3
  ctx.setLineDash([3,7])
  ctx.beginPath();ctx.arc(0,0,r+25,0,Math.PI*1.66);ctx.stroke()
  ctx.setLineDash([])
  ctx.rotate(-.376)
  ctx.globalAlpha=.85
  for(let i=0;i<34;i++){
    const a=i*Math.PI/36+.6
    ctx.fillStyle=ink
    ctx.save();ctx.rotate(a);ctx.fillRect(-2,r+37,1.4,i%5===0?31:11);ctx.restore()
  }
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip()
  ctx.lineWidth=1
  ctx.globalAlpha=.73
  for(let b=.22*r;b<r;b+=7){
    ctx.fillStyle=paper;ctx.fillRect(-r,b,2*r,1.28)
  }
  ctx.restore()
  ctx.globalAlpha=1
  if(field){
    // 以远景亮度控制半调网点半径，保留山脊的方向和云层留白。
    ctx.fillStyle=ink
    for(let b=0;b<H;b+=4){
      ctx.beginPath()
      for(let a=b%8?0:2;a<W;a+=4){
        const value=field[b*W+a]
        const intensity=(213-value)/144
        if(intensity<.07)continue
        const radius=Math.min(2.37,.29+intensity*1.91)
        ctx.moveTo(a+radius,b);ctx.arc(a,b,radius,0,2*Math.PI)
      }
      ctx.fill()
    }
  }
  return ctx.canvas
}
function silhouette(n,layer,field,near=false){
  const ctx=sheet()
  const path=new Path2D(layer[n])
  // 两片有意错版的青、红线，比主轮廓先露出一截。线条粗细也错开。
  ctx.lineJoin='round';ctx.lineCap='round'
  for(const [x,y,w,c] of [[-7,-3,3.4,'#14b7bc'],[5,1,1.7,'#fb4d38']]){
    ctx.save();ctx.translate(x,y)
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke(path)
    ctx.restore()
  }
  ctx.save()
  ctx.clip(path,'nonzero')
  ctx.fillStyle=ink;ctx.fillRect(0,0,W,H)
  if(field){
    const img=ctx.createImageData(W,H),out=img.data
    // 以三档墨量与不同密度的斜线保留桥墩、支架和谷底微小的负形。
    for(let j=0,k=0,b=0;b<H;b++){
      for(let a=0;a<W;a++,k++,j+=4){
        const v=field[k],edge=Math.abs(v-field[k+1])+Math.abs(v-field[k+W])
        const fine=edge>40
        if(near?((a+b)%6===0&&v>88)||edge>62:v>178||fine||(v>104&&((a+2*b)%7<2))||(v>72&&((a+2*b)%11===2))){
          out[j]=247;out[j+1]=246;out[j+2]=236
          out[j+3]=near?91:fine?228:v>178?250:173
        }
      }
    }
    const mark=sheet()
    mark.putImageData(img,0,0)
    ctx.drawImage(mark.canvas,0,0)
  }
  ctx.restore()
  ctx.strokeStyle=near?paper:ink;ctx.lineWidth=near?2:1.4;ctx.stroke(path)
  return ctx.canvas
}
export function develop(n,distance,object){
  const field=intensity(object)
  return [underlay(n===3?1:n,intensity(distance)),silhouette(n,ridge,field),silhouette(n,slope,field,true)]
}
