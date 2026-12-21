import assert from 'node:assert/strict'
import {inset,profileEdges} from '../src/site-inset.js'
import {footprint} from '../src/section-plane.js'
import {camera,geometry} from '../src/relief-render.js'
import {resolution as n,relief,clips} from '../src/altitude.js'

let outlines=0
let vertices=0,checked=0,worst=0
for(let i=0;i<3;i++){
  const [pts,indices,surface]=geometry(i,true)
  assert(pts.length/4<65536)
  const {vertices:v,indices:t}=inset(i)
  const start=4*((n+1)**2+8*(n+1))
  for(let j=0;j<v.length;j++){
    const kind=j%4===3
    assert.equal(v[j]+(kind?10:0),pts[start+j])
  }
  for(let j=0;j<t.length;j++)assert.equal(indices[surface-t.length+j],start/4+t[j])
  const {heights}=relief(i)
  assert.equal(indices.length,surface+(n-1)*6*n)
  for(let row=1;row<n;row++){
    const z=row*2/n-1
    const outline=profileEdges(i,z)
    // 每一个切面端点都必须落在同一条构件边上。
    const meet=new Set(),key=(x,y)=>x.toFixed(5)+'/'+y.toFixed(5)
    for(let k=0;k<t.length;k++){
      const a=t[k]*4,b=t[k%3===2?k-2:k+1]*4
      if((v[a+2]<=z)===(v[b+2]<=z))continue
      const f=(z-v[a+2])/(v[b+2]-v[a+2])
      meet.add(key(v[a]*(1-f)+v[b]*f,v[a+1]*(1-f)+v[b+1]*f))
    }
    for(const segment of outline)for(const [x,y] of segment){
      assert(Math.abs(x)<=1.00001&&y>-.066&&y<1.57&&meet.has(key(x,y)))
      outlines++
    }
    if([60,50,64][i]===row)assert(outline.length>27)
    const start=surface+(row-1)*n*6
    const offset=indices[start]
    for(let j=0;j<=n;j++){
      const v=4*(offset+2*j)
      assert.equal(pts[v],2*j/n-1)
      assert.equal(pts[v+1],heights[row*(n+1)+j])
      assert.equal(pts[v+2],2*row/n-1)
      assert.equal(pts[v+3],2)
      assert.equal(pts[v+4],pts[v])
      assert.equal(pts[v+6],pts[v+2])
      assert.equal(pts[v+5],Math.fround(-.066))
      if(j<n)assert.equal(indices[start+6*j+5],offset+2*j+3)
      vertices++
    }
  }
}
for(const extentZ of [1,...clips.map(c=>c.d/c.w)])for(const [w,h] of [[360,482],[1215,879],[2780,1651]]){
  for(const yaw of [-1.12,-.55,0,.75,1.12])for(const pitch of [.015,.35,.52,.73,1.537]){
    const {project}=camera({site:1,x:.567,y:.47,sx:.376,sy:.42,yaw,pitch,gain:.69,extentZ})
    const m=footprint(project,w,h)
    for(let i=0;i<=n;i+=2)for(let j=0;j<=n;j+=2){
      const a=1024*i/n,b=1024*j/n
      const d=a*m[3]+b*m[7]+m[15]
      const x=(a*m[0]+b*m[4]+m[12])/d
      const y=(a*m[1]+b*m[5]+m[13])/d
      const p=project(i*2/n-1,j*2/n-1,-.066)
      worst=Math.max(worst,Math.hypot(x-p.x*w,y-p.y*h))
      checked++
    }
  }
}
assert(worst<1e-8)
console.log(outlines,'个建筑剖切端点均在构件边上')
console.log(vertices,'个真实切点和',checked,'次底面投影校验通过，坐标浮点误差上限',worst)
