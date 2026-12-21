import {inset} from './site-inset.js'
import {dark,glass,yellow,metal} from './miniature.js'
import {resolution} from './altitude.js'
const {min,max}=Math

// 在相邻的两道山脊之间只画这一段范围内的立面，不让高架从前山穿出。
function slice(face,z,sign){
  let prev=face.at(-1),a=(prev[2]-z)*sign
  const out=[]
  for(const v of face){
    const b=(v[2]-z)*sign
    if((a<0)!==(b<0)){
      const t=a/(a-b)
      out.push([prev[0]+(v[0]-prev[0])*t,prev[1]+(v[1]-prev[1])*t,z])
    }
    if(b>=0)out.push(v)
    prev=v;a=b
  }
  return out
}
const q=n=>Math.round(n*10)/10
function imprint(face,place){
  const pts=face.map(v=>place(...v))
  let area=0,prev=pts.at(-1)
  for(const [x,y]of pts){
    area+=x*prev[1]-y*prev[0]
    prev=[x,y]
  }
  if(Math.abs(area)<.015)return ''
  if(area<0)pts.reverse()
  return 'M'+pts.map(([x,y])=>q(x)+','+q(y)).join('L')+'Z'
}
function ink(face,material,site){
  if(material===yellow)return '#ffdf76'
  if(site===1&&(material===dark||material===metal)){
    const x=face.map(v=>v[0]),h=face.map(v=>v[1])
    if(max(...x)-min(...x)>.044&&max(...h)-min(...h)>.17)return '#ff944f'
  }
  if(site===0&&material===dark&&face.some(v=>v[1]>1.11))return '#8f7764'
  if(material===dark||material===glass)return '#16161b'
  const [a,b,c]=face
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  const top=Math.abs(x*w-u*z),scale=Math.hypot(top,x*v-u*y,y*w-v*z)
  const angle=top/(scale||1)
  if(angle>.8)return material===metal?'#d66240':'#fff3d8'
  return angle>.41?'#e1b09b':material===metal?'#4a3935':'#9e806e'
}

export function figures(site,{frame,rows,place,extent}){
  const {vertices:v,indices:f}=inset(site,frame)
  const bins=rows.map(()=>[])
  const range=(rows.length-1)*resolution/(2*extent)
  const plane=k=>k/range-1
  for(let i=0;i<f.length;){
    const a=f[i],poly=[a,f[i+1],f[i+2]]
    i+=3
    while(i<f.length&&f[i]===a){poly.push(f[i+2]);i+=3}
    const face=poly.map(n=>[v[n*4],v[n*4+1],v[n*4+2]])
    const from=Math.min(...face.map(p=>p[2])),to=Math.max(...face.map(p=>p[2]))
    if(to< -1||from>=plane(rows.length-1)||face.every(p=>p[0]>1)||face.every(p=>p[0]< -1))continue
    const pigment=ink(face,v[a*4+3],site)
    const lo=max(0,Math.floor((from+1)*range)),hi=min(rows.length-2,Math.floor((to+1)*range))
    for(let k=lo;k<=hi;k++){
      const a0=plane(k),a1=plane(k+1)
      let segment=from<a0?slice(face,a0,1):face
      if(segment.length>2&&to>a1)segment=slice(segment,a1,-1)
      if(segment.length<3)continue
      const d=imprint(segment,place)
      if(!d)continue
      const depth=segment.reduce((s,p)=>s+p[2]+.028*p[1],0)/segment.length
      bins[k].push({d,depth,pigment})
    }
  }
  return bins.map(group=>{
    group.sort((a,b)=>a.depth-b.depth)
    let hue='',path='',svg=''
    function paint(){if(path)svg+='<path d="'+path+'" fill="'+hue+'" stroke="'+hue+'" stroke-width=".48"/>'}
    for(const part of group){
      if(hue!==part.pigment){
        paint();hue=part.pigment;path=''
      }
      path+=part.d
    }
    paint()
    return svg
  })
}
