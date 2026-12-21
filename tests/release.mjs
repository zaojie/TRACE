import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,dirname,sep} from 'node:path'
import {unzipSync} from 'fflate'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import {validate} from '../tools/site.mjs'

const checkout=resolve('.work/release-check/run-'+process.pid+'-'+Date.now())
const site=resolve(checkout,'site')
const config=JSON.parse(await readFile('site.config.json','utf8'))
validate(config)
const single=resolve(checkout,'standalone',config.name+'.html')
const reader=resolve(checkout,'public',config.name+'-public.html')
const template=JSON.parse(await readFile('dist/visitor.txt','utf8'))
const archive=unzipSync(await readFile('release/'+config.name+'-site.zip'))
await mkdir(dirname(single),{recursive:true})
await writeFile(single,await readFile('release/'+config.name+'.html'))
await mkdir(dirname(reader),{recursive:true})
await writeFile(reader,await readFile('release/'+config.name+'-public.html'))
const withoutDrafts=async source=>{
  for(const word of ['yh-mx-field-journal','indexedDB','window.fieldReader=','>挑选公开<','id="note-text"','id="edition"'])
    assert(!source.includes(word),'访客文件含本机代码 '+word)
}
await withoutDrafts(await readFile(reader,'utf8'))
assert(!archive['dist/visitor.txt'])
assert(archive['dist/app.js'])
assert(archive['index.html'])
const visuals=['01','02','03'].flatMap(n=>['scene-','thumb-','distance-'].map(p=>p+n))
visuals.push('coast-art','coast-art-back')
const visualFiles=visuals.map(key=>'media/visual/'+key+'.webp')
assert.deepEqual(Object.keys(archive).filter(n=>n.startsWith('media/visual/')).sort(),visualFiles.sort())
// Verify against the published 3.0 image fingerprints. A clone doesn't carry working plates.
const plates={'coast-art':'02cfa01dfd154c09133b4c69cbf3dbdaf90c5ce58cdbb84877b647c96bff3e9e',
  'coast-art-back':'1961234c1478ebea43c0f16caed14386f75610400cbd05a29d0ca3a69b2aff53'}
