import {strict as assert} from 'node:assert'
import {projection,ridgePlate,sunAt} from '../src/ridge-plate.js'
import {relief,resolution} from '../src/altitude.js'
import {interpolate} from '../src/natural.js'
import {positions} from '../src/section-plane.js'
let count=0,cut=0,error=0,checks=0
for(let k=0;k<=100;k++){
  const {x,y}=sunAt(k/100)
  assert(y-111>108)
  const angle=Math.atan2(378-y,x-261)
  assert(Math.abs(angle/Math.PI-k/200)<.00001)
}
for(let site=0;site<3;site++){
  for(const row of [undefined,1,64,positions[site],127]){
    const {frame,rows,extent,place,custom}=projection(site,row)
    const {heights}=relief(site,frame)
    assert.equal(rows.length,94)
    const svg=ridgePlate(site,row)
    assert(!/NaN|Infinity|undefined/.test(svg))
    if(custom)assert(svg.includes('data-sample="'+site+'/'+row+'"'))
    else assert(!svg.includes('data-sample'))
    for(const [j,line]of rows.entries()){
      assert.equal(line.points.length,resolution+1)
      assert.equal(line.horizon.length,resolution+1)
      const z=2*extent*j/93/resolution-1
      for(const [i,[x,y,h]]of line.points.entries()){
        const u=i*2/resolution-1,alt=interpolate(heights,u,z)
        const [a,b]=place(u,alt,z)
        error=Math.max(error,Math.abs(x-a),Math.abs(y-b),Math.abs(h-alt))
        assert(y>146&&y<535)
        assert(line.horizon[i]>=0&&line.horizon[i]<90)
        count++
        if(custom&&j===93){
          assert.equal(x,24+452*i/resolution)
          assert.equal(y,479-167*heights[row*129+i])
          cut++
        }
        // 独立地在高程图上取点，检查阴影边缘的仰角。
        if(i%9||j%5)continue
        let slope=0
        for(let o=0;o<j;o++){
          const next=2*extent*o/93/resolution-1
          const v=u+.526*(z-next)*frame.d/frame.w
          if(v>=1)continue
          const dh=(interpolate(heights,v,next)-alt)*frame.span
          slope=Math.max(slope,dh/Math.hypot((v-u)*frame.w,(z-next)*frame.d))
        }
        assert(Math.abs(line.horizon[i]-Math.atan(slope)*180/Math.PI)<.00001)
        checks++
      }
    }
  }
}
assert(error<1e-8)
console.log('PASS 山脊版面',count,'个测点，最大投影误差',error,cut,'个手选剖面点',checks,'个遮挡角')
