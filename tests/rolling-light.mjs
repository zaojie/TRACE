import {build} from 'esbuild'
import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

// 同一条车道、同一帧几何，分别连续播放和逐帧从该时刻重新曝光。
// 参考帧用公开 setState 跳到目标时刻，强制刷新整幅阴影，无需改写着色器。
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
import {createDiorama} from './src/architecture/diorama.js'
import {settings} from './src/architecture/camera.js'
import {snow,harbor} from './src/architecture/landmarks.js'
import {snowTrip} from './src/architecture/station.js'
import {journey} from './src/architecture/coast.js'
import {pair} from './src/architecture/rolling.js'

const shuttle=pair(.625,x=>[x,0,0])
window.depart=[0,0,.001,.002,.002,0].map(t=>shuttle.move(t))
const width=450,height=132,canvas=document.createElement('canvas')
let next=null
window.requestAnimationFrame=fn=>{next=fn;return 1}
window.cancelAnimationFrame=()=>{next=null}
const api=createDiorama(canvas,()=>{})
const proof=document.createElement('canvas')
proof.width=width;proof.height=height
const ctx=proof.getContext('2d',{willReadFrequently:true})
function sample(ms){
  if(!next)throw Error('缺少运动帧')
  const draw=next;next=null
  draw(ms)
  ctx.clearRect(0,0,width,height)
  ctx.drawImage(canvas,0,0)
  return ctx.getImageData(0,0,width,height).data
}
window.compareLight=id=>{
  const base=settings[id],start=id?29.82:21.72,count=19
  const scale=id?harbor.size:snow.trainScale
  const mid=start+.3,x=id?journey(mid,false):snowTrip(mid,false).center,z=id?0:snow.line
  const level=id?harbor.deck:snow.rail
  const extent=scale*3.46,yaw=.014*Math.sin(mid*.204),up=.068
  const layout={height:extent,depth:0,focus:level+.55*scale,
    x:.5-(Math.cos(yaw)*x-Math.sin(yaw)*z)*height/(width*extent),
    y:.5-Math.sin(up)*(Math.sin(yaw)*x+Math.cos(yaw)*z)/extent}
  api.activate(false)
  api.resize(width,height,1,layout);api.show(id,1,true)
  const reset=t=>{
    api.activate(false)
    api.setState({reduced:true,exposure:t})
    api.rotate(-base.yaw,up-base.up)
    api.setState({reduced:false});api.activate(true)
  }
  reset(start)
  const frames=[]
  let elapsed=start,mae=0,peak=0,visible=Infinity,change=0
  for(let i=0;i<count;i++){
    const ms=1000+1000*i/30
    const rgb=sample(ms)
    if(i)elapsed+=(ms-frames[i-1].ms)*.001
    frames.push({rgb,ms,elapsed})
  }
  for(const [i,{rgb,ms,elapsed}] of frames.entries()){
    reset(elapsed)
    const ref=sample(ms)
    let sum=0,signs=0
    for(let y=height*.25|0;y<height*.75;y++)for(let x=1;x<width;x++){
      const k=4*(y*width+x)
      if(rgb[k]>135&&rgb[k+1]>100&&rgb[k+2]<rgb[k+1]*.56&&rgb[k+3]>120)signs++
      for(let c=0;c<3;c++){
        const diff=Math.abs(ref[k+c]-rgb[k+c])
        peak=Math.max(peak,diff)
        sum+=diff
        if(i)change+=Math.abs(frames[i-1].rgb[k+c]-rgb[k+c])
      }
    }
    visible=Math.min(visible,signs)
    mae=Math.max(mae,sum/(width*height*1.5))
  }
  api.activate(false)
  return {id,count,mae,peak,visible,change:Math.round(change/((count-1)*width*height*1.5)*100)/100}
}
`},bundle:true,format:'iife',write:false})
await checkBrowser(async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addScriptTag({content:outputFiles[0].text})
  assert.deepEqual(errors,[])
  assert.deepEqual(await page.evaluate(()=>window.depart),[true,false,true,true,false,true])
  for(const site of [0,1]){
    const s=await page.evaluate(i=>window.compareLight(i),site)
    console.log('连续播放和独立曝光',s)
    assert(s.visible>55&&s.change>.1,'需要看得见行驶中的列车')
    assert(s.mae<.018,'移动时使用了不同步的阴影')
  }
})
