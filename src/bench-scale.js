import {$} from './runtime.js'
import {choosePhase,chooseTurn} from './print-settings.js'
import {demoPhase,demoTurn} from './ephemeris.js'

const commands={
  3:{key:'turn',label:'前轮转角',title:'月面车辙',study:5,sample:demoTurn,take:chooseTurn,angle:n=>Math.round((n-50)*.48)},
  4:{key:'phase',label:'月球臂方位',title:'月相推演',study:4,sample:demoPhase,take:choosePhase,angle:n=>Math.round(n*3.6)}
}

// 装配与零件共用一把尺。自动演示只推读数，手调后才与手记共用设定。
export function initBenchScale(state,{apply,leave,focus}){
  const bar=$('.model-travel'),slider=$('#travel'),label=$('label',bar),readout=$('output',bar)
  const link=$('.drive-paper',bar),reset=$('.drive-reset',bar)
  let command=null,model=-1,last=-1
  function draw(value){
    const n=Math.round(value),printed=command?command.angle(value)+'°':n+'%'
    if(n===last&&readout.value===printed)return
    slider.value=String(n)
    slider.style.setProperty('--taken',n+'%')
    slider.setAttribute('aria-valuetext',(command?command.label:'已展开')+' '+printed)
    readout.value=printed;last=n
  }
  function set(id,ready){
    const previous=model
    model=id;command=state.parts?null:commands[id]
    bar.hidden=!ready||(!command&&state.focus<0)
    if(bar.hidden)return
    const active=!!command
    bar.classList.toggle('drive',active)
    link.hidden=!active;label.hidden=active
    reset.hidden=!active
    slider.setAttribute('aria-label',command?.label||'零件拆解行程')
    last=-1
    if(active){
      link.dataset.study=String(command.study)
      link.title='把当前角度带到「'+command.title+'」海报'
      link.setAttribute('aria-label',link.title)
      $('span',link).textContent=command.title
      const fixed=state[command.key]
      reset.disabled=fixed==null
      draw(fixed!=null?fixed*100:previous===id&&slider.dataset.axis===command.key?+slider.value:command.sample(0)*100)
    }else draw(state.travel*100)
    slider.dataset.axis=command?.key||'travel'
  }
  function frame({model:id,drive}){
    if(!bar.hidden&&id===model&&command&&state[command.key]==null&&Number.isFinite(drive))draw(drive*100)
  }
  slider.addEventListener('input',()=>{
    const n=+slider.value
    if(command){
      state[command.key]=command.take(n)
      reset.disabled=false
    }else state.travel=n/100
    draw(n);apply(command?'set':'travel')
  })
  reset.onclick=()=>{
    if(!command)return
    state[command.key]=command.take(null)
    reset.disabled=true
    focus();apply('release')
  }
  slider.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    e.preventDefault()
    if(state.focus>=0)leave(state.focus)
    else focus()
  })
  return {set,frame}
}
