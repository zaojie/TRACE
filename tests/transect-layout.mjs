import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'
import {sizes} from './sizes.mjs'

await checkBrowser(async({page,at,key,size,get,path})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('home')
  await key('v')
  await get('#transect[open]').waitFor()
  const warnings=[]
  const check=async targets=>{
    for(const pair of sizes){
      await size(...pair)
      const issues=await page.evaluate(async selectors=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
        const notes=[],boxes=[]
        for(const el of document.querySelectorAll(selectors)){
          const label=el.id||el.className||el.textContent.trim()
          const b=el.getBoundingClientRect()
          if(!b.width||!b.height){
            if(el.matches('#transect button,input,.original-ridge'))notes.push([label,'隐藏'])
            continue
          }
          if(b.x< -1||b.y< -1||b.bottom>innerHeight+1||b.right>innerWidth+1)notes.push([label,'越界'])
          if(el.matches('button,input,.section-touch')){
            const target=document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)
            if(!el.contains(target))notes.push([label,'遮挡',target?.className])
          }
          if(el.matches('.section-row')){
            const text=el.querySelector('span')
            if(text.offsetHeight>parseFloat(getComputedStyle(text).lineHeight)*1.2)notes.push([label,'分母换行'])
            if(text.getBoundingClientRect().right>b.right+1)notes.push([label,'分母超出',Math.round(text.getBoundingClientRect().right-b.right)])
          }
          if(el.matches('button')&&el.scrollWidth-el.offsetWidth>4)notes.push([label,'文字截断'])
          for(const [name,d] of boxes){
            const w=Math.min(d.right,b.right)-Math.max(d.left,b.left)
            const h=Math.min(d.bottom,b.bottom)-Math.max(d.top,b.top)
            if(w>2&&h>2)notes.push([label,name,Math.ceil(w),Math.ceil(h)])
          }
          boxes.push([label,b])
        }
        return notes
      },targets)
      if(issues.length)warnings.push({pair,issues})
    }
  }
  const pad='#transect button,#transect-h,.blade-head,.section-row,.section-profile,#section-line,.section-help'
  await check(pad)
  await get('#imprint').click()
  await path('ideas')
  await check('#idea-name,.original-ridge,#idea-en,.ink-param,.ink-tools,.compact-note,#ideas .section-head,.study-items')
  console.log(sizes.length*2,'组版面',warnings.length,'异常')
  if(warnings.length)console.log(JSON.stringify(warnings.slice(0,19)))
  assert.equal(warnings.length,0)
})
