import assert from 'node:assert/strict'
import {Euler,Group,Vector3} from 'three'
import {columnDial,carriageFraction} from '../src/models/column-dial.js'
import {Transport,contactTime} from '../src/models/transport.js'
import {columns,drive,head,join,makePath,needleX,origin,pitch,reel,rows,teeth,webWidth,strips,flutter} from '../src/models/paper-path.js'

const near=(v,w,tag,epsilon=1e-7)=>assert(Math.abs(v-w)<epsilon,tag+' '+v+' / '+w)
const paper=makePath()
const length=paper.s.at(-1),radius=Math.hypot
near(drive.r*2*Math.PI,pitch*teeth,'孔距与轮周长')
near(paper.y[origin],head.y,'针床高度')
near(paper.z[origin],head.z,'针床深度')
let frames=0,maxError=0,maxLag=0
for(const fps of [12,24,30,60,90,144,240]){
  const marks=[],signals=[]
  const tr=new Transport((...mark)=>marks.push(mark),kind=>signals.push(kind))
  tr.push('proof')
  let forward=0,take=0,lag=0,t=0
  while(tr.moving){
    assert((t+=1/fps)<2.6,'收卷未休眠')
    tr.step(1/fps)
    assert(tr.feed>=forward&&tr.take>=take&&tr.take<=tr.feed,'走纸不能倒回')
    near(-tr.driveAngle*drive.r,tr.feed,'牵引轮角度')
    near(-tr.reelAngle*reel.r,tr.take,'收卷角度')
    paper.place(tr.lag,tr.flick)
    const error=Math.abs(paper.s.at(-1)-length-tr.lag)
    maxError=Math.max(maxError,error)
    assert(error<.000002,'拱起的纸长应等于两端的行程差')
    for(let i=1;i<rows;i++){
      assert(paper.s[i]>paper.s[i-1])
      const r=radius(paper.y[i]-reel.y,paper.z[i]-reel.z)
      assert(r>=reel.r-1e-6,'纸带穿过后卷')
      if(i>=join)near(r,reel.r,'卷面贴合')
    }
    assert(tr.x>=needleX(0)-1e-7&&tr.x<=needleX(columns-1)+1e-7,'字车越界')
    // 针床处纸上的质点只随牵引滚轮前进。后卷处同一点的坐标仅取决于收卷。
    near(paper.s[join]-paper.at-tr.feed,paper.length-tr.take,'接触点处不能打滑',.000002)
    lag=Math.max(lag,tr.lag)
    forward=tr.feed;take=tr.take;frames++
  }
  assert(lag>.16&&lag<.2)
  maxLag=Math.max(lag,maxLag)
  near(tr.x,needleX(0),'字车回原点')
  near(tr.feed,8*pitch,'整张送出')
  near(tr.take,tr.feed,'前后收紧')
  near(tr.press+tr.hit+tr.lag,0,'停下')
  assert.equal(marks.filter(([x])=>x==='strike').length,7)
  assert.deepEqual(marks.at(-1),['issue',2,1])
  assert.deepEqual(signals.slice(-4),['issue','scan','out','brake'])
  tr.reset();assert.equal(tr.moving,false)
  tr.push('strike');tr.step(.044)
  assert(tr.hit>.8)
  tr.step(1);near(tr.x,needleX(1),'前进一格')
  tr.push('back');tr.step(1);near(tr.x,needleX(0),'退格')
  for(let i=0;i<columns;i++){tr.push('strike');tr.step(.15)}
  tr.step(1);near(tr.feed,pitch,'自动回车')
  tr.push('line');tr.step(1);near(tr.feed,2*pitch,'单行进纸')
  for(let i=0;i<4000;i++)tr.push('strike',6)
  assert(tr.queue.length<=6,'连续输入有界')
  tr.push('issue');tr.step(8)
  assert.equal(tr.moving,false)
  assert.equal(marks.at(-1)[0],'issue')
  assert.equal(marks.at(-1)[2],1)
}
console.log('PASS 7 种帧率 /',frames,'帧，最大行程差',maxLag.toFixed(5),'最大弧长误差',maxError.toExponential(2))

