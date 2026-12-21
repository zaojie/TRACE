import {checkBrowser} from './browser.mjs'
import {levels,viewBox} from '../src/frame-review.js'
import {stations} from '../src/corridor.js'
import assert from 'node:assert/strict'

let checks=0
for(const longest of [1920,1280,1024,720])for(let k=1;k<=longest;k++)for(const [w,h]of [[k,longest],[longest,k]]){
  const {start,top,width,height,place,chart}=viewBox({width:w,height:h})
  const ratio=Math.min(693/w,450/h)
  assert(width>0&&height>0&&start>=0&&top>=0)
  assert.ok(Math.abs(width-w*ratio)<1&&Math.abs(height-h*ratio)<1)
  assert.ok(start+width<place&&top+height<=450)
  assert.ok(chart>=155&&place+chart<=900)
  checks++
}
const rgb=new Uint8Array([255,0,0,255,0,255,255,255,191,0,244,255,0,144,34,255])
const bins=levels(rgb)
assert.deepEqual([bins[0][0],bins[0][47],bins[1][36],bins[1][0],bins[2][61],bins[2][8]],[2,1,1,2,1,1])
console.log('PASS 统计独立 RGB 通道，画幅几何校验',checks)

await checkBrowser(async({page,at,path,get,key,size,surface})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    // 只观察展台接收的回放小样。
    window.received=0
    function review(image){
      if(image?.width===900&&image?.height===450){
        window.received++
        window.displayed=image
      }
    }
    const proto=CanvasRenderingContext2D.prototype
    const put=proto.putImageData
    proto.putImageData=function(data,...args){
      if(this.canvas.height===518)review(data)
      return put.call(this,data,...args)
    }
    if(typeof Worker==='function'){
      const post=Worker.prototype.postMessage
      Worker.prototype.postMessage=function(msg,...args){
        if(msg?.op==='review')review(msg.args[0])
        return post.call(this,msg,...args)
      }
    }
  })
  await at('gallery')
  const go=async n=>{
    await page.evaluate(n=>location.hash=n,n)
    await path(n)
  }
  let mode
  const turn=get('.screen-turn')
  for(const [index,[w,h,n,k]] of [[1040,1024,0,'press'],[390,844,1,'raw'],[1440,900,2,'compare']].entries()){
    if(index)await go('gallery')
    await size(w,h)
    await get('.filmstrip button').nth(n).click()
    await get('.plate.depth-ready[data-site="'+n+'"]').waitFor()
    await get('[data-film="'+k+'"]').evaluate(el=>el.click())
    await get('.shutter:enabled').click()
    await get('[data-save=plain]:enabled').waitFor()
    const [width,height]=await get('.print-meta').textContent().then(t=>t.match(/\d+/g).slice(-2).map(Number))
    const box=viewBox({width,height})
    await get('#contact-print').evaluate((src,{box,width,height})=>{
      const canvas=document.createElement('canvas')
      canvas.width=900;canvas.height=450
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
      ctx.imageSmoothingQuality='high'
      const frame=document.createElement('canvas')
      frame.width=width;frame.height=height
      const x=(src.width-width)*.5
      frame.getContext('2d',{alpha:false}).drawImage(src,x,x,width,height,0,0,width,height)
      ctx.drawImage(frame,box.start,box.top,box.width,box.height)
      window.reference=ctx.getImageData(0,0,900,450)
    },{width,height,box})
    await key('Escape')
    await go('projects')
    await get('#model-dots button').first().click()
    await get('#model-view:is([data-renderer="main"],[data-renderer="worker"],[data-renderer="still"])').waitFor()
    mode=await get('#model-view').getAttribute('data-renderer')
    if(surface!=='still'&&process.env.REQUIRE_GPU)assert.notEqual(mode,'still')
    if(mode==='still'){
      assert.ok(!await turn.count())
      assert.equal(await page.evaluate(()=>window.received),0)
      continue
    }
    await turn.waitFor()
    assert.equal(await turn.locator('b').textContent(),stations[n].name)
    assert.equal(await page.evaluate(()=>window.received),index+1)
    const diff=await page.evaluate(({start,top,width,height})=>{
      const a=window.reference.data,b=window.displayed.data
      let sum=0
      for(let y=top;y<top+height;y++)for(let x=start;x<start+width;x++)for(let k=0;k<3;k++){
        const p=(y*900+x)*4+k
        sum+=Math.abs(a[p]-b[p])
      }
      return sum/(3*width*height)
    },box)
    console.log(width,height,mode,'相纸与背屏像素差',diff)
    assert.ok(diff<.1)
    await turn.tap()
    await get('#six-views [data-direction="2"][aria-pressed=true]').waitFor({state:'attached'})
    assert.equal(await turn.locator('strong span').textContent(),'转回正面')
    await turn.focus();await key('Enter')
    await get('#six-views [data-direction="0"][aria-pressed=true]').waitFor({state:'attached'})
    await key('c');assert.ok(!await turn.count());await key('r')
    await turn.waitFor()
    assert.equal(await page.evaluate(()=>window.received),index+1)
  }
  await page.reload()
  await get('#model-view:is([data-renderer="main"],[data-renderer="worker"],[data-renderer="still"])').waitFor()
  assert.equal(await turn.count(),0)
  assert.equal(await page.evaluate(()=>window.received),0)
  console.log('PASS 切换三站、翻转、刷新后清空',mode)
})
