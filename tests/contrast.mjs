import {chromium} from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {start} from '../tools/serve.mjs'

// 从合成后的总图上抽取编号背景，包含剖面、标尺与纸张，按字形包围框内的最小对比度计。
const sizes=[
  [768,1024],[820,1180],[900,768],[944,690],[960,720],[980,528],[994,909],
  [1024,520],[1024,600],[1024,768],[1080,1080],[1180,820],[1280,720],
  [1280,800],[1366,768],[1440,900],[1600,900],[1680,1050],[1920,1080],
  [2560,1440],[3440,1440],[3840,2160]
]
function luminance(rgb){
  return rgb.reduce((sum,byte,i)=>{
    const c=byte/255
    const linear=c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4
    return sum+[0.2126,0.7152,0.0722][i]*linear
  },0)
}
const {server,url}=await start()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
  const page=await browser.newPage({reducedMotion:'reduce',deviceScaleFactor:1})
  await page.goto(url+'#home')
  await page.evaluate(()=>document.fonts.ready)
  const samples=[]
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    for(const scene of ['01','02','03']){
      const {clip,rgb}=await page.locator('.stop-names [aria-pressed=true] span').evaluate(async(n,scene)=>{
        await document.querySelector('.site-still').decode()
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const {x,y,right,bottom,width}=n.getBoundingClientRect()
        if(n.textContent!==scene||!width)throw Error('场景编号无法取样 '+scene)
        const rgb=getComputedStyle(n).color.match(/\d+/g).slice(0,3).map(Number)
        n.style.setProperty('color','transparent','important')
        return {clip:{x:Math.floor(x),y:Math.floor(y),width:Math.ceil(right)-Math.floor(x),height:Math.ceil(bottom)-Math.floor(y)},rgb}
      },scene)
      const data=await sharp(await page.screenshot({clip})).removeAlpha().raw().toBuffer()
      const fg=luminance(rgb)
      let min=Infinity
      for(let i=0;i<data.length;i+=3){
        const bg=luminance(data.subarray(i,i+3))
        min=Math.min(min,(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05))
      }
      samples.push({width,height,scene,min})
      await page.locator('.stop-names [aria-pressed=true] span').evaluate(n=>n.style.removeProperty('color'))
      await page.keyboard.press('ArrowRight')
    }
  }
  const lowest=samples.sort((a,b)=>a.min-b.min)[0]
  console.log(samples.length+' samples, minimum',lowest)
  assert.deepEqual(samples.filter(s=>s.min<4.5||!Number.isFinite(s.min)),[])
}finally{await browser.close();server.close()}