// 表圈和指针不在一个平面。验证实物最外侧指示点在斜视下仍然更靠近自己的格。
const dial=new Group(),panel=new Group(),button=new Group()
const point=columnDial(dial,panel,button)
const hand=dial.children[0].children.at(-1)
hand.geometry.computeBoundingBox()
const tip=hand.geometry.boundingBox.max.clone().setX(0)
const ticks=panel.children.slice(-columns).map(part=>part.position)
const project=(p,r)=>p.clone().applyEuler(r).setZ(0)
let maxRatio=0,poses=0
for(let i=0;i<columns;i++){
  const x=needleX(i)
  near(carriageFraction(x),i/(columns-1),'波形游标对位')
  point(x,0)
  const start=button.position.z,mark=hand.localToWorld(tip.clone())
  point(x,1)
  near(start-button.position.z,.058,'送纸键行程')
  near(hand.localToWorld(tip.clone()).distanceTo(mark),0,'按下时针不偏移')
  for(let yaw=-1;yaw<=1;yaw+=.25)for(let tilt=-1;tilt<=1;tilt+=.25)for(const focus of [0,.5,1]){
    const r=new Euler(.349+tilt*.105+focus*.064,-.479+yaw*.174+focus*.152,-.073-yaw*.017+focus*.04,'ZXY')
    const p=project(mark,r)
    const distances=ticks.map(t=>p.distanceTo(project(t,r)))
    const nearest=Math.min(...distances.slice(0,i),...distances.slice(i+1))
    assert(distances[i]<.65*nearest,'字车刻度视差过大 '+i)
    maxRatio=Math.max(maxRatio,distances[i]/nearest);poses++
  }
}
console.log('PASS 16 字位，',poses,'个视角，距本格与最近邻格之比最高',maxRatio.toFixed(3))

// 在色带与针尖首次接触时记下印位。两侧纸边不能在同一时刻作等量位移。
const shots=[],swing=new Transport((...a)=>shots.push(a))
swing.push('strike')
swing.step(contactTime-.0001)
assert.equal(shots.length,0)
swing.step(.0001)
assert.equal(shots.length,1)
near(swing.hit,1,'击针接触')
near(swing.x,needleX(0),'落墨前字车保持原位')
swing.step(.034)
assert(Math.abs(flutter(needleX(0),swing.impacts,swing.time))>.06)
near(flutter(needleX(15),swing.impacts,swing.time),0,'冲击尚未抵达远端')
const paperColumns=Array.from({length:strips+1},()=>makePath())
let curves=0,transverse=0,arcError=0
for(const fps of [12,30,60,144,240]){
  swing.reset()
  const count=shots.length
  for(let j=0;j<14;j++){swing.push('strike');swing.step(.151)}
  swing.push('strike',6)
  while(swing.moving)swing.step(1/fps)
  assert.equal(swing.col,4)
  assert.equal(shots.slice(count).reduce((n,a)=>n+a[3],0),20)
  assert.equal(swing.impacts.length,0)
  swing.push('proof')
  while(swing.moving){
    swing.step(1/fps)
    assert(swing.impacts.length<=4)
    for(const [j,strip]of paperColumns.entries()){
      const x=(j/strips-.5)*webWidth,prev=paperColumns[j-1]
      strip.place(swing.lag,swing.flick+flutter(x,swing.impacts,swing.time))
      arcError=Math.max(arcError,Math.abs(strip.s.at(-1)-length-swing.lag))
      near(strip.z[origin],head.z,'纸边在针床就位')
      for(let u=origin;u<=join;u++){
        assert(Math.hypot(strip.y[u]-reel.y,strip.z[u]-reel.z)>=reel.r-1e-6)
        if(!prev)continue
        transverse=Math.max(transverse,Math.hypot(strip.y[u]-prev.y[u],strip.z[u]-prev.z[u])/(webWidth/strips))
      }
      curves++
    }
  }
}
const stretch=Math.hypot(1,transverse)-1
console.log('纸路复核',curves,'条，弧长误差',arcError,'最大横向应变',stretch)
assert(arcError<.000002&&stretch<.024)
