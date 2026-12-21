import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'
await checkBrowser(async({page,at,get,key,size})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('gallery')
  await get('.plate.depth-ready').waitFor()
  await get('.shutter:enabled').click()
  await get('[data-save="plain"]:enabled').waitFor()
  await key('Escape')
  await page.evaluate(()=>location.hash='projects')
  await get('.screen-turn').waitFor()
  await get('[data-tray=instrument]').click()
  await get('.cube-key').waitFor()
  await key('Escape')
  await get('#model-view[data-renderer] canvas').waitFor()
  const issues=[]
  const inspect=async tag=>{
    for(const [width,height] of sizes){
      await size(width,height)
      const list=await page.evaluate(async()=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        const nodes=document.querySelectorAll([
          '.nav-trigger','.utilities button','.rail-items a','.section-head#projects-h','.model-buttons button','#model-title',
          '#model-description','.model-select','.model-label','.cube-key','[data-model="auto"]','#model-dots button','.assembly-index button','.drag-note','.model-travel'
        ].join(','))
        const rects=[],errors=[]
        for(const node of nodes){
          const rect=node.getBoundingClientRect()
          if(!rect.width||!rect.height||getComputedStyle(node).visibility==='hidden')continue
          const name=node.getAttribute('aria-label')||node.id||node.className||node.textContent
          if(rect.left< -1||rect.top< -1||rect.bottom>innerHeight+1||rect.right>innerWidth+1)errors.push([name,'越界'])
          if(node.matches('a,button')){
            const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)
            if(!node.contains(hit))errors.push([name,'被挡住',hit?.outerHTML.slice(0,60)])
          }
          for(const [box,id] of rects){
            const x=Math.min(rect.right,box.right)-Math.max(rect.left,box.left)
            const y=Math.min(rect.bottom,box.bottom)-Math.max(rect.top,box.top)
            if(x>2&&y>2)errors.push([name,id,'重叠',Math.round(x),Math.round(y)])
          }
          rects.push([rect,name])
        }
        if(document.querySelectorAll('#model-dots button').length!==5)errors.push(['展品缺失'])
        const scale=document.querySelector('.model-travel')
        if(!scale.hidden){
          if(scale.scrollWidth>scale.clientWidth+1)errors.push(['滑尺越界',scale.scrollWidth-scale.clientWidth])
          for(const el of scale.querySelectorAll('input,button,a')){
            const r=el.getBoundingClientRect()
            if((el.hidden||el.disabled)&&!el.matches('input'))continue
            if(r.width<(el.matches('input')?50:25)||r.height<24)errors.push(['手势面积',el.className||el.id,r.width,r.height])
            for(const u of el.matches('input')?[.05,.5,.95]:[.5]){
              if(!el.contains(document.elementFromPoint(r.x+u*r.width,r.y+r.height/2)))errors.push(['滑尺被挡',el.className||el.id,u])
            }
          }
        }
        const bar=document.querySelector('.model-select'),ch=document.querySelector('#model-cn')
        if(ch.scrollWidth>ch.clientWidth+2||bar.scrollWidth>bar.clientWidth+1)errors.push(['翻页栏超出可用宽度',bar.scrollWidth-bar.clientWidth])
        const review=document.querySelector('.screen-turn')
        if(review){
          const b=review.getBoundingClientRect()
          if(b.width<28||b.height<30||!review.contains(document.elementFromPoint(b.left+b.width*.5,b.top+b.height*.5)))errors.push(['最近取景点不到'])
          if(review.scrollWidth>review.clientWidth+1)errors.push(['最近取景超出',review.scrollWidth-review.clientWidth])
        }
        return errors
      })
      if(list.length)issues.push([tag,width+'×'+height,...list])
    }
    console.log(tag,sizes.length)
  }
  for(const [i,name] of ['frame','tape','node','rover','orbit'].entries()){
    if(i)await get('#model-dots button').nth(i).click()
    if(i>2)await get('#travel').fill('76')
    await inspect(name+'-closed')
    await key('c')
    await get('.assembly-index button').first().waitFor()
    await inspect(name+'-exploded')
    for(const j of [0,1,2]){
      await key(String(j+1))
      const slider=get('#travel')
      assert.equal(await slider.getAttribute('data-axis'),'travel')
      await slider.fill(String([0,43,100][j]))
      await inspect(name+'-'+j)
    }
    await key('c')
  }
  console.log(JSON.stringify(issues))
  assert.equal(issues.length,0)
})
