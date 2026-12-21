import assert from 'node:assert/strict'
import {hub,wide,arc,blade,opening,stops,leaves,shutter,exposureSpeed} from '../src/aperture.js'
import {fullWidth,fullHeight,sight,subjects} from '../src/focal.js'
const {sin,cos,hypot,abs}=Math
const near=(a,b)=>assert.ok(abs(a-b)<1e-10,a+' '+b)
const norm=([x,y])=>hypot(x,y)
const dot=([x,y],theta)=>x*cos(theta)+y*sin(theta)
const diff=([a,b],[x,y])=>[a-x,b-y]
const side=(d,theta)=>d[1]*cos(theta)-d[0]*sin(theta)
// 标称快门档间隔不完全相同。最大相邻比为 4/3，如 1/15 到 1/20。
const standard=[8,10,13,15,20,25,30,40,50,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000]
let edges=0,error=0,blink=0
assert.equal(leaves,9)
near(stops(0),1.4);near(stops(1),22)
assert.equal(exposureSpeed(1.4),2000)
assert.equal(exposureSpeed(2.8),500)
assert.equal(exposureSpeed(22),8)
for(let n=-1;n<=1200;n++){
  const f=stops(Math.max(0,n/1200))
  const radius=n<0?0:opening(f)
  if(n>=0)near(radius*f,wide*1.4)
  const speed=exposureSpeed(f)
  const deviation=d=>abs(Math.log2(d*f*f/(500*2.8**2)))
  assert.ok(standard.includes(speed))
  near(deviation(speed),Math.min(...standard.map(deviation)))
  error=Math.max(error,deviation(speed))
  for(let i=0;i<leaves;i++){
    const a=blade(radius,i),b=blade(radius,i-1)
    near(norm(a.pivot),hub);near(norm(a.rim),1)
    near(norm(a.tip),radius)
    near(a.h,radius*cos(arc*.5))
    near(norm(diff(a.pivot,blade(wide,i).pivot)),0)
    for(const point of [a.rim,a.pivot,b.tip]){
      const d=diff(point,a.tip)
      near(side(d,a.angle),0)
    }
    assert.ok(dot(diff(a.pivot,a.tip),a.angle)>0)
    assert.ok(dot(diff(a.rim,a.pivot),a.angle)>0)
    near(dot(diff(a.rim,a.tip),a.angle),a.free)
    edges++
  }
}
assert.ok(error<=Math.log2(4/3)*.5)
for(const [w,h]of [[320,653],[390,844],[568,320],[994,909],[1480,945],[2560,1050]]){
  const width=Math.max(w,fullWidth/fullHeight*h),height=width*fullHeight/fullWidth
  const rect={left:19,top:36,width:w,height:h}
  for(let i=0;i<3;i++){
    const [u,v]=subjects[i]
    for(const mag of [1,1.5,2.6,3])for(const a of [-1,-.5,0,.5,1])for(const b of [-1,0,1]){
      const plate={left:rect.left+(w-width*mag)*(1+a)*.5,top:rect.top+(h-height*mag)*(1+b)*.5,width:width*mag,height:height*mag}
      const {x,y}=sight(i,plate,rect,rect)
      assert.ok(x>=0&&y>=0&&x<=w&&y<=h)
      const shift=Math.min(hypot(x-w*.5,y-h*.5),hypot(x-plate.left+rect.left-u/fullWidth*plate.width,y-plate.top+rect.top-v/fullHeight*plate.height))
      near(shift,0)
      for(const t of [0,1]){
        const gate=shutter(t,w,h,x,y)
        const radius=gate.radius*gate.size*cos(arc*.5)
        for(const a of [0,w])for(const b of [0,h])assert.ok(hypot(x-a,y-b)<radius)
      }
      for(let t=331;t<=350;t++){
        assert.equal(shutter(t/1000,w,h,x,y).radius,0)
        blink++
      }
    }
  }
}
console.log('PASS 固定轴心及共线刃边',edges,'次，换页时闭合',blink,'次，曝光档最大偏差',error.toFixed(4))
