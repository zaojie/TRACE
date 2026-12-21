import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,at,get,size,key})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('ideas')
  await page.keyboard.press('?')
  await get('#settings[open]').waitFor()
  assert.equal(await get('[data-guide-mode=key]').getAttribute('aria-pressed'),'true')
  assert.equal(await get('[data-guide-page="2"]').getAttribute('aria-pressed'),'true')
  await key('ArrowRight')
  assert.equal(await get('.chapter-no').textContent(),'03')
  await key('ArrowRight')
  assert.equal(await get('.chapter-no').textContent(),'05')
  await key('ArrowRight')
  assert.equal(await get('.chapter-no').textContent(),'?')
  await key('ArrowLeft')
  await key('Escape')
  await get('#settings').waitFor({state:'hidden'})
  await size(390,844)
  await get('.utilities [data-open=settings]').tap()
  await get('.setting-body').waitFor()
  await get('.to-guide').tap()
  await get('.manual').waitFor()
  const touch=await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)
  assert.equal(await get('[data-guide-mode=hand]').getAttribute('aria-pressed'),String(touch))
  await get('[data-guide-mode=hand]').tap()
  assert((await get('.shortcuts').innerText()).includes('上滑'))
  await get('[data-guide-mode=key]').tap()
  assert((await get('.shortcuts').innerText()).includes('空格'))
  for(let i=0;i<6;i++){
    await get('[data-guide-page]').nth(i).tap()
    assert.equal(await get('.chapter-no').textContent(),['06','01','02','03','05','?'][i])
    assert(await get('.manual-sample img').evaluate(async el=>{await el.decode();return el.naturalWidth>0}))
  }
  await key('Escape')
  await get('.setting-body').waitFor()
  await get('.to-guide').tap()
  const issues=[]
  const all=process.env.TARGETS&&process.env.TARGETS!=='chrome'?[[320,480],[390,844],[568,320],[1440,900]]:sizes
  for(const [w,h] of all){
    await size(w,h)
    const view=await page.evaluate(async()=>{
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
      const dialog=document.querySelector('#settings'),problems=[]
      const check=id=>{
        if(dialog.scrollWidth>dialog.clientWidth+1||dialog.scrollHeight>dialog.clientHeight+1)
          problems.push([id,'滚动',dialog.scrollWidth-dialog.clientWidth,dialog.scrollHeight-dialog.clientHeight])
        for(const el of dialog.querySelectorAll('button,input,.shortcuts div,.binding small,.chapter-no')){
          if(el.offsetWidth<1)continue
          const b=el.getBoundingClientRect()
          if(el.matches('button,input')&&!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))problems.push([id,el.innerText||el.id,'未命中'])
          if(el.scrollWidth>el.clientWidth+2&&!el.matches('.chapter-no'))problems.push([id,el.innerText,'溢出'])
        }
      }
      for(const mode of dialog.querySelectorAll('[data-guide-mode]')){
        mode.click()
        for(const button of dialog.querySelectorAll('[data-guide-page]')){
          button.click()
          check(mode.innerText+' / '+button.innerText)
          const box=s=>dialog.querySelector(s).getBoundingClientRect()
          if(box('.chapter-no').x<box('.manual-input').right-1)problems.push(['页码遮挡方式选择'])
        }
      }
      if(getComputedStyle(dialog.querySelector('.to-settings')).display!=='none'){
        dialog.querySelector('.to-settings').click()
        check('开关')
        dialog.querySelector('.to-guide').click()
      }
      return problems
    })
    if(view.length)issues.push([w,h,view])
  }
  await get('#settings .close').tap()
  console.log(all.length+' 种窗口，六页按键、触控指南，插页与小屏翻页',JSON.stringify(issues))
  assert.equal(issues.length,0)
})
