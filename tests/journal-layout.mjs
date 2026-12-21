import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'

await checkBrowser(async({page,at,get,key,size})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('log')
  await get('.log-device canvas:visible,.log-device[data-renderer=still]').waitFor()
  const author=await get('.logbook.author').count()>0
  const issues=[]
  if(author){
    await get('.pick-notes:enabled').waitFor()
    await get('#note-text').fill('排版校样 · '+('YHMX'.repeat(100))+'\n第二行')
    await get('.note-save').click()
    await get('.edit-entry:enabled').waitFor()
  }
  for(const mode of author?['log','find','edit','delete','data','select','preview']:['log','find']){
    await size(1280,800)
    switch(mode){
      case 'find':await get('.find-note').click();break
      case 'edit':await get('.find-note').click();await get('.edit-entry').click();break
      case 'delete':await get('.end-edit').click();await get('.delete-entry').click();break
      case 'data':await key('Escape');await get('.manage-notes').click();break
      case 'select':await key('Escape');await get('.pick-notes').click();await get('.edition-list input').first().check();break
      case 'preview':await get('.edition-preview').click();break
    }
    for(const [w,h] of sizes){
      await size(w,h)
      const problems=await page.evaluate(async()=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        const open=document.querySelector('dialog[open]')
        const root=open||document.getElementById('log')
        const scroll=root.querySelector(open?'.sheet-body':'.log-scroll')
        const box=scroll.getBoundingClientRect()
        const fault=[],visible=[]
        if(scroll.scrollWidth>scroll.clientWidth+1)fault.push('横向溢出')
        if(box.height<54)fault.push('阅读区过低')
        if(open&&open.scrollWidth>open.clientWidth+1)fault.push('窗口溢出')
        const selectors=open?'footer button,header button,.note-row p,.sheet-key,.edition-tools button,h2':
          '.nav-trigger,.rail-items a,.utilities button,#log-h,.log-stop,.log-device,#log button:not([hidden]),#log input:not([hidden]),#log textarea,#log select,#feed-title,.note-privacy,.log-count,.note-station,.note-row p'
        for(const node of (open||document).querySelectorAll(selectors)){
          const b=node.getBoundingClientRect()
          if(!b.width||!b.height||getComputedStyle(node).visibility==='hidden')continue
          const label=node.id||node.className||node.tagName
          if(b.x< -1||b.right>innerWidth+1)fault.push('越界 '+label)
          if((node.matches('button,a'))&&(node.scrollWidth>node.clientWidth+4||node.scrollHeight>node.clientHeight+4))fault.push('内容过宽 '+label)
          if(scroll.contains(node)&&(b.bottom>box.bottom||b.y<box.y))continue
          if(!scroll.contains(node)&&(b.y< -1||b.bottom>innerHeight+1))fault.push('垂直越界 '+label)
          for(const [other,r] of visible){
            const dx=Math.min(r.right,b.right)-Math.max(r.left,b.left),dy=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)
            if(dx>2&&dy>2)fault.push(label+' 与 '+other+' 重叠')
          }
          visible.push([label,b])
          if(node.matches('a,button,input,select,textarea')&&!node.disabled&&!node.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))fault.push('未命中 '+label)
        }
        return fault
      })
      if(problems.length)issues.push([mode,w+'x'+h,...problems])
    }
    console.log(mode,sizes.length)
  }
  console.log(JSON.stringify(issues))
  assert.equal(issues.length,0)
})
