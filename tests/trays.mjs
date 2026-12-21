import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'

const modules=[
  ['home','building','.launch,.terrain-toggle,.stop-names button,.site-ruler'],
  ['projects','instrument','.model-label,#model-title,.model-select,#model-description,[data-model=parts],#model-dots button'],
  ['ideas','press-controls','.idea-kicker,#idea-name,.compact-note,#poster-open,.study-items button'],
  ['gallery','camera-palette','.shot-index,.shutter,.filmstrip button']
]
await checkBrowser(async({page,get,size,at,key,wait,surface})=>{
  const issues=[]
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const [name,id,other] of modules){
    await size(1440,900)
    await at(name)
    if(name==='projects')await page.waitForFunction(()=>['worker','main','still'].includes(document.querySelector('#model-view').dataset.renderer))
    if(name==='gallery')await get('.shutter:enabled').waitFor()
    if(name==='ideas')await get('.ink-play').evaluate(n=>n.hidden=false)
    const owner=get('[data-tray="'+id+'"]')
    const direct=id==='instrument'&&await get('#model-view.fallback').count()>0
    if(direct){
      assert.equal(await owner.isVisible(),false)
      const button=get('#instrument .cube-key')
      await button.focus();await key('Enter');await get('#projections[open]').waitFor()
      await key('Escape');await get('#projections').waitFor({state:'hidden'})
      assert.equal(await button.evaluate(n=>n===document.activeElement),true)
    }else{
      await owner.focus()
      await key('Enter')
      assert.equal(await owner.getAttribute('aria-expanded'),'true')
    }
    await get('#'+id).waitFor()
    assert.equal(await get('#'+id).evaluate(n=>n.contains(document.activeElement)),true)
    for(const [width,height] of sizes){
      await size(width,height)
      const rows=await page.evaluate(async({id,other})=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const errors=[],panel=document.getElementById(id),b=panel.getBoundingClientRect()
        if(panel.hidden||!b.width||!b.height)return ['展开后被关闭']
        if(b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1)errors.push('工具越界')
        if(panel.scrollWidth>panel.clientWidth+1||panel.scrollHeight>panel.clientHeight+1)errors.push('工具滚动')
        const name=n=>n.id||n.getAttribute('aria-label')||n.className||n.textContent.trim()
        const visible=el=>el.offsetWidth&&getComputedStyle(el).visibility!=='hidden'
        const overlap=(left,right)=>Math.min(left.right,right.right)-Math.max(left.left,right.left)>2&&Math.min(left.bottom,right.bottom)-Math.max(left.top,right.top)>2
        const keys=[]
        for(const el of panel.querySelectorAll('button,input')){
          if(!visible(el))continue
          const q=el.getBoundingClientRect(),hit=document.elementFromPoint(q.x+q.width*.5,q.y+q.height*.5)
          if(!el.disabled&&!el.contains(hit))errors.push(name(el)+' 无法点击')
          if(el.scrollWidth-el.clientWidth>3||el.scrollHeight-el.clientHeight>3)errors.push(name(el)+' 文字越界')
          for(const [label,rect] of keys)if(overlap(q,rect))errors.push(name(el)+' 与 '+label+' 重叠')
          keys.push([name(el),q])
        }
        for(const el of document.querySelectorAll(other+',.section-head,.utilities button,.rail-items a,.nav-trigger,[data-tray="'+id+'"]')){
          if(visible(el)&&!panel.contains(el)&&overlap(b,el.getBoundingClientRect()))errors.push('遮挡 '+name(el))
        }
        return errors
      },{id,other})
      if(rows.length)issues.push([name,width+'x'+height,...rows])
    }
    if(!direct){
      await key('Escape')
      assert.equal(await owner.getAttribute('aria-expanded'),'false')
      assert.equal(await owner.evaluate(el=>document.activeElement===el),true)
    }else assert.equal(await get('#instrument .cube-key').isVisible(),true)
    console.log(id,sizes.length)
  }
  console.log(JSON.stringify(issues))
  assert.equal(issues.length,0)
})
