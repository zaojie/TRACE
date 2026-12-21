import {checkBrowser} from './browser.mjs'
import config from '../site.config.json' with {type:'json'}
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'

async function compare(preview,file,i,name){
  const meta=await sharp(file).metadata()
  assert.deepEqual([meta.width,meta.height,meta.format],[2000,2800,'png'])
  // 低通滤波避免把四倍采样后更平滑的像素当成丢字。另对每个局部检查亮度偏差。
  const flat=buffer=>sharp(buffer).removeAlpha().resize(500,700,{fit:'fill'}).blur(2.25).raw().toBuffer()
  const [a,b]=await Promise.all([flat(preview),flat(file)])
  let mean=0,peak=0
  for(let y=0;y<700;y+=50)for(let x=0;x<500;x+=50){
    let diff=0
    for(let yy=y;yy<y+50;yy++)for(let j=(500*yy+x)*3;j<(500*yy+x+50)*3;j++)diff+=Math.abs(a[j]-b[j])
    mean+=diff
    peak=Math.max(peak,diff/7500)
  }
  mean/=a.length
  console.log(i,'纸面与输出差值',mean.toFixed(2),peak.toFixed(2))
  if(process.env.TEST_PRINTS){
    await mkdir('.work/v2',{recursive:true})
    const panels=await Promise.all([preview,file].map(async (buf,index)=>({input:await sharp(buf).resize(600,840).png().toBuffer(),left:index*600,top:0})))
    await sharp({create:{width:1200,height:840,channels:3,background:'#fff'}}).composite(panels)
      .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('.work/v2/'+process.env.TEST_PRINTS+'-'+name+i+'.jpg')
  }
  assert(mean<8&&peak<42,'需检查下载的图像、字体和边界')
}

await checkBrowser(async({page,name,at,key,size,get,drag,wait,settle,path})=>{
  await at('ideas')
  const current=async n=>{
    assert.equal(await get('.sheet[data-order="0"]').getAttribute('data-index'),String(n))
    assert.equal(await get('#idea-name').textContent(),['地形拓印','信号采集','山脊剖面','光圈叶片','月相推演','月面车辙','卫星过境','晨昏分界'][n])
  }
  await current(0)
  const range=get('#exposure'),poster=get('.full-poster svg.print'),dial=get('.ink-play')
  assert.equal(await get('.impression').count(),12)
  await get('[data-tray=press-controls]').click()
  await dial.click()
  await key('Escape')
  assert.equal(await dial.getAttribute('aria-pressed'),'false')
  const value=await range.inputValue()
  await wait(250)
  assert.equal(await range.inputValue(),value)
  await key('c');await get('.press-sections').waitFor()
  for(let i=0;i<3;i++){
    await key(String(i+1))
    assert.equal(await get('.press-sections [aria-pressed=true]').getAttribute('data-ink'),String(i))
  }
  await key('Escape')
  assert.equal(await get('.press-sections [aria-pressed=true]').count(),0)
  await key('Escape')
  await get('.press-sections').waitFor({state:'hidden'})
  await settle('.poster-deck',true)
  await wait(411)
  const box=await get('.sheet[data-order="0"]').boundingBox()
  const x=box.x+box.width*.5,y=box.y+box.height*.5
  await drag(x,y,x-133,y+4);await current(1)
  await settle('.poster-deck',true)
  await drag(x,y,x+13,y-120)
  await get('.press-sections').waitFor()
  await drag(x,y,x-9,y+162)
  await get('.press-sections').waitFor({state:'hidden'})
  await key('ArrowLeft');await current(0)
  for(let i=0;i<8;i++){
    await get('.study-items button').nth(i).click()
    await current(i)
    assert.equal(await get('.sheet:not([hidden]) .impression').count(),12)
    await get('[data-tray=press-controls]').click()
    await range.fill('72')
    await key('Escape')
    assert.equal(await range.inputValue(),'72')
    await key('x')
    await poster.waitFor()
    await settle('#poster',true)
    assert.equal(await get('#poster svg.print').count(),1)
    await key('z')
    await get('.loupe').waitFor()
    await key('d')
    await key('w')
    await key('z')
    assert.equal(await get('.loupe').isVisible(),false)
    const preview=await poster.screenshot()
    const [download]=await Promise.all([page.waitForEvent('download'),get('.print-save').click()])
    assert.match(download.suggestedFilename(),new RegExp('^'+config.name+'-.*-72[.]png$'))
    const result=await download.createReadStream(),parts=[]
    for await(const part of result)parts.push(part)
    await compare(preview,Buffer.concat(parts),i,name)
    await key('Escape');await get('#poster').waitFor({state:'hidden'})
    await get('#poster-open').focus()
  }
  await size(390,844)
  await settle('.poster-deck',true)
  await get('[data-tray=press-controls]').tap()
  await get('.ink-split').tap();await get('.press-sections').waitFor()
  await get('[data-ink="2"]').tap()
  await get('.join-plates').tap()
  await get('#poster-open').tap()
  await poster.waitFor()
  await key('ArrowRight')
  await current(0)
  await settle('#poster',true)
  await get('.full-poster').tap()
  await get('.loupe').waitFor()
  await key('Escape')
  await get('.loupe').waitFor({state:'hidden'})
  assert.equal(await get('#poster').isVisible(),true)
  await key('Escape')
  await path('ideas')
  assert.equal(await range.inputValue(),'72')
  await page.emulateMedia({reducedMotion:'reduce'})
  // 先等系统设置回调到达。关闭抽屉本身也会让播放键不再显示。
  await get('html[data-motion=off]').waitFor({state:'attached'})
  await get('.ink-play').waitFor({state:'hidden'})
  await key('c');await get('.press-sections').waitFor()
  assert.equal(await get('.poster-deck').evaluate(el=>parseFloat(el.style.getPropertyValue('--spread'))),1)
  await key('Escape');await key('Escape')
  await path('home')
  await key('ArrowRight')
  await get('[data-climate="02"]').waitFor({state:'attached'})
  await get('[data-link="ideas"]').click()
  await path('ideas')
  assert((await get('.compact-note').textContent()).includes('海岸环线'))
  assert((await get('.sheet[data-index="0"]').textContent()).includes('COAST'))
  console.log('真实高度联动、分版、方向键、触摸检视和八张 PNG 均通过')
})
