import {$,$$,animate,p,popup,say} from './runtime.js'
import {arrive} from './journey.js'
import {footprint,positions} from './section-plane.js'
import {inset,profileEdges} from './site-inset.js'
import {surveyPrint} from './survey-print.js'
import {printMap,relief,resolution,clips} from './altitude.js'
import {camera} from './relief-render.js'
import {createRelief} from './relief.js'
import {Spring,limit,runner,settle} from './kinetics.js'

const count=resolution
const d3=v=>String(v).padStart(3,'0')
const zAt=row=>2*row/count-1
const views=[[-.55,.52],[0,.015],[0,1.537]]

function graph(svg,site,row){
  const scale=[82,106,74][site]
  const draw=([u,h])=>((u+1)*204).toFixed(2)+' '+(118-scale*h).toFixed(2)
  const marks=profileEdges(site,zAt(row)).map(([p,q])=>'M'+draw(p)+'L'+draw(q)).join('')
  const {heights}=relief(site)
  const path=j=>{
    let d=''
    const base=j*(count+1)
    for(let k=0;k<=count;k++){
      d+=(k?'L':'M')+(k/count*408).toFixed(1)+' '+(118-heights[base+k]*scale).toFixed(2)
    }
    return d
  }
  const curve=path(row)
  const section=curve+'V120H0Z'
  const neighbours=[-20,-16,-12,-8,-4,-2,2,4,8,12,16,20].filter(i=>row+i>=0&&row+i<=count)
  svg.innerHTML='<defs><pattern id="section-fill" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(35)"><path d="M1 0v7" stroke="currentColor" stroke-width="1"/></pattern></defs>'+
    '<g fill="none" stroke="#171b1e" stroke-opacity=".31" stroke-width="1">'+neighbours.map(i=>'<path d="'+path(row+i)+'"/>').join('')+'</g>'+
    '<path d="'+marks+'" fill="none" stroke="#f4f7f7" stroke-width="3.6"/>'+
    '<path d="'+marks+'" fill="none" stroke="#19405a" stroke-width="1.72" stroke-linecap="round"/>'+
    '<path d="'+section+'" fill="#ffec05"/><path d="'+section+'" fill="url(#section-fill)" opacity=".27"/>'+
    '<g fill="none" stroke-width="2"><path d="'+curve+'" stroke="#f34f27" transform="translate(2,-3)"/>'+
    '<path d="'+curve+'" stroke="#069fa7" transform="translate(-2,3)"/>'+
    '<path d="'+curve+'" stroke="#121416" stroke-width="3.4"/></g><path d="M0 120H408" stroke="#191b1e" stroke-width="2"/>'
}
function overlay(svg,project,w,h,row,site){
  const point=(u,v,height)=>{
    const {x,y}=project(u,v,height)
    return [+(x*w).toFixed(2),+(y*h).toFixed(2)]
  }
  const z=zAt(row),floor=-.066,{heights}=relief(site)
  const path=(pts)=>'M'+pts.map(pt=>pt.join(' ')).join('L')
  const a=point(-1,z,floor),b=point(1,z,floor)
  const front=[a,point(-1,1,floor),point(1,1,floor),b]
  let guides='',pips=''
  for(let i=0;i<=count;i+=4){
    const x=zAt(i),p=point(x,1,floor),end=point(x,i%16===0?1.076:1.033,floor)
    guides+=path([p,end])
    if(i<=row)continue
    for(let j=0;j<=count;j+=4){
      const pos=point(zAt(j),x,floor)
      const length=i%16===0&&j%16===0?1.72:.56
      pips+='M'+pos.join(' ')+'h'+length
    }
  }
  let wave=[]
  for(let i=0;i<=count;i++)wave.push(point(zAt(i),z,heights[row*(count+1)+i]))
  const pin=(v,n)=>{
    const sign=n?-1:1
    const x=limit(v[0]-sign*19,12,w-12),y=limit(v[1]+19,13,h-13)
    return '<path d="'+path([v,[x,y]])+'" stroke="#161a1e"/><circle cx="'+v[0]+'" cy="'+v[1]+'" r="3.5" stroke="#111419" fill="#ffeb00"/>'+
      '<g transform="translate('+x+' '+y+')"><circle r="11.5" fill="#15171a"/><text text-anchor="middle" x="0" y="4" font-size="11" font-weight="700" fill="#fff">'+(n?'A′':'A')+'</text></g>'
  }
  svg.innerHTML='<g fill="none" stroke="#171c21"><path d="'+path(front)+'" stroke-dasharray="5 3" stroke-width="1.25"/>'+
    '<path opacity=".55" d="'+guides+'"/><path d="'+pips+'" opacity=".6" stroke-width="1.36" stroke-linecap="round"/></g>'+
    '<path d="'+path(wave)+'" fill="none" stroke="#fff912" stroke-width="1.38" stroke-linejoin="round"/>'+pin(a,0)+pin(b,1)
  const near=point(0,1,floor),far=point(0,-1,floor)
  let dx=near[0]-far[0],dy=near[1]-far[1]
  if(Math.hypot(dx,dy)<Math.min(w,h)*.2){dx=0;dy=Math.max(126,h*.73)}
  return {shape:new Path2D(path([...wave,b,a])+'Z'),dx,dy}
}

