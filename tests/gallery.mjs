import {checkBrowser} from './browser.mjs'
import config from '../site.config.json' with {type:'json'}
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {readFile,mkdir} from 'node:fs/promises'
async function compare(screen,png,label,expected){
  const meta=await sharp(png).metadata(),w=meta.width,h=meta.height
  assert.equal(meta.format,'png')
  assert.equal(Math.max(w,h),1920)
  assert(Math.abs(expected.width*h/expected.height-w)<=1.15)
  const sample=data=>sharp(data).removeAlpha().resize(390,264,{fit:'fill'}).blur(1.47).raw().toBuffer()
  const [a,b]=await Promise.all([sample(screen),sample(png)])
  let sum=0,worst=0
  for(let y=0;y<264;y+=33)for(let x=0;x<390;x+=39){
    let diff=0
    for(let yy=y;yy<y+33;yy++)for(let j=(390*yy+x)*3;j<(390*yy+x+39)*3;j++)diff+=Math.abs(a[j]-b[j])
    sum+=diff
    worst=Math.max(worst,diff/(39*33*3))
  }
  const mean=sum/a.length
  console.log(label,'取景与导出图平均、局部峰值差',mean.toFixed(2),worst.toFixed(2))
  if(process.env.TEST_PRINTS){
    await mkdir('.work/v2',{recursive:true})
    const out='.work/v2/'+process.env.TEST_PRINTS+'-'+label
    for(const [panel,src] of [['View',screen],['File',png]])await sharp(src).resize({width:Math.min(w,1200),height:900,fit:'inside'}).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(out+panel+'.jpg')
  }
  assert(mean<6&&worst<31,'导出画面有偏移或漏层')
}
await checkBrowser(async({page,name,at,key,size,get,drag,wait,path})=>{
  await at('gallery')
  const state=mode=>get('#gallery[data-stock="'+mode+'"]').waitFor()
  const seam=get('.compare-grip'),view=get('#viewfinder'),shutter=get('.shutter')
  const ready=async n=>{
    await get('.plate.depth-ready[data-site="'+n+'"]').waitFor()
    await get('.shutter:enabled').waitFor()
    assert.equal(await get('.plate').count(),1)
    assert.equal(await get('.filmstrip [aria-pressed=true]').getAttribute('aria-label'),await get('#photo-name').textContent())
  }
  const box=async node=>{
    const {x,y,width,height}=await node.boundingBox()
    return [x+width/2,y+height/2]
  }
  await state('raw');await ready(0)
  await key('c');await state('compare')
  await page.waitForFunction(()=>document.querySelector('.compare-grip').getAttribute('aria-valuenow')==='57')
  await page.waitForTimeout(312)
  const [x,y]=await box(seam)
  await drag(x,y,x+327,y)
  assert(Math.abs(Number(await seam.getAttribute('aria-valuenow'))-34)<1.1)
  const pos=await box(seam)
  await key('g')
  await get('.grid-lines').waitFor()
  await page.mouse.click(416,461)
  await get('.af-lock').waitFor()
  await page.mouse.dblclick(648,573)
  await get('#zoom').evaluate(el=>{if(el.value<1.86)throw Error('双击后未放大')})
  await drag(610,420,352,453)
  await key('+')
  await page.waitForFunction(()=>Number(document.querySelector('#zoom').value)>2)
  const next=await box(seam)
  assert(Math.abs(pos[0]-next[0])<=1)
  await key('x')
  await get('.gallery-hud').waitFor({state:'hidden'})
  await key('x')
  await key('g')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.documentElement.dataset.motion==='off')
  await page.addStyleTag({content:'body:not(:has(#capture[open])) :is(.gallery-hud,.nav,.utilities,.rail){opacity:0!important}'})
  const download=async kind=>{
    const btn=get('[data-save="'+kind+'"]:enabled')
    await btn.waitFor()
    const [file]=await Promise.all([page.waitForEvent('download'),btn.click()])
    assert.match(file.suggestedFilename(),new RegExp('^'+config.name+'-0[123]-[a-z-]+[.]png$'))
    return readFile(await file.path())
  }
  const capture=async (label,mount=false)=>{
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
    const reference=await view.screenshot()
    const dimensions=await view.boundingBox()
    await shutter.click()
    await get('#capture[open]').waitFor()
    const file=await download('plain')
    await compare(reference,file,name+label,dimensions)
    if(mount){
      const print=await download('mounted'),frame=await sharp(file).metadata(),info=await sharp(print).metadata()
      const left=Math.round(.042*Math.min(frame.width,frame.height))
      const ctx=await sharp(print).extract({left,top:left,width:frame.width,height:frame.height}).removeAlpha().raw().toBuffer()
      assert(ctx.equals(await sharp(file).removeAlpha().raw().toBuffer()),'装裱改变了成片区域')
      assert(info.height>frame.height+left*2)
      assert.equal(info.width,frame.width+left*2)
    }
    await key('Escape')
    await get('#capture').waitFor({state:'hidden'})
  }
  await capture('compare',true)
  await key('r');assert.equal(await get('#zoom').inputValue(),'1')
  await key('l');await state('raw')
  await key('ArrowRight');await ready(1)
  await capture('raw')
  await key('l');await state('depth')
  await capture('depth')
  await key('+');await key('+')
  await wait(671)
  const readFilm=()=>get('.film').evaluate(el=>[el.style.transform,el.dataset.optical])
  const focus=await readFilm()
  await key('b')
  await get('.plate.in-place[data-source="painting"]').waitFor()
  await ready(1)
  assert.deepEqual(await readFilm(),focus,'切换原画改变了取景倍率或中心')
  assert.equal(await get('[data-action=artwork]').getAttribute('aria-pressed'),'true')
  await capture('painting',true)
  await key('v')
  await get('.neg-glass .scene-art').first().waitFor()
  await key('v');await get('#negatives').waitFor({state:'hidden'})
  await key('b')
  await get('.plate.in-place[data-source="still"]').waitFor()
  await ready(1)
  assert.deepEqual(await readFilm(),focus)
  await key('r')
  await size(390,844)
  await get('[data-tray=camera-palette]').tap()
  await get('[data-action=artwork]').tap()
  await get('.plate.in-place[data-source="painting"]').waitFor()
  await get('[data-film=press]').tap();await state('press')
  await get('.filmstrip button').nth(2).tap();await ready(2)
  assert(await get('[data-action=artwork]').isHidden())
  await capture('press',true)
  await key('c');await state('compare')
  await drag(260,375,104,399)
  await capture('phone')
  await key('Escape')
  await path('home')
  console.log('四种取景、拖动、手势、放大、原图与带边框相纸通过')
})
