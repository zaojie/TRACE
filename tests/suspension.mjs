import {strict as assert} from 'node:assert'
import {Suspension} from '../src/suspension.js'

const dt=1/120
function posture(rig){
  const {x,y,angle}=rig.body
  assert([x,y,angle].every(Number.isFinite),'卡身坐标无效')
  assert(Math.abs(x)<=rig.space+.00001&&Math.abs(angle)<=.86&&y<=.395&&y>=-.565)
  let drift=0
  const segment=(rig.length+rig.feed.value)/rig.cords[0].length
  for(const nodes of rig.cords){
    const chain=[...nodes,rig.pin()]
    for(let n=1;n<chain.length;n++){
      const a=chain[n-1],b=chain[n]
      const d=Math.hypot(b.x-a.x,b.y-a.y)
      assert(Number.isFinite(d),'织带出现无效位置')
      drift=Math.max(drift,Math.abs(d-segment))
    }
  }
  return drift
}
const rig=new Suspension()
const rates=[20,30,60,90,120,144,240]
let samples=0
const approaches=[]
for(const [top,space] of [[.82,1.17],[.72,.33],[.977,.241],[1.214,.41]]){
  for(const [gx,gy,dx,dy] of [[0,0,.66,-.03],[.31,.29,-1.6,.23],[-.17,-.38,.44,-.68],[0,-.17,.83,.19]]){
    const positions=[]
    for(const hz of rates){
      rig.reset(top,space)
      assert.equal(posture(rig)<1e-6,true)
      rig.grab(gx,gy)
      for(let i=1;i<=hz;i++){
        const t=Math.min(i/hz*4,1)
        rig.follow(gx+dx*t,gy+dy*t)
        rig.step(1/hz)
        posture(rig)
        samples++
      }
      positions.push([rig.body.x,rig.body.y,rig.body.angle])
      rig.release()
      let steps=0
      while(rig.awake&&steps<hz*7){
        rig.step(1/hz)
        const drift=posture(rig)
        if(steps>hz*2)assert(drift<.018,'松手后挂带未正常收束')
        samples++;steps++
      }
      assert.equal(rig.awake,false)
      assert.equal(Math.hypot(rig.body.x,rig.body.y,rig.body.angle),0)
      approaches.push(steps/hz)
    }
    const center=positions[2]
    assert(positions.every(([x,y])=>Math.hypot(x-center[0],y-center[1])<.084),'不同帧率下拖动的落点偏差过大')
  }
}
const slides=[]
for(const hz of rates){
  rig.reset(.81,.65)
  rig.bounce(1.12)
  for(let i=0;i<hz;i++)rig.step(1/hz)
  slides.push(rig.body.x)
}
assert(Math.max(...slides)-Math.min(...slides)<.01)
rig.grab(.1,-.2)
rig.follow(.65,.03)
for(let j=0;j<80;j++)rig.step(dt)
rig.release()
rig.step(1.5)
posture(rig)
console.log(samples+' 次受力与回摆采样，覆盖 '+rates.length+' 档更新率。松手至休眠最长 '+Math.max(...approaches).toFixed(2)+' 秒。')
