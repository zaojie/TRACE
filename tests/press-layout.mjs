import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import assert from 'node:assert/strict'

await checkBrowser(async({page,at,key,get,size})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('ideas')
  const failures=[]
  const canvases=[...sizes,[775,560],[910,660],[911,660],[1101,866],[1450,840],[1450,1218],[2560,1650]]
  for(const stage of ['paper','moon','trail','split','solo','proof','lens']){
    if(['moon','trail','split'].includes(stage))await get('.study-items button').nth(({moon:4,trail:5,split:0})[stage]).click()
    if(stage==='paper')await get('.ink-play').evaluate(el=>el.hidden=false)
    if(stage==='split')await key('c')
    if(stage==='solo')await key('3')
    if(stage==='proof')await key('x')
    if(stage==='lens')await key('z')
    for(const [w,h] of canvases){
      await size(w,h)
      const issues=await page.evaluate(async stage=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
        const paper='.sheet[data-order="0"] .impression'
        const selectors=stage==='lens'||stage==='proof'?['#poster .close','.full-poster','.proof-tag','.proof-tools button','#poster .round-set button']:[
          '.utilities button','.rail-items a','.nav-trigger','#ideas-h','#idea-name','.idea-kicker','.compact-note','.ink-param button',
          '#exposure','.ink-setting','.ink-tools button','.study-items button','.press-sections button','.idea-bottom .round-set button',
          '.idea-count',stage==='split'?paper:stage==='solo'?paper+'[data-colour="2"]':'.sheet[data-order="0"]'
        ]
        const visible=[],issues=[]
        if(stage==='moon'||stage==='trail'){
          const link=document.querySelector('.study-link'),r=link.getBoundingClientRect()
          if(r.height<14||r.width<40||!link.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(['模型入口',r.width,r.height])
        }
        for(const el of document.querySelectorAll(selectors.join(','))){
          const b=el.getBoundingClientRect()
          if(b.width<.1||b.height<.1||getComputedStyle(el).visibility==='hidden')continue
          const name=el.getAttribute('aria-label')||el.id||el.className||el.textContent.slice(-4)
          if(el.matches('button,input,a')){
            const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
            if(!el.contains(hit))issues.push(['无法触达',name,hit?.className])
          }
          if(b.left< -2||b.top< -2||b.bottom>innerHeight+2||b.right>innerWidth+2)issues.push(['越界',name,[b.x,b.y,b.right,b.bottom].map(Math.round)])
          if(el.matches('.study-items button')){
            for(const item of el.querySelectorAll('b,small')){
              const r=item.getBoundingClientRect()
              if(r.width<1)continue
              if(r.x<b.x-1||r.y<b.y-1||r.right>b.right+1||r.bottom>b.bottom+1||item.scrollWidth>item.clientWidth+1||item.scrollHeight>item.clientHeight+1)issues.push(['图签超出',name,item.nodeName,r.width,b.width])
            }
          }
          const board=el.matches('.impression')
          for(const [id,a,plate] of visible){
            if(board&&plate)continue
            const dx=Math.min(a.right,b.right)-Math.max(a.left,b.left),dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
            if(dx>3&&dy>3)issues.push([name,id,Math.round(dx),Math.round(dy)])
          }
          visible.push([name,b,board])
        }
        return issues
      },stage)
      if(issues.length)failures.push([stage,w+'×'+h,issues])
    }
    console.log(stage,canvases.length)
  }
  console.log(JSON.stringify(failures))
  assert.equal(failures.length,0)
})
