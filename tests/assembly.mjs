import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'

await checkBrowser(async({page,at,key,get,size,settle,wait,drag,surface,path})=>{
  await at('projects')
  const view=get('#model-view')
  const state=async n=>assert.equal(await get('#six-views [data-direction="'+n+'"]').getAttribute('aria-pressed'),'true')
  const open=async()=>{await key('v');await get('#projections[open]').waitFor()}
  await open()
  await key('ArrowUp')
  await key('Enter')
  await path('projects')
  await get('#model-view[data-renderer]:not([data-renderer="starting"])').waitFor()
  const mode=await view.getAttribute('data-renderer')
  console.log('投影引擎',mode)
  if(surface==='still')assert.equal(mode,'still')
  if(surface!=='still'&&process.env.REQUIRE_GPU)assert.notEqual(mode,'still')
  await get('#six-views [data-direction="4"][aria-pressed=true]').waitFor({state:'attached'})
  const still=mode==='still'
  if(still){
    await get('.drawn .model-print').waitFor()
    assert.equal(await get('.model-buttons').isVisible(),false)
    assert.equal(await get('[data-model="auto"]').isVisible(),false)
  }else{
    assert.equal(await get('#model-still').isVisible(),false)
    assert.equal(await get('#model-view canvas').isVisible(),true)
    if(surface==='main')assert.equal(mode,'main')
    await key('c');await key('l')
    assert.equal(await get('#model-dots button').count(),5)
    for(const [n,model] of ['FRAME','TAPE','NODE','ROVER','ORBIT'].entries()){
      assert.equal(await get('body').getAttribute('data-station'),['01','02','03','03','01'][n])
      assert.equal(await get('#model-title').textContent(),model)
      await settle('.assembly-index',true)
      for(let i=0;i<3;i++){
        const label=get('[data-part="'+i+'"]')
        if(i===0)await label.click()
        else await key(String(i+1))
        assert.equal(await label.getAttribute('aria-pressed'),'true')
        assert((await get('.model-label').textContent()).includes(await label.locator('span').textContent()))
        assert.equal(await get('.assembly-index [aria-pressed=true]').count(),1)
        const slider=get('#travel')
        assert.equal(await slider.getAttribute('data-axis'),'travel')
        assert.equal(await slider.inputValue(),'100')
        for(const value of [0,57,100]){
          await slider.fill(String(value))
          assert.equal(await get('.model-travel output').textContent(),value+'%')
          assert.equal(await slider.getAttribute('aria-valuetext'),'已展开 '+value+'%')
        }
      }
      await key('Escape')
      const arrows=await get('.call-line').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d')))
      assert(arrows.some(d=>d?.length>5))
      assert.equal(await get('.assembly-index [aria-pressed=true]').count(),0)
      assert.equal(await get('#projects.scan-on').count(),1)
      await key('ArrowRight')
    }
    await key('r')
    await get('.assembly-index').waitFor({state:'hidden'})
    await view.focus()
    await key('=')
    assert.equal(await get('.model-scale output').textContent(),'120%')
    const b=await view.boundingBox()
    const x=b.x+b.width*.46,y=b.y+b.height*.48
    await page.mouse.move(x,y)
    await page.mouse.wheel(0,-130)
    await page.waitForFunction(()=>parseInt(document.querySelector('.model-scale output').value)>120)
    await page.keyboard.down('Shift')
    await drag(x,y,x-100,y-60)
    await page.keyboard.up('Shift')
    await key('0')
    await get('.model-scale').waitFor({state:'hidden'})
    await drag(x,y,x+188,y+22)
    assert.equal(await get('[data-model="auto"]').getAttribute('aria-pressed'),'false')
    await view.dblclick()
    await key('c');await key('l');await key('r')
    assert.equal(await get('#projects.scan-on').count(),0)
  }
  for(const [width,height,model] of [[1440,900,0],[390,844,1],[812,375,2],[320,480,3],[994,909,4]]){
    await size(width,height)
    await get('#model-dots button').nth(model).click()
    await open()
    await settle('#six-views',true)
    assert.equal(await get('#six-views button').count(),6)
    assert.equal(await get('#six-views button').evaluateAll(nodes=>nodes.every(el=>{
      const b=el.getBoundingClientRect()
      const image=getComputedStyle(el.firstChild).backgroundImage
      return b.top>=0&&b.left>=0&&b.bottom<=innerHeight&&b.right<=innerWidth&&image.startsWith('url(')&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    })),true)
    await get('[data-direction="'+model+'"]').click()
    await get('#six-views [data-direction="'+model+'"][aria-pressed=true]').waitFor({state:'attached'})
    await state(model)
    if(still){
      const print=await get('.drawn .model-print').boundingBox(),bounds=await view.boundingBox()
      assert(print.width<=bounds.width+1&&print.height<=bounds.height+1)
      await get('.proof-return').click()
      assert.equal(await get('.model-print').isVisible(),false)
    }
    await key('x');await wait(97)
    assert.equal(await page.evaluate(()=>document.body.classList.contains('clean')&&document.querySelector('#projects').getBoundingClientRect().height>=innerHeight-1),true)
    await key('Escape')
    await path('projects')
  }
  console.log('已检查冷启动取向、折叠图纸、净屏与'+(still?'静态线稿与原图还原':'15 处模型检视、45 个行程读数、旋转、平移和缩放'))
})
