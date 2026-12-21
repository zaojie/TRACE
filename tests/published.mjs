import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {extname} from 'node:path'
import assert from 'node:assert/strict'

const live=process.env.SITE_URL
const shots=process.env.CAPTURES
const channel=process.env.BROWSER||'chrome'
const site=JSON.parse(await readFile('site.config.json','utf8'))
const testName=site.name
const prefix='/'+testName+'/'
let server
let base=live
if(!live){
  const root=new URL('../public/',import.meta.url)
  const mime={'.webp':'image/webp','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'}
  server=createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,'http://localhost')
      if(!u.pathname.startsWith(prefix))throw Error()
      const path=u.pathname.slice(prefix.length)||'index.html'
      if(!/^[A-Za-z0-9_/-]+\.[a-z0-9]+$/.test(path))throw Error()
      const data=await readFile(new URL(path,root))
      res.writeHead(200,{'Content-Type':mime[extname(path)]||'text/plain'})
      res.end(data)
    }catch{res.writeHead(404);res.end()}
  })
  await new Promise((yes,no)=>server.once('error',no).listen(0,'127.0.0.1',yes))
  base='http://127.0.0.1:'+server.address().port+prefix
}
assert(base.endsWith('/'))
const errors=[]
const browser=await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const context=await browser.newContext({locale:'zh-CN',viewport:{width:1600,height:1000},serviceWorkers:'block',
    reducedMotion:shots?'no-preference':'reduce'})
  const page=await context.newPage()
  page.setDefaultTimeout(live?55000:25000)
  page.on('response',res=>{if(res.status()>=400)errors.push([res.url().slice(0,115),res.status()])})
  page.on('pageerror',e=>errors.push(e.message.slice(0,140)))
  page.on('request',req=>{if(![base,'data:','blob:'].some(p=>req.url().startsWith(p)))errors.push('offsite request')})
  await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){
    window.touchedJournal=true
    throw Error('Unexpected access to the personal journal')
  }}))
  if(shots)await mkdir(shots,{recursive:true})
  const at=async(slug,sel)=>{
    await page.goto(base+'#'+slug,{waitUntil:'domcontentloaded'})
    await page.waitForSelector(sel)
    await page.evaluate(()=>document.fonts.ready)
  }
  const shot=async(label,delay=1100)=>{
    if(shots){
      await page.waitForTimeout(delay)
      await page.screenshot({path:shots+'/'+label+'.png'})
    }
    assert(!(await page.evaluate(()=>window.touchedJournal)))
    assert.equal(await page.locator('#note-text,.pick-notes').count(),0)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)
    console.log('PASS',label)
  }
  const key=k=>page.keyboard.press(k)
  await at('home','.diorama.rendered,.diorama[data-renderer=still]')
  assert.equal(await page.title(),'首页 · '+testName+' 个人终端')
  assert.equal(await page.locator('#home-h').getAttribute('aria-label'),testName+' '+site.tagline)
  assert.equal(await page.locator('#home-h .word-art path').count(),testName.length)
  await shot('home',1550)
  await key('ArrowRight')
  await page.waitForSelector('body[data-station="02"]')
  await shot('coast',1760)
  await at('home/map','#home.mapped .landform[data-surface]')
  await shot('map')
  await key('g')
  await page.waitForSelector('#home:not(.mapped)')
  await at('home/dial','#terminal[open] .dial-chart[data-surface]')
  await shot('dial')
  const toggle=page.locator('.dial-light')
  const prior=await toggle.getAttribute('aria-checked')
  await toggle.click()
  assert.notEqual(await toggle.getAttribute('aria-checked'),prior)
  await shot('dial-alt',720)
  await key('Escape')
  await page.locator('.nav>.mark').click()
  await page.waitForSelector('#profile[open]')
  assert.equal(await page.locator('.pass-line').textContent(),site.bio)
  await shot('badge',1340)
  await key('Escape')
  await at('projects/rover','#projects[data-showing=rover]')
  await page.waitForSelector('#model-view[data-renderer]')
  assert.equal(await page.locator('#model-cn').textContent(),site.projects.rover.title)
  await shot('rover')
  const link=site.projects.rover.link
  if(link)assert.equal(await page.locator('#model-cn a').getAttribute('href'),link)
  if(await page.locator('[data-model=parts]').isVisible()){
    await page.locator('[data-model=parts]').click()
    await shot('parts')
  }
  await at('ideas/ridge','.sheet[data-index="2"][data-order="0"]')
  await shot('ridge',1350)
  await at('gallery/coast','.plate.in-place[data-site="1"]')
  await shot('plate',1530)
  await at('log','#log.reader.current')
  assert.equal(await page.locator('.note-row').count(),0)
  await shot('reader')
  await page.setViewportSize({width:390,height:844})
  await at('home','#home.current .diorama.rendered,#home.current .diorama[data-renderer=still]')
  await shot('phone')
  await at('projects/rover','#projects[data-showing=rover]')
  await shot('phone-model')
  await at('ideas/luna','.sheet[data-index="4"][data-order="0"]')
  await shot('phone-ideas')
  assert.deepEqual(errors,[])
  console.log('PASS',channel,base,'no third-party requests, no journal access')
}finally{
  await browser.close()
  server?.close()
}