export function initTransect(source,imprint){
  const panel=$('#transect'),holder=$('.section-field'),surface=$('.section-terrain'),grip=$('.section-touch')
  const base=$('.section-base'),print=$('canvas',base),context=print.getContext('2d')
  const sliders=$('#section-line'),output=$('.section-row output'),chart=$('.section-profile svg'),wire=$('.section-ink')
  const locations=$$('.section-sites button'),buttons=$$('.section-views button')
  let active=false,w=0,h=0,engine,drag,hits,site=0,prior=-1,previous=0,oldRow=-1,elapsed=0
  const yaw=new Spring(-.55,2.85,.68),pitch=new Spring(.52,2.85,.72)
  const blade=new Spring(77,2.8,.82,.01)
  function paint(){
    if(!engine||!active||!w||!h)return
    const row=limit(Math.round(blade.value),1,count-1)
    if(prior!==site||oldRow!==row){
      prior=site;oldRow=row
      output.value=d3(row)
      slider(row);graph(chart,site,row)
    }
    const params={x:0,y:0,sx:1,sy:1,site,yaw:yaw.value,pitch:pitch.value,gain:[.656,.584,.567][site],
      extentZ:clips[site].d/clips[site].w,
      unfold:1,terminal:false,time:elapsed,section:row}
    const {project}=camera(params)
    // 同一观察角度始终用完整地块的范围定位，移动剖线不推动镜头。
    let x0=9,x1=-9,y0=9,y1=-9
    const fit=(x,z,alt)=>{
      const q=project(x,z,alt)
      x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)
    }
    const {heights}=relief(site)
    for(let i=0;i<=count;i+=4)for(let j=0;j<=count;j+=4)
      fit(zAt(i),zAt(j),heights[j*(count+1)+i])
    for(const i of [-1,1])for(const j of [-1,1])fit(i,j,-.066)
    const {vertices:parts}=inset(site)
    for(let i=0;i<parts.length;i+=4)fit(parts[i],parts[i+2],parts[i+1])
    const factor=Math.min((w-Math.min(75,w*.17))/(x1-x0),(h-Math.min(70,h*.17))/(y1-y0))
    params.sx=factor/w;params.sy=factor/h
    params.x=.5-(x0+x1)*.5*params.sx;params.y=.49-(y0+y1)*.5*params.sy
    const state=[w,h,params.yaw,params.pitch,site,row].join('/')
    const width=w,height=h
    // 与离屏地形在同一帧交接底纸、剖线和点击区域。快速回拖时忽略旧站、旧尺寸。
    engine.paint(params,w,h,1900000,map=>{
      if(!active||site!==params.site||w!==width||h!==height||wire.dataset.frame===state)return
      wire.dataset.frame=state
      hits=overlay(wire,map,w,h,row,site)
      base.style.transform='matrix3d('+footprint(map,w,h).join(',')+')'
      base.style.setProperty('--depth',row/count*100+'%')
    })
  }
  function slider(row){
    sliders.value=row
    sliders.style.setProperty('--at',(row-1)/(count-2)*100+'%')
    sliders.setAttribute('aria-valuetext','第 '+row+' 行')
  }
  const tick=runner((dt,now)=>{
    if(!active||p.reduce)return false
    const moving=yaw.moving||pitch.moving||blade.moving
    if(!moving&&now-previous<48)return true
    const d=previous?Math.min(.076,(now-previous)*.001):dt
    previous=now;elapsed+=d
    yaw.step(d);pitch.step(d);blade.step(d);paint()
    return engine.mode!=='line'||yaw.moving||pitch.moving||blade.moving
  })
  function wake(){
    if(!active)return
    if(p.reduce){tick.stop();blade.snap();yaw.snap();pitch.snap();paint()}
    else tick()
  }
  function resize(){
    if(!active)return
    w=holder.clientWidth;h=holder.clientHeight
    wire.setAttribute('viewBox','0 0 '+w+' '+h)
    if(!engine)engine=createRelief(surface,resize)
    paint();wake()
  }
  function setRow(v,follow=false){
    const row=limit(Math.round(v),1,count-1)
    positions[site]=row
    if(follow)blade.snap(row)
    else blade.target=row
    if(follow)paint()
    wake()
  }
  function angles(a,b,id=-1){
    yaw.target=limit(a,-1.12,1.12)
    pitch.target=limit(b,.015,Math.PI/2-.013)
    buttons.forEach((el,n)=>el.setAttribute('aria-pressed',id===n))
    wake()
  }
  function view(n){
    const [a,b]=views[n]
    const upright=n===0&&panel.clientWidth<panel.clientHeight*.734
    angles(a,upright?.73:b,n)
  }
  function setSite(n,first=false){
    site=n
    if(!first)arrive(n)
    if(print.dataset.site!==String(n)){
      printMap(print,n,{size:1360,width:1.5,dots:false,color:'#3c424b'})
      context?.resetTransform()
      surveyPrint(context,n)
      print.dataset.site=n
    }
    locations.forEach((el,k)=>el.setAttribute('aria-pressed',n===k))
    if(first){yaw.snap(-.24);pitch.snap(1.03);blade.snap(count-1);view(0)}
    setRow(positions[n])
    panel.dataset.site=n
    resize()
    animate(chart,[{opacity:.2,translate:'0 16%'},{opacity:1,translate:'0 0'}],483,0,settle)
  }
  function refresh(){
    const live=panel.open&&!document.hidden
    if(live===active){wake();return}
    active=live;previous=0
    if(!live){drag=null;grip.classList.remove('held');tick.stop();return}
    setSite(panel.dataset.live?site:source(),!panel.dataset.live)
    panel.dataset.live='1'
    animate(holder,[{scale:'.82',opacity:.45},{scale:'1',opacity:1}],673,0,settle)
  }
  panel.addEventListener('close',()=>{delete panel.dataset.live;refresh()})
  for(const type of ['fieldstate','fieldsettings'])addEventListener(type,refresh)
  document.addEventListener('visibilitychange',refresh)
  new ResizeObserver(resize).observe(holder)
  locations.forEach((el,n)=>el.onclick=()=>setSite(n))
  buttons.forEach((el,n)=>el.onclick=()=>view(n))
  sliders.oninput=()=>setRow(+sliders.value,true)
  $('#imprint').onclick=e=>{
    e.preventDefault()
    imprint(site,positions[site])
    say('剖面已印入山脊海报')
  }
  function onBlade(e){
    if(!context||!hits)return false
    const b=grip.getBoundingClientRect()
    const x=(e.clientX-b.x)*w/b.width,y=(e.clientY-b.y)*h/b.height
    context.lineWidth=e.pointerType==='touch'?25:9
    return context.isPointInPath(hits.shape,x,y)||context.isPointInStroke(hits.shape,x,y)
  }
  grip.onpointerdown=e=>{
    if(!e.isPrimary||e.button||drag)return
    const cut=onBlade(e)
    if(cut){yaw.snap(yaw.value);pitch.snap(pitch.value);setRow(blade.value,true)}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw.value,b:pitch.value,cut,row:positions[site],axis:hits}
    grip.classList.toggle('blade',cut)
    grip.setPointerCapture(e.pointerId)
    grip.classList.add('held')
  }
  grip.onpointermove=e=>{
    if(!drag){grip.classList.toggle('blade',onBlade(e));return}
    if(drag.id!==e.pointerId)return
    if(drag.cut){
      const {dx,dy}=drag.axis
      setRow(drag.row+count*((e.clientX-drag.x)*dx+(e.clientY-drag.y)*dy)/(dx*dx+dy*dy),true)
      return
    }
    angles(drag.a+(e.clientX-drag.x)*3.2/w,drag.b+(drag.y-e.clientY)*2.01/h)
  }
  grip.onlostpointercapture=grip.onpointerup=grip.onpointercancel=e=>{
    if(e.pointerId===drag?.id){drag=null;grip.classList.remove('held')}
  }
  grip.ondblclick=()=>view(0)
  panel.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<1)return
    e.preventDefault()
    setRow(positions[site]+Math.sign(e.deltaY)*limit(Math.round(Math.abs(e.deltaY)/24),1,9))
  },{passive:false})
  panel.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||popup()!==panel)return
    const key=e.key.toLowerCase()
    if(key==='v'&&!e.repeat)$('.close',panel).click()
    else if(/^[123]$/.test(key))locations[+key-1].click()
    else if(e.target===sliders)return
    else if(key==='r'||key==='home')view(0)
    else if(key==='arrowup'||key==='arrowdown')setRow(positions[site]+(key==='arrowdown'?1:-1)*(e.shiftKey?8:1),true)
    else if(key==='arrowleft'||key==='arrowright')angles(yaw.target+(key==='arrowleft'?-.125:.125),pitch.target)
    else return
    e.preventDefault()
  })
}
