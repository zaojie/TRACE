import {C,Drawing,rectangle} from './drawing.js'
import {landscape} from './range.js'
import {base,intervals,snowHeight,coastHeight,arrayTerrain,harbor} from './landmarks.js'
import {bound,platforms,registerPlate} from './plinth.js'
import {smooth} from '../kinetics.js'

// 默认视图呈现连续地貌。只有分层视图把高程剖成实体薄板。
export function contourSite(id,cut=false){
  if(!cut)return landscape(id)
  const step=id===1?.251:intervals[id]
  const value=id===0?snowHeight:id===1?coastHeight:arrayTerrain(true)
  const splits=id===1?[2,5,8]:[3,7,11]
  const contourSets=Array.from({length:splits.length+1},()=>({d:new Drawing(),l:new Drawing()}))
  const n=id===1?132:95,m=id===1?111:71
  function land(x,z){
    const y=value(x,z)
    const u=bound(id,x,z)
    const margin=(id===0?1.42:2.504)+.295*Math.sin(x*1.25+z*.86)+.331*Math.sin(x*.642-z*1.271)+
      .104*Math.cos(x*2.4+z*1.54)
    const band=1-smooth((u+margin)/(margin+.035))
    return Math.min(y,base+band*(id===1?13.21:id===0?8.31:7.9)-.273)
  }
  const ground=(x,z)=>[x,(land(x,z)-base)/step,z]
  const height=(x,z)=>Math.floor(ground(x,z)[1])*step+base
  const grid=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    let a=i/n,b=j/m
    if(id===0){
      b+=.233*Math.sin(6.283185*b)/6.283185
    }
    const shape=platforms[id]
    const x=shape.x+(a-.5)*(shape.w+1.6),z=shape.z+(b-.5)*(shape.d+1.68)
    grid.push(ground(x,z))
  }
  function intersect(a,b,k){
    const t=(k-a[1])/(b[1]-a[1])
    return [a[0]+(b[0]-a[0])*t,k,a[2]+(b[2]-a[2])*t]
  }
  function divide(vertices,k,above){
    const result=[]
    let prev=vertices[vertices.length-1],inside=(prev[1]>=k)===above
    for(const next of vertices){
      const kept=(next[1]>=k)===above
      if(kept!==inside)result.push(intersect(prev,next,k))
      if(kept)result.push(next)
      prev=next;inside=kept
    }
    return result
  }
  function terrace(a,b,c){
    const low=Math.floor(Math.min(a[1],b[1],c[1])),high=Math.floor(Math.max(a[1],b[1],c[1]))
    const tri=[a,b,c]
    // 取出跨越分割面的整片占地，补出上层的底和下一层的顶。
    for(let i=0;i<splits.length;i++){
      const level=splits[i]
      if(high<level)break
      const cap=level<=low?tri:divide(tri,level,true)
      const top=cap.map(pt=>[pt[0],base+(level-1)*step,pt[2]])
      contourSets[i].d.face(top,[C.chalk,0x48606d,0xa0b2b9][i])
      contourSets[i+1].d.face(top,C.steel,true)
    }
    for(let k=Math.max(0,low);k<=high;k++){
      let slab=k<=low?tri:divide(tri,k,true)
      if(k<high)slab=divide(slab,k+1,false)
      if(slab.length<3)continue
      let layer=0
      while(layer<splits.length&&k>=splits[layer])layer++
      const {d,l}=contourSets[layer]
      const y=base+k*step
      const top=slab.map(pt=>[pt[0],y,pt[2]])
      const tone=layer===1?0x48606d:layer===2?0xa0b2b9:id===1&&k<12?C.silver:k<=7?C.fog:id===0&&k>16?C.snow:id===2?(k>16?0xe4e6e5:0xdde0e2):C.chalk
      d.face(top,tone)
      if(k===low)continue
      // 三角形两条切边之间的连接面。压黑每隔七层露出的剖面。
      const edge=slab.filter(p=>p[1]===k)
      if(edge.length!==2)continue
      const [[x1,,z1],[x2,,z2]]=edge
      const r=[x1,y,z1],s=[x2,y,z2],u=[x1,y-step,z1],v=[x2,y-step,z2]
      // 侧壁法线要始终朝低处，防止相邻面片在阴影偏移时呈现棋盘状。
      const above=tri.find(p=>p[1]>k)
      const backwards=above&&(z2-z1)*(above[0]-x1)-(x2-x1)*(above[2]-z1)>0
      const key=[14,22,13][id]
      const ink=k===key?C.yellow:layer<3?(layer===0?C.fog:layer===1?(k===splits[1]-1?C.yellow:C.graphite):(k%3?C.grey:C.steel)):id===2?(k%5===0?0x858f9a:0xb4bac0):k%6===0?C.grey:0xc6cccf
      d.face([r,s,v,u],ink,backwards)
      l.line([x1,y+.0034,z1],[x2,y+.0034,z2],k%6===0?C.graphite:C.steel)
    }
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const k=j*(n+1)+i
    const a=grid[k],b=grid[k+1],c=grid[k+n+1],e=grid[k+n+2]
    if(Math.abs(a[1]-e[1])<Math.abs(c[1]-b[1])){
      terrace(a,c,e);terrace(a,e,b)
    }else{terrace(a,c,b);terrace(b,c,e)}
  }
  if(id===1){
    const {d}=contourSets.at(-1),b=platforms[id]
    const water=y=>rectangle(b.x,y,b.z,b.w-.266,b.d-.286,b.c)
    d.solid(water(harbor.water-.272),water(harbor.water-.015),0x526b77,0x40586a)
  }
  for(const [index,k] of splits.entries()){
    const level=base+k*step
    registerPlate(id,contourSets[index].l,index,level-step+.009,level+.08,height)
  }
  const layers=contourSets.map(({d,l})=>{
    const section=d.finish({ground:true})
    section.add(l.finish({ink:.571}))
    return section
  })
  return {layers,height}
}
