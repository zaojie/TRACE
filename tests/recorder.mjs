import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'

await checkBrowser(async({page,get,at,key,wait,size,surface})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await size(1152,816)
  await page.addInitScript(()=>{
    // 测试只在一次性上下文中给记录仪的公开方法和本机写入加探针。
    window.events=[];window.studioCalls=[];window.failOnce=false
    let make
    Object.defineProperty(window,'FieldRecorder',{
      configurable:true,get:()=>make,set:fn=>{
        make=(view,lost,recv)=>{
          const device=fn(view,lost,m=>{if(m.sound)window.events.push(m.sound);recv(m)})
          return {send(...a){window.studioCalls.push(a);return device.send(...a)}}
        }
      }
    })
    const add=IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add=function(...args){
      if(window.failOnce&&this.name==='notes'){
        window.failOnce=false
        throw new DOMException('模拟空间不足','QuotaExceededError')
      }
      return add.apply(this,args)
    }
  })
  await at('log')
  const machine=get('.log-device'),field=get('#note-text')
  const loaded=()=>get('.log-device:enabled,.log-device[data-renderer=still]').waitFor()
  await loaded()
  if(!await field.count()){
    assert.equal(await get('.log-desk').count(),0)
    if(await machine.isEnabled())await machine.click()
    assert.equal(await get('.note-row').count(),0)
    console.log('PASS 访客空机')
    return
  }
  await get('.pick-notes:enabled').waitFor()
  const idle=async()=>{await wait(125);await get('.log-device:not(.working)').waitFor({timeout:18000})}
  const actions=()=>page.evaluate(()=>window.studioCalls.filter(([op])=>op==='tap').map(([,kind,n])=>[kind,n]))
  const events=()=>page.evaluate(()=>window.events)
  const clear=()=>page.evaluate(()=>{window.events=[];window.studioCalls=[]})
  if(surface==='still'||!await machine.isEnabled()){
    assert.equal(await machine.getAttribute('data-renderer'),'still')
    await field.fill('演示')
    await key('Control+Enter')
    await get('.note-row').waitFor()
    assert.deepEqual(await actions(),[])
    console.log('PASS 禁用 WebGL 时仍能写入，静态仪器不伪造出纸')
    return
  }
  await wait(250)
  const sample=async()=>sharp(await machine.screenshot()).removeAlpha().raw().toBuffer()
  const before=await sample()
  await machine.evaluate(b=>b.click())
  await get('.log-device.working').waitFor()
  await idle()
  const after=await sample()
  let changes=0
  for(let i=0;i<after.length;i+=3)if(Math.abs(before[i]-after[i])>32)changes++
  assert(changes>210,'试打后墨版与卷芯未改变')
  assert.equal(await field.inputValue(),'')
  assert.equal(await get('.note-row').count(),0)
  assert.deepEqual(await actions(),[['proof',1]])
  assert.deepEqual((await events()).slice(-4),['issue','scan','out','brake'])
  await clear()
  await field.focus()
  await field.evaluate(input=>{
    const compose=(type,data)=>input.dispatchEvent(new CompositionEvent(type,{bubbles:true,data}))
    compose('compositionstart','')
    input.dispatchEvent(new InputEvent('input',{isComposing:true,inputType:'insertCompositionText',data:'候选'}))
    compose('compositionend','')
  })
  await wait(75)
  assert.deepEqual(await actions(),[])
  const secret='仅本机·测试与候选·KEY-5106'
  await field.evaluate((input,word)=>{
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
    input.value=word
    input.dispatchEvent(new InputEvent('input',{isComposing:true,inputType:'insertCompositionText',data:word}))
    input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:word}))
    input.dispatchEvent(new InputEvent('input',{inputType:'insertText',data:word}))
  },secret)
  await idle()
  assert.deepEqual(await actions(),[['strike',6]])
  await key('Enter');await key('Backspace')
  await idle()
  assert.deepEqual((await actions()).slice(-2),[['line',1],['back',1]])
  await get('[data-kind=rant]').click();await wait(300)
  assert.equal((await actions()).length,3)
  const calls=await page.evaluate(()=>window.studioCalls)
  assert(!JSON.stringify(calls).includes('KEY-')&&!JSON.stringify(calls).includes('候选'))
  for(const [method,...args] of calls)if(method==='tap'){
    assert(['strike','line','back'].includes(args[0])&&[1,2,3,6].includes(args[1]))
  }
  await page.reload();await loaded()
  await page.waitForFunction(s=>document.getElementById('note-text').value===s,secret)
  assert.deepEqual(await actions(),[])
  await field.focus()
  await page.evaluate(()=>{window.failOnce=true})
  await key('Control+Enter')
  await get('.note-notice:not([hidden])').waitFor()
  assert.equal(await field.inputValue(),secret)
  assert.equal(await get('.note-row').count(),0)
  assert.deepEqual(await actions(),[])
  await key('Control+Enter')
  await get('.note-row').waitFor()
  assert(await field.evaluate(e=>document.activeElement===e))
  await idle();assert.deepEqual(await actions(),[['issue',1]])
  await clear()
  await get('.edit-entry').click()
  await page.keyboard.insertText('增补')
  await key('Control+Enter')
  await idle()
  assert.equal((await actions()).filter(([kind])=>kind==='issue').length,1)
  assert.equal(await get('.note-row').count(),1)
  // 手指抬起后软键盘逐帧退到屏外。键盘消失不能打断走纸，也不能重发写入。
  await size(390,844)
  await page.evaluate(()=>{
    const area=visualViewport
    let height=348
    Object.defineProperty(area,'height',{configurable:true,get:()=>height})
    const notify=()=>area.dispatchEvent(new Event('resize'))
    document.querySelector('.note-save').addEventListener('click',()=>{
      const lower=()=>{
        height=Math.min(innerHeight,height+39)
        notify()
        if(height<innerHeight)requestAnimationFrame(lower)
        else delete area.height
      }
      requestAnimationFrame(lower)
    },{once:true})
    notify()
  })
  await clear()
  await field.focus()
  await get('#log[data-keyboard=open]').waitFor()
  await page.keyboard.insertText('确认一次写入')
  await get('.note-save').tap()
  await page.waitForFunction(()=>document.querySelector('.log-device.printing')&&!document.querySelector('#log[data-keyboard]'))
  await wait(200)
  for(const selector of ['.log-stop','[data-kind=idea]','#note-text']){
    assert(await get(selector).evaluate(e=>{
      const b=e.getBoundingClientRect()
      return e.contains(document.elementFromPoint(b.x+.5*b.width,b.y+.5*b.height))
    }),selector+' 在出签时不能被挡住')
  }
  await idle()
  assert.equal(await field.inputValue(),'')
  assert.equal(await get('.note-row').count(),2)
  assert.equal((await actions()).filter(([kind])=>kind==='issue').length,1)
  assert.deepEqual((await events()).slice(-4),['issue','scan','out','brake'])
  assert(!await machine.evaluate(e=>e.classList.contains('printing')))
  console.log('PASS 触摸写入、模拟软键盘收起、放大出签、按钮命中、回位')
  await page.evaluate(()=>localStorage.setItem('field-terminal.v2',JSON.stringify({reduce:true})))
  await page.reload()
  await get('.log-device canvas:visible').waitFor()
  await get('.pick-notes:enabled').waitFor()
  assert(await machine.isDisabled())
  await field.fill('静态')
  await key('Control+Enter')
  await get('.note-row').nth(2).waitFor()
  assert.deepEqual(await actions(),[])
  console.log('PASS 试机、色带变化、输入法去重、取消、回车、退格、草稿重启、事务失败与重试、编辑、焦点、减弱动态，像素差',changes)
})
