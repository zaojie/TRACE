import {$,$$,p,animate,beep,popup,say} from './runtime.js'
import {Spring,runner,limit,glide,snap} from './kinetics.js'
import {perspective} from './negative-space.js'
import {prepareEtch} from './darkroom.js'
import {slope,cutMask} from './skyline.js'
import {printMap} from './altitude.js'

export function setupNegatives(film,frames,site){
  const dialog=$('#negatives'),desk=$('.neg-frame')
  const glass=$$('.neg-glass'),labels=$$('.neg-labels i'),select=$$('[data-neg]')
  const printKeys=$$('[data-stock-art]'),cross=$$('.tie-lines path'),base=$('.glass-map')
  let mapSite=-1
  const range=$('#neg-range'),percent=$('.neg-spacing output'),toggle=$('.toggle-neg')
  const turn=new Spring(0,2.38,.735),elevation=new Spring(0,2.46,.79)
  const spread=new Spring(0,2.27,.702),focus=new Spring(0,2.66,.75)
  const roll=new Spring(0,2.65,.775),vars=[turn,elevation,spread,focus,roll]
  let on=false,w=0,h=0,id=0,current=-1,gap=80,pantone='color',grip,bases,planes,epoch=0
  let facing=0,tilt=0,prior=0,stepGap=80,openSound=0
  const titles=['远景','标绘','设施','近景']
  function aim(snapNow=false){
    const active=current!==-1,single=active||!gap
    const pitch=gap/100
    turn.target=single?0:facing
    elevation.target=single?0:tilt
    spread.target=active?0:pitch
    roll.target=single?0:(w<h?-5.5:5.5)
    focus.target=active?1:0
    if(snapNow||p.reduce)vars.forEach(s=>s.snap())
    redraw()
  }
  function draw(){
    if(!on||!w||!h)return
    const zoom=limit(focus.value,0,1),separation=limit(spread.value,0,1.08)
    const projected=perspective({width:w,height:h,turn:turn.value,elevation:elevation.value,
      roll:roll.value,gap:separation,select:prior,lift:zoom})
    planes=projected.layers
    const wire=limit(separation*3.4,0,1)*(1-zoom)
    const marker=limit((Math.hypot(planes[1].pin[0]-planes[0].pin[0],planes[1].pin[1]-planes[0].pin[1])-16)/24,0,1)
    base.style.transform='rotateX(61deg) rotateZ('+(turn.value*-.36)+'deg)'
    desk.style.setProperty('--unfold',wire.toFixed(4))
    for(let i=0;i<4;i++){
      const el=glass[i],label=labels[i],plane=planes[i]
      el.style.transform=plane.transform
      el.style.opacity=plane.opacity
      el.style.setProperty('--glass',wire.toFixed(4))
      label.style.transform='translate('+plane.pin[0]+'px,'+plane.pin[1]+'px) translate(-50%,-50%)'
      label.style.opacity=wire*marker
    }
    cross[0].setAttribute('d',projected.braces)
    cross[1].setAttribute('d',projected.centre)
    for(const path of cross)path.style.opacity=wire
  }
  const redraw=runner(dt=>{
    if(!on||document.hidden)return false
    for(const s of vars)p.reduce?s.snap():s.step(dt)
    draw()
    return vars.some(v=>v.moving)
  })
  function compose(){
    w=desk.clientWidth;h=desk.clientHeight
    facing=w<h?9.5:51
    tilt=w<h?-48:-15.5
    gap=stepGap=80
    if(current>=0)current=-1
    reflect();aim()
  }
  function reflect(){
    const single=current>=0
    const value=single?0:Math.round(gap)
    percent.value=value+'%';range.value=value
    range.style.setProperty('--position',value+'%')
    toggle.textContent=single?'返回':!gap?'拆片':'合片'
    dialog.classList.toggle('registered',!single&&!gap)
    select.forEach((button,i)=>button.setAttribute('aria-pressed',current===i))
    dialog.dataset.focus=single?String(current):'all'
    $('.neg-note b').textContent=frames[id][0]+(single?' / '+titles[current]:'')
  }
  async function show(type){
    const ticket=++epoch
    pantone=type
    dialog.dataset.stock=type
    printKeys.forEach(key=>key.setAttribute('aria-pressed',key.dataset.stockArt===type))
    const ink=type==='ink'
    const plate=ink?await prepareEtch(id,bases):bases
    if(!on||!plate||epoch!==ticket)return
    const layers=ink?['.map-tint','.instruments','.map-face','.map-toe']:['.distance','.instruments','.scene-art','.near']
    for(const [i,el] of glass.entries()){
      const source=plate.querySelector(':scope>'+layers[i])
      const clone=source.cloneNode(true)
      if(clone instanceof HTMLCanvasElement){
        const ctx=clone.getContext('2d')
        ctx.drawImage(source,0,0)
        if(i===2){
          ctx.globalCompositeOperation='destination-out'
          ctx.fill(new Path2D(slope[bases.dataset.mask]))
        }
      }
      if(clone instanceof HTMLImageElement){
        if(i>1)clone.style.clipPath=cutMask(+bases.dataset.mask,i===3?1:2)
        clone.alt=''
      }
      el.replaceChildren(clone)
      animate(clone,[{opacity:.32},{opacity:1}],269,i*22,glide)
    }
  }
  function solo(n){
    if(n===current)n=-1
    current=n
    if(n>=0){
      prior=n
      animate(select[n],[{translate:'0 7px'},{translate:'0 0'}],366,0,snap)
      say('单独查看'+titles[n])
    }else say('全部四层')
    reflect();aim()
  }
  function adjust(v,hard=false){
    current=-1
    gap=limit(v,0,100)
    if(gap>5)stepGap=gap
    if(hard)spread.snap(gap/100)
    reflect();aim()
  }
  toggle.onclick=()=>current>=0?solo(-1):adjust(gap?0:stepGap)
  select.forEach((button,n)=>button.onclick=()=>solo(n))
  printKeys.forEach(button=>button.onclick=()=>show(button.dataset.stockArt))
  range.oninput=()=>adjust(+range.value,true)
  function force(angle,vertical){
    if(current>=0||!gap)adjust(stepGap)
    facing=limit(angle,-76,76);tilt=limit(vertical,-74,74)
    aim()
  }
  desk.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return
    desk.setPointerCapture(e.pointerId)
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,a:turn.value,b:elevation.value,moved:false}
    desk.classList.add('grabbing')
  }
  desk.onpointermove=e=>{
    if(e.pointerId!==grip?.id)return
    const dx=e.clientX-grip.x,dy=e.clientY-grip.y
    if(!grip.moved&&Math.hypot(dx,dy)<5)return
    grip.moved=true
    const a=grip.a+dx/w*139,b=grip.b-dy/h*135
    force(a,b)
    turn.snap();elevation.snap()
  }
  function release(e){
    if(e.pointerId!==grip?.id)return
    desk.classList.remove('grabbing')
    if(!grip.moved&&e.type==='pointerup'&&planes){
      const rect=desk.getBoundingClientRect()
      if(current>=0)solo(-1)
      else if(!gap)adjust(stepGap)
      else{
        const dx=e.clientX-rect.left,dy=e.clientY-rect.top
        const crosses=([ax,ay],[bx,by])=>(bx-ax)*(dy-ay)-(by-ay)*(dx-ax)
        const dist=planes.map(({mid,pos,pin})=>{
          const nearest=Math.hypot(pin[0]-dx,pin[1]-dy)
          if(nearest<23)return nearest-23
          if(!pos.every((a,j)=>crosses(a,pos[(j+1)%4])>=0))return Infinity
          return Math.hypot(mid[0]-dx,mid[1]-dy)
        })
        const best=Math.min(...dist)
        if(Number.isFinite(best))solo(dist.indexOf(best))
        else compose()
      }
      beep()
    }
    grip=null
  }
  desk.onpointerup=desk.onpointercancel=desk.onlostpointercapture=release
  desk.onwheel=e=>{
    if(e.ctrlKey||e.metaKey)return
    e.preventDefault()
    const delta=e.deltaY*(e.deltaMode?24:1)
    adjust(gap-delta*.075)
    if(e.timeStamp-openSound>110){beep('hover');openSound=e.timeStamp}
  }
  dialog.addEventListener('keydown',e=>{
    if(!on||e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.key.toLowerCase()
    if(key==='escape'){
      if(current<0)return
      solo(-1)
    }else if(key==='v')$('.close',dialog).click()
    else if(key==='l')show(pantone==='color'?'ink':'color')
    else if(key==='r')compose()
    else if(key==='c'||(e.target===desk&&key===' '))toggle.click()
    else if(e.target===range)return
    else if(/^[1-4]$/.test(key))solo(Number(key)-1)
    else if(key==='arrowleft'||key==='arrowright')force(facing+(key==='arrowright'?8:-8),tilt)
    else if(key==='arrowup'||key==='arrowdown')force(facing,tilt+(key==='arrowup'?8:-8))
    else return
    e.preventDefault();e.stopPropagation()
  })
  function state(){
    const active=popup()===dialog
    if(active===on)return
    on=active
    if(!on){
      epoch++;redraw.stop();grip=null;desk.classList.remove('grabbing')
      glass.forEach(el=>el.replaceChildren())
      bases=planes=null
      return
    }
    id=site()
    if(mapSite!==id){
      mapSite=id
      printMap(base,id,{size:1300,levels:23,width:1.18,color:'#c9e8fe',dots:true})
    }
    bases=$('.plate:last-child',film)
    current=-1;prior=0
    for(const s of vars)s.snap(0)
    show($('#gallery').dataset.stock==='press'?'ink':'color')
    compose();draw()
  }
  addEventListener('fieldstate',state)
  addEventListener('fieldsettings',()=>{if(on)aim()})
  document.addEventListener('visibilitychange',()=>{if(on)redraw()})
  new ResizeObserver(()=>{if(on&&(w!==desk.clientWidth||h!==desk.clientHeight))compose()}).observe(desk)
}
