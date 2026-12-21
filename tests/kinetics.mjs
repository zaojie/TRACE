import {strict as assert} from 'node:assert'
import {Spring,nearestAngle,resist} from '../src/kinetics.js'
for(const damping of [.48,.68,1,1.3]){
  function simulate(frames){
    const s=new Spring(-16,3.4,damping,0)
    s.velocity=20;s.target=42
    for(let i=0;i<frames;i++)s.step(.211/frames)
    return [s.value,s.velocity]
  }
  const reference=simulate(1)
  for(const n of [2,5,12,30,60,90,144]){
    const values=simulate(n)
    values.forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<1e-7,'frame dependent'))
  }
  const spring=new Spring(17,4.5,damping)
  spring.target=87
  spring.step(.045)
  const before=spring.velocity
  spring.target=-34
  const w=spring.hz*2*Math.PI
  const accel=w*w*(spring.target-spring.value)-2*w*damping*before
  spring.step(1e-7)
  assert.ok(Math.abs(spring.velocity-(before+accel*1e-7))<1e-6)
  spring.step(10)
  assert.equal(spring.value,-34)
  assert.ok(!spring.moving)
}
for(let i=-1090;i<1090;i+=5){
  const target=nearestAngle(i,-137)
  assert.ok(Math.abs(i-target)<=180)
  assert.equal(Math.abs((target+137)%360),0)
}
assert.equal(resist(50,50),25)
assert.ok(resist(-100000,30)>-30)
console.log('PASS 解析弹簧、跨帧率一致性、中断、角度和边界阻尼')
