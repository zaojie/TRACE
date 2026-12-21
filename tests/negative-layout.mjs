import {checkBrowser} from './browser.mjs'
import {sizes} from './sizes.mjs'
import {perspective} from '../src/negative-space.js'
import assert from 'node:assert/strict'

await checkBrowser(async({at,page,get,key,size})=>{
  const issues=[]
  await page.emulateMedia({reducedMotion:'reduce'})
  await at('gallery')
  await get('[data-tray=camera-palette]').click()
  await get('.stack-key:enabled').click()
  for(const [w,h] of sizes){
    await size(w,h)
    for(const k of ['r','3','3','c']){
      await key(k)
      const result=await page.evaluate(async()=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
        const errs=[],visible=[]
        for(const el of document.querySelectorAll('#neg-h,#negatives button,.neg-note,.neg-spacing label,#neg-range')){
          const b=el.getBoundingClientRect()
          if(!b.width||!b.height)continue
          const name=el.innerText||el.className
          if(b.x<-.5||b.y<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5)errs.push([name,'越界'])
          if(el.matches('button,input')&&!el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)))errs.push([name,'被遮挡'])
          visible.push([name,b])
        }
        for(const node of document.querySelectorAll('.neg-glass')){
          if(getComputedStyle(node).opacity<.1)continue
          const b=node.getBoundingClientRect()
          if(b.left<0||b.top<0||b.bottom>innerHeight||b.right>innerWidth)errs.push(['玻璃越界'])
          for(const [name,rect] of visible){
            if(Math.min(rect.right,b.right)-Math.max(rect.left,b.left)>1&&Math.min(rect.bottom,b.bottom)-Math.max(rect.top,b.top)>1)errs.push([name,'胶片侵入'])
          }
        }
        for(const [i,[name,b]] of visible.entries())for(const [other,r] of visible.slice(0,i)){
          if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1)errs.push([name,other])
        }
        return errs
      })
      if(result.length)issues.push([w,h,k,result])
    }
  }
  console.log(sizes.length*4,JSON.stringify(issues))
  assert.equal(issues.length,0)
})
let checked=0
for(const [width,height] of sizes)for(const gap of [0,.1,.45,.91,1.08]){
  for(let turn=-76;turn<=76;turn+=19)for(let elevation=-74;elevation<=74;elevation+=18.5){
    const {layers}=perspective({width,height,gap,turn,elevation,roll:5.5,select:0,lift:0})
    for(const {pos} of layers)for(const [x,y] of pos){
      if(!(x>0&&y>0&&x<width&&y<height))throw Error(JSON.stringify({x,y,width,height,gap,turn,elevation}))
      checked++
    }
  }
}
console.log('四角投影边界',checked)
