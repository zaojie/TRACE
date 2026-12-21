import {$,p,route,popup,loadStudio,fileUrl,say,beep} from '../runtime.js'
import {onStation,here} from '../journey.js'
import {layPaper} from '../stationery.js'

// 站号、指针与按键脉冲是记录仪唯一的输入。滚轮休止或页面不可见时不持续渲染。
export function initRecorder(){
  const view=$('.log-device')
  const print=new Image()
  print.alt=''
  const lens=$('.log-lens',view)
  lens.append(print)
  let renderer,started=false,stopped=false,active=false,site=-1,frame=0
  const send=(...args)=>renderer?.send(...args)
  let primed=false,busy=false
  const pending=[]
  function enabled(){
    view.disabled=stopped||!primed||p.reduce
    view.title=view.disabled?'纸带记录仪':'试打纸带，不写入随记'
    view.setAttribute('aria-label',view.disabled?'纸带记录仪':'记录仪试打，不写入随记')
  }
  function strike(kind,steps=1){
    if(!active||stopped||p.reduce||document.hidden)return
    if(primed)send('tap',kind,steps)
    else{
      if(pending.length===5)pending.shift()
      pending.push([kind,steps])
    }
  }
  function report(message){
    if(message==='ready'){
      primed=true;print.hidden=true
      view.dataset.renderer=lens.dataset.renderer
      enabled()
      for(const args of pending.splice(0))strike(...args)
    }
    if(typeof message.busy==='boolean'){
      busy=message.busy
      view.classList.toggle('working',busy)
      if(!busy)view.classList.remove('printing')
    }
    if(message.sound&&active&&!p.reduce&&!document.hidden){
      if(message.sound==='issue')view.classList.add('printing')
      if(message.sound==='brake')view.classList.remove('printing')
      beep('type',message.sound)
    }
  }
  view.addEventListener('click',()=>{
    if(busy||view.disabled||!active)return
    strike('proof')
    say('正在试打，不会写入随记')
  })
  function resize(){
    if(!view.clientWidth||!view.clientHeight)return
    send('resize',view.clientWidth,view.clientHeight,devicePixelRatio||1)
  }
  const observer=new ResizeObserver(resize)
  function still(){
    stopped=true;view.dataset.renderer='still'
    view.classList.remove('working','printing')
    observer.disconnect()
    pending.length=0
    print.hidden=false
    enabled()
  }
  function prepare(){
    started=true
    loadStudio(true).then(()=>{
      renderer=window.FieldRecorder(lens,still,report)
      if(!stopped){
        observer.observe(view)
        resize()
        send('setState',{reduced:p.reduce})
        send('show',here())
        send('activate',active)
      }
    }).catch(still)
  }
  function refresh(){
    const on=route()==='log'&&!document.hidden&&!popup()
    if(on&&site!==here()){
      site=here()
      layPaper()
      print.src=fileUrl('./media/models/recorder-0'+(site+1)+'.webp')
      send('show',site)
    }
    if(on===active)return
    active=on
    if(!on){pending.length=0;view.classList.remove('printing')}
    if(on&&!started)prepare()
    if(on)resize()
    send('activate',active)
  }
  onStation(refresh)
  addEventListener('fieldstate',refresh)
  document.addEventListener('visibilitychange',refresh)
  addEventListener('fieldsettings',()=>{
    enabled()
    if(p.reduce)pending.length=0
    send('setState',{reduced:p.reduce})
    if(!p.parallax||p.reduce)send('point',0,0)
  })
  document.addEventListener('pointermove',e=>{
    if(!active||!renderer||stopped||p.reduce||!p.parallax||frame||e.pointerType!=='mouse')return
    frame=requestAnimationFrame(()=>{
      frame=0
      if(active&&p.parallax&&!p.reduce)send('point',e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)
    })
  },{passive:true})
  return {print:()=>strike('issue'),key:strike}
}
