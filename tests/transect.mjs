import {checkBrowser} from './browser.mjs'
import {relief,resolution} from '../src/altitude.js'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'

async function verify(buffer,site,row){
  const {data,info}=await sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height,info.channels],[2000,2800,3])
  const stride=resolution+1
  const {heights}=relief(site)
  let verified=0
  for(let j=0;j<stride;j++){
    const x=Math.round(4*(24+452*j/resolution))
    const y=Math.round(4*(479-167*heights[stride*row+j]))
    for(let k=y-3;k<=y+3;k++){
      const i=(k*info.width+x)*3
      if(data[i]>=220&&data[i+1]>187&&data[i+2]<84){verified++;break}
    }
  }
  console.log('  地点',site+1,'剖线',row,'成品黄线',verified+'/'+stride)
  assert.equal(verified,stride)
}
await checkBrowser(async({page,name,surface,at,key,get,path,drag,size,wait,settle})=>{
  await at('home')
  const panel=get('#transect'),pad=get('#section-line'),field=get('.section-terrain')
  const ready=async()=>{
    await get('#transect[open]').waitFor()
    await get('.section-terrain[data-surface]').waitFor({timeout:15000})
    await settle('#transect',true)
    if(surface==='still')assert.equal(await field.getAttribute('data-surface'),'line')
  }
  await get('.cross-section').click()
  await ready()
  await page.waitForFunction(()=>document.querySelector('#section-line').value==='77')
  await wait(220)
  await drag(970,435,1022,532)
  assert(Number(await pad.inputValue())>83)
  await get('.section-touch').focus()
  await key('ArrowUp')
  await key('r')
  await key('Escape')
  await panel.waitFor({state:'hidden'})
  await key('g')
  const cut=get('.chart-head [data-open=transect]')
  assert.equal(await cut.isVisible(),true)
  await cut.click()
  await ready()
  const mode=await field.getAttribute('data-surface')
  const transform=()=>get('.section-base').evaluate(el=>el.style.transform)
  const prev=await transform()
  await drag(743,236,896,182)
  await wait(144)
  assert.notEqual(await transform(),prev)
  await key('v')
  await panel.waitFor({state:'hidden'})
  await key('Escape')
  assert.equal(await get('.launch').getAttribute('href'),'#log')
  for(let i=0;i<3;i++){
    if(i===1){await size(390,844);await page.emulateMedia({reducedMotion:'reduce'})}
    if(i===2)await size(844,390)
    await key('v');await ready()
    await key(String(i+1))
    assert.equal(await panel.getAttribute('data-site'),String(i))
    for(const dir of ['plan','front','axon']){
      const button=get('[data-view='+dir+']')
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'),'true')
    }
    const row=[1,64,127][i]
    await pad.fill(String(row))
    assert.equal(await pad.inputValue(),String(row))
    const current=await get('.section-row output').textContent()
    assert.equal(Number(current),row)
    await get('#imprint').click()
    await path('ideas')
    assert.equal(await get('.idea-count b').textContent(),'03')
    assert(await get('.original-ridge').isVisible())
    const sample=i+'/'+row
    assert.equal(await get('.sheet[data-order="0"] [data-sample]').getAttribute('data-sample'),sample)
    await get('[data-tray=press-controls]').click()
    await get('#exposure').fill('51')
    await key('Escape')
    await key('x');await get('#poster[open]').waitFor()
    await settle('#poster',true)
    assert.equal(await get('.full-poster [data-sample]').getAttribute('data-sample'),sample)
    const [download]=await Promise.all([page.waitForEvent('download'),get('.print-save').click()])
    assert(download.suggestedFilename().endsWith('-'+row+'-51.png'))
    const parts=[]
    for await(const part of await download.createReadStream())parts.push(part)
    const buffer=Buffer.concat(parts)
    await verify(buffer,i,row)
    if(process.env.KEEP_PROOFS){
      await mkdir('.work/v2',{recursive:true})
      await sharp(buffer).resize(860).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile('.work/v2/'+process.env.KEEP_PROOFS+'-'+name+i+'.jpg')
    }
    await key('Escape')
    await get('#poster').waitFor({state:'hidden'})
    await key('ArrowRight');await key('ArrowLeft')
    assert.equal(await get('.sheet[data-order="0"] [data-sample]').count(),1)
    await get('.original-ridge').tap()
    assert.equal(await get('.sheet [data-sample]').count(),0)
    await key('Escape');await path('home')
  }
  console.log('PASS',mode,'实景剖切、自由视角、制版、导出和恢复原版')
})
