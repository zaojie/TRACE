import {$,$$,animate,number} from './runtime.js'
import {limit,snap,settle} from './kinetics.js'
import {components} from './components.js'
import {benchDraft} from './blueprint.js'

const markup='<g><path class="call-shadow"/><path class="call-line"/><rect width="14" height="14" x="-7" y="-7"/><circle r="3.5"/></g>'
const vector=(x,y)=>x.toFixed(1)+' '+y.toFixed(1)

export function initAssembly(inspect){
  const host=$('.assembly-index'),lines=$('.assembly-lines'),stage=$('.model-stage')
  const ruler=$('.tick-ring'),orientation=$$('.orientation span')
  let model=-1,focus=-1,hover=-1,width,height,boxes=[],last
  lines.innerHTML=markup.repeat(3)
  const sheet=benchDraft($('.bench-blueprint'))
  const callouts=$$('g',lines).map(root=>({root,strokes:$$('path',root),end:$('rect',root),dot:$('circle',root)}))
  const keys=callouts.map(({root},i)=>{
    const key=document.createElement('button')
    key.dataset.part=i
    key.innerHTML='<small aria-hidden="true">'+number(i+1)+'</small><span></span>'
    key.onclick=()=>inspect(focus===i?-1:i)
    key.onpointerenter=e=>{if(e.pointerType!=='touch'){hover=i;active()}}
    key.onpointerleave=()=>{hover=-1;active()}
    host.append(key)
    return key
  })
  function active(){
    for(const [n,item] of callouts.entries())item.root.classList.toggle('over',hover===n||focus===n)
  }
  function position(){
    if(host.hidden||!host.clientWidth)return
    width=host.clientWidth;height=host.clientHeight
    const compact=height<375||width<440
    const inset=limit(width*.052,11,68)
    const pad=compact?.045:.111
    boxes=keys.map((key,i)=>{
      const w=key.offsetWidth,h=key.offsetHeight
      // 标题下方留白，保持三个入口不交换位置，转动时手指无需追逐标签。
      const slot=model===2?[1,2,0][i]:i
      const left=slot===0?inset:width-inset-w
      const fraction=slot===0?.704:slot===1?pad+.108:.813
      // 选中零件前后不移动按钮，预先为底部行程尺和手指留一条空带。
      const lower=height-h*.5-(compact?42:50)
      const cy=Math.round(limit(height*fraction,h*.5+7,lower))
      const x=Math.round(left),y=Math.round(cy-h*.5)
      key.style.left=x+'px';key.style.top=y+'px'
      return {w,h,x:x+w*.5,y:y+h*.5}
    })
    if(last?.model===model)draw(last)
  }
  const observer=new ResizeObserver(position)
  for(const node of [host,...keys])observer.observe(node)

  function set(id,shown,selected){
    const changed=model!==id,appear=shown&&(host.hidden||changed)
    model=id;focus=selected;hover=-1
    host.hidden=!shown
    stage.classList.toggle('unpacked',shown)
    if(changed)$('.bench-number').textContent=number(id+1)
    if(!shown)return
    host.dataset.inspecting=selected!==-1
    keys.forEach((key,i)=>{
      const {label}=components[id][i]
      key.setAttribute('aria-pressed',i===selected)
      key.title=(i===selected?'退出':'')+'检视'+label+' ('+(i+1)+')'
      if(changed||!$('span',key).textContent||$('span',key).textContent!==label)$('span',key).textContent=label
      if(appear)animate(key,[{opacity:0,scale:'.46'},{opacity:1,scale:'1'}],529,173+i*58,snap)
    })
    if(appear)animate(lines,[{opacity:0},{opacity:1}],400,150,settle)
    active();position()
  }
  function draw(frame){
    if(host.hidden||!boxes.length)return
    for(const [i,{root,strokes,end,dot}] of callouts.entries()){
      const b=boxes[i]
      const [u,v]=frame.marks[i]
      const x=u*width,y=v*height
      const dx=x-b.x,dy=y-b.y
      const out=x<1||x>width-1||y<1||y>height-1
      const under=boxes.some(q=>Math.abs(x-q.x)<q.w*.5+4&&Math.abs(y-q.y)<q.h*.5+4)
      root.style.visibility=out||under?'hidden':'visible'
      if(out||under)continue
      const sx=Math.sign(dx),sy=Math.sign(dy)
      const vertical=Math.abs(dx)<b.w*.65
      const ax=b.x+(vertical?0:sx*b.w*.495),ay=b.y+(vertical?sy*b.h*.482:0)
      const r=Math.min(Math.abs(x-ax),Math.abs(y-ay))
      const mid=vertical?vector(ax,y-sy*r):vector(x-sx*r,ay)
      const path='M'+vector(ax,ay)+'L'+mid+'L'+vector(x,y)
      for(const line of strokes)line.setAttribute('d',path)
      end.setAttribute('transform','translate('+vector(x,y)+') rotate(45)')
      dot.setAttribute('cx',x.toFixed(1))
      dot.setAttribute('cy',y.toFixed(1))
    }
  }
  function frame(data){
    if(data.model!==model)return
    last=data
    draw(data);sheet(data)
    ruler.style.rotate=(data.angle*.318).toFixed(4)+'rad'
    const azimuth=(Math.round(data.angle*180/Math.PI)%360+360)%360
    const elevation=Math.round(Math.asin(Math.sin(data.elevation))*180/Math.PI)
    const labels=['AZ '+String(azimuth).padStart(3,'0')+'°','EL '+(elevation>=0?'+':'')+elevation+'°']
    orientation.forEach((el,i)=>{if(el.textContent!==labels[i])el.textContent=labels[i]})
  }
  return {set,frame}
}
