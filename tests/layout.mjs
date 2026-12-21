import {chromium} from 'playwright-core'
import {start} from '../tools/serve.mjs'
import {strict as assert} from 'node:assert'

import {sizes} from './sizes.mjs'
const {server,url}=await start()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--disable-webgl']})
const failures=[]
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  await page.addInitScript(()=>{window.Worker=undefined})
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  for(const id of ['route','home','projects','ideas','gallery','terminal']){
    if(id==='terminal')await page.keyboard.press('t')
    else if(id==='home')await page.locator('.enter-site').click()
    else if(id!=='route')await page.locator('[data-link='+id+']').evaluate(n=>n.click())
    if(id==='projects')await page.waitForSelector('.fallback')
    if(id==='ideas')await page.keyboard.press('ArrowRight')
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const issues=await page.evaluate(async id=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        const result=[]
        const elements=[]
        const probe=sel=>{
          for(const el of document.querySelectorAll(sel)){
            const rect=el.getBoundingClientRect()
            if(!(rect.width&&rect.height)||getComputedStyle(el).visibility==='hidden')continue
            const title=el.id||el.getAttribute('aria-label')||el.className||el.innerText?.slice(0,6)
            const x=rect.left+rect.width/2,y=rect.top+rect.height/2
            if(el.matches('a,button,input,[role=slider]')){
              const hit=document.elementFromPoint(x,y)
              if(!el.contains(hit))result.push(title+' 中心被挡 '+(hit?.id||hit?.className))
            }
            if(rect.x<-1||rect.y<-1||rect.right>innerWidth+1||rect.bottom>innerHeight+1)result.push(title+' 越界')
            for(const [name,b] of elements){
              const dx=Math.round(Math.min(b.right,rect.right)-Math.max(b.left,rect.left)),dy=Math.round(Math.min(b.bottom,rect.bottom)-Math.max(b.top,rect.top))
              if(dx>2&&dy>2)result.push(title+' 与 '+name+' 相交 '+dx+'×'+dy)
            }
            elements.push([title,rect])
          }
        }
        if(id!=='terminal'){
          probe('.nav>.mark,.nav-trigger,.rail-items a,.rail-items button,.utilities button,.local-time,.screen.current .section-head')
          if(id==='route')probe('.route-intro,.route-pin,.route-stops button,.route-index button')
          if(id==='home')probe('.route-back,.home-info h1,.byline,.launch,.terrain-toggle,[data-tray=building],.scene-picker button,.site-ruler,.render-tools button,.site-tools>*:not([hidden]),.cross-section')
          if(id==='projects'){
            // 直接显示六面图的静态布局、同尺寸的三维按钮排布分别核对。
            const row=document.querySelector('.model-buttons'),proof=document.querySelector('#instrument')
            const chrome=elements.length
            probe('#model-title,.model-select,.model-label,#model-description,#instrument.prints-only .cube-key,.model-bottom')
            elements.length=chrome;proof.hidden=true;row.hidden=false
            probe('#model-title,.model-select,.model-label,#model-description,.model-buttons,.model-bottom')
            row.hidden=true;proof.hidden=false
          }
          if(id==='ideas')probe('.sheet[data-order="0"],.idea-kicker,#idea-name,.ink-param,.ink-tools button,.compact-note,.study-items button,.idea-bottom .round-set button,.idea-count')
          if(id==='gallery')probe('.shot-index,.filmstrip,[data-tray=camera-palette],.shutter,.zoom-control,.view-tools')
        }else probe('.terminal-bar b,#terminal .close,.orbit a,.orbit button,.terminal-sig,.keys,#dial-instruction')
        return result
      },id)
      if(issues.length)failures.push([id,width+'x'+height,...issues])
    }
    console.log(id+' '+sizes.length+' viewports')
  }
  console.log(JSON.stringify(failures,null,1))
  assert.equal(failures.length,0)
}finally{await browser.close();server.close()}
