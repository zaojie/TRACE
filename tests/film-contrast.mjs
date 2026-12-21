import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const sizes=[[320,568],[360,640],[390,844],[568,320],[768,1024],[994,909],[1280,720],[1440,900],[1920,1080]]
const modes=['raw','depth','press','compare']
const linear=Array.from({length:256},(_,v)=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4)
const luma=(r,g,b)=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b]

await checkBrowser(async({page,get,at,size,settle})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('gallery')
  await get('#gallery.current').waitFor()
  const samples=[]
  // 只隐去字形和投影。取景器、底片、遮光层及全部伪元素仍按真实顺序合成。
  await page.addStyleTag({content:
    '#gallery-h,#photo-name,.shot-index small,.shot-index small *{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})
  for(const [width,height] of sizes){
    await size(width,height)
    for(let scene=0;scene<3;scene++){
      await get('.filmstrip button').nth(scene).click()
      await page.mouse.move(width*.75,height*.56)
      for(const mode of scene===2?[...modes,'white']:modes){
        // 白场比任何一张局部裁切都更亮，额外检验任意平移和放大时的文字。
        const white=mode==='white'&&await page.addStyleTag({content:'#viewfinder{background:white!important}#viewfinder>*{visibility:hidden!important}'})
        const active=white?'raw':mode
        await get('[data-film='+active+']').evaluate(node=>node.click())
        await get('#gallery[data-stock='+active+'] .shutter:enabled').waitFor()
        await settle('.gallery-hud',true)
        const lines=await page.evaluate(()=>{
          const lines=[]
          for(const id of ['gallery-h','photo-name','stock-name','photo-num']){
            const el=document.getElementById(id),style=getComputedStyle(el)
            const range=document.createRange()
            range.selectNodeContents(el.lastChild)
            const {left,top,right,bottom,width}=range.getBoundingClientRect()
            if(width===0)throw Error(id+' 的可见文字缺失')
            const rgb=style.color.match(/\d+/g).map(Number)
            const large=parseFloat(style.fontSize)>=(Number(style.fontWeight)>=700?18.67:24)
            lines.push({id,rgb,threshold:large?3:4.5,x:Math.floor(left),y:Math.floor(top),r:Math.ceil(right),b:Math.ceil(bottom)})
          }
          return lines
        })
        const clip={x:0,y:0,width:Math.max(...lines.map(l=>l.r)),height}
        const buffer=await sharp(await page.screenshot({clip})).removeAlpha().raw().toBuffer()
        if(white)await white.evaluate(node=>node.remove())
        for(const {id,rgb,threshold,x,y,r,b} of lines){
          assert(x>=0&&y>=0&&r<=width&&b<=height,id+' 越界')
          const fg=luma(...rgb)
          let min=Infinity
          for(let i=y;i<b;i++)for(let j=x;j<r;j++){
            const p=(i*clip.width+j)*3,bg=luma(buffer[p],buffer[p+1],buffer[p+2])
            min=Math.min(min,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))
          }
          samples.push({width,height,scene:scene+1,mode,id,min,threshold})
        }
      }
    }
  }
  for(const id of new Set(samples.map(s=>s.id))){
    const entries=samples.filter(s=>s.id===id).sort((a,b)=>a.min-b.min)
    console.log(id,entries.length,'最低对比度',JSON.stringify(entries[0]))
  }
  const failures=samples.filter(s=>s.min<s.threshold||!Number.isFinite(s.min))
  console.log(samples.length,'组影像页文字',failures.length,'项低于阈值')
  assert.deepEqual(failures.slice(0,15),[])
})
