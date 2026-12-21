import {checkBrowser} from './browser.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({get,at,page,wait,size})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('log')
  const slot=get('#note-text')
  if(!await slot.count()){
    assert(await get('#log.reader').count())
    console.log('访客页无编辑器')
    return
  }
  await get('.pick-notes:enabled').waitFor()
  // 模拟键盘对可视区高度、顶边和缩放的影响，并保留真实的布局视口与事件监听。
  await page.evaluate(()=>{
    const area=window.visualViewport
    let h=0,y=0,s=1
    Object.defineProperties(area,{
      height:{configurable:true,get:()=>h||innerHeight},
      offsetTop:{configurable:true,get:()=>y},
      scale:{configurable:true,get:()=>s}
    })
    window.maskKeyboard=([height,offset=0,zoom=1])=>{
      h=height;y=offset;s=zoom
      area.dispatchEvent(new Event('resize'))
      area.dispatchEvent(new Event('scroll'))
    }
  })
  const errors=[]
  let checks=0
  const fit=async args=>page.evaluate(async args=>{
    window.maskKeyboard(args)
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },args)
  for(const [w,h,spaces] of [[320,568,[129,167,231,239,240,241,254,269,270,271,287,290,316,356]],[390,844,[189,228,255,270,291,292,315,354,355,381,382,383,384,432,476]],[414,896,[318,437]],
    [568,320,[126,132,184,227]],[768,1024,[267,270,276,352,421,582]],[844,390,[141,210,269,270,290]]]){
    await size(w,h)
    await slot.focus()
    await slot.fill('在移动窗口中检查输入区、可见范围与保存。')
    for(const low of spaces)for(const lift of [0,26]){
      await fit([low,lift])
      const result=await page.evaluate(()=>{
        const a=visualViewport,problems=[]
        for(const q of ['#note-text','.note-privacy','.note-save']){
          const el=document.querySelector(q),b=el.getBoundingClientRect()
          if(!b.height||b.left< -1||b.right>innerWidth+1||b.top<a.offsetTop-1||b.bottom>a.height+a.offsetTop+1)
            problems.push([q,b.top,b.bottom])
          if(q!=='.note-privacy'&&!el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))
            problems.push([q,'命中失败'])
        }
        const header=document.querySelector('.log-station')
        if(!header.inert)problems.push('不能聚焦试打')
        if(a.height>=270){
          const top=header.getBoundingClientRect()
          if(top.height<65.9||top.top<a.offsetTop-1)problems.push(['纸面观察区',top.height])
          const input=document.querySelector('#note-text')
          if(input.clientHeight<58)problems.push('正文不足两行')
          if(document.querySelector('.log-feed').getBoundingClientRect().top<a.offsetTop+a.height-1)problems.push('记录露头')
        }
        return problems
      })
      checks++
      if(result.length)errors.push({w,h,low,lift,result})
    }
    await fit([spaces[0],0,1.4])
    assert.equal(await get('#log').getAttribute('data-keyboard'),null,'不可侵入放大阅读')
    await fit([0,0])
    await slot.blur()
    await wait(35)
    assert.equal(await get('#log').getAttribute('data-keyboard'),null)
    assert(await get('.log-stop').isVisible())
    assert(!await get('.log-station').evaluate(el=>el.inert))
  }
  assert.deepEqual(errors,[])
  console.log('PASS',checks,'组模拟软键盘高度与偏移，含放大和收起')
})
