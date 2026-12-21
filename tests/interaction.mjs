import {chromium,firefox,webkit} from 'playwright-core'
import {start} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import config from '../site.config.json' with {type:'json'}

const {server,url}=await start()
const engines={chrome:chromium,msedge:chromium,firefox,webkit}
const targets=(process.env.TARGETS||'chrome').split(',')
const sha=b=>createHash('sha256').update(b).digest('hex')
const hashFile=pathToFileURL(resolve(process.env.ENTRY||'index.html')).href

const waitForScreen=(page,screen)=>page.waitForFunction(id=>{
  const screens=document.querySelectorAll('.screen:not([hidden])')
  return screens.length===1&&screens[0].id===id&&screens[0].classList.contains('current')&&!screens[0].inert&&document.body.dataset.page===id&&document.querySelector('[aria-current=page]')?.dataset.link===id
},screen)
async function drag(page,selector,dx,dy){
  const rect=await page.locator(selector).boundingBox()
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
  await page.mouse.down()
  await page.mouse.move(rect.x+rect.width/2+dx,rect.y+rect.height/2+dy,{steps:6})
  await page.mouse.up()
}
async function run(browser,kind,{file=false,offline=false,compact=false,webgl=false}={}){
  const devices=compact?{viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1440,height:900}}
  const test=await browser.newContext({...devices,reducedMotion:compact?'reduce':'no-preference',offline,locale:'zh-CN'})
  const page=await test.newPage()
  const problems=[],external=[]
  if(!webgl)await page.addInitScript(()=>{
    window.Worker=undefined
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,opts){
      return String(kind).startsWith('webgl')?null:get.call(this,kind,opts)
    }
  })
  page.setDefaultTimeout(13000)
  page.on('pageerror',e=>problems.push(e.stack||e.message))
  page.on('requestfailed',r=>{if(!r.failure()?.errorText?.match(/ABORT|cancelled|canceled/i))problems.push(r.url()+' '+r.failure()?.errorText)})
  page.on('response',r=>{if(r.status()>=400)problems.push(r.url()+' '+r.status())})
  page.on('request',r=>{
    const allowed=process.env.ENTRY?.endsWith(config.name+'.html')?[hashFile,'blob:','data:']:[url,'file:','blob:','data:']
    if(!allowed.some(prefix=>r.url().startsWith(prefix)))external.push(r.url().slice(0,220))
  })
  const loc=s=>page.locator(s)
  const click=s=>compact?loc(s).tap():loc(s).click()
  const press=k=>page.keyboard.press(k)
  const via=async id=>{
    if(!await loc('[data-link='+id+']').isVisible())await press('n')
    await click('[data-link='+id+']')
  }
  const tools=async panel=>{
    if(!await loc('#'+panel).isVisible())await click('[data-tray='+panel+']')
  }
  const name=s=>loc(s).textContent()
  const state=async(s,v)=>assert.equal(await loc(s).getAttribute('aria-pressed'),String(v),s)
  const at=async id=>{await waitForScreen(page,id);assert.equal(await loc('dialog[open]').count(),0)}
  const address=file?hashFile:url
  const label=kind+' '+(file?'file://':url)+(compact?' phone':' desktop')+(webgl?' GPU':' still')
  console.log(label)
  try{
    await page.goto(address)
    await at('home')
    assert.equal(await name('#route-title'),'海岸环线')
    await click('.enter-site')
    await page.evaluate(()=>document.fonts.ready)
    const loadedFonts=await page.evaluate(async()=>{
      await Promise.all([document.fonts.load('800 24px FieldSC','档案'),document.fonts.load('650 28px Anybody','ARCHIVE')])
      return [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)
    })
    for(const font of ['FieldSC','Anybody'])assert.ok(loadedFonts.includes(font),font+' failed to load')
    await page.waitForFunction(()=>document.querySelector('.site-still').naturalWidth>1000)
    assert.equal(await loc('.plate').count(),0)
    assert.equal(await loc('#model-view canvas').count(),0)
    assert.ok(!await loc('#audio').isChecked())
    await click('.stop-names [data-locations="1"]')
    assert.equal(await name('#scene-n'),'02')
    await click('.stop-names [data-locations="0"]')
    await page.waitForFunction(()=>document.querySelector('#home').dataset.climate==='01'&&document.querySelector('#scene-name').textContent.includes('雪线'))
    await click('.launch');await at('log')
    await press('Escape');await at('home')
    await click('.nav-trigger')
    await loc('#terminal[open]').waitFor()
    if(!compact){
      await page.waitForTimeout(630)
      assert.equal(await name('.dial-label strong'),'项目档案')
      await loc('#terminal [data-place="2"]').hover()
      await page.waitForFunction(()=>document.querySelector('.dial-label strong').textContent==='影像记录')
      await press('Enter');await at('gallery')
      await press('Escape');await at('home')
      await press('t');await loc('#terminal[open]').waitFor()
    }
    await click('#terminal [data-open=profile]')
    await loc('#profile[open]').waitFor()
    await press('Escape')
    assert.ok(await loc('#terminal').isVisible())
    await press('Escape')
    await loc('#terminal').waitFor({state:'hidden'})
    await click('.utilities [data-open=settings]')
    await loc('#settings[open]').waitFor()
    if(await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext))){
      await click('#audio');assert.ok(await loc('#audio').isChecked())
      await click('#audio');assert.ok(!await loc('#audio').isChecked())
    }else{
      assert.ok(await loc('#audio').isDisabled())
      assert.equal(await name('#sound-label'),'界面音效不可用')
    }
    if(!compact)await click('#reduce')
    assert.ok(await loc('#parallax').isDisabled())
    await click('#settings .action')
    await loc('#settings').waitFor({state:'hidden'})
    await click('.nav>.mark')
    await click('.profile-links [href="#ideas"]')
    await at('ideas')
    await click('.study-items button:nth-child(2)')
    assert.equal(await name('.idea-count b'),'02')
    await click('#poster-open')
    await click('#poster [data-cycle="1"]')
    assert.equal(await name('.idea-count b'),'03')
    assert.equal(await loc('#poster svg.print').getAttribute('aria-label'),'山脊剖面海报')
    await press('ArrowRight')
    assert.equal(await name('.idea-count b'),'04')
    assert.equal(await loc('#poster svg.print').getAttribute('aria-label'),'光圈叶片海报')
    for(const [n,title] of ['月相推演','月面车辙','卫星过境','晨昏分界'].entries()){
      await press('ArrowRight')
      assert.equal(await name('.idea-count b'),'0'+(n+5))
      assert.equal(await loc('#poster svg.print').getAttribute('aria-label'),title+'海报')
    }
    await press('ArrowRight')
    assert.equal(await name('.idea-count b'),'01')
    await press('Escape')
    await loc('#poster').waitFor({state:'hidden'})
    const front=loc('.sheet[data-order="0"]')
    const atRest=await front.boundingBox()
    const centre=[atRest.x+atRest.width/2,atRest.y+atRest.height/2]
    const top=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('.sheet')?.dataset.order,centre)
    assert.equal(top,'0','海报中心应由最上面的那张接收点击')
    await click('.sheet[data-order="0"]')
    await loc('#poster[open]').waitFor()
    await click('#poster [data-close]')
    await via('gallery');await at('gallery')
    await page.waitForFunction(()=>document.querySelectorAll('.plate').length===1&&document.querySelector('.scene-art').naturalWidth>1000&&document.querySelector('.scene-art').alt.includes('雪峰'))
    await tools('camera-palette')
    await click('[data-film=depth]')
    await click('.filmstrip button:nth-child(3)')
    assert.equal(await name('#photo-name'),'赤沙阵列')
    await tools('camera-palette')
    await click('[data-action=grid]')
    assert.ok(await loc('.grid-lines').isVisible())
    await click('[data-zoom="1"]')
    assert.equal(await name('#zoom-value'),'1.2×')
    const matrix=()=>loc('.film').evaluate(n=>n.style.transform)
    const start=await matrix()
    await drag(page,'#viewfinder',-90,-35)
    assert.notEqual(await matrix(),start)
    await tools('camera-palette')
    await click('[data-action=resetZoom]')
    assert.equal(await name('#zoom-value'),'1.0×')
    await click('.cleaner')
    assert.ok(await loc('.rail').isHidden())
    assert.ok(await loc('.grid-lines').isHidden())
    await click('.restore')
    assert.ok(await loc('.rail').isVisible())
    await via('projects');await at('projects')
    if(webgl){
      const canvas=loc('#model-view canvas')
      await canvas.waitFor()
      await loc('#model-view:is([data-renderer=main],[data-renderer=worker])').waitFor()
      // 在低速 GPU 上，点云初次采样与提交可能跨过多次 UI 更新。
      // 等到真正看到新像素，且减弱动态下连续两帧保持一致，仍须与上一状态不同。
      const viewHash=async previous=>{
        const end=Date.now()+11000
        let last=''
        do{
          await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
          const digest=sha(await canvas.screenshot())
          if(digest!==previous&&digest===last)return digest
          last=digest
        }while(Date.now()<end)
        throw Error('模型未在限定时间显示新的稳定画面')
      }
      const before=await viewHash()
      await drag(page,'#model-view',130,-36)
      const rotated=await viewHash(before)
      assert.notEqual(rotated,before)
      await tools('instrument')
      await click('[data-model=reset]')
      await click('[data-model=parts]');await state('[data-model=parts]',true)
      const separated=await viewHash(rotated)
      assert.notEqual(separated,before)
      await tools('instrument')
      await click('[data-model=cloud]');await state('[data-model=cloud]',true)
      const cloud=await viewHash(separated)
      assert.notEqual(separated,cloud)
      await loc('#model-view').focus();await press('w')
      assert.notEqual(await viewHash(cloud),cloud)
      await tools('instrument')
      await click('[data-model=reset]')
      await state('[data-model=cloud]',false);await state('[data-model=parts]',false)
      await tools('instrument')
      await click('[data-model=auto]');await state('[data-model=auto]',true)
      await drag(page,'#model-view',60,15);await state('[data-model=auto]',false)
    }else{
      await page.waitForFunction(()=>document.querySelector('#model-view.fallback #model-still')?.naturalWidth>0)
      assert.ok(await loc('[data-model=parts]').isHidden())
      assert.ok(await loc('[data-tray=instrument]').isHidden())
      assert.ok(await loc('.cube-key').isVisible())
      await click('.cube-key')
      await loc('#projections[open]').waitFor()
      await press('Escape')
      await loc('#projections').waitFor({state:'hidden'})
    }
    assert.equal(await name('#model-title'),'NODE')
    await press('ArrowLeft')
    assert.equal(await name('#model-title'),'TAPE')
    await click('#model-dots button:nth-child(3)')
    assert.equal(await name('#model-title'),'NODE')
    if(!webgl)await page.waitForFunction(()=>{const e=document.querySelector('#model-still');return e.alt.includes('便携终端')&&e.naturalWidth>0})
    if(webgl){
      const lost=await loc('#model-view canvas').evaluate(c=>{
        if(c.parentElement.dataset.renderer==='worker')return false
        const extension=c.getContext('webgl2').getExtension('WEBGL_lose_context')
        extension?.loseContext();return !!extension
      })
      if(lost)await page.waitForFunction(()=>document.querySelector('#model-view.fallback #model-still')?.naturalWidth>0)
    }
    await press('Escape');await at('home')
    await press('t');await loc('#terminal[open]').waitFor()
    await press(compact?'ArrowRight':'ArrowDown');await press('Enter');await at('ideas')
    if(!compact){
      await page.goBack();await at('home')
      await page.goForward();await at('ideas')
      await page.reload();await at('ideas')
      assert.ok(await loc('#reduce').isChecked())
      await click('.utilities [data-open=settings]')
      await click('#reduce');await click('#settings .action')
      await via('home');await at('home')
      await page.evaluate(()=>{for(const id of ['gallery','projects','home','ideas','gallery'])document.querySelector('[data-link='+id+']').click()})
      await at('gallery')
      await page.waitForTimeout(280)
      assert.equal(await loc('.screen:not([hidden])').count(),1)
      assert.ok(await loc('.wipe').isHidden())
      await press('ArrowUp');await at('ideas')
      await press('Escape');await at('home')
      await press('x');assert.ok(await loc('.rail').isHidden())
      await press('Escape');assert.ok(await loc('.rail').isVisible())
    }
    assert.deepEqual(problems,[])
    assert.deepEqual(external,[])
    console.log('PASS '+label)
  }catch(e){
    console.log('FAIL',page.url(),problems,external)
    console.log(await page.evaluate(()=>(['html','body','#app','#main','.screen.current','.sheet[data-order="0"]'].map(s=>{const n=document.querySelector(s),b=n?.getBoundingClientRect();return [s,n?.scrollLeft,n?.scrollTop,b?.x,b?.y]}))))
    await page.screenshot({path:'.work/failed-'+kind+'.png'}).catch(()=>{})
    throw e
  }finally{await test.close()}
}
try{
  for(const kind of targets){
    const engine=engines[kind]
    const browser=await engine.launch(engine===chromium?{channel:kind,args:['--enable-unsafe-swiftshader']}: {})
    try{
      console.log('Browser',browser.version())
      await run(browser,kind,{webgl:engine===chromium&&!process.env.STILL,file:!!process.env.ENTRY,offline:!!process.env.ENTRY})
      await run(browser,kind,{compact:true,...(engine===chromium||process.env.ENTRY?{file:true,offline:true}:{})})
      if(engine===chromium&&process.env.EXTENDED){
        await run(browser,kind,{file:true,offline:true,compact:true,webgl:true})
      }
    }finally{await browser.close()}
  }
}finally{server.close()}
