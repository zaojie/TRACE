import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {sizes} from './sizes.mjs'
import {start} from '../tools/serve.mjs'
import {camera} from '../src/relief-render.js'
import {chartFrame,chartPose,positionSigns} from '../src/region-view.js'

// 用实际排字尺寸和控件位置验算各个视角的投影，避免仅检验回正时的布局。
async function measure(){
  const {server,url}=await start()
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--disable-webgl']})
  const dimensions=[],errors=[]
  try{
    const page=await browser.newPage({reducedMotion:'reduce'})
    await page.addInitScript(()=>{window.Worker=undefined})
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(url+'#home')
    await page.evaluate(()=>document.fonts.ready)
    await page.keyboard.press('g')
    await page.waitForSelector('.map-signs button')
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const data=await page.evaluate(async()=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
        const $=s=>document.querySelector(s)
        const obstacle=s=>{
          const {x,y,width:ww,height:hh}=$(s).getBoundingClientRect()
          return {x:x+ww/2,y:y+hh/2,ww,hh,id:s}
        }
        const bottom=s=>$(s).offsetTop+$(s).offsetHeight
        const dims=[...document.querySelectorAll('.map-signs button')].map(el=>({ww:el.offsetWidth,hh:el.offsetHeight}))
        return {head:bottom('.utilities'),title:bottom('.chart-head'),foot:$('.studio-tools').offsetTop,dims,
          obstacles:['.chart-head h2','.chart-actions'].map(obstacle)}
      })
      dimensions.push({...data,w:width,h:height})
    }
    assert.deepEqual(errors,[])
    return dimensions
  }finally{await browser.close();server.close()}
}
const all=await measure()
let samples=0
const issues={},why={}
function note(tag,w,h,deg,slope,...details){
  issues[tag]=(issues[tag]||0)+1
  if(!why[tag])why[tag]=[w,h,deg,slope,...details]
}
function crosses(a,b){
  const u={x:a.tipX,y:a.tipY},v={x:b.tipX,y:b.tipY}
  const side=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x)
  return side(a,u,b)*side(a,u,v)<0&&side(b,v,a)*side(b,v,u)<0
}
function hits(a,b){
  let lo=0,hi=1
  for(const key of ['x','y']){
    const d=(key==='x'?a.tipX:a.tipY)-a[key],delta=b[key]-a[key]
    const half=(key==='x'?b.ww:b.hh)/2+1
    if(Math.abs(d)<1e-8){if(Math.abs(delta)>half)return false;continue}
    const left=(delta-half)/d,right=(delta+half)/d
    lo=Math.max(lo,Math.min(left,right));hi=Math.min(hi,Math.max(left,right))
  }
  return hi>lo
}
function overlap(a,b,gap=0){
  return Math.abs(a.x-b.x)<(a.ww+b.ww)/2+gap&&Math.abs(a.y-b.y)<(a.hh+b.hh)/2+gap
}
for(const {w,h,head,title,foot,dims,obstacles} of all){
  const frame=chartFrame(w,h,head,title,foot,false,obstacles)
  // 六个常用俯角与两端的弹性过冲余量。
  for(const slope of [.172,.21,.39,.63,.856,1.12,1.405,1.443]){
    for(let deg=0;deg<360;deg++){
      const view=chartPose(w,h,frame,1,deg*Math.PI/180,slope)
      const {project}=camera(view)
      const signs=positionSigns(project,w,h,frame,view.sx*w,dims)
      ++samples
      for(const [i,a] of signs.entries()){
        if(![a.x,a.y,a.tipX,a.tipY].every(Number.isFinite))throw Error('投影坐标无效')
        const issue=(tag,...d)=>note(tag,w,h,deg,slope,a.i,...d)
        if(a.x-a.ww/2<0||a.x+a.ww/2>w||a.y-a.hh/2<head-1||a.y+a.hh/2>foot+1)issue('越界')
        if(a.tipX<0||a.tipX>w||a.tipY<head||a.tipY>foot)issue('引线端点越界',a.tipX,a.tipY)
        for(const tool of obstacles){
          if(overlap(a,tool,1))issue('挡住'+tool.id)
          if(hits(a,tool))issue('引线压住'+tool.id)
        }
        for(const [j,b] of signs.entries()){
          if(i<j&&overlap(a,b,2))issue('站牌互压',b.i)
          if(i<j&&crosses(a,b))issue('引线相交',b.i)
          if(i!==j&&hits(a,b))issue('引线穿过其他站牌',b.i)
          if(overlap(a,{x:b.tipX,y:b.tipY,ww:8,hh:8},1))issue('盖住地标',b.i)
        }
      }
    }
  }
}
console.log('视口',all.length,'视角组合',samples,'问题',JSON.stringify(issues),JSON.stringify(why))
assert.deepEqual(issues,{})
