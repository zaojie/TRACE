import assert from 'node:assert/strict'
import {checkBrowser} from './browser.mjs'

await checkBrowser(async({page,surface,get,key,size,at,drag,path,wait,settle})=>{
  await at('home')
  const ready=async()=>get('.diorama.rendered,.diorama[data-renderer=still]').waitFor({timeout:18000})
  const model=get('.diorama'),gap=get('#stratum-gap'),map=get('.map-touch'),bar=get('.site-ruler')
  const mode=async (kind,sliced=false)=>{
    assert.equal(await get('#home').getAttribute('data-mode'),kind)
    const buttons=await get('.studio-tools [data-shade][aria-pressed=true]').evaluateAll(list=>list.map(el=>el.dataset.shade))
    assert.deepEqual(buttons,sliced?[kind,'cut']:[kind])
    assert.equal(await get('#home.sliced').count(),Number(sliced))
  }
  const place=async id=>{
    assert.equal(await get('#home').getAttribute('data-climate'),'0'+id)
    assert.equal(await get('#scene-n').textContent(),'0'+id)
    assert.equal(await bar.getAttribute('aria-valuenow'),String(id))
    assert.equal(await bar.getAttribute('aria-valuetext'),await get('#scene-name').textContent())
    assert.equal(await get('#scene-reel [aria-pressed=true]').getAttribute('aria-label'),await get('#scene-name').textContent())
    await ready()
  }
  await ready()
  const engine=await model.getAttribute('data-renderer')
  if(surface==='still')assert.equal(engine,'still')
  if(engine!=='still'){
    const turn=async(fn)=>{
      const prev=await get('.site-tools span').textContent()
      await fn()
      await page.waitForFunction(prev=>{
        const next=document.querySelector('.site-tools span').textContent
        const delta=Math.abs(parseInt(next)-parseInt(prev))%360
        return Math.min(delta,360-delta)>4
      },prev)
    }
    await wait(700)
    await turn(()=>drag(900,445,732,520))
    await model.focus()
    await turn(()=>key('d'))
    await key('Home')
  }
  await mode('white')
  for(let scene=1;scene<=3;scene++){
    await place(scene)
    for(const [keyName,look,sliced] of [['l','ink',false],['c','ink',true],['l','white',true],['c','white',false]]){
      await key(keyName);await mode(look,sliced);await ready()
      if(engine==='still'){
        const image=await get('.site-still').evaluate(async img=>{
          await img.decode()
          return [img.dataset.plate,img.naturalWidth,img.alt]
        })
        assert.equal(image[0],[scene-1,look==='ink',sliced].join('/'))
        assert(image[1]>1000&&image[2].includes(look==='ink'?'线稿':'白模'))
        assert.equal(image[2].includes('分层'),sliced)
        assert(await gap.isHidden())
      }
      if(sliced&&engine!=='still'&&look==='white'){
        assert(await gap.isVisible())
        await settle('.diorama')
        const start=Number(await gap.inputValue())
        await drag(900,434,791,527)
        assert(Number(await gap.inputValue())<start)
        await gap.focus()
        await key('Home');assert.equal(await gap.inputValue(),'0')
        await key('End');assert.equal(await gap.inputValue(),'100')
        await model.focus();await key('Home')
        assert.equal(Number(await gap.inputValue()),start)
      }
    }
    await key('g');await mode('map');await map.focus()
    await key('ArrowRight')
    await page.waitForFunction(()=>+document.querySelector('.map-touch').getAttribute('aria-valuenow')>4)
    await key('Home')
    await page.waitForFunction(()=>+document.querySelector('.map-touch').getAttribute('aria-valuenow')===0)
    await key('Escape');await mode('white')
    if(scene===1){
      await get('.stop-names [aria-pressed=true]').click();await get('#scene-reel').waitFor()
      assert.equal(await get('.scene-ticket').count(),3)
      await key('ArrowRight');await key('Enter')
      await get('#scene-reel').waitFor({state:'hidden'})
    }else{
      await bar.focus();await key(scene===2?'End':'Home')
    }
  }
  await place(1)
  await key('n');await get('.rail[data-opened=true]').waitFor()
  await key('ArrowRight')
  assert.equal(await get('.rail-items .armed').getAttribute('href'),'#projects')
  await key('Enter');await path('projects')
  await key('n');await key('4');await path('log')
  await key('t');await get('.orbit [data-place="3"]').click();await get('#profile[open]').waitFor()
  await key('Escape');await get('#profile').waitFor({state:'hidden'})
  await key('Escape');await get('#terminal').waitFor({state:'hidden'})
  await key('n');await key('0');await path('home')
  const centre=async locator=>{
    const b=await get(locator).boundingBox()
    return [b.x+b.width/2,b.y+b.height/2]
  }
  for(const [w,h,target] of [[1440,900,'ideas'],[390,844,'gallery']]){
    await size(w,h);await wait(420)
    const [x,y]=await centre('.nav-trigger')
    await page.mouse.move(x,y);await page.mouse.down()
    await get('.rail[data-opened=true]').waitFor()
    await settle('.rail-items',true)
    const [a,b]=await centre('.rail-items [href="#'+target+'"]')
    await page.mouse.move(a,b,{steps:8})
    assert.equal(await get('.rail-items .armed').getAttribute('href'),'#'+target)
    await page.mouse.up();await path(target)
    await key('Escape');await path('home')
  }
  console.log('PASS',engine,'三处白模、线稿、切片、测绘与扇形导航')
})
