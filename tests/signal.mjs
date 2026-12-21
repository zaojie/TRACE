import assert from 'node:assert/strict'
import {phases,voltage,pitch,noteBuffer} from '../src/harmonics.js'
import {coil} from '../src/wave-plate.js'

const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' / '+b)
let count=0,margin=Infinity
for(const site of [0,1,2]){
  near(pitch(site),[261.625565,329.627557,391.995436][site],1e-6)
  for(let q=0;q<=400;q++){
    const t=q/400
    const {sections,scale,x,y,span}=coil(site,t)
    assert.equal(sections.length,phases)
    assert.ok(scale>0)
    const middle=325+.08*(350-span)
    near(voltage(site,t,0),voltage(site,t,1))
    sections.forEach((s,i)=>{
      const wave=voltage(site,t,i/phases),next=voltage(site,t,i/phases+.25)
      near(wave,(s.rx-76)/58)
      near(next,(s.ry-50)/31)
      assert.ok(s.rx>17&&s.ry>18)
      assert.ok(Math.abs(wave)<=t)
      const cx=250+scale*(s.cx-x),cy=middle+scale*(s.cy-y)
      const dx=scale*Math.hypot(s.rx*s.c,s.ry*s.s)
      const dy=scale*Math.hypot(s.rx*s.s,s.ry*s.c)
      assert.ok(cx-dx>=26.99&&cx+dx<=473.01&&cy-dy>=149.99&&cy+dy<=500.01)
      for(const a of [30,470])for(const b of [216,490]){
        const u=(a-cx)*s.c+(b-cy)*s.s,v=(b-cy)*s.c-(a-cx)*s.s
        const dist=(Math.hypot(u/s.rx,v/s.ry)-scale)*Math.min(s.rx,s.ry)
        margin=Math.min(margin,dist)
      }
      count++
    })
  }
  for(const t of [0,.44,.83,1]){
    const data=new Float32Array(48000)
    noteBuffer(data,48000,site,t)
    let peak=0,mean=0
    for(const [i,s] of data.entries()){
      near(s,voltage(site,t,i*pitch(site)/48000),4e-8)
      mean+=s/data.length
      peak=Math.max(peak,Math.abs(s))
    }
    near(peak,t,.0002);near(mean,0,.002)
  }
}
assert.ok(margin>6)
console.log('PASS 三站线圈采样、相位、幅度、波形和读数区间距',count,'个截面，定位十字最小中心余量',margin.toFixed(3))
