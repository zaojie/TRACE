import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'
await checkBrowser(async({page,at,size,get,key})=>{
  const issues=[]
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('gallery')
  assert.equal(await get('#gallery').getAttribute('data-stock'),'raw')
  await key('c')
  await get('.compare-grip').focus()
  await page.waitForFunction(()=>document.querySelector('.shutter:enabled'))
  for(const mode of ['center','Home','End','wide','narrow']){
    if(mode==='wide'||mode==='narrow'){
      if(mode==='narrow')await key('Escape')
      await size(...mode==='wide'?[1440,900]:[390,844])
      await get('.shutter').click()
      await get('[data-save="plain"]:enabled').waitFor()
    }else if(mode!=='center')await key(mode)
    for(const [w,h] of sizes){
      await size(w,h)
      const result=await page.evaluate(async()=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
        const open=document.querySelector('#capture').open
        const selector=open?'#capture .close,#capture-h,#contact-print,.print-meta,[data-save]':
          '.gallery-hud button,.gallery-hud input,.compare-grip,#gallery-h,.shot-index,.utilities button,.local-time,.nav .nav-trigger'
        const problems=[],visible=[]
        for(const el of document.querySelectorAll(selector)){
          const b=el.getBoundingClientRect()
          if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue
          const name=el.getAttribute('aria-label')||el.id||el.textContent.trim()||el.className
          if(b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1)problems.push([name,'越界'])
          if(el.matches('button,input,.compare-grip')&&!el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))problems.push([name,'被遮挡'])
          for(const [old,o] of visible){
            const dx=Math.min(b.right,o.right)-Math.max(b.left,o.left),dy=Math.min(b.bottom,o.bottom)-Math.max(b.top,o.top)
            if(dx>2&&dy>2)problems.push([name,old,Math.round(dx),Math.round(dy)])
          }
          visible.push([name,b])
        }
        if(!open){
          const r=document.querySelector('#gallery').getBoundingClientRect()
          const frame=document.querySelector('#viewfinder').getBoundingClientRect()
          const plate=document.querySelector('.plate').getBoundingClientRect()
          const shade=matchMedia('(max-aspect-ratio:7/10) and (max-width:760px)').matches
          const curtain=document.querySelector('.light-track').getBoundingClientRect()
          if(frame.left>1||frame.right<r.width-1||frame.height<r.height*.59||
            (!shade&&(frame.top>1||frame.bottom<r.height-1))||
            Math.abs(frame.top-curtain.top)>1||Math.abs(frame.bottom-curtain.bottom)>1)problems.push(['遮幅不齐'])
          if(plate.left>frame.left+1||plate.right<frame.right-1||plate.top>frame.top+1||plate.bottom<frame.bottom-1)problems.push(['空白边缘'])
          const seam=document.querySelector('.light-track')
          const mask=parseFloat(document.querySelector('.film').style.getPropertyValue('--mask'))/100
          const delta=plate.left+mask*plate.width-parseFloat(seam.style.getPropertyValue('--cut'))
          if(Math.abs(delta)>1.3)problems.push(['分界线错位',delta])
        }
        return problems
      })
      if(result.length)issues.push([mode,w+'×'+h,result])
    }
    console.log(mode,sizes.length)
  }
  console.log(JSON.stringify(issues))
  assert.equal(issues.length,0)
})
