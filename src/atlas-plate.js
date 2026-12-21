import {relief,resolution,traceContours,bayLevel,clips} from './altitude.js'
import {inset} from './site-inset.js'
import {supportLocations,harborPads} from './architecture/viaduct.js'
import {harbor,harborRail} from './architecture/landmarks.js'
import {metal,dark,yellow,glass} from './miniature.js'

export const steps=31
const papers=new Map()
// 剖面台取天线近景。海报的圆形画幅后退到北排三站以外，仍采同一片台地。
export const frames=[{...clips[0],dispatch:true},{...clips[1],dispatch:true},{...clips[2],x:-10.982,z:-11.685,w:21.988,d:25.913,span:5.826}]
const path=(points,project)=>'M'+points.map(project).join('L')+'Z'
const stock='#f5f3e9',ink='#11181a',sun='#ffea00'
const {sin,cos,PI,hypot}=Math
// 同一张测区的圆形取样。第一刀在最低处上一小格，最高一刀让出山尖。
// 出点不足一圈的塔顶、针杆和支架保留在等高面之外，不冒充新的地层。
function field(site){
  const {heights}=relief(site,frames[site])
  const mask=new Float32Array(heights.length)
  let high=-Infinity,low=Infinity
  for(let j=0,i=0;j<=resolution;j++)for(let k=0;k<=resolution;k++){
    const x=2*k/resolution-1,z=2*j/resolution-1
    const d=.985-hypot(x,z)
    if(d>=0){low=Math.min(low,heights[i]);high=Math.max(high,heights[i])}
    mask[i++]=d
  }
  if(site===1)low=bayLevel
  const levels=Array.from({length:steps},(_,j)=>low+(high-low)*(site===1?j/steps:(j+1)/(steps+1)))
  return traceContours({heights,lines:new Map(),levels,aperture:mask},resolution,steps,true)
}
const mean=(poly,k)=>poly.reduce((s,v)=>s+v[k],0)/poly.length
function clip(poly,dist){
  let prev=poly[poly.length-1],a=dist(prev)
  const out=[]
  for(const v of poly){
    const b=dist(v)
    if((a<0)!==(b<0)){
      const f=a/(a-b)
      out.push(prev.map((u,k)=>u+(v[k]-u)*f))
    }
    if(b>=0)out.push(v)
    prev=v;a=b
  }
  return out
}
function tone(points,material){
  if(material===dark||material===glass)return '#10171a'
  if(material===yellow)return '#ffca00'
  const [a,b,c]=points
  const vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2]
  const wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2]
  const x=vy*wz-vz*wy,y=vz*wx-vx*wz,z=vx*wy-vy*wx
  const up=Math.abs(y)/(Math.hypot(x,y,z)||1)
  if(up>.74)return material===metal?'#bbc5c0':stock
  if(up>.34)return '#8c9da1'
  return Math.abs(x)>Math.abs(z)?'#37434a':material===metal?'#43555b':'#9faeaf'
}

// 将构件沿与等高面相同的标高切开。用共用顶点还原平面多边形，
// 这样同一面墙上的两个三角形之间就不会印出斜线。
function divide(site,cuts,view){
  const {vertices:v,indices:f}=inset(site,frames[site])
  const bins=Array.from({length:cuts.length+1},()=>[])
  for(let k=0;k<f.length;){
    const a=f[k],poly=[a,f[k+1],f[k+2]]
    k+=3
    while(k<f.length&&f[k]===a){poly.push(f[k+2]);k+=3}
    const pts=poly.map(j=>view(v[j*4],v[j*4+1],v[j*4+2]))
    const shade=tone(pts,v[a*4+3])
    let shell=pts
    if(pts.some(([x,,z])=>hypot(x,z)>.982)){
      for(let j=0;j<56&&shell.length;j++){
        const t=j*PI/28
        shell=clip(shell,v=>.984-v[0]*cos(t)-v[2]*sin(t))
      }
    }
    if(shell.length<3)continue
    const z=mean(shell,2)
    const low=Math.min(...shell.map(v=>v[1])),high=Math.max(...shell.map(v=>v[1]))
    for(let j=0;j<bins.length;j++){
      const lo=j?cuts[j-1].h:-Infinity,hi=cuts[j]?.h??Infinity
      if(hi<=low||lo>high)continue
      let q=shell
      if(lo>low)q=clip(q,v=>v[1]-lo)
      if(q.length&&high>=hi)q=clip(q,v=>hi-v[1])
      if(q.length<3)continue
      bins[j].push({points:q,shade,depth:mean(q,1)+.077*z})
    }
  }
  for(const group of bins)group.sort((a,b)=>a.depth-b.depth)
  return bins
}

