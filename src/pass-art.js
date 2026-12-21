import siteConfig from '../site.config.json' with {type:'json'}
import {isolines} from './altitude.js'

const {PI,sin,cos}=Math
const radians=PI/180
export function passTarget(svg){
  const arc=(n,r,w)=>{
    let d=''
    for(let i=0;i<n;i++){
      const a=i*PI*2/n,len=i%15===0?w*4:i%5===0?w*2:w
      const pt=v=>(400+v*sin(a)).toFixed(1)+' '+(400-v*cos(a)).toFixed(1)
      d+='M'+pt(r-len)+'L'+pt(r)
    }
    return d
  }
  svg.innerHTML='<g fill="none" stroke="currentColor">'+
    '<circle cx="400" cy="400" r="380"/><circle cx="400" cy="400" r="340" stroke-dasharray="4 11"/>'+
    '<path d="'+arc(300,374,4)+'" stroke-width="1.3"/>'+
    '<path d="'+arc(60,398,7)+'" stroke-width=".8"/>'+
    '<path d="M400 -200V1000M-400 400H1200" stroke-dasharray="26 5 3 5"/>'+
    '<path d="M0 389v22m800-22v22M-11 400H11m778 0h22" stroke-width="1.5"/></g>'
}
export function makeBarcode(node){
  const bars=[]
  let x=0
  for(const code of siteConfig.name){
    const b=code.charCodeAt(0)
    for(let i=0;i<8;i++){
      const w=(b>>i)&1?3:1
      bars.push('M'+x+' 0h'+w+'v20h-'+w+'Z')
      x+=w+(i%5===2?3:1.4)
    }
  }
  node.innerHTML='<svg viewBox="0 0 '+x+' 20" fill="currentColor" preserveAspectRatio="none"><path d="'+bars.join('')+'"/></svg>'
}

// 把被选地形沿经纬网缠成一颗浮雕球。后半球只保留稀疏经纬线，主等高线按深度截断。
export function globe(canvas){
  const ctx=canvas.getContext('2d')
  if(!ctx)return {site(){},paint(){}}
  const xyz=(a,b,r=1)=>[r*sin(a)*cos(b),r*sin(b),r*cos(a)*cos(b)]
  const grid=[]
  for(let n=0;n<16;n++)grid.push(Array.from({length:65},(_,i)=>xyz(n*PI/8,PI*(i/64-.5))))
  for(let n=-5;n<=5;n++)grid.push(Array.from({length:129},(_,i)=>xyz(i*PI/64,n*PI/12)))
  const sheets=new Map()
  let levels
  function site(n){
    if(!sheets.has(n)){
      const data=isolines(n,22,true).map(({h,paths})=>paths.filter(row=>row.length>4)
        .map(row=>row.map(([u,v])=>xyz(u*PI,v*PI*.49,1+h*.086))))
      sheets.set(n,data)
    }
    levels=sheets.get(n)
  }
  function paint(t,tilt){
    if(!levels)return
    const a=.22+tilt*.18,sa=sin(a),ca=cos(a)
    const st=sin(t),ct=cos(t)
    ctx.setTransform(1,0,0,1,370,370)
    ctx.clearRect(-370,-370,740,740)
    const arc=(r,w,c)=>{
      ctx.strokeStyle=c;ctx.lineWidth=w
      ctx.beginPath();ctx.arc(0,0,r,0,2*PI);ctx.stroke()
    }
    arc(344,1.5,'#fffffa87')
    arc(282,2.2,'#ffef00d6')
    for(let i=0;i<180;i++){
      const k=i*2*radians,w=i%15===0?25:i%5===0?14:6
      ctx.beginPath()
      ctx.moveTo(335*sin(k),335*cos(k))
      ctx.lineTo((335-w)*sin(k),(335-w)*cos(k))
      ctx.lineWidth=i%15===0?4:2
      ctx.strokeStyle=i%15===0?'#ffe900':'#d1d7deaa'
      ctx.stroke()
    }
    ctx.rotate(-.27)
    const project=(paths,front)=>{
      ctx.beginPath()
      for(const line of paths){
        let visible=false
        for(const [u,v,w] of line){
          const z=w*ct-u*st
          if((z*ca+v*sa>0)!==front){visible=false;continue}
          const x=282*(u*ct+w*st),y=282*(v*ca-z*sa)
          if(visible)ctx.lineTo(x,y)
          else ctx.moveTo(x,y)
          visible=true
        }
      }
      ctx.stroke()
    }
    ctx.lineWidth=1.3;ctx.strokeStyle='#97b2b56e'
    ctx.setLineDash([3,8]);project(grid,false)
    ctx.setLineDash([]);project(grid,true)
    ctx.lineCap='round';ctx.lineJoin='round'
    levels.forEach((paths,i)=>{
      const strong=i%5===3
      ctx.strokeStyle=strong?'#ffeb00':'#f8fbf4cc'
      ctx.lineWidth=strong?4:2.2
      project(paths,true)
    })
    ctx.beginPath();ctx.moveTo(-356,0);ctx.lineTo(356,0)
    ctx.moveTo(0,-356);ctx.lineTo(0,356)
    ctx.strokeStyle='#ffed0099';ctx.lineWidth=1.6;ctx.stroke()
    ctx.fillStyle='#ffe600'
    ctx.fillRect(-8,-8,16,16)
  }
  return {paint,site}
}
