import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'
import {components} from '../src/components.js'

await checkBrowser(async({page,at,get,key,path,size})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('ideas')
  const rack=get('.study-items button'),dial=get('#exposure'),bar=get('#travel')
  const q=get('[data-tray=press-controls]'),drive=get('.drive-paper'),reset=get('.drive-reset')
  const clip=(i,n)=>(i===4?Math.round(3.6*n):Math.round((n-50)*.48))+'°'
  const print=async(i,n)=>{
    assert.equal(await get('.sheet[data-order="0"]').getAttribute('data-index'),String(i))
    assert.equal(await dial.inputValue(),String(n))
    assert.equal(await get('.ink-setting output').textContent(),clip(i,n))
    assert.equal(await get('.sheet[data-order="0"] [data-reading]').textContent(),clip(i,n))
  }
  const see=async(i,n)=>{
    await drive.waitFor()
    assert.equal(await bar.inputValue(),String(n))
    assert.equal(await bar.getAttribute('data-axis'),i===4?'phase':'turn')
    assert.equal(await get('.model-travel output').textContent(),clip(i,n))
    assert.equal(await drive.getAttribute('data-study'),String(i))
    assert.equal(await reset.isEnabled(),true)
    assert.equal(await get('[data-model=auto]').getAttribute('aria-pressed'),'false')
  }
  let mode
  for(const [w,h,i,n,m] of [[1440,900,4,25,50],[390,844,5,0,100],[320,480,4,75,0],[844,390,5,80,41],[994,909,4,100,56]]){
    await size(w,h)
    await rack.nth(i).click()
    await q.click();await dial.fill(String(n));await key('Escape')
    await print(i,n)
    await get('.study-link').tap()
    await path('projects')
    assert.equal(await get('#model-title').textContent(),i===4?'ORBIT':'ROVER')
    assert.equal(await get('body').getAttribute('data-station'),i===4?'01':'03')
    const view=get('#model-view:is([data-renderer=worker],[data-renderer=main],[data-renderer=still])')
    await view.waitFor()
    mode=await view.getAttribute('data-renderer')
    if(mode==='still'){
      assert.equal(await bar.isVisible(),false)
      assert.equal(await get('#model-still').isVisible(),true)
      assert.equal(await get('#model-still').getAttribute('alt'),i===4?'机械地月仪的静态预览':'月面巡视车的静态预览')
      await page.evaluate(()=>location.hash='ideas');await path('ideas')
      continue
    }
    await see(i,n)
    await bar.fill(String(m));await see(i,m)
    await key('Escape')
    await path('projects')
    await key('c')
    assert.equal(await drive.isVisible(),false)
    await key(i===4?'3':'2')
    assert.equal(await bar.getAttribute('data-axis'),'travel')
    const tip=get('.assembly-lines g').nth(i===4?2:1).locator('circle')
    // 等绘图线程送回本次检视的角度。慢设备的首帧可以迟于界面文字。
    const [x,y]=components[i===4?4:3][i===4?2:1].pose
    const azimuth='AZ '+String((Math.round(y*180/Math.PI)+360)%360).padStart(3,'0')+'°'
    const elevation='EL +'+Math.round(x*180/Math.PI)+'°'
    await page.waitForFunction(({azimuth,elevation})=>{
      const [a,b]=document.querySelectorAll('#projects .orientation span')
      return a.textContent===azimuth&&b.textContent===elevation
    },{azimuth,elevation})
    const coord=el=>[+el.getAttribute('cx'),+el.getAttribute('cy')]
    const start=await tip.evaluate(coord)
    await bar.fill('0')
    await page.waitForFunction(({index,start})=>{
      const p=document.querySelectorAll('.assembly-lines circle')[index]
      return Math.hypot(+p.getAttribute('cx')-start[0],+p.getAttribute('cy')-start[1])>3
    },{index:i===4?2:1,start})
    await bar.fill('100')
    await page.waitForFunction(({index,start})=>{
      const p=document.querySelectorAll('.assembly-lines circle')[index]
      return Math.hypot(+p.getAttribute('cx')-start[0],+p.getAttribute('cy')-start[1])<.3
    },{index:i===4?2:1,start})
    await key('Escape')
    assert.equal(await bar.isVisible(),false)
    await key('c')
    await see(i,m)
    await drive.tap();await path('ideas')
    await print(i,m)
    await get('#poster-open').click()
    assert.equal(await get('#poster [data-reading]').textContent(),clip(i,m))
    await key('Escape')
    await get('.study-link').click();await path('projects')
    await see(i,m)
    await reset.click()
    assert.equal(await reset.isDisabled(),true)
    await page.evaluate(()=>location.hash='ideas');await path('ideas')
    await print(i,m)
  }
  console.log('PASS',mode,'五种画幅、两种手记、站点联动、月相/转向、标注追随、行程收放及往返读数')
})
