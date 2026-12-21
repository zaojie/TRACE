import {chromium,firefox,webkit} from 'playwright-core'
import {start} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

export const entry=process.env.ENTRY&&pathToFileURL(resolve(process.env.ENTRY)).href
const targets=(process.env.TARGETS||'chrome').split(',')
const options=process.env.SURFACE?.split(',')||['default']
export async function checkBrowser(run){
  const {server,url}=entry?{url:entry}:await start()
  try{
    for(const name of targets){
      const engine={chrome:chromium,msedge:chromium,firefox,webkit}[name]
      const browser=await engine.launch(engine===chromium?{channel:name,args:['--enable-unsafe-swiftshader']}: {})
      try{
        for(const surface of options){
          console.log(name,'/',surface)
          const context=await browser.newContext({hasTouch:true,viewport:{width:1440,height:900},offline:!!entry,locale:'zh-CN'})
          const page=await context.newPage()
          const issues=[]
          page.setDefaultTimeout(8700)
          page.on('pageerror',e=>issues.push(e.stack||e.message))
          page.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url().slice(0,160)])})
          page.on('request',r=>{
            if(!['data:','blob:',entry?'file:':url].some(s=>r.url().startsWith(s)))issues.push(r.url().slice(0,160))
          })
          if(surface!=='default')await page.addInitScript(mode=>{
            window.Worker=undefined
            if(mode==='still'){
              const get=HTMLCanvasElement.prototype.getContext
              HTMLCanvasElement.prototype.getContext=function(kind,...rest){
                return String(kind).startsWith('webgl')?null:get.call(this,kind,...rest)
              }
            }
          },surface)
          const tools={
            at:async path=>{await page.goto(url+'#'+path);await page.evaluate(()=>document.fonts.ready)},
            get:s=>page.locator(s),
            key:key=>page.keyboard.press(key),
            size:(width,height)=>page.setViewportSize({width,height}),
            wait:ms=>page.waitForTimeout(ms),
            drag:async (x,y,a,b)=>{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(a,b,{steps:9});await page.mouse.up()},
            path:async name=>page.waitForFunction(name=>document.body.dataset.page===name&&document.querySelectorAll('.screen:not([hidden])').length===1,name),
            settle:async(selector,subtree=false)=>page.locator(selector).evaluate(async(el,subtree)=>{
              await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))
              await Promise.allSettled(el.getAnimations({subtree}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished))
            },subtree)
          }
          try{
            await run({page,name,surface,...tools})
            assert.deepEqual(issues,[])
          }catch(error){
            console.error('浏览器诊断',issues)
            throw error
          }finally{await context.close()}
        }
      }finally{await browser.close()}
    }
  }finally{server?.close()}
}
