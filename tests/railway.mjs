import assert from 'node:assert/strict'
import {axles,chainage,railcar,stops,trackHeight,trackX} from '../src/railway.js'
import {massif,platforms} from '../src/corridor.js'
import {grade,railZ} from '../src/region.js'
import {landmarkModel,valleyMesh} from '../src/region-mesh.js'
import {plotLandmarks} from '../src/line-model.js'
import {camera} from '../src/relief-render.js'

const count=2048,car=railcar()
let last=-Infinity
for(let j=0;j<=count;j++){
  const x=stops[0]+(stops[2]-stops[0])*j/count,s=chainage(x)
  assert(s>last);last=s
  assert(Math.abs(trackX(s)-x)<1e-9)
  const [a,b]=axles(x)
  // 从直道进急弯时，两节车的中心间距、车底高度和轨道切线保持连续。
  assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-.04)<.0013)
  for(const p of [a,b]){
    assert(Math.abs(Math.hypot(p.dx,p.dz)-1)<1e-7)
    assert(Math.abs(p.z-railZ(p.x))<.0045)
    assert(Math.abs(trackHeight(p.x)-p.y)<.008)
    assert(p.y>=grade(p.x,railZ(p.x)))
  }
  if(j%16===0){
    car.update(x)
    assert(car.vertices.every(Number.isFinite))
    assert.equal(car.update(x),false)
  }
}
assert.equal(trackX(-99),-massif)
assert.equal(trackX(99),massif)
for(let i=0;i<=4096;i++){
  const x=(i/2048-1)*massif
  assert(Math.abs(trackX(chainage(x))-x)<1e-9)
}
for(const [i,p]of platforms.entries()){
  const [left,right]=axles(stops[i])
  assert(left.x-.0189>=p.start&&right.x+.0189<=p.end,'车厢必须靠在站台范围内')
  assert.equal(left.dz,0);assert.equal(right.dz,0)
  if(i===0)assert(left.x<p.shelter&&right.x>p.shelter)
}
const [v,t,n,moving]=valleyMesh()
const [v2,t2,n2,staticCar]=valleyMesh(false)
const {vertices:models,indices}=landmarkModel()
assert.equal(staticCar,undefined)
assert.equal(moving.offset/4,models.length+v2.length)
assert.equal(moving.offset+moving.vertices.byteLength,v.byteLength)
assert.equal(n2,n-indices.length-car.indices.length)
assert.equal(n,t.length)
assert.equal(n2,t2.length)
assert(t.every(k=>k<v.length/4))
const cam=camera({x:.5,y:.5,sx:.7,sy:.61,yaw:.134,pitch:.892,gain:.379,region:true})
const render=site=>{
  let paths=[],ink=new Set()
  const ctx={
    closePath(){},stroke(){},beginPath(){},fill(){
      assert.match(this.fillStyle,/^#[a-f\d]{6}$/)
      ink.add(this.fillStyle)
    },
    moveTo(x,y){paths.push(x,y)},lineTo(x,y){paths.push(x,y)}
  }
  plotLandmarks(ctx,810,720,{site},cam)
  assert(paths.every(Number.isFinite))
  assert.equal(paths.length,2*(indices.length+car.indices.length))
  assert(ink.size>=9)
  return paths
}
const first=render(0),second=render(1),third=render(2)
assert.notDeepEqual(first,second)
assert.notDeepEqual(second,third)
assert.deepEqual(first,render(0))
console.log('PASS',count+1,'个轨道位置，车厢、桥面、地标与线稿投影')
