import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const source=await readFile(new URL('../src/models/light-tent.bake',import.meta.url))
const expected=createHash('sha256').update(source).digest('hex')

await checkBrowser(async({page,at,path,surface})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    let light
    window.copies=0
    window.initial=[]
    Object.defineProperty(window,'fieldLights',{
      configurable:true,get(){return light},set(v){window.copies++;light=v}
    })
    if(typeof Worker!=='function')return
    const send=Worker.prototype.postMessage
    Worker.prototype.postMessage=function(msg,...args){
      if(msg?.op==='init'&&msg.canvas)window.initial.push(msg.sky?.byteLength??0)
      return send.call(this,msg,...args)
    }
  })
  const waitForRender=async selector=>{
    await page.waitForFunction(s=>['still','main','worker'].includes(document.querySelector(s)?.dataset.renderer),selector,{timeout:16000})
    const mode=await page.locator(selector).getAttribute('data-renderer')
    if(surface==='still')assert.equal(mode,'still')
    if(surface!=='still'&&process.env.REQUIRE_GPU)assert.notEqual(mode,'still')
    return mode
  }
  await at('home')
  const home=await waitForRender('.diorama')
  assert.equal(await page.evaluate(()=>window.copies),0)
  assert.ok(await page.evaluate(()=>window.initial.every(n=>n===0)))
  const go=async(key,selector)=>{
    await page.evaluate(next=>location.hash=next,key)
    await path(key)
    return waitForRender(selector)
  }
  const model=await go('projects','#model-view')
  assert.equal(await page.evaluate(()=>window.copies),1)
  const log=await go('log','.log-device')
  assert.equal(await page.evaluate(()=>window.copies),1)
  assert.equal(await page.evaluate(async()=>{
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',window.fieldLights))
    return Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')
  }),expected)
  const lengths=await page.evaluate(()=>window.initial.filter(Boolean))
  assert.ok(lengths.every(n=>n===source.length))
  assert.ok(lengths.length>=[model,log].filter(name=>name==='worker').length)
  console.log('PASS 首页不加载灯棚，展台和记录仪复用同一份反射数据，内容校验一致',home,model,log)
})
