import {$,$$,animate,beep,clean,popup,route} from './runtime.js'
import {settle} from './kinetics.js'

// 同一时刻只展开一组工具。保留页面可操作性，调节时焦点不离开当前零件。
export function initTrays(){
  let owner=null,panel=null,animation=null,here=route(),covered=false
  const layouts={
    instrument:['.model-buttons','.model-bottom','#model-title,.model-label,.model-select,#model-description'],
    'press-controls':['.ink-tools','.idea-bottom','#idea-name,.idea-kicker,.compact-note']
  }
  let screen=[]
  // 工具向有空位的一侧展开。短屏复用说明区，完整收起被替换的文字，保持原按钮位置不变。
  function arrange(){
    if(!panel||!layouts[panel.id]||!owner.offsetWidth)return
    const [base,edge]=layouts[panel.id]
    const row=$(base),rect=row.getBoundingClientRect()
    const pocket=panel.id==='press-controls'&&innerWidth<=innerHeight
    const gap=innerHeight>650&&!pocket?9:5
    const h=panel.offsetHeight
    const under=$(edge).getBoundingClientRect().top-rect.bottom>=h+gap*2
    panel.dataset.side=under?'below':'above'
    panel.style.setProperty('--at',row.offsetHeight+'px')
    panel.style.setProperty('--gap',gap+'px')
    for(const node of screen){
      const box=node.getBoundingClientRect()
      node.toggleAttribute('data-under-tool',!under&&box.bottom>rect.top-gap-h-4)
    }
  }
  const measure=new ResizeObserver(arrange)
  function close(back=false){
    if(!panel)return
    animation?.cancel()
    measure.disconnect()
    screen.forEach(n=>n.removeAttribute('data-under-tool'))
    screen=[]
    panel.hidden=true
    owner.setAttribute('aria-expanded','false')
    if(back&&!owner.hidden&&owner.offsetWidth)owner.focus({preventScroll:true})
    owner=panel=animation=null
    covered=false
  }
  function show(button,key){
    const previous=owner
    close()
    if(button===previous)return
    panel=document.getElementById(button.dataset.tray)
    if(!panel)return
    owner=button
    button.setAttribute('aria-expanded','true')
    panel.hidden=false
    if(layouts[panel.id]){
      const [base,edge,labels]=layouts[panel.id]
      screen=$$(labels)
      for(const n of [$(base),$(edge),panel,...screen])measure.observe(n)
      arrange()
    }
    const start=panel.dataset.side==='below'?'0 -14px':'0 14px'
    animation=animate(panel,[{opacity:0,translate:start,scale:'.965'},{opacity:1,translate:'0 0',scale:'1'}],319,0,settle)
    if(key){
      const focus=$$('a,button,input,select,[tabindex="0"]',panel).find(node=>node.offsetWidth&&!node.disabled)
      focus?.focus({preventScroll:true})
    }
  }
  for(const button of $$('[data-tray]'))button.addEventListener('click',e=>show(button,e.detail===0))
  const outside=e=>{
    if(!owner||popup()||panel.contains(e.target)||owner.contains(e.target))return
    close()
  }
  document.addEventListener('pointerdown',outside,true)
  document.addEventListener('focusin',outside)
  document.addEventListener('keydown',e=>{
    if(!owner||popup()||e.defaultPrevented||e.key!=='Escape'||e.isComposing)return
    e.preventDefault();e.stopPropagation()
    close(true);beep('back')
  },true)
  function sync(){
    if(route()!==here||clean()||$('#home').classList.contains('mapped')&&owner?.dataset.tray==='building')close()
    else if(owner){
      if(covered&&!popup()&&!panel.contains(document.activeElement))close()
      else covered=!!popup()
    }
    here=route()
  }
  addEventListener('fieldstate',sync)
  addEventListener('resize',()=>{if(owner&&!owner.offsetWidth)close();else arrange()})
}
