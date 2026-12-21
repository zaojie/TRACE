import {strict as assert} from 'node:assert'
import {snowHeight,coastHeight,arrayTerrain} from '../src/architecture/landmarks.js'
import {resolution,relief,isolines,altitude,clips} from '../src/altitude.js'
const distinct=new Set()
let points=0,closed=0,checked=0,error=0
for(let i=0;i<3;i++){
  const grid=relief(i)
  assert.equal(grid.heights.length,(resolution+1)**2)
  assert.equal(relief(i),grid)
  distinct.add(altitude(i,.1,.1))
  const {x,z,w,d,low,span}=clips[i],surface=[snowHeight,coastHeight,arrayTerrain()][i]
  for(let j=0;j<=resolution;j++)for(let k=0;k<=resolution;k++){
    const u=2*k/resolution-1,v=2*j/resolution-1
    const delta=Math.abs(surface(x+u*w,z+v*d)-(low+altitude(i,u,v)*span))
    assert(delta<.000001,`实地与图框必须一致 ${i}/${j}/${k} 差 ${delta}`)
    checked++;error=Math.max(error,delta)
  }
  const lines=isolines(i,23)
  for(const level of lines)for(const path of level.paths){
    assert.ok(path.length>=2)
    if(path[0]===path.at(-1))closed++
    else for(const pt of [path[0],path.at(-1)])assert.ok(Math.abs(pt[0])===1||Math.abs(pt[1])===1)
    for(const [x,z] of path){
      assert.ok(Math.abs(altitude(i,x,z)-level.h)<.000001)
      points++
    }
  }
  assert.equal(isolines(i,23),lines)
}
assert.equal(distinct.size,3)
console.log(checked,'个实地坐标与制图用地面一致，最大误差',error)
assert.ok(closed>30)
console.log('PASS 地形与纸面图的采样一致，校验 '+points+' 个交点和 '+closed+' 个闭环')
