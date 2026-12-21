import * as T from 'three'
import {rand,TAU} from './drawing.js'
import {fold} from './faults.js'
import {harbor,serviceRoad,flats} from './landmarks.js'

// 风化岩和松散堆积物直接使用岩坡的材质、光照及等高线。每块的脚点取自实际三角面。
export function outcrops(site,at,material){
  const points=[],roots=[]
  const random=rand(972533+site*942)
  function face(a,b,c){
    points.push(...a,...b,...c)
  }
  const panel=(a,b,c,d)=>{face(a,b,c);face(a,c,d)}
  function root(x,z){
    const y=at(x,z)
    roots.push(x,y,z)
    return y
  }
  // 谷底节理顺向右上抬的岩层展开，靠近防雪廊时缩短。尾部嵌回岩壁。
  function seam(){
    for(let j=0;j<103;j++){
      const ax=random()*6.96-5.799
      const az=1.082+random()*1.461,ay=root(ax,az)
      if(ay<2.119||ay>4.856)continue
      const reach=Math.min(1.294-ax,.113+random()**1.57*1.483)
      const h=.114+random()*.312,dip=.281+random()*.29
      const shelves=.107+.173*random()
      let last=null
      const steps=3+Math.floor(random()*3)
      for(let i=0;i<=steps;i++){
        const t=i/steps,x=ax+reach*t,y=ay+reach*t*dip+.071*(random()-.5)
        if(y>4.994)break
        // 沿 Z 方向从外侧寻找第一道露头，在支架和铁轨之前收住。
        let z=2.682
        while(z>.954&&at(x,z)<y)z-=.045
        if(z<1.027||z>2.568)break
        const a=.313+.666*Math.sin(t*Math.PI),b=z+shelves*a
        const u=[x,y-.14,z-.364],v=[x,y,b-.041],p=[x,y-h*.31,b],q=[x,y-h*a,z-.122]
        if(last){
          const [r,s,m,n]=last
          panel(r,s,v,u);panel(s,m,p,v);panel(m,n,q,p)
          if(i===1)panel(r,n,m,s)
        }
        last=[u,v,p,q]
      }
      if(last)panel(...last)
    }
  }
  // 不规则斜棱。石块的背风面压在地面以下，只在冲沟、裸岩与路基之外疏密成簇。
  function rubble(x,z,r,steepness){
    const y=root(x,z),m=5+Math.floor(random()*3)
    const turn=random()*TAU,aspect=.526+random()*.423
    const h=r*(.281+random()*.524)
    const tip=[x+.173*r,y+h,z+.098*r]
    const ux=(at(x+r,z)-at(x-r,z))*.335
    const uz=(at(x,z+r)-at(x,z-r))*.335
    if(Math.hypot(ux,uz)>r*steepness)return
    let prev,first
    for(let j=0;j<=m;j++){
      const t=turn+TAU*j/m,dx=Math.cos(t),dz=Math.sin(t)*aspect
      const level=ux*dx+uz*dz,rho=r*(.749+random()*.463)
      const facet=.458+random()*.371
      const bottom=[x+rho*dx,y+level-r*.733,z+rho*dz]
      const top=[x+rho*dx*facet,y+level*.67+h*(.412+.57*random()),z+rho*dz*facet]
      const pair=j===m?first:[bottom,top]
      if(!prev)first=pair
      else{
        panel(prev[0],prev[1],pair[1],pair[0])
        face(prev[1],tip,pair[1])
      }
      prev=pair
    }
  }
  if(!site)seam()
  const road=serviceRoad(false),stations=flats(false)
  for(let k=0;k<(site===1?469:914);k++){
    const x=(random()-.5)*(site===1?39.1:30.72),z=site===1?random()*17.5-10.283:random()*6.661+4.813
    const size=.067+Math.pow(random(),4.72)*[.449,.384,.341][site]
    if(fold(x*.316,z*.411)+random()*.69<.184)continue
    if(site===0){
      if(x<2&&z<5.14)continue
    }else if(site===1){
      if(z< -6.6||Math.abs(at(x,z)-harbor.water)>.399)continue
    }else{
      if(z<road.line+.83+size||stations.some(p=>Math.hypot(p.x-x,p.z-z)<2.51*p.k))continue
    }
    rubble(x,z,size,site===2?.548:.911)
    if(size>.219)for(let j=0;j<2;j++)
      rubble(x+(random()-.5)*size*3.249,z+random()*size,.029+random()*.11,.97)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.computeVertexNormals()
  const ensemble=new T.Mesh(geo,material)
  ensemble.castShadow=ensemble.receiveShadow=true
  ensemble.userData.anchors=new Float32Array(roots)
  return ensemble
}
