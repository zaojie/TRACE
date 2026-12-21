import site from '../site.config.json' with {type:'json'}
import {lastReview,flipReview} from './frame-review.js'
import {fNumber,signal,turn,phase} from './print-settings.js'
import {$,$$,p,route,clean,popup,animate,cycle,number,say,fileUrl,loadStudio} from './runtime.js'
import {icon} from './icons.js'
import {arrive,here} from './journey.js'
import {stations} from './region.js'
import {paperNote,paperName} from './album.js'
import {components} from './components.js'
import {initAssembly} from './assembly.js'
import {initBenchScale} from './bench-scale.js'
import {continueAt} from './bookmark.js'
import {initOrientation} from './orientation.js'
import {settle,snap} from './kinetics.js'

const models=['frame','tape','node','rover','orbit'].map(key=>{
  const {title,summary,link}=site.projects[key]
  return [key.toUpperCase(),title,summary,link]
})
// 每站保留第一件默认展品。巡视车在赤沙试车，地月仪收藏于雪线站。
const locations=[0,1,2,2,0]
export function initExhibit(){
  let active=here(),studio,loading=false,failed=false,auto=!p.reduce,preferAuto=true
  const view=$('#model-view'),still=$('#model-still'),dots=$('#model-dots'),tag=$('.drag-note span')
  const scale=$('.model-scale')
  scale.onclick=()=>studio?.restore()
  view.addEventListener('modelzoom',e=>{
    const zoomed=e.detail>1.001
    scale.hidden=!zoomed
    $('.model-stage').classList.toggle('zoomed',zoomed)
    $('output',scale).value=Math.round(e.detail*100)+'%'
  })
  const buttons=Object.fromEntries($$('[data-model]').map(btn=>[btn.dataset.model,btn]))
  const state={cloud:false,parts:false,focus:-1,fNumber,signal,turn,phase,travel:1}
  const ruler=initBenchScale(state,{
    focus:()=>view.focus({preventScroll:true}),
    leave:index=>{
      inspect(-1)
      $('[data-part="'+index+'"]')?.focus({preventScroll:true})
    },
    apply:action=>{
      if(action==='release'){auto=preferAuto&&!p.reduce;control();return}
      if(action==='set'&&auto){auto=false;control()}
      studio?.setState({...state,auto,reduced:p.reduce,tracking:true})
    }
  })
  const assembly=initAssembly(inspect)
  let firstView=null,reviewed,face=-1
  const directions=initOrientation((x,y,index)=>{
    auto=preferAuto=false;control()
    if(loading)firstView={x,y,index}
    studio?.align(x,y)
  },i=>{face=i;describe()})
  const review=flipReview($('#model-description'),angle=>{
    auto=preferAuto=false;control()
    studio?.align(0,angle)
    say(angle?'相机背屏，最近在'+stations[lastReview.site].name+'的取景':'相机正面')
  })
  const tagText=()=>failed?'点按或横滑翻图':loading?'正在准备三维视图':state.focus>=0?'再次点按标签返回':state.parts?'点按标签查看零件':'拖动旋转'
  function describe(){
    const [name,title,desc,link]=models[active]
    const unit=components[active][state.focus]
    const heading=$('#model-cn')
    if(heading.dataset.key!==name){
      heading.dataset.key=name
      if(link){
        const anchor=document.createElement('a')
        anchor.href=link;anchor.rel='noopener noreferrer';anchor.target='_blank'
        anchor.setAttribute('aria-label',title+'，在新标签页打开项目')
        anchor.textContent=title
        anchor.insertAdjacentHTML('beforeend',icon('expand'))
        heading.replaceChildren(anchor)
      }else heading.textContent=title
    }
    $('#unit-code').textContent=unit?unit.code+(unit.code==='LENS'?' · ƒ/'+state.fNumber.toFixed(1):''):'MDL–'+number(active+1)
    const monitor=active===2&&state.signal&&(!unit||unit.code==='DISPLAY')
    const band=monitor?stations[state.signal.station].name+'的合成信号，振幅 '+Math.round(state.signal.level*100)+'%。到手记的「信号采集」可以重新取样。':''
    const caption=monitor?band:unit?unit.text:desc
    review.show(failed?paperNote(active,face):caption,!failed&&!loading&&!active&&!state.parts&&!state.cloud)
    $('.model-label>span:nth-child(2)').textContent=failed?paperName(face):unit?'检视 · '+unit.label:'演示模型'
    $('#projects').dataset.showing=name.toLowerCase()
    $('#projects').classList.toggle('scan-on',state.cloud&&!failed)
    $('#projects').classList.toggle('inspect-on',!!unit)
    ruler.set(active,!failed&&!loading&&!!studio)
    tag.textContent=tagText()
    assembly.set(active,state.parts&&!failed,state.focus)
  }
  function inspect(n){
    firstView=null
    if(!state.parts||failed)return
    state.focus=n;auto=false;studio?.restore()
    state.travel=1
    describe();control()
    const unit=components[active][n]
    say(unit?unit.label+'。'+unit.text:'返回部件总览')
    animate($('#model-description'),[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],382,0,settle)
    animate($('.model-label'),[{scale:'.89',opacity:0},{scale:'1',opacity:1}],525,0,snap)
  }
  function control(){
    for (const key of ['cloud','parts'])buttons[key].setAttribute('aria-pressed',state[key])
    $('span',buttons.parts).textContent=state.parts?'合拢零件':'分解零件'
    buttons.parts.title=(state.parts?'合拢':'分解')+'零件 (C)'
    buttons.auto.setAttribute('aria-pressed',auto)
    buttons.auto.innerHTML='<i>'+icon(auto?'pause':'play')+'</i><span>'+(auto?'暂停自转':'开启自转')+'</span>'
    studio?.setState({...state,auto,reduced:p.reduce})
  }
  function show(enter=false){
    const [name,title]=models[active]
    $('#model-title').textContent=name
    directions.update(active,title,failed)
    describe()
    if(failed||(loading&&!still.hidden)){
      still.src=fileUrl('./media/models/'+name.toLowerCase()+'.webp')
      still.alt=title+'的静态预览'
    }
    $$('#model-dots button').forEach((b,i)=>b.setAttribute('aria-pressed',i===active))
    if(!enter){
      for(const el of $$('#model-title,#model-cn,#model-description')) animate(el,[{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0'}],320)
      say(title)
    }
    studio?.show(active)
    screen()
  }
  function change(n,sync=false){
    if(!n)return
    firstView=null
    state.focus=-1
    active=cycle(active+n,models.length)
    if(!sync)continueAt('projects',active)
    arrive(locations[active],n)
    directions.hide();studio?.restore()
    show(sync);control()
    if(sync)return
    animate($('.bench-number'),[{opacity:0,translate:'0 17%',scale:'.89'},{opacity:1,translate:'0 0',scale:'1'}],649,0,settle)
    animate($('.spec-paper>div'),[{translate:'0 0'},{translate:'5% 26%',offset:.25},{translate:'0 0'}],658,0,settle)
  }
  function fallback(){
    failed=true;loading=false
    state.focus=-1;state.parts=state.cloud=false
    view.classList.add('fallback');view.tabIndex=0
    view.setAttribute('role','button')
    $('.drag-note i').innerHTML=icon('drawing')
    view.setAttribute('aria-label','模型静态预览')
    view.dataset.renderer='still';view.removeAttribute('aria-busy')
    directions.hide();$('.orthographic').hidden=false;scale.hidden=true;$('.model-stage').classList.remove('zoomed')
    buttons.cloud.hidden=buttons.parts.hidden=buttons.auto.hidden=buttons.reset.hidden=true
    // 无三维时只剩一项动作，直接把六面图作为按钮放回说明栏。
    const drawer=$('#instrument'),trigger=$('[data-tray=instrument]')
    const hadFocus=drawer.contains(document.activeElement)||$('.model-buttons').contains(document.activeElement)
    if(trigger.getAttribute('aria-expanded')==='true')trigger.click()
    $('.model-buttons').hidden=true
    drawer.classList.remove('tool-drawer')
    drawer.classList.add('prints-only')
    drawer.hidden=false
    if(hadFocus&&!popup())$('.cube-key').focus({preventScroll:true})
    still.hidden=false
    show(true)
    if(firstView){directions.showPrint(firstView.index);firstView=null}
  }
  function init(){
    loading=true
    still.hidden=false
    tag.textContent='正在准备三维视图'
    view.setAttribute('aria-busy','true')
    loadStudio(true).then(()=>{
      try{
        studio=window.FieldStudio(view,fallback,()=>{
          loading=false;still.hidden=true;view.removeAttribute('aria-busy')
          firstView=null;screen();ruler.set(active,true)
          tag.textContent=tagText();$('.orthographic').hidden=false
        },f=>{assembly.frame(f);directions.pose(f);ruler.frame(f);if(!active)review.pose(f)})
        control();show(true)
        if(firstView)studio.align(firstView.x,firstView.y)
        suspend()
      }catch(err){console.warn('3D unavailable',err.message);fallback()}
    },fallback)
  }
  function screen(){
    if(!studio||loading||active||failed||!lastReview||lastReview.serial===reviewed)return
    reviewed=lastReview.serial
    studio.review(lastReview.pixels,lastReview.fNumber)
    describe()
  }
  function suspend(){
    const visible=route()==='projects'&&!popup()&&!document.hidden
    if(visible&&(state.fNumber!==fNumber||state.signal!==signal||state.turn!==turn||state.phase!==phase)){
      state.fNumber=fNumber;state.signal=signal;state.turn=turn;state.phase=phase
      if(!failed){control();describe()}
    }
    if(visible&&locations[active]!==here())change(here()-active,true)
    if(visible&&!loading&&!studio&&!failed){
      init();show(true)
    }
    if(visible)screen()
    studio?.activate(visible)
  }
  for(const [k,btn] of Object.entries(buttons)){
    btn.onclick=()=>{
      if(k==='reset'||k==='parts')firstView=null
      if(k==='reset'){
        state.parts=false;state.cloud=false;state.focus=-1;auto=preferAuto&&!p.reduce
      }else if(k==='auto'){auto=!auto;preferAuto=auto}
      else if(k==='parts'){
        studio?.restore();state.parts=!state.parts;state.focus=-1
        auto=!state.parts&&preferAuto&&!p.reduce
        if(state.parts)say('模型分解。可点按图签或按数字 1、2、3 选择零件。')
        else say('模型合拢')
      }else state[k]=!state[k]
      describe();control()
      if(k==='reset')studio?.reset()
    }
  }
  view.ondblclick=()=>{if(!failed)buttons.reset.click()}
  document.addEventListener('keydown',e=>{
    if(route()!=='projects'||popup()||failed||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return
    if($('.rail').dataset.opened==='true')return
    const key=e.key.toLowerCase()
    if(e.target.matches('input')&&(!e.target.matches('#travel')||!['c','r','l','1','2','3'].includes(key)))return
    if(e.target.matches('#travel'))view.focus({preventScroll:true})
    if(key==='0'){studio?.restore();e.preventDefault();return}
    const action=({l:'cloud',c:'parts',r:'reset',home:'reset'})[key]
    if(action){e.preventDefault();buttons[action].click();return}
    if(key===' '&&!e.target.closest('a,button')){e.preventDefault();buttons.auto.click();return}
    if(key==='escape'&&!clean()&&state.focus>=0){e.preventDefault();inspect(-1);return}
    if(state.parts&&/^[1-3]$/.test(key)){e.preventDefault();$('[data-part="'+(+key-1)+'"]').click()}
  })
  models.forEach(([,name],i)=>{
    const b=document.createElement('button')
    b.setAttribute('aria-label',name+' · '+stations[locations[i]].name)
    b.title=name+' · '+stations[locations[i]].name
    const badge=document.createElement('img')
    badge.alt='';badge.loading='lazy';badge.draggable=false
    badge.src=fileUrl('./media/models/'+models[i][0].toLowerCase()+'.webp')
    b.append(badge,document.createTextNode(number(i+1)))
    b.onclick=()=>change(i-active)
    dots.append(b)
  })
  addEventListener('fieldstate',suspend)
  document.addEventListener('visibilitychange',suspend)
  let wasReduced=p.reduce
  addEventListener('fieldsettings',()=>{
    if(wasReduced!==p.reduce){auto=!p.reduce&&preferAuto;wasReduced=p.reduce}
    control()
  })
  view.addEventListener('manualrotate',()=>{directions.hide();auto=preferAuto=false;control()})
  show(true);control()
  function present(i){
    if(!models[i])return
    if(!failed&&(state.parts||state.cloud)){
      state.parts=state.cloud=false;state.focus=-1
      auto=preferAuto&&!p.reduce
      studio?.restore()
      describe();control()
    }
    if(active!==i)change(i-active,true)
    else if(locations[active]!==here())arrive(locations[active])
  }
  return {change,present}
}
