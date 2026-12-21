import siteConfig from '../site.config.json' with {type:'json'}
import {$,$$,animate,popup,p,beep,say,number,cycle} from './runtime.js'
import {limit,runner,Spring,snap,settle} from './kinetics.js'
import {siteImage} from './architecture/atlas.js'
import {printMap} from './altitude.js'
import {arrive} from './journey.js'
import {terrains} from './printworks.js'
import {globe,passTarget,makeBarcode} from './pass-art.js'
import {weave} from './weave.js'
import {Suspension} from './suspension.js'
import clip from './pass-clip.svg'

export function initProfile(site){
  const dialog=$('#profile'),centre=$('.pass-centre'),carrier=$('.carrier')
  const badge=$('.id-badge'),holder=$('.sleeve'),model=$('.pass-model')
  const flipKey=$('.turn-pass'),serial=$('.pass-serial b')
  const rig=new Suspension(),straps=weave($('.woven')),world=globe($('.pass-globe'))
  const lean=new Spring(0,3.42,.69),pitch=new Spring(0,3.31,.75)
  const flip=new Spring(0,2.28,.615),drop=new Spring(0,1.72,.635),foil=new Spring(0,3.4,.79)
  const texture=$('.pass-etch'),letters=$('.pass-print'),scope=$('.pass-target svg')
  let id=-1,active=false,reverse=false,point,block=false,render=true
  let reroll=true,lastTime=0
  let side=0,unit,ox,oy,awake=false,rotation=.41,previous=0,lastFilm=0
  $('.pass-clip').innerHTML=clip
  passTarget($('.pass-target svg'));makeBarcode($('.code-bars'))
  function paint(){
    const b=rig.body,tx=b.x*unit,ty=(b.y+drop.value)*unit
    const r=flip.value*180+lean.value*8.6
    const angle=b.angle
    const gloss=51+38*lean.value+angle*47+31*Math.sin(flip.value*Math.PI)
    carrier.style.transform='translate3d('+tx+'px,'+ty+'px,0) rotate('+angle+'rad)'
    holder.style.transform='rotateX('+(-pitch.value*6.1)+'deg) rotateY('+r+'deg)'
    holder.style.setProperty('--shine',gloss.toFixed(2)+'%')
    holder.style.setProperty('--glint',(gloss*4.4).toFixed(2)+'deg')
    holder.style.setProperty('--light',String(.22+.56*Math.abs(Math.sin(r*Math.PI/180))))
    const sway=b.x+lean.value*.36
    letters.style.transform='translateX('+(sway*1.9).toFixed(3)+'%)'
    scope.style.transform='rotate('+(-11*sway).toFixed(3)+'deg)'
    const exposed=limit(Math.max(foil.value,Math.sin(flip.value*Math.PI)*1.26),0,1)
    const reveal=exposed*127-14
    texture.style.setProperty('--edge-x',reveal.toFixed(2)+'%')
    if(reroll||rig.awake||drop.moving)straps.draw(rig,ox,oy+drop.value*unit,unit)
    reroll=rig.awake||drop.moving
  }
  const tick=runner((dt,time)=>{
    if(!active||!unit){lastTime=0;return false}
    // 较慢的合成帧也要走完对应的物理时间，约束求解仍按固定步长运行。
    if(lastTime)dt=Math.min(.36,Math.max(dt,(time-lastTime)*.001))
    if(p.reduce){
      lean.snap(0);pitch.snap(0);flip.snap();drop.snap();foil.snap(0)
    }else{
      lean.step(dt);pitch.step(dt);flip.step(dt);drop.step(dt);foil.step(dt)
      for(let s=dt;s>0&&rig.awake;s-=.06)rig.step(Math.min(.06,s))
    }
    const moving=rig.awake||lean.moving||pitch.moving||flip.moving||drop.moving||foil.moving
    if(render||moving||awake){paint();render=false}
    awake=moving
    const seen=flip.value>.44
    if(seen&&(time-lastFilm>46||!previous||p.reduce)){
      if(previous&&!p.reduce)rotation+=Math.min(.10,.001*(time-previous))*.47
      lastFilm=previous=time
      world.paint(rotation+lean.value*.37,rig.body.angle+pitch.value*.34)
    }else if(!seen)previous=0
    const run=moving||(!p.reduce&&seen)
    lastTime=run?time:0
    return run
  })
  function wake(){
    if(!active)return
    render=true
    tick()
  }
  function release(){
    point=null
    rig.release()
    badge.classList.remove('pulling')
    lean.target=0;pitch.target=0;foil.target=0;wake()
  }
  function resize(){
    if(!active)return
    const box=centre.getBoundingClientRect()
    if(!box.height)return
    point=null;badge.classList.remove('pulling')
    unit=box.height;ox=box.x+box.width/2;oy=box.y+unit/2
    const space=limit(ox/unit-.249,.241,1.23)
    rig.reset(oy/unit,space)
    straps.resize(dialog.clientWidth,dialog.clientHeight);reroll=true
    wake()
  }
  function choose(index,first=false){
    if(id===index)return
    const old=id
    id=index
    if(!first)arrive(id)
    dialog.dataset.edition=number(id+1)
    const code=['SNOWLINE','COASTLINE','RED SAND'][id]
    const title=terrains[id]
    model.src=siteImage(id)
    $('img',texture).src=siteImage(id,true)
    serial.textContent=$('.pass-id').textContent=number(id+1)
    $('.pass-foot b').textContent=siteConfig.name.slice(0,2)+' / '+number(id+1)
    $('.pass-local b').textContent=title
    $('.pass-local small').textContent='0'+(id+1)+' / '+code
    $('.pass-zone').textContent=code
    $('.pass-nameplate').textContent=title
    // 纸纹只在换景时印刷一次，避免摆动时对全屏地图反复滤色。
    const plate=$('.pass-atlas')
    printMap(plate,id,{size:1250,color:id===1?'#fff':'#18191b',width:1.45,levels:24,dots:true})
    const ctx=plate.getContext('2d')
    if(ctx){
      ctx.save()
      ctx.scale(1,.74)
      const mask=ctx.createRadialGradient(0,0,.07,0,0,1.22)
      mask.addColorStop(0,'#0002');mask.addColorStop(.76,'#0009');mask.addColorStop(1,'#0000')
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask
      ctx.fillRect(-1.1,-1.5,2.2,3);ctx.restore()
    }
    printMap($('.pass-contours'),id,{size:744,width:1.47,levels:20,dots:false})
    world.site(id)
    if(!first){
      const dir=cycle(id-old,3)===1?1:-1
      const start=80*dir+'%'
      animate($('.pass-print'),[{translate:'calc(-50% + '+start+') -50%',opacity:0},{translate:'-50% -50%',opacity:1}],611,0,settle)
      animate($('.pass-atlas'),[{opacity:0,rotate:dir*21+'deg'},{opacity:.24,rotate:'-13deg'}],743,0,settle)
      animate($('.pass-sun'),[{scale:'.2',opacity:.28},{scale:'1',opacity:1}],602,0,snap)
      animate(model,[{opacity:0,translate:'0 12%',scale:'.85'},{opacity:1,translate:'0 0',scale:'1'}],500,0,snap)
      animate($('.pass-globe'),[{opacity:.2,rotate:'-55deg'},{opacity:1,rotate:'0deg'}],642,0,settle)
      animate(serial,[{scale:'1.37',opacity:0},{scale:'1',opacity:1}],449,0,snap)
      say(title+'，证件图样 '+(id+1))
    }
    rotation=.41
    world.paint(rotation,0);wake()
  }
  function face(back,instant=false){
    reverse=back
    badge.setAttribute('aria-pressed',back)
    badge.setAttribute('aria-label',siteConfig.name+' · '+(back?'背面':'正面')+'，点击翻面')
    $('span',flipKey).textContent=reverse?'翻到正面':'翻到背面'
    flip.target=back?1:0
    if(instant||p.reduce)flip.snap()
    else rig.bounce(back?.483:-.421)
    if(!instant)say((back?'背面，等高线球体。':'正面，建筑白模。')+terrains[id])
    wake()
  }
  badge.addEventListener('pointerdown',e=>{
    if(e.button!==0||point||!active)return
    block=false
    point={id:e.pointerId,x:e.clientX,y:e.clientY}
    badge.setPointerCapture(e.pointerId)
  })
  badge.addEventListener('pointermove',e=>{
    if(!point||point.id!==e.pointerId)return
    if(!point.moved&&Math.hypot(e.clientX-point.x,e.clientY-point.y)<6)return
    if(!point.moved){
      point.moved=block=true
      if(!p.reduce)rig.grab((point.x-ox)/unit,(point.y-oy)/unit-drop.value)
      badge.classList.add('pulling')
    }
    if(p.reduce)return
    rig.follow((e.clientX-ox)/unit,(e.clientY-oy)/unit-drop.value)
    lean.target=limit((e.clientX-point.x)*2/unit,-1.5,1.5)
    pitch.target=limit((e.clientY-point.y)*3/unit,-1.5,1.5)
    foil.target=limit(Math.hypot(e.clientY-point.y,e.clientX-point.x)/unit*2.87,0,1)
    wake()
  })
  function stop(e){
    if(point?.id!==e.pointerId)return
    if(e.type!=='pointerup'||point.moved)block=true
    release()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])badge.addEventListener(event,stop)
  badge.onclick=e=>{
    if(block&&e.detail!==0){e.preventDefault();block=false;return}
    face(!reverse)
  }
  flipKey.onclick=()=>face(!reverse)
  for(const b of $$('[data-pass]')){
    b.onclick=()=>{
      const dir=+b.dataset.pass
      choose(cycle(id+dir,3))
      if(!p.reduce)rig.bounce(.56*dir)
      wake()
    }
  }
  dialog.addEventListener('pointermove',e=>{
    if(!active||point||e.pointerType==='touch'||p.reduce||!p.parallax)return
    lean.target=limit((e.clientX-ox)/unit*1.7,-1.37,1.37)
    pitch.target=limit((e.clientY-oy)/unit*1.72,-1.22,1.22)
    foil.target=e.target.closest('.id-badge')?limit(.145+(e.clientX-ox)/unit*3.13,0,1):0
    wake()
  },{passive:true})
  dialog.addEventListener('pointerleave',()=>{if(!point){lean.target=pitch.target=foil.target=0;wake()}})
  dialog.addEventListener('keydown',e=>{
    if(!active||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();$('[data-pass="'+(e.key==='ArrowLeft'?-1:1)+'"]').click()
    }
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      if(!p.reduce)rig.bounce(e.key==='ArrowDown'?-1.43:1.43)
      beep('hover');wake()
    }
    if((e.key===' '&&!e.target.closest('button,a')||e.key.toLowerCase()==='v')&&!e.repeat){
      e.preventDefault();flipKey.click()
    }
  })
  function sync(){
    const open=popup()===dialog&&!document.hidden
    if(open===active)return
    active=open
    if(!open){release();tick.stop();point=null;lastTime=0;return}
    resize()
    if(!dialog.dataset.visible){
      dialog.dataset.visible='true'
      lean.snap(0);pitch.snap(0);foil.snap(0)
      drop.snap(p.reduce?0:-1.09);drop.target=0
      choose(site(),true);face(false,true)
      if(!p.reduce){side=side<=0?1:-1;rig.bounce(side*.93)}
      const items=$$('.pass-header,.pass-controls,.pass-base',dialog)
      items.forEach((item,n)=>animate(item,[{translate:'0 '+(n?19:-17)+'px',opacity:0},{translate:'0 0',opacity:1}],501,25+n*68,settle))
    }
    wake()
  }
  addEventListener('fieldstate',()=>{
    if(!dialog.open)delete dialog.dataset.visible
    sync()
  })
  addEventListener('fieldsettings',()=>{
    if(!active)return
    if(p.reduce){release();resize()}
    if(!p.parallax)lean.target=pitch.target=foil.target=0
    wake()
  })
  document.addEventListener('visibilitychange',sync)
  addEventListener('blur',()=>{if(active)release()})
  addEventListener('resize',resize)
  // 字体在第一轮织带绘制之后到达时再重印。未开证件前无需在首页同步查询字体。
  document.fonts.addEventListener('loadingdone',()=>{straps.fonts();reroll=true;if(active)wake()})
}
