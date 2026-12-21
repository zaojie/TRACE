import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'
await checkBrowser(async({page,at,size,get,key})=>{
  const issues=[]
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('home')
  await get('.nav>.mark').click()
  for(const edition of ['01','02','03']){
    await get('#profile[data-edition="'+edition+'"]').waitFor()
    for(const [w,h] of sizes){
      await size(w,h)
      const result=await page.evaluate(async()=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
        const problems=[],visible=[]
        for(const el of document.querySelectorAll('#profile-h,#profile .close,.id-badge,.pass-controls button,.profile-links a,.pass-serial,.pass-grip,.pass-micro')){
          const b=el.getBoundingClientRect()
          if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue
          const name=el.getAttribute('aria-label')||el.id||el.className||el.textContent
          if(b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1)problems.push([name,'越界'])
          if(el.matches('a,button')&&!el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))problems.push([name,'被遮挡'])
          for(const [old,o] of visible){
            const dx=Math.min(b.right,o.right)-Math.max(b.left,o.left),dy=Math.min(b.bottom,o.bottom)-Math.max(b.top,o.top)
            if(dx>2&&dy>2)problems.push([name,old,Math.round(dx),Math.round(dy)])
          }
          visible.push([name,b])
        }
        for(const el of document.querySelectorAll('.pass-local,.pass-caption,.pass-line,.pass-code,.pass-label,.pass-series')){
          if(el.scrollWidth>el.clientWidth+1)problems.push([el.className,'内容溢出'])
        }
        const card=document.querySelector('.pass-sheet')
        if(document.querySelector('.pass-line').offsetHeight>card.offsetHeight*.104)problems.push(['寄语折行'])
        const cords=document.querySelector('.woven'),ctx=cords.getContext('2d')
        const r=cords.width/innerWidth
        const t=document.querySelector('#profile-h').getBoundingClientRect()
        const area=ctx.getImageData(t.x*r,t.y*r,t.width*r,t.height*r).data
        let overlaps=0
        for(let i=3;i<area.length;i+=4)if(area[i]>185)overlaps++
        if(overlaps>3)problems.push(['织带侵入标题范围',overlaps])
        return problems
      })
      if(result.length)issues.push([edition,w+'×'+h,result])
    }
    console.log(edition,sizes.length)
    await key('v');await key('ArrowRight')
  }
  console.log(JSON.stringify(issues))
  assert.equal(issues.length,0)
})
