import {strict as assert} from 'node:assert'
import {steps,edition,posture,frames} from '../src/atlas-plate.js'
import {flats,harbor} from '../src/architecture/landmarks.js'
import {bayLevel,relief} from '../src/altitude.js'
import {interpolate} from '../src/natural.js'

let loops=0,corners=0,samples=0,rim=0,checks=0,closest=Infinity,drift=0
for(let i=0;i<3;i++){
  const frame=frames[i],model=relief(i,frame)
  const {cuts,bins,view,blocks}=edition(i)
  assert.equal(cuts.length,31)
  assert.equal(bins.length,steps+1)
  const points=[]
  if(i===1){
    assert.equal(cuts[0].h,bayLevel)
    for(const [a,b]of harbor.buoys)assert(frame.read(a,b)<harbor.water)
    for(let k=0;k<128;k++)points.push([.985*Math.cos(k*Math.PI/64),bayLevel,.985*Math.sin(k*Math.PI/64)])
  }
  const [c,,s]=view(1,0,0)
  for(const [j,{paths,h}]of cuts.entries()){
    assert(paths.length>0)
    if(j>0)assert(h>cuts[j-1].h)
    for(const p of paths){
      assert(p.length>=4)
      assert.deepEqual(p.at(-1),p[0])
      loops++
      for(const [a,b] of p){
        const r=Math.hypot(a,b)
        assert(r<.98501)
        const delta=interpolate(model.heights,a*c+b*s,b*c-a*s)-h
        // 被圆边截断的点只允许落在该层地块以内。保留插值网格的弦高误差。
        if(r>.98496&&delta>1e-6)rim++
        else{
          drift=Math.max(drift,Math.abs(delta))
          assert(Math.abs(delta)<.000001,`${i} / ${j} 等高线离开地形 ${delta}`)
          samples++
        }
        points.push([a,h,b])
      }
    }
  }
  let count=0
  for(const [j,group]of bins.entries())for(const {points:face}of group){
    count++
    for(const pt of face){
      const [u,h,v]=pt
      assert(Math.hypot(u,v)<.986)
      if(j>0)assert(h>=cuts[j-1].h-1e-6)
      if(j<steps)assert(h<=cuts[j].h+1e-6)
      points.push(pt)
      corners++
    }
  }
  assert.equal(blocks.reduce((n,b)=>n+b.paths.length,0),count)
  for(let k=0;k<=100;k++){
    const {at,high,low}=posture(i,k/100)
    assert(high>=176.499&&low<=537.501)
    for(const pt of points){
      const [u,v]=at(...pt)
      if(!(u>37&&u<463&&v>=high-1e-5&&v<=low+1e-5))assert.fail(`剪口 ${i} / ${k} / ${u} / ${v}`)
      checks++
    }
    if(i===2){
      const {x,z,w,d,low,span}=frame
      const plates=flats(false).map(p=>at(...view((p.x-x)/w,(p.y+5.05*.414*p.k-low)/span,(p.z-z)/d)))
      assert.equal(plates.length,5)
      for(let a=1;a<5;a++)for(let b=0;b<a;b++){
        const d=Math.hypot(plates[a][0]-plates[b][0],plates[a][1]-plates[b][1])
        closest=Math.min(closest,d)
        assert(d>=37)
      }
    }
  }
}
assert(samples>35000&&rim>12000&&corners>20000)
console.log('PASS',loops,'个闭环',rim,'个圆边交点',samples,'个高程点，误差上限',drift,corners,'个建筑顶点，',checks,'个投影位置。五面天线最小中心距',closest)
