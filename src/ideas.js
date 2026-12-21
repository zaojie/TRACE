import {$,$$,number,cycle,route,popup,animate,say,p,soundSignal} from './runtime.js'
import {notes} from './harmonics.js'
import {continueAt} from './bookmark.js'
import {setAperture,takeSignal,choosePhase,chooseTurn,phase,turn} from './print-settings.js'
import {icon} from './icons.js'
import {studies,terrains,paperParts,printSvg,press} from './printworks.js'
import {lightTable} from './light-table.js'
import {screenprint,marks} from './screenprint.js'
import {paperRack} from './paper-rack.js'
import {standby,idle} from './press-standby.js'
import {runner,limit,settle,snap} from './kinetics.js'

function registration(){
  const arc=(r,x)=>'<circle cx="480" cy="448" r="'+r+'" '+x+'/>'
  const axes='M0 448H960M480 0V900M95 107H865M95 792H865M168 35V866M792 35V866'
  let ticks='',targets=''
  for(let i=0;i<240;i++){
    const a=i*Math.PI/120,l=i%10===0?18:i%5===0?10:5
    const pt=r=>((480+Math.sin(a)*r).toFixed(1)+' '+(448-Math.cos(a)*r).toFixed(1))
    ticks+='M'+pt(390)+'L'+pt(390-l)
  }
  for(const x of [168,792])for(const y of [107,792]){
    targets+='<g transform="translate('+x+' '+y+')"><path d="M-22 0h44M0-22v44" stroke-width="2"/><circle r="11"/></g>'
  }
  $('.print-datum').innerHTML='<g fill="none" stroke="currentColor"><path opacity=".54" stroke-dasharray="15 5 3 6" d="'+axes+'"/>'+
    arc(394,'opacity=".71"')+arc(372,'stroke-dasharray="1 5"')+'<path d="'+ticks+'" stroke-width="1.1"/>'+targets+'</g>'
}
export function initIdeas(site){
  const list=$('.study-items'),deck=$('.poster-deck'),detail=$('.full-poster')
  const range=$('#exposure'),play=$('.ink-play'),display=$('.ink-setting output'),label=$('.ink-setting label')
  const cards=[],params=studies.map(s=>s.start),rack=paperRack(deck,change),table=lightTable(detail,change),wall=screenprint()
  const imprints=new Map(),printedHere=standby(site,reserve)
  let cut=null,printed=null
  const original=$('.original-ridge')
  let current=0,prior=-1,visible=false,playing=!p.reduce,proof,then=0,forward=1
  function value(n){
    const study=studies[current],value=study.format(n)
    display.value=value
    range.value=Math.round(n)
    range.setAttribute('aria-valuetext',value)
    range.style.setProperty('--v',n+'%')
  }
  function put(n){
    params[current]=n
    cards[current]?.draw(n);proof?.(n)
    value(n)
  }
  const tick=runner((_,time)=>{
    if(!visible||!playing||p.reduce)return false
    // 手动调节不降频。自动往复时只改变正在观察的印版。
    if(then&&time-then<46)return true
    const step=then?Math.min(100,time-then):0
    then=time
    let n=params[current]+forward*step*(current===0?.0074:.0102)
    if(n>=100||n<=0)forward=n>=100?-1:1
    put(limit(n,0,100))
    return true
  })
  function playback(){
    const running=playing&&!p.reduce
    play.innerHTML='<i>'+icon(running?'pause':'play')+'</i>'
    play.setAttribute('aria-pressed',running)
    play.title=(running?'暂停演变':'播放演变')+' (Space)'
    play.setAttribute('aria-label',running?'暂停演变':'播放演变')
    play.hidden=p.reduce
    if(visible&&running){then=0;tick()}else tick.stop()
  }
  play.onclick=()=>{playing=!playing;playback()}
  // 点按配套展品时，把演示停在按下的这帧。普通翻页仍保持自动演变。
  function take(){
    if(playing){playing=false;playback()}
    put(+range.value)
    if(current===1)takeSignal(prior,+range.value)
    if(current===3)setAperture(+range.value)
    if(current===4)choosePhase(+range.value)
    if(current===5)chooseTurn(+range.value)
  }
  range.addEventListener('input',take)
  range.addEventListener('change',()=>{
    if(current===1&&visible&&!document.hidden)soundSignal(prior,+range.value/100)
  })
  const stock=[]
  function typeset(i,place,cut){
    const parts=paperParts(i,place,cut)
    const sheet=document.createElement('div')
    sheet.innerHTML=parts.map((s,k)=>'<div class="impression" data-colour="'+k+'">'+printSvg(i,s)+marks+'</div>').join('')
    const draw=press(sheet,i)
    draw(params[i])
    return {parts,draw,sheet,place}
  }
  function reserve(place){
    // 每个空闲段只排一张，临时纸面不参与屏幕布局。用户先切页时直接补齐余下的纸。
    const schedule=[0,2,1,studies.length-1,3]
    function next(){
      if(document.hidden||route()!=='home'||site()!==place)return
      const i=schedule.shift()
      if((!cards[i]?.parts||prior!==place)&&(i!==2||!imprints.has(place)))stock[i]=typeset(i,place,null)
      if(schedule.length)idle(next)
    }
    idle(next)
  }
  function prepare(){
    if(!cards.length){
      registration()
      for(const [n,study] of studies.entries()){
        const el=document.createElement('div')
        el.className='sheet';el.dataset.index=n
        el.style.setProperty('--paper',study.paper)
        el.style.setProperty('--pigment',study.ink)
        deck.append(el);cards.push({el})
      }
    }
    const place=site()
    printedHere(place)
    cut=imprints.get(place)||null
    if(place===prior&&printed===cut)return
    prior=place;printed=cut
    render()
  }
  function mountWindow(){
    const place=prior
    // 纸架永远只展开四层。回退的一张放在最远端，尚未看过的纸张按需制版。
    for(const delta of [0,1,2,-1]){
      const i=cycle(current+delta,cards.length),card=cards[i]
      if(card.place===place&&(i!==2||cut===card.cut))continue
      const next=stock[i]?.place===place&&!(i===2&&cut)?stock[i]:typeset(i,place,cut)
      stock[i]=null
      card.place=place;card.cut=cut
      card.parts=next.parts
      card.draw=next.draw
      card.el.replaceChildren(...next.sheet.children)
      card.draw(params[i])
    }
  }
  function showLarge(){
    prepare()
    detail.innerHTML=printSvg(current,cards[current].parts.join(''))
    proof=press(detail,current);proof(params[current])
    table.load(current,params[current],terrains[prior]+(current===2&&cut?'-'+cut.row:''))
    animate(detail,[{opacity:.36,scale:'.88',rotate:'-5deg'},{opacity:1,scale:'1',rotate:'0deg'}],489,0,settle)
  }
  function render(by=0){
    mountWindow()
    const study=studies[current]
    const head=$('#idea-name'),code=$('#idea-en')
    $('.idea-count b').textContent=number(current+1)
    head.textContent=study.zh
    label.textContent=study.control
    $('.compact-note').textContent=current?study.note:'从'+terrains[prior]+'的高程中取三十一层等高线。倾斜纸面，看'+['穹顶','白塔','天线'][prior]+'从山脊后方升起。'
    if(current===1)$('.compact-note').textContent=terrains[prior]+'的合成音 '+notes[prior]+'。把一个周期折成环，打开音效后调节振幅可试听。'
    if(current===2)$('.compact-note').textContent='把'+terrains[prior]+'的地形从远到近切成九十四道剖面。调节日高，看光线越过山脊。'
    if(current===6)$('.compact-note').textContent='用'+terrains[prior]+'的高程排出网点。把首页那颗卫星沿弧线推向地平线，直到它转到背面。'
    if(current===7)$('.compact-note').textContent='把'+terrains[prior]+'的山脊用冷暖两色各印一次。移动分界线，看它们在纸上交错。'
    if(current===3)$('.compact-note').textContent='九片叶片收拢，'+terrains[prior]+'渐渐隐去。手动调节的光圈值会同步到三维相机。'
    // 新印样可直接打开配套器材。选站与切换展品仍走原有导航。
    if(current===4||current===5){
      const a=document.createElement('a')
      a.href='#projects'
      a.className='study-link'
      a.dataset.item=String(current===4?4:3)
      a.textContent=current===4?'看地月仪':'看巡视车'
      a.innerHTML+=icon('expand')
      const note=$('.compact-note'),copy=document.createElement('span')
      copy.textContent=note.textContent
      note.replaceChildren(copy,' ',a)
    }
    original.hidden=current!==2||!cut
    code.hidden=original.hidden
    if(!original.hidden){
      code.textContent='A—A′ / '+String(cut.row).padStart(3,'0')
      $('.compact-note').textContent=terrains[cut.site]+'的第 '+cut.row+' 条剖线印成亮黄。调节日高，观察后方的九十三道山脊。'
    }
    $('#ideas').dataset.study=current
    $('#ideas').style.setProperty('--spot',study.swatch)
    if(by){
      animate(head,[{opacity:0,translate:Math.sign(by)*29+'px 0'},{opacity:1,translate:'0 0'}],493,0,snap)
      animate($('.compact-note'),[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],375,52,settle)
    }
    $$('button',list).forEach((item,n)=>item.setAttribute('aria-pressed',n===current))
    wall(current,prior,cut?.row)
    rack.sort(current,by)
    if($('#poster').open)showLarge()
    value(params[current])
    forward=params[current]>65?-1:1
    then=0
  }
  function change(by){
    prepare()
    const prev=current
    current=cycle(current+by,studies.length)
    if(current===prev)return
    continueAt('ideas',current)
    render(Math.abs(by)>studies.length*.5?-Math.sign(by):by)
    say(studies[current].zh)
  }
  studies.forEach(({zh,paper,ink,swatch},n)=>{
    const button=document.createElement('button')
    button.style.cssText='--chip:'+paper+';--block:'+ink+';--key:'+swatch
    button.innerHTML='<i aria-hidden="true"><span></span></i><small>'+number(n+1)+'</small><b>'+zh+'</b>'
    button.title=zh
    button.setAttribute('aria-label',number(n+1)+' · '+zh)
    button.setAttribute('aria-pressed',n===0)
    button.onclick=()=>change(n-current)
    list.append(button)
  })
  const received=[null,null]
  function receive(){
    for(const [k,n] of [phase,turn].entries()){
      if(received[k]===n)continue
      received[k]=n
      if(n==null)continue
      const i=k+4
      params[i]=Math.round(n*100)
      cards[i]?.draw?.(params[i])
      if(current===i){playing=false;value(params[i])}
    }
  }
  function present(id,n){
    if(id!==4&&id!==5)return
    playing=false;current=id
    if(id===4)choosePhase(n);else chooseTurn(n)
    receive()
    params[id]=n
    if(!$('.press-sections').hidden)$('.ink-split').click()
    prepare()
    render()
    cards[id].draw(n)
  }
  function sync(){
    if(route()==='ideas'){receive();prepare()}
    if(!$('#poster').open)proof=null
    visible=route()==='ideas'&&!popup()&&!document.hidden
    playback()
  }
  for(const type of ['fieldstate','fieldsettings'])addEventListener(type,sync)
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('keydown',e=>{
    if(route()!=='ideas'||e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if($('#poster').open&&e.key.toLowerCase()==='x'){e.preventDefault();$('#poster [data-close]').click();return}
    if(popup()||e.target.closest('button,a,input')||p.reduce)return
    if(e.key===' '){e.preventDefault();play.click()}
  })
  function imprint(site,row){
    imprints.set(site,{site,row})
    current=2
    if(!$('.press-sections').hidden)$('.ink-split').click()
    prepare()
  }
  original.onclick=()=>{
    imprints.delete(site());prepare()
    say('已恢复山脊原版')
    $('#poster-open').focus({preventScroll:true})
  }
  return {change,select:n=>change(n-current),showLarge,imprint,take,present}
}
