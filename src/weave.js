import siteConfig from '../site.config.json' with {type:'json'}
// 在织带本地坐标系里排字、织纹和包边。短条沿平滑后的挂带折线贴合。
function texture(amber){
  const image=document.createElement('canvas')
  image.width=1536;image.height=136
  const c=image.getContext('2d')
  const ink=amber?'#171b1f':'#e8e9e6'
  c.fillStyle=amber?'#fbe400':'#212327'
  c.fillRect(0,0,1536,136)
  c.fillStyle=ink
  c.font='900 77px Anybody, Arial'
  c.textBaseline='middle'
  c.textAlign='center'
  for(let k=0;k<2;k++){
    const origin=k*768
    c.fillText(siteConfig.name,origin+335,73)
    c.save()
    c.translate(origin+540,31)
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,0);c.lineTo(35,0);c.lineTo(60,37);c.lineTo(35,74);c.lineTo(0,74);c.lineTo(24,37);c.fill()
      c.translate(48,0)
    }
    c.restore()
    c.fillRect(origin+43,30,6,76);c.fillRect(origin+63,30,14,76)
    c.fillRect(origin+94,30,4,76)
  }
  for(let i=-150;i<1536;i+=4){
    c.beginPath();c.moveTo(i,0);c.lineTo(i+62,136)
    c.strokeStyle=amber?'#5233004d':'#d6dbe52b';c.lineWidth=1.7;c.stroke()
  }
  for(let y=0;y<136;y+=3){
    c.fillStyle=y%2===0?'#00000022':'#ffffff17';c.fillRect(0,y,1536,1.5)
  }
  const sheen=c.createLinearGradient(0,0,0,136)
  for(const [v,col] of [[0,'#0b121981'],[.043,'#ffffff31'],[.093,'#14181e32'],[.2,'#ffffff08'],[.75,'#00000002'],[.89,'#1c1e213a'],[.93,'#ffffff38'],[1,'#16191dab']])sheen.addColorStop(v,col)
  c.fillStyle=sheen;c.fillRect(0,0,1536,136)
  c.setLineDash([9,5])
  for(const y of [8,128]){
    c.beginPath();c.moveTo(0,y);c.lineTo(1536,y);c.lineWidth=2;c.strokeStyle=amber?'#6d5b0096':'#d5d5d867';c.stroke()
  }
  return image
}

function path(cord){
  // 带子比离散的受力点更宽。只平滑中心线，首尾仍精确落在挂点。
  for(let k=0;k<3;k++){
    const last=cord
    cord=last.map((p,i)=>i&&i+1<last.length?{
      x:p.x*.5+(last[i-1].x+last[i+1].x)*.25,
      y:p.y*.5+(last[i-1].y+last[i+1].y)*.25
    }:p)
  }
  const list=[]
  for(let i=0;i<cord.length-1;i++){
    const a=cord[Math.max(0,i-1)],b=cord[i],c=cord[i+1],d=cord[Math.min(i+2,cord.length-1)]
    for(let j=0;j<5;j++){
      const t=j/5
      const blend=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
      list.push({x:blend('x'),y:blend('y')})
    }
  }
  list.push(cord[cord.length-1])
  return list
}
function strip(c,texture,list,size,dir,offset){
  const points=path(list),width=.087*size
  c.lineJoin='round';c.lineCap='butt';c.lineWidth=width*.869
  c.strokeStyle=dir===1?'#1d1f22':'#c6b600'
  c.beginPath()
  for(const p of points)c.lineTo(p.x*size,p.y*size)
  c.stroke()
  const offsets=[]
  for(let i=0;i<points.length;i++){
    const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)]
    const nx=prev.y-next.y,ny=next.x-prev.x
    const r=width*.5*(1-.088*Math.sin(i*5/(points.length-1)+dir))/(Math.hypot(nx,ny)||1e-7)
    offsets.push({x:nx*r,y:ny*r})
  }
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],t=i/(points.length-1)
    const dx=b.x-a.x,dy=b.y-a.y
    const length=Math.hypot(dx,dy)*size
    if(length<.05)continue
    c.save()
    c.translate(a.x*size,a.y*size)
    c.rotate(Math.atan2(dy,dx))
    const gauge=width*(1-.088*Math.sin(t*5+dir))
    // 在高曲率处让纹理的两端分别延伸到近邻法线，避免出现扇形空隙。
    const skew=r=>Math.abs((r.x*dx+r.y*dy)*size/length)
    const pad=Math.max(skew(offsets[i]),skew(offsets[i+1]))
    const span=texture.height*length/width
    const u=(offset%texture.width+texture.width)%texture.width
    const sample=Math.min(span,texture.width-u)
    const over=.73+Math.min(gauge*.52,pad)
    c.drawImage(texture,u,0,sample,texture.height,-over,-gauge/2,length*sample/span+over*2,gauge)
    if(sample<span)c.drawImage(texture,0,0,span-sample,texture.height,length*sample/span-over,-gauge/2,length*(1-sample/span)+over*2,gauge)
    const shade=.048+.22*(.5+.5*Math.sin(9*t+Math.atan2(dx,dy)*2+dir))**3
    c.fillStyle='rgba(10,13,20,'+shade+')'
    c.fillRect(0,-gauge*.5,length,gauge)
    c.restore()
    offset+=span
  }
}
export function weave(canvas){
  const ctx=canvas.getContext('2d')
  let fabrics,ratio
  function resize(w,h){
    ratio=Math.min(2,devicePixelRatio||1,2320/w)
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*.54*ratio)
  }
  function draw(rig,x,y,size){
    if(!ctx)return
    if(!fabrics)fabrics=[texture(false),texture(true)]
    const pin=rig.pin()
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(ratio,0,0,ratio,x*ratio,y*ratio)
    // 先铺后方深色织带，再铺黄色正面。两条带子同扣、不同起点。
    strip(ctx,fabrics[0],[...rig.cords[1],pin],size,1,721)
    strip(ctx,fabrics[1],[...rig.cords[0],pin],size,-1,648)
  }
  return {draw,resize,fonts(){fabrics=null}}
}
