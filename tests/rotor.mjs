import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'

await checkBrowser(async ({page,get,key,size,wait,at,drag,path,settle,surface})=>{
  await at('home')
  const dial=get('.dial')
  const expect=async n=>{
    const i=await get('.orbit .is-focus').getAttribute('data-place')
    assert.equal(i,String(n))
    assert.equal(await get('.dial-label strong').textContent(),['项目档案','灵感手记','影像记录','个人档案','信息终端','首页'][n])
    assert.equal(await get('#terminal').isVisible(),true)
  }
  const checkArcs=async()=>{
    // 取决于圆盘实宽。表盘缩小时退回剪影，重新放大后再点亮微缩建筑。
    await page.waitForFunction(()=>{
      const surface=document.querySelector('.dial-chart')
      const size=document.querySelector('.dial').clientWidth
      return surface.dataset.layout===(surface.dataset.surface==='mesh'&&size>=375?'relief':'print')
    })
    const mode=await get('.dial-chart').getAttribute('data-layout')
    assert.equal(await get('.pin-dial b:visible').count(),mode==='relief'?0:3)
    assert.equal(await get('.pin-dial em:visible').count(),3)
    console.log('圆盘中心',mode,'实宽',await dial.evaluate(el=>el.clientWidth))
    const misses=await page.evaluate(()=>{
      const misses=[]
      for(const path of document.querySelectorAll('.key-plate')){
        const key=path.closest('[data-place]')
        const box=key.getBoundingClientRect()
        // 让浏览器将采样点经过祖先的 CSS 透视投影。SVG 的 getScreenCTM 在不同内核下可能只返回平面矩阵。
        const sample=document.createElementNS('http://www.w3.org/2000/svg','circle')
        sample.setAttribute('r',1)
        sample.style.cssText='visibility:hidden;pointer-events:none'
        path.parentNode.append(sample)
        for(const a of [-10,0,10])for(const r of [569,716]){
          const rad=a*Math.PI/180
          sample.setAttribute('cx',r*Math.sin(rad));sample.setAttribute('cy',-r*Math.cos(rad))
          const b=sample.getBoundingClientRect()
          const x=b.x+b.width/2,y=b.y+b.height/2
          const hit=document.elementFromPoint(x,y)
          if(!key.contains(hit))misses.push([key.dataset.place,Math.round(x),Math.round(y),hit?.getAttribute('class')])
        }
        sample.remove()
        if(!key.contains(document.elementFromPoint(box.x+box.width*.5,box.y+box.height*.5)))misses.push(['centre',key.dataset.place])
      }
      return misses
    })
    assert.deepEqual(misses,[])
  }
  await key('t')
  await settle('.terminal-world',true)
  await get('.dial-chart[data-surface]').waitFor()
  console.log('地形',await get('.dial-chart').getAttribute('data-surface'))
  if(surface==='still')assert.equal(await get('.dial-chart').getAttribute('data-surface'),'line')
  await expect(0)
  await checkArcs()
  await key('ArrowUp');await expect(2)
  await key('ArrowRight');await expect(5)
  await key('ArrowUp');await expect(4)
  await key('ArrowLeft');await expect(1)
  for(const step of [180,-180]){
    await wait(183)
    await page.mouse.move(709,482)
    await page.mouse.wheel(0,step)
    await wait(173)
    await expect(step>0?2:1)
  }
  await drag(725,481,521,586);await expect(2)
  await drag(720,409,874,339);await expect(3)
  await drag(725,461,509,436);await expect(1)
  await get('.dial').click()
  await path('ideas')
  await key('t');await settle('.terminal-world',true);await expect(1)
  await get('[data-place="4"]').click()
  await path('log')
  await key('t');await settle('.terminal-world',true);await expect(4)
  await get('[data-place="3"]').click()
  await get('#profile[open]').waitFor()
  await key('Escape');await expect(3)
  await key('ArrowDown');await expect(4)
  await size(390,844);await wait(690)
  await checkArcs()
  await key('ArrowUp');await expect(1)
  await key('ArrowLeft');await expect(0)
  await key('ArrowDown');await expect(3)
  await key('ArrowRight');await expect(4)
  await key('ArrowRight');await expect(5)
  await key('ArrowUp');await expect(2)
  const b=await dial.boundingBox()
  await page.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.5)
  await path('gallery')
  await key('t');await wait(135)
  await key('ArrowDown');await key('ArrowUp');await key('ArrowRight')
  await expect(0)
  await key('Enter');await path('projects')
  await size(1280,720)
  await key('t');await settle('.terminal-world',true)
  await checkArcs()
  await get('[data-place="5"]').hover()
  await wait(270);await expect(5)
  await key('Enter');await path('home')
  assert.equal(await get('dialog[open]').count(),0)
  console.log('通过转盘键盘、滚轮、中心激活、往返吸附、弧片边缘和嵌套对话框检查')
})
