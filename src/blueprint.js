// 正投影制图。导线、点列和尺寸刻线从包围盒的八个实测投影点生成。
const links=[]
for(let i=0;i<8;i++)for(let b=1;b<8;b*=2)if(!(b&i))links.push([i,i|b,b])
export function benchDraft(canvas){
  const ctx=canvas.getContext('2d',{alpha:true})
  if(!ctx)return ()=>{}
  let w=0,h=0,last,ratio=0
  const redraw=()=>{
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    ratio=Math.min(2,devicePixelRatio,1410/Math.max(w,h))
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    if(last)draw(last)
  }
  const pen=(color,width=1,dash=[])=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash)
  }
  const stroke=(a,b)=>{
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
  }
  function point(v,n){
    const [x,y]=v
    pen(n?'#f9f7f1b6':'#ffea00',1.23)
    ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x+5,y);ctx.moveTo(x,y-5);ctx.lineTo(x,y+5);ctx.stroke()
    ctx.fillStyle=n?'#e5ebf2':'#ffed00'
    ctx.fillRect(x-1.5,y-1.5,3,3)
  }
  function draw(data){
    last=data
    if(!w||!h)return
    ctx.clearRect(0,0,w,h)
    const pts=data.guide.map(([x,y,z])=>[w*(x*1.045-.0225),h*(y*1.045-.0225),z])
    const close=pts.reduce((i,v,k)=>v[2]<pts[i][2]?k:i,0)
    const active=data.spacing>.18||data.focus>=0
    ctx.globalAlpha=active?.84:.59
    for(const [i,j,type] of links){
      const a=pts[i],b=pts[j]
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)
      if(d<.5)continue
      const major=i===close||j===close
      if(major){
        const nx=-dy/d,ny=dx/d
        for(const s of [-1,1]){
          const shift=s*(w>530?2.2:1.3)
          pen(s===1?'#54e9f396':'#fb6743b3',s===1?1.65:1.04)
          stroke([a[0]+nx*shift,a[1]+ny*shift],[b[0]+nx*shift,b[1]+ny*shift])
        }
        pen('#e7eff8b9',1.28)
        ctx.beginPath()
        for(let k=0;k<=40;k++){
          const pos=k/40,len=k%10===0?10:k%5===0?7:3
          const x=a[0]+dx*pos,y=a[1]+dy*pos
          ctx.moveTo(x,y);ctx.lineTo(x+nx*len,y+ny*len)
        }
        ctx.stroke()
      }
      pen(major?'#fff5dada':'#dbe8fd88',major?1.36:1,major?[]:[7,3.6])
      stroke(a,b)
      if(!major&&type!==2){
        ctx.fillStyle='#d9e9ffa1'
        const offset=type===1?6:-6
        for(let k=1;k<22;k++){
          ctx.fillRect(a[0]+dx*k/22-1-dy/d*offset,a[1]+dy*k/22-1+dx/d*offset,1.8,1.8)
        }
      }
    }
    pts.forEach((v,i)=>point(v,i!==close))
    if(data.scan>0&&data.scan<1){
      const y=data.level*h
      ctx.globalAlpha=Math.sin(data.scan*Math.PI)
      pen('#ffeb00',1.7)
      stroke([w*.047,y],[w*.953,y])
      pen('#ffeb006e',.85,[3,4]);stroke([w*.07,y+5],[w*.93,y+5])
    }
    ctx.globalAlpha=1
  }
  new ResizeObserver(redraw).observe(canvas)
  return draw
}
