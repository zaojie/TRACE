import {$,$$,p,animate} from '../runtime.js'
import {limit,settle,snap,Spring,runner} from '../kinetics.js'

const markup=i=>'<g class="tie" data-tie="'+i+'">'+
  '<path class="hair under" /><path class="hair key" /><path class="hair signal-trace" pathLength="100"/>'+
  '<g class="joint"><path d="M-4 0H4 M0-4V4"/></g>'+
  '<g class="datum">'+
    '<circle class="wave" r="8"/><circle class="bull" r="6.5"/>'+
    '<path class="target" d="M-12 -4v-7h7m10 0h7v7m0 9v7H5m-10 0h-7v-7"/>'+
    '<rect x="-3" y="-3" width="6" height="6" transform="rotate(45)"/>'+
  '</g></g>'

const placements=[[[.482,.24],[.87,.31],[.804,.75]],
  [[.466,.231],[.871,.291],[.82,.756]],
  [[.458,.212],[.882,.357],[.804,.742]]]
const rounded=x=>Math.round(x*10)/10
const plot=([x,y])=>rounded(x)+','+rounded(y)
const shift=(at,point)=>at.setAttribute('transform','translate('+plot(point)+')')

// 文字保持正读并避开标题。引线从按钮边缘出发，端点取实际三维投影。
export function initLeaders(aim){
  const home=$('#home'),plate=$('.quick'),sheet=$('.leaders')
  const links=$$('.quick a')
  sheet.innerHTML=links.map((node,i)=>markup(i)).join('')
  const ties=$$('.tie',sheet).map(el=>({
    el,strokes:$$('.hair',el),dot:$('.datum',el),joint:$('.joint',el),
    x:new Spring(0,3.9,.648,.035),y:new Spring(0,3.64,.694,.035)
  }))
  let page=0,width=0,height=0,boxes=[],points,land,phone=false
  let pointed=-1
  function highlight(i,on){
    if(!on&&pointed!==i||on&&pointed===i)return
    pointed=on?i:-1
    aim(pointed)
    for(const t of ties)t.el.classList.remove('selected')
    plate.classList.toggle('highlight',on)
    ties[i].el.classList.toggle('selected',on)
    if(on)animate(ties[i].dot.querySelector('.target'),[{scale:'1.94',rotate:'55deg'},{scale:'1',rotate:'0deg'}],492,0,snap)
  }
  links.forEach((el,i)=>{
    el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')highlight(i,true)})
    el.addEventListener('pointerleave',()=>highlight(i,false))
    el.addEventListener('focus',()=>highlight(i,true))
    el.addEventListener('blur',()=>highlight(i,false))
  })
  const mapped=()=>home.classList.contains('mapped')
  function draw(){
    const marks=mapped()?land:points
    if(!marks||!width||!height||!boxes.length)return
    const dpr=window.devicePixelRatio||1
    const pixel=y=>Math.round(y*dpr)/dpr
    for(const [i,{el,strokes,dot,joint}] of ties.entries()){
      const [x,y]=marks[i]
      const b=boxes[i]
      const tx=limit(x*width,width*.061,width*.974),ty=limit(y*height,height*.092,height*.862)
      const dx=tx-b.cx,dy=ty-b.cy
      const yDir=dy<0?-1:1,xDir=dx<0?-1:1
      const vertical=phone||Math.abs(dy)/b.h>Math.abs(dx)/b.w*1.53
      const a=vertical?[b.cx+limit(dx*.173,-b.w*.34,b.w*.34),b.cy+yDir*b.h*.471]:
        [b.cx+xDir*b.w*.496,b.cy+limit(dy*.21,-b.h*.29,b.h*.29)]
      const end=[tx,ty]
      const span=Math.min(Math.abs(tx-a[0]),Math.abs(ty-a[1]))
      const elbow=vertical?
        [a[0],ty-yDir*span]:
        [tx-xDir*span,a[1]]
      const e2=vertical?[tx-xDir*span,elbow[1]]:[elbow[0],ty-yDir*span]
      const path='M'+plot(a)+'L'+plot(elbow)+'L'+plot(e2)+'L'+plot(end)
      const covered=boxes.some(rect=>Math.abs(tx-rect.cx)<rect.w*.48&&Math.abs(ty-rect.cy)<rect.h*.48)
      el.style.opacity=covered?'.1':'1'
      for(const s of strokes)if(s.getAttribute('d')!==path)s.setAttribute('d',path)
      shift(dot,[pixel(tx),pixel(ty)]);shift(joint,elbow)
    }
  }
  // 图签和折线共用同一组位置。转到下一张总图时从当前速度继续。
  const follow=runner(dt=>{
    let more=false
    ties.forEach(({x,y},i)=>{
      if(!x.moving&&!y.moving)return
      const b=boxes[i],el=links[i]
      b.cx=(b.x=rounded(x.step(dt)))+b.w*.5
      b.cy=(b.y=rounded(y.step(dt)))+b.h*.5
      el.style.left=b.x+'px';el.style.top=b.y+'px'
      if(x.moving||y.moving)more=true
    })
    draw()
    return more
  })
  function place(transition=false){
    width=plate.clientWidth;height=plate.clientHeight
    if(!width||!height)return
    phone=home.dataset.shape==='portrait'
    const flat=home.dataset.shape==='wide'
    const left=$('.home-info'),dock=$('.studio-tools')
    const cap=left.offsetLeft+left.offsetWidth
    const top=left.offsetTop,base=top+left.offsetHeight
    const bottom=dock.offsetTop
    const padding=Math.min(47,width*.033)
    const row=phone?Math.max(0,width-2*padding)/3:0
    const layout=mapped()?[[.462,.24],[.887,.257],[.873,.756]]:
      home.classList.contains('sliced')?[[.466,.257],[.883,.251],[.886,.691]]:placements[page]
    let move=false
    boxes=links.map((el,i)=>{
      const w=el.offsetWidth,h=el.offsetHeight
      let cx=width*layout[i][0],cy=height*layout[i][1]
      if(phone){
        cx=padding+row*(i+.5)
        cy=bottom-h*.5-Math.max(15,height*.023)
      }else{
        if(flat)cy=height*[.27,.303,.701][i]
        if(i===0){
          const min=cap+w*.5+Math.min(25,width*.019)
          if(cy+h/2>top-12&&cy<base+h/2)cx=Math.max(min,cx)
          if(width/height<1.28)cx=Math.max(width*.427,cap+.111*w)
          if(cy+h/2>top-4&&cx-w*.5<cap+14)cy=top-h*.5-18
        }
        const tool=$('.utilities')
        cy=limit(cy,tool.offsetTop+tool.offsetHeight+h*.5+14,bottom-h*.5-19)
        cx=limit(cx,w*.5+padding,width-w*.5-padding)
      }
      const x=Math.round(cx-w*.5),y=Math.round(cy-h*.5)
      const sx=ties[i].x,sy=ties[i].y
      const followThrough=boxes[i]&&(transition||(sx.target===x&&sy.target===y))
      if(!p.reduce&&followThrough){
        sx.target=x;sy.target=y
        if(sx.moving||sy.moving)move=true
      }else{sx.snap(x);sy.snap(y)}
      el.style.left=sx.value+'px';el.style.top=sy.value+'px'
      return {x:sx.value,y:sy.value,w,h,cx:sx.value+w*.5,cy:sy.value+h*.5}
    })
    draw()
    if(move)follow()
  }
  function site(n){
    page=n
    place(!p.reduce)
    for(const [i,t] of ties.entries())animate(t.el,[{opacity:0},{opacity:1}],302,80+44*i,settle)
  }
  function update(marks,map=false){
    if(map)land=marks
    else points=marks
    if(map===mapped())draw()
  }
  const ro=new ResizeObserver(()=>place())
  for(const el of [plate,...links,$('.home-info'),$('.studio-tools')])ro.observe(el)
  document.fonts?.ready.then(()=>place())
  return {site,place,update}
}
