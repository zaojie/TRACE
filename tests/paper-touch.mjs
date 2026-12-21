import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

// 屏幕包围框含有倾斜纸面外部。让引擎投影九个局部锚点，测可见正面实际命中项。
function probes(el){
  const points=[]
  for(const x of [9,50,91])for(const y of [9,50,91]){
    const marker=document.createElement('b')
    marker.style.cssText='position:absolute;left:'+x+'%;top:'+y+'%;width:0;height:0;pointer-events:none;'
    el.appendChild(marker)
    const {left,top}=marker.getBoundingClientRect()
    marker.remove()
    const target=document.elementFromPoint(left,top)
    points.push({x,y,left,top,order:target?.closest('.sheet')?.dataset.order,hit:target?.classList.value})
  }
  return points
}

await checkBrowser(async({at,key,size,page,settle,get,wait})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('ideas')
  const front=get('.sheet[data-order="0"]'),deck=get('.poster-deck')
  const next=get('.study-items button')
  let samples=0,taps=0
  const accept=async el=>{
    const points=await el.evaluate(probes)
    assert.deepEqual(points.filter(p=>p.order!=='0'),[],JSON.stringify(page.viewportSize()))
    samples+=points.length
    return points
  }
  if(process.env.TRACE){
    page.on('console',msg=>{if(msg.text().startsWith('Event'))console.log(msg.text())})
    await page.evaluate(()=>{
      for(const event of ['pointerdown','pointerup','pointercancel','lostpointercapture','click'])
        document.addEventListener(event,e=>console.log('Event',event,e.clientX,e.clientY,e.target?.tagName,e.target?.classList.value,e.target?.closest('.sheet')?.dataset.order,document.querySelector('#poster').open),true)
    })
  }
  const open=async p=>{
    if(process.env.TRACE)console.log(page.viewportSize(),p)
    await page.touchscreen.tap(p.left,p.top)
    await get('#poster[open]').waitFor({timeout:2000})
    await key('Escape');await get('#poster').waitFor({state:'hidden'})
    taps++
  }
  for(const [width,height] of [[1440,900],[390,844],[844,390],[834,1194]]){
    await size(width,height)
    for(let i=0;i<8;i++){
      await next.nth(i).tap()
      await settle('.poster-deck',true)
      assert.equal(await front.getAttribute('data-index'),String(i))
      const points=await accept(front)
      if(i===0)await open(points[4])
      if(i===3)await open(points[8])
    }
    const edge=await deck.evaluate(el=>{
      const box=el.querySelector('[data-order="0"]').getBoundingClientRect()
      for(let y=box.top+.16*box.height;y<box.bottom-.1*box.height;y+=5){
        for(let x=Math.min(innerWidth-4,box.right+.28*box.width);x>box.right-.3*box.width;x-=3){
          const sheet=document.elementFromPoint(x,y)?.closest('.sheet')
          if(sheet&&+sheet.dataset.order>0&&document.elementFromPoint(x-2,y)?.closest('.sheet')===sheet&&
            document.elementFromPoint(x+2,y)?.closest('.sheet')===sheet)return {x,y,id:sheet.dataset.index}
        }
      }
    })
    if(edge){
      await page.touchscreen.tap(edge.x,edge.y)
      assert.equal(await front.getAttribute('data-index'),edge.id)
      taps++
    }else if(width===1440)assert.fail('后排纸张应有可点击的露出边')
    await key('c')
    await get('.press-sections').waitFor()
    await wait(60)
    for(let i=0;i<3;i++){
      await key(String(i+1));await settle('.poster-deck',true)
      assert.equal(await deck.getAttribute('data-plate'),String(i))
      const paper=front.locator('.impression[data-colour="'+i+'"]')
      const [point]=(await paper.evaluate(probes)).filter(p=>p.x===50&&p.y===50)
      assert.equal(point.order,'0')
      await page.touchscreen.tap(point.left,point.top)
      assert.equal(await deck.getAttribute('data-plate'),'-1')
      taps++
    }
    await key('c')
  }
  console.log('PASS',samples,'个纸面投影点和',taps,'次纸面点按')
})
