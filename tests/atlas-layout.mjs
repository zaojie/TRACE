import {chromium} from 'playwright-core'
import {sizes} from './sizes.mjs'
import {start} from '../tools/serve.mjs'
import {strict as assert} from 'node:assert'

// 按真实 DOM 的点按顺序检查。弱渲染环境下保留控制区的尺寸，避免漏掉控件挤压。
const {server,url}=await start()
const ready=async page=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
const failures=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--disable-webgl']})
try{
  const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}})
  await page.addInitScript(()=>{window.Worker=undefined})
  page.on('pageerror',e=>failures.push(['exception',e.message]))
  await page.goto(url+'#home')
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForSelector('.diorama[data-renderer=still]')
  await page.addStyleTag({content:'.print-only .site-tools span,.print-only .site-tools>i{display:inline-flex}.print-only .reset-site[hidden]{display:grid!important}'})
  await page.evaluate(()=>{
    document.querySelector('.site-tools b').textContent='竖拖分层'
    document.querySelector('.site-tools span').textContent='179°'
    document.querySelector('.print-only').classList.remove('print-only')
    document.querySelector('.reset-site').hidden=false
    window.cases=(mode)=>{
      const notes=[],checks=[]
      const scan=selector=>{
        for(const el of document.querySelectorAll(selector)){
          const b=el.getBoundingClientRect()
          if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue
          const name=el.getAttribute('aria-label')||el.id||el.className||el.textContent
          if(b.left< -1||b.top< -1||b.right>innerWidth+1||b.bottom>innerHeight+1)notes.push(name+' 越界')
          if(el.matches('a,button,input,[role=slider]')){
            const mid=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
            if(!el.contains(mid))notes.push(name+' 中心被 '+(mid?.id||mid?.className)+' 挡住')
          }
          // 站名的引线有意延伸到地形，单独检查按钮内实际排字区域。
          const type=el.matches('.map-signs button')?[...el.querySelectorAll('span,b')]:[el]
          if(el.matches('a,button')&&!el.matches('.nav-trigger')&&type.some(s=>s.scrollWidth>s.offsetWidth+4))notes.push(name+' 文字超宽')
          for(const [label,rect] of checks){
            const x=Math.min(rect.right,b.right)-Math.max(rect.left,b.left)
            const y=Math.min(rect.bottom,b.bottom)-Math.max(rect.top,b.top)
            if(x>2&&y>2)notes.push(name+' 与 '+label+' 重叠 '+Math.round(x)+'×'+Math.round(y))
          }
          checks.push([name,b])
        }
      }
      if(mode==='nav'){
        scan('.nav-trigger,.rail-items a,.rail-items button')
      }else if(mode==='reel'){
        for(const el of document.querySelectorAll('.scene-ticket')){
          const b=el.getBoundingClientRect(),name=el.getAttribute('aria-label')
          if(!b.width||b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)notes.push(name+' 底片越界')
          if(!el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))notes.push(name+' 无法选取')
        }
      }else{
        scan('.nav>.mark,.nav-trigger,.utilities button,.local-time,.home-info h1,.byline,.launch,.rail-items a,.terrain-toggle,.chart-head button,.map-signs button,[data-tray=building],.scene-picker button,.site-ruler,.render-tools button,.site-tools>*,.map-tools>*,.slice-rule')
        if(mode==='map'){
          const a=document.querySelector('.map-touch'),b=a.getBoundingClientRect()
          if(!b.width||!a.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))notes.push('地形中心无法拖动')
        }else{
          const el=document.querySelector('.site-still')
          if(!el.complete||!el.naturalWidth)notes.push('首帧缺图')
        }
      }
      return notes
    }
  })
  for(const mode of ['drawing','cut','map','reel','nav']){
    if(mode==='cut'||mode==='map')await page.keyboard.press(mode==='cut'?'c':'g')
    if(mode==='cut')await page.evaluate(()=>document.querySelector('.slice-rule').hidden=false)
    if(mode==='reel')await page.locator('.stop-names [aria-pressed=true]').click()
    if(mode==='nav'){await page.keyboard.press('Escape');await page.keyboard.press('n')}
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await ready(page)
      const notes=await page.evaluate(mode=>window.cases(mode),mode)
      if(notes.length)failures.push([mode,width+'x'+height,...notes])
    }
    console.log(mode,sizes.length)
  }
  console.log(JSON.stringify(failures,null,1))
  assert.equal(failures.length,0)
}finally{await browser.close();server.close()}