for(const [name,expected] of Object.entries(plates)){
  assert.equal(createHash('sha256').update(archive['media/visual/'+name+'.webp']).digest('hex'),expected)
}
for(const [name,contents] of Object.entries(archive)){
  const target=resolve(site,name)
  assert.ok(target.startsWith(site+sep))
  assert.ok(!/node_modules|\.work|\.git|\.taste-skill|docs|tests|design-archive|person|character|hero|portrait|versions|demos/.test(name),name)
  const reference=name==='dist/app.js'?Buffer.from(template.code):await readFile(name)
  assert.ok(Buffer.from(contents).equals(reference),name+' 与发行源文件不同')
  if(name.endsWith('.js')||name.endsWith('.html'))await withoutDrafts(reference.toString())
  await mkdir(dirname(target),{recursive:true})
  await writeFile(target,contents)
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const path of [single,reader,resolve(site,'index.html')]){
    const page=await browser.newPage({viewport:{width:1280,height:800},offline:true,reducedMotion:'reduce'})
    const local=path===single,issues=[]
    const go=async name=>{
      await page.keyboard.press('t')
      await page.click('.orbit a[href="#'+name+'"]')
      await page.waitForSelector('#'+name+'.current')
    }
    if(!local)await page.addInitScript(()=>{
      Object.defineProperty(window,'indexedDB',{get(){window.touched=true;throw Error('访问了本机随记')}})
    })
    page.setDefaultTimeout(13000)
    page.on('request',r=>{
      const href=r.url()
      const own=pathToFileURL(path===single||path===reader?path:site+sep).href
      if(![own,'data:','blob:'].some(s=>href.startsWith(s)))issues.push(href.slice(0,150))
    })
    page.on('requestfailed',r=>issues.push(r.url().slice(0,128)))
    page.on('pageerror',e=>issues.push(e.message))
    await page.goto(pathToFileURL(path).href)
    await page.waitForSelector('.route-view')
    assert.equal(await page.locator('#route-title').textContent(),'海岸环线')
    await page.click('.route-stops button:first-child')
    await page.click('.enter-site')
    await page.waitForSelector('.diorama.rendered')
    assert.equal(await page.title(),'首页 · '+config.name+' 个人终端')
    assert.equal(await page.locator('#home-h').getAttribute('aria-label'),config.name+' '+config.tagline)
    assert.equal(await page.locator('#home-h .word-art path').count(),config.name.length)
    assert.equal(await page.locator('#home-h .word-art').getAttribute('viewBox'),'0 0 496 100')
    assert.deepEqual(await page.locator('#home-h img, .terminal-sig img, .pass-name img').evaluateAll(
      images=>images.map(image=>image.alt)),Array(3).fill(config.name))
    await page.keyboard.press('c')
    await page.waitForSelector('.sliced .diorama.rendered')
    await page.keyboard.press('l')
    await page.waitForSelector('[data-mode="ink"]')
    await page.keyboard.press('g')
    await page.waitForSelector('.landform[data-surface]')
    await page.click('.map-signs [data-station="1"]')
    assert.equal(await page.locator('body').getAttribute('data-station'),'02')
    await page.keyboard.press('g')
    await page.click('[data-link=projects]')
    await page.waitForSelector('#model-view canvas')
    assert.equal(await page.locator('#model-dots button').count(),5)
    for(let i=0;i<5;i++){
      await page.locator('#model-dots button').nth(i).click()
      assert.equal(await page.locator('body').getAttribute('data-station'),['01','02','03','03','01'][i])
      await page.click('[data-model=parts]')
      await page.click('[data-tray=instrument]')
      await page.click('[data-model=cloud]')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(220)
      assert.ok(await page.locator('#model-view canvas').isVisible())
    }
    const engine=await page.locator('#model-view').getAttribute('data-renderer')
    await go('ideas')
    assert.equal(await page.locator('.study-items button').count(),8)
    await page.locator('.study-items button').nth(7).click()
    await page.click('#poster-open')
    assert.ok(await page.locator('#poster .print').isVisible())
    await page.keyboard.press('Escape')
    await go('gallery')
    for(let i=0;i<3;i++){
      await page.locator('.filmstrip button').nth(i).click()
      await page.waitForFunction(i=>document.querySelector('.plate:last-child')?.dataset.site===String(i)&&
        document.querySelector('.plate:last-child .frame-art')?.naturalWidth>1000&&
        !!document.querySelector('.shutter:enabled'),i)
      if(i===1){
        await page.keyboard.press('b')
        await page.waitForSelector('.plate.in-place.depth-ready[data-source=painting]')
        assert.equal(await page.locator('.plate .scene-art').evaluate(n=>n.naturalWidth),1672)
        await page.keyboard.press('b')
        await page.waitForSelector('.plate.in-place.depth-ready[data-source=still]')
      }
    }
    await go('log')
    assert.equal(await page.locator('#feed-title').textContent(),local?'我的随记':'公开随记')
    assert.equal(await page.locator('#note-text').count(),local?1:0)
    await page.waitForSelector('.log-zero')
    if(!local){
      assert.equal(await page.locator('.log-zero').textContent(),'还没有公开的随记。')
      assert.equal(await page.locator('.pick-notes,.log-desk,.manage-entry').count(),0)
      assert.equal(await page.evaluate(()=>!!window.touched),false)
    }else{
      await page.waitForSelector('#note-text:enabled')
    }
    await page.click('.log-stop')
    await page.waitForSelector('#home.mapped')
    assert.equal(await page.locator('body').getAttribute('data-station'),'03')
    await page.evaluate(()=>Promise.all([...document.images].filter(x=>x.src).map(x=>x.decode())))
    assert.deepEqual(issues,[])
    console.log('PASS',path===single?'author':path===reader?'reader':'zip ('+Object.keys(archive).length+' files)',engine)
    await page.close()
  }
}finally{await browser.close();await rm(checkout,{force:true,recursive:true})}