// 蓝版的影子沿桥面和喇叭形桥墩投到同一个水位上。投影先印，岸坡挡住进入陆地的部分。
function waterShadow(view){
  const {water,deck,portals}=harbor
  const {x,z,w,d}=frames[1]
  const plot=([a,h,b])=>{
    const [u,,v]=view((a+.26*(h-water)-x)/w,0,(b+.939*(h-water)-z)/d)
    return [u,v]
  }
  const xy=([u,v])=>Math.round(1000*u)+','+Math.round(1000*v)
  const shapes=[]
  const shade=loop=>{
    const p=loop.map(plot)
    const area=p.reduce((s,a,j)=>{const b=p[(j+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)
    if(area<0)p.reverse()
    shapes.push(path(p,xy))
  }
  const beam=(a,b,half)=>shade([[a[0]-half,a[1],a[2]],[b[0]-half,b[1],b[2]],
    [b[0]+half,b[1],b[2]],[a[0]+half,a[1],a[2]]])
  const at=(i,s)=>harborRail(portals[0]+(portals[1]-portals[0])*i/68,0,s)
  const south=[],north=[]
  for(let j=0;j<=68;j++){
    south.push(at(j,.976));north.unshift(at(j,-.976))
  }
  shade([...south,...north])
  let ripples=''
  for(const u of supportLocations(false)){
    const [a,,b]=harborRail(u)
    if(frames[1].read(a,b)>water)continue
    beam([a,water,b],[a,deck,b],.421)
    const outline=[[a-.718,water,b+.974],[a+.718,water,b+.974],[a+.718,water,b-.974],[a-.718,water,b-.974]]
    ripples+=path(outline.map(plot),xy)
  }
  for(const {x,y,z,k} of harborPads)beam([x,y,z],[x,y+5.371*k,z],.568*k)
  for(const [a,b]of harbor.buoys){
    for(const r of [.567,.855]){
      const ring=Array.from({length:24},(_,i)=>plot([a+r*cos(i*PI/12),water,b+r*sin(i*PI/12)]))
      ripples+=path(ring,xy)
    }
  }
  return '<path d="'+shapes.join('')+'" fill="#144055" fill-rule="nonzero" opacity=".49" stroke="none"/>'+
    '<path d="'+ripples+'" stroke="#f4f6ee" stroke-dasharray="22 9" stroke-width="5"/>'
}

// 以 256 列记录每个面必须等哪些面先印。倾斜时横坐标一直不变。
// 只有从未在同一列相遇的构件能交换顺序，留半列空隙容纳描边与抗锯齿。
function register(batch,blocks){
  const columns=Array(256),ready=new Map()
  function stage(job){
    if(!ready.has(job.shade))ready.set(job.shade,[])
    ready.get(job.shade).push(job)
  }
  for(const {points,shade} of batch){
    let left=1,right=-1
    for(const [x] of points){left=Math.min(left,x);right=Math.max(right,x)}
    const l=Math.max(0,Math.floor(left*128+127.25)),r=Math.min(255,Math.floor(right*128+128.75))
    const job={points,shade,before:0,after:[]}
    let last
    for(let x=l;x<=r;x++){
      const other=columns[x]
      if(other&&last!==other){job.before++;other.after.push(job)}
      last=other
      columns[x]=job
    }
    if(!job.before)stage(job)
  }
  let svg=''
  while(ready.size){
    let active
    for(const tasks of ready.values())if(!active||tasks.length>active.length)active=tasks
    const shade=active[0].shade,paths=[]
    // 同色面被释放后直接追加到本轮待印队列。
    for(const job of active){
      paths.push(job.points)
      for(const next of job.after)if(--next.before===0)stage(next)
    }
    blocks.push({shade,paths})
    svg+='<path data-piece="" fill="'+shade+'" stroke="'+shade+'"/>'
    ready.delete(shade)
  }
  return svg
}
function artwork(cuts,bins,site,view){
  const blocks=[]
  const slab=(layer,i)=>{
    const {paths,h}=layer
    const paper=i===12||i===25?sun:i%6===0?'#d8dedd':stock
    const d=paths.map(loop=>path(loop,([x,z])=>Math.round(x*1000)+','+Math.round(z*1000))).join('')
    const bold=(i+1)%6===0
    const offset=bold?'<path d="'+d+'" stroke="#1db4c8" stroke-width="12" transform="translate(-11,-6)"/>'+
      '<path d="'+d+'" stroke="#ff5332" stroke-width="12" transform="translate(11,6)"/>':''
    let sea=''
    if(site===1&&i===0){
      const marks=[]
      for(let j=-21;j<=21;j++){
        const y=j*45,reach=Math.round(Math.sqrt(970**2-y**2))
        marks.push('M-'+reach+' '+y+'H'+reach)
      }
      sea='<circle r="984" fill="#67bfcb" stroke-width="9"/>'+waterShadow(view)+'<path stroke="#fffbe6" d="'+marks.join('')+'" stroke-dasharray="15 17 65 37" stroke-width="4"/>'
    }
    return '<g fill-rule="evenodd" data-level="'+h+'">'+sea+offset+'<path d="'+d+'" fill="'+paper+'" stroke-width="'+(bold?9.9:5.41)+'"/></g>'
  }
  const pieces=group=>register(group,blocks)
  let print='<g fill="none" stroke="'+ink+'" stroke-linejoin="round" stroke-width=".435" data-territory="">'
  for(const [i,layer]of cuts.entries())print+=pieces(bins[i])+slab(layer,i)
  print+=pieces(bins.at(-1))+'</g>'
  return {svg:print,blocks}
}

// 相邻面和切口共享顶点。三维面积在固定朝向上的两个分量只算一次。
function indexFaces(blocks){
  const index=new Map(),nodes=[]
  const id=v=>{
    const key=v.join(',')
    if(!index.has(key)){
      index.set(key,nodes.length)
      nodes.push(v)
    }
    return index.get(key)
  }
  const pieces=blocks.map(({paths})=>paths.map(poly=>{
    let a=0,b=0,prev=poly.at(-1)
    for(const v of poly){
      a+=prev[0]*v[2]-v[0]*prev[2]
      b+=prev[0]*v[1]-v[0]*prev[1]
      prev=v
    }
    return {a,b,vertices:poly.map(id)}
  }))
  return {pieces,nodes}
}

// 倾角在 0° 和 76° 之间，两端都不可能成为上下界的点也不参与中间帧的取景。
function bounds(samples){
  const sorted=samples.sort((a,b)=>a[0]-b[0])
  const result=[]
  let far=-Infinity,near=Infinity
  for(const p of sorted)if(p[1]>far){far=p[1];result.push(p)}
  for(const p of sorted.reverse())if(p[1]<near){near=p[1];result.push(p)}
  return result
}
export function edition(site){
  if(papers.has(site))return papers.get(site)
  const bearing=[-.437,.491,-30*PI/180][site],ca=cos(bearing),sa=sin(bearing)
  const view=(x,h,z)=>[x*ca-z*sa,h,x*sa+z*ca]
  const cuts=field(site).map(({h,paths})=>({h,paths:paths.filter(p=>p.length>=4).map(p=>p.map(([x,z])=>{
    const [u,,w]=view(x,h,z)
    return [u,w]
  }))}))
  const bins=divide(site,cuts,view)
  const extent=site===1?[[bayLevel,-.985],[bayLevel,.985]]:[]
  for(const {h,paths} of cuts){
    let top=1,bottom=-1
    for(const loop of paths)for(const [,z]of loop){top=Math.min(top,z);bottom=Math.max(bottom,z)}
    extent.push([h,top],[h,bottom])
  }
  for(const g of bins)for(const part of g)for(const [,h,z]of part.points)extent.push([h,z])
  const print=artwork(cuts,bins,site,view)
  const result={view,cuts,bins,extent:bounds(extent),...print,...indexFaces(print.blocks)}
  papers.set(site,result)
  return result
}

// 交给浏览器的只需顶点、可见边界和印刷顺序。中间裁切面留在制版线程。
const staged=new Map()
export function preparedPlate(site,ready){
  if(staged.has(site))return staged.get(site)
  if(!ready){
    const {extent,svg,nodes,cuts,pieces}=edition(site)
    ready={extent,svg,nodes,pieces,cuts:cuts.map(({h})=>({h}))}
    papers.delete(site)
  }
  staged.set(site,ready)
  return ready
}

// 让所有图形从 0° 俯视连续过渡到 76°。上缘只吃进字脚，避开字母横杠。
// 标高以测区高度计，透视轴和建筑始终来自同一个正交投影。
export function posture(site,value){
  const {extent}=preparedPlate(site)
  const theta=value*76*PI/180,flat=cos(theta),lift=sin(theta)*[1.081,1.179,.936][site]
  let a=Infinity,b=-Infinity
  for(const [h,z]of extent){
    const y=z*flat-h*lift
    a=Math.min(a,y)
    b=Math.max(b,y)
  }
  const scale=Math.min(215,361/(b-a))
  const y=357-(a+b)*scale*.5
  const at=(u,h,z)=>[250+u*scale,y+(z*flat-h*lift)*scale]
  return {at,scale,flat,lift,y,high:y+a*scale,low:y+b*scale}
}
export function composePlate(root){
  const site=+root.querySelector('[data-atlas-site]').dataset.atlasSite
  const {cuts,pieces,nodes}=preparedPlate(site)
  const points=Array(nodes.length)
  const stones=Array.from(root.querySelectorAll('[data-level]'))
  const houses=Array.from(root.querySelectorAll('[data-piece]'))
  return t=>{
    const {scale,flat,lift,y}=posture(site,t)
    const dz=flat*scale,dh=lift*scale
    for(let i=0;i<nodes.length;i++){
      const [x,h,z]=nodes[i]
      points[i]=Math.round((250+scale*x)*10)/10+','+Math.round((y+dz*z-dh*h)*10)/10
    }
    for(let k=0;k<stones.length;k++){
      const y0=y-cuts[k].h*dh
      stones[k].setAttribute('transform','matrix('+(scale/1000).toFixed(6)+' 0 0 '+(dz/1000).toFixed(6)+' 250 '+y0.toFixed(2)+')')
    }
    for(let j=0;j<houses.length;j++){
      let d=''
      for(const {a,b,vertices} of pieces[j]){
        // 同色面合并时统一绕向，避免重叠处把实心的塔柱印成空心。
        const dir=dz*a>dh*b?1:-1
        let i=dir>0?0:vertices.length-1
        d+='M'+points[vertices[i]]
        for(i+=dir;i>=0&&i<vertices.length;i+=dir)d+='L'+points[vertices[i]]
        d+='Z'
      }
      houses[j].setAttribute('d',d)
    }
  }
}
