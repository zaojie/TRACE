import siteConfig from '../site.config.json' with {type:'json'}
import {$,$$,animate,number,p,route,popup,clean,cycle,beep} from './runtime.js'
import {snap,bounce} from './kinetics.js'

// 三张底片共用同一纸轴。从角落沿弧线展开，选择以后归回底片仓。
export function initLocations(frames,thumb,choose){
  const reel=$('#scene-reel'),bar=$('.stop-names')
  const openers=frames.map(([name],i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-controls','scene-reel')
    button.dataset.locations=i
    button.innerHTML='<span>'+number(i+1)+'</span><b>'+name+'</b>'
    bar.append(button)
    return button
  })
  let opened=false,opener=null,selected=0,revision=0
  const cards=frames.map(([title],i)=>{
    const card=document.createElement('button')
    card.className='scene-ticket'
    card.innerHTML='<small>'+siteConfig.name.slice(0,2)+' / '+number(i+1)+'</small>'+
      '<div class="ticket-frame"><img src="'+thumb(i)+'" alt="" draggable="false" width="368" height="207"></div>'+
      '<b>'+title+'</b><i aria-hidden="true"></i>'
    card.setAttribute('aria-label',title)
    card.setAttribute('aria-pressed',!i)
    card.onclick=e=>{
      if(i!==selected)choose(i-selected)
      shut(e.detail===0)
    }
    reel.append(card)
    return card
  })
  for(const button of openers)button.onclick=e=>{
    const target=Number(button.dataset.locations)
    if(target!==selected){choose(target-selected);shut(false);return}
    if(opened){shut(false);return}
    opener=e.currentTarget
    const id=++revision
    opened=true;reel.hidden=false;reel.inert=false
    const start=opener.getBoundingClientRect()
    opener.setAttribute('aria-expanded','true')
    for(const [i,card] of cards.entries()){
      card.getAnimations().filter(a=>!('transitionProperty' in a)).forEach(a=>a.cancel())
      const {left,top,width,height}=card.getBoundingClientRect()
      const x=start.left+start.width*.5-left-width*.5
      const y=start.top+start.height*.5-top-height*.5
      animate(card,[
        {opacity:0,translate:x+'px '+y+'px',rotate:'x 62deg',scale:'.15'},
        {opacity:1,offset:.38},
        {opacity:1,translate:'0px 0px',rotate:'x 0deg',scale:'1'}
      ],500,Math.abs(i-selected)*39,snap)
    }
    if(!e.detail&&revision===id)cards[selected].focus({preventScroll:true})
  }
  function shut(back=false,instant=false){
    if(!opened&&!instant)return
    const serial=++revision
    opened=false
    openers.forEach((button,i)=>{
      if(i===selected)button.setAttribute('aria-expanded','false')
      else button.removeAttribute('aria-expanded')
    })
    if(back&&openers[selected].offsetWidth)openers[selected].focus({preventScroll:true})
    reel.inert=true
    if(!p.reduce&&!instant&&opener?.offsetWidth){
      for(const [i,card] of cards.entries()){
        const sign=Math.sign(i-selected)||1
        const a=animate(card,[{opacity:1,translate:'0 0',scale:'1'},{opacity:0,translate:sign*32+'px '+sign*40+'px',scale:'.88'}],152)
        if(i===2&&a){
          a.finished.then(()=>{if(serial===revision)reel.hidden=true},()=>{})
          return
        }
      }
    }
    reel.hidden=true
  }
  function update(index,dir){
    selected=index
    openers.forEach((button,i)=>{
      const name=frames[i][0],current=i===index
      button.setAttribute('aria-pressed',current)
      button.title=current?'查看沿线底片':'前往'+name
      button.setAttribute('aria-label',current?name+'，查看沿线底片':name)
      if(current)button.setAttribute('aria-expanded',opened)
      else button.removeAttribute('aria-expanded')
      if(current&&dir)animate($('span',button),[{scale:'.8',translate:-dir*17+'px 0'},{scale:'1',translate:'0 0'}],420,0,bounce)
    })
    cards.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
  }
  const outside=e=>{
    if(opened&&!e.target.closest?.('#scene-reel,[data-locations]'))shut()
  }
  document.addEventListener('focusin',outside)
  document.addEventListener('pointerdown',outside,{capture:true})
  document.addEventListener('keydown',e=>{
    if(!opened||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.key==='Escape'){e.preventDefault();shut(true);beep('back');return}
    const dir={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1}[e.key]
    if(dir){
      e.preventDefault()
      const i=cards.indexOf(document.activeElement)
      cards[cycle((i<0?selected:i)+dir,cards.length)].focus({preventScroll:true})
      beep('hover')
    }
  })
  window.addEventListener('fieldstate',()=>{
    if(clean()||popup()||route()!=='home')shut(false,true)
  })
  window.addEventListener('resize',()=>{if(opened&&!opener?.offsetWidth)shut(false,true)})
  update(0,0)
  return update
}
