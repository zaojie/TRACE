import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
const paperName=i=>i<0?'静态预览':'前右后左顶底'[i]+'视图'
const detail=[['相机','九片','I/O','雪线','挂带','热靴','仓盖'],['磁带','A 面','盖板','B 面','定位块','卡舌','铜簧'],['终端','信号锁定','连接','电池','挂绳','声道','底托'],
  ['网轮','观测桅杆','隔热层','通信盘','轮辐','六行七列','转向节'],
  ['内圈','子午圈','驱动旋钮','背圈','配重','啮合','减振脚']]
import assert from 'node:assert/strict'

await checkBrowser(async({page,get,at,size,key,drag})=>{
  // 单独强制关闭硬件绘图，保证整套测试也一直覆盖六面线稿。
  await page.addInitScript(()=>{
    window.Worker=undefined
    const fn=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return String(kind).startsWith('webgl')?null:fn.call(this,kind,...args)
    }
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('projects')
  const picture=get('#model-view.fallback')
  await picture.waitFor()
  const verify=async(model,face)=>{
    assert.ok((await get('#model-description').textContent()).includes(detail[model][face+1]))
    assert.ok((await picture.getAttribute('aria-label')).includes(paperName(face)))
    assert.equal(await get('.proof-return').isVisible(),face>=0)
    if(face>=0)assert.equal(await get('#six-views [data-direction="'+face+'"]').getAttribute('aria-pressed'),'true')
  }
  const seen=new Set()
  for(let n=0;n<5;n++){
    await size(...[[1440,900],[390,844],[1440,900],[320,480],[844,390]][n])
    await get('#model-dots button').nth(n).tap()
    for(let face=-1;face<6;face++){
      await verify(n,face)
      seen.add(await get('#model-description').textContent())
      await picture.tap()
    }
    await verify(n,-1)
    const rect=await picture.boundingBox()
    const x=rect.x+rect.width*.5,y=rect.y+rect.height*.5
    await drag(x,y,x+92,y-6);await verify(n,5)
    await drag(x,y,x,y+66);await verify(n,5)
    await drag(x,y,x-110,y+8);await verify(n,-1)
    await picture.focus()
    await key('d');await verify(n,0)
    await key('Enter');await verify(n,1)
    await key('Space');await verify(n,2)
    await key('a');await verify(n,1)
    await key('v')
    await get('#projections[open] [data-direction="5"]').tap()
    await verify(n,5)
    await get('.proof-return').tap()
    await verify(n,-1)
  }
  assert.equal(seen.size,35)
  assert.equal(await get('.model-travel').isVisible(),false)
  await get('#model-dots button').first().tap()
  await picture.tap()
  const problems=[]
  for(const [w,h] of sizes){
    await size(w,h)
    const errors=await page.evaluate(async()=>{
      await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)))
      const problems=[]
      for(const b of document.querySelectorAll('.proof-return,.cube-key,#model-dots button')){
        const r=b.getBoundingClientRect()
        if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(b.className||b.title)
      }
      const d=document.querySelector('#model-description').getBoundingClientRect()
      const b=document.querySelector('.cube-key').getBoundingClientRect()
      const e=document.querySelector('.proof-return').getBoundingClientRect()
      const p=document.querySelector('.model-print').getBoundingClientRect()
      const a=document.querySelector('#model-view').getBoundingClientRect()
      if(b.y+1<d.bottom||e.y+3<b.bottom&&e.x+e.width>b.x)problems.push('说明与控制')
      if(p.width>a.width+1||p.height>a.height+1)problems.push('超出')
      return problems
    })
    if(errors.length)problems.push([w,h,errors])
  }
  assert.deepEqual(problems,[])
  console.log('PASS 35 张静态视图与说明，回转、横拖、键盘、触摸与',sizes.length,'种画幅')
})
