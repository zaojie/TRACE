import {$,route,clean,popup,animate,beep,say,fileUrl,number,cycle} from './runtime.js'
import {album} from './album.js'
import {nearestAngle,snap,settle} from './kinetics.js'

const h=Math.PI/2
// 六个视图的取向也用于离线图纸。横向展开 4×3，窄屏把背面移到底部。
const directions=[
  ['前',0,0,1,1],['右',0,-h,2,1],['后',0,-2*h,3,1],
  ['左',0,h,0,1],['顶',h,0,1,0],['底',-h,0,1,2]
]
const spin=(x,y,z)=>'rotateZ('+(-z)+'rad) rotateX('+(-x)+'rad) rotateY('+y+'rad)'
const surface=(x,y)=>'rotateY('+(-y)+'rad) rotateX('+x+'rad)'
const position=n=>n%3*50+'% '+Math.floor(n/3)*100+'%'

export function initOrientation(point,read){
  let caption
  const dock=$('.orthographic'),trigger=$('.cube-key'),cube=$('.axis-cube')
  const sheet=$('#projections'),net=$('#six-views'),close=$('.close',sheet)
  const proof=$('.model-print'),original=$('.proof-return'),view=$('#model-view')
  let rx=.3,ry=.51,rz=-.07,opened=false,selected=0,last=-2,pending=[],model=-1,title='',flat=false
  const faces=directions.map(([label,x,y,u,v],n)=>{
    const face=document.createElement('i')
    face.style.transform=surface(x,y)+' translateZ(calc(var(--cube)*.5))'
    face.textContent=label
    cube.append(face)
    const option=document.createElement('button')
    option.dataset.direction=n
    option.setAttribute('aria-label',label+'视图')
    option.style.setProperty('--col',u+1);option.style.setProperty('--row',v+1)
    option.innerHTML='<span class="ortho-plate" aria-hidden="true"></span>'+
      '<b>'+label+'视图</b><small aria-hidden="true">'+number(n+1)+'</small>'
    $('.ortho-plate',option).style.backgroundPosition=position(n)
    option.addEventListener('focus',()=>{selected=n})
    option.onclick=()=>{
      close.click()
      if(flat)showPrint(n);else point(x,y,n)
      say(label+'视图')
      animate(cube,[{scale:'.54'},{scale:'1'}],522,0,snap)
    }
    net.append(option)
    return option
  })
  function pose({angle,elevation,roll}){
    rx=elevation;ry=angle;rz=roll
    cube.style.transform=spin(rx,ry,rz)
    const k=directions.findIndex(([,x,y])=>Math.abs(nearestAngle(ry,y,4*h)-ry)<.034&&Math.abs(nearestAngle(rx,x,4*h)-rx)<.034&&Math.abs(rz)<.034)
    if(k!==last){
      last=k
      faces.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===k))
    }
  }
  function showPrint(i,swipe=false){
    caption??=album(view,proof,$('#model-still'),showPrint)
    caption(i,title)
    read(i)
    proof.hidden=original.hidden=i<0
    view.classList.toggle('drawn',i>=0)
    pose(i<0?{angle:.51,elevation:.3,roll:-.07}:{angle:directions[i][2],elevation:directions[i][1],roll:0})
    if(i<0)return
    proof.style.backgroundPosition=position(i)
    if(!swipe)animate(proof,[{opacity:.1,translate:'0 12px'},{opacity:1,translate:'0 0'}],415,0,settle)
  }
  function update(index,name,still){
    if(index===model&&still===flat)return
    model=index;title=name;flat=still
    if(flat)showPrint(-1)
    const file=fileUrl('./media/models/proof-'+number(model+1)+'.webp')
    const image='url("'+(file.startsWith('data:')?file:new URL(file,document.baseURI).href)+'")'
    for(const target of [sheet,proof,$('.spec-paper')])target.style.setProperty('--drawing',image)
    $('header div span',sheet).textContent=title
    $('p span',sheet).textContent=flat?'选择方向查看线稿':'点按图纸切换视角'
  }
  original.onclick=()=>{showPrint(-1);trigger.focus({preventScroll:true})}
  function cancel(){pending.forEach(a=>a.cancel());pending=[]}
  function hide(){if(sheet.open)close.click()}
  function show(){
    cancel()
    faces[Math.max(0,last)].focus({preventScroll:true})
    const source=cube.offsetWidth?cube:$('[data-tray="instrument"]')
    const src=source.getBoundingClientRect(),box=net.getBoundingClientRect()
    const dx=src.x+(src.width-box.width)*.5-box.x
    const dy=src.y+(src.height-box.height)*.5-box.y
    const small=getComputedStyle(net).getPropertyValue('--vertical').trim()==='1'
    const angles=['','rotateY(-91deg)',small?'rotateX(-166deg)':'rotateY(-168deg)','rotateY(91deg)','rotateX(-93deg)','rotateX(92deg)']
    const jobs=faces.map((el,n)=>{
      if(n===0)return
      const behind=n===2?'translate'+(small?'Y':'X')+'(-103%) ':''
      return animate(el,[
        {transform:behind+angles[n],opacity:0},
        {transform:'none',opacity:1}
      ],655,n===2?172:n*19,snap)
    })
    pending=[
      animate(net,[{transform:'translate3d('+dx+'px,'+dy+'px,-185px) scale(.067) '+spin(rx,ry,rz),opacity:.28},
        {transform:'none',opacity:1}],591,0,settle),
      ...jobs,
      animate($('header',sheet),[{opacity:0,translate:'0 -18px'},{opacity:1,translate:'0 0'}],403),
      animate($('p',sheet),[{opacity:0,translate:'0 22px'},{opacity:1,translate:'0 0'}],414,258)
    ].filter(Boolean)
  }
  addEventListener('fieldstate',()=>{
    const active=popup()===sheet
    if(active===opened)return
    opened=active
    trigger.setAttribute('aria-expanded',active)
    if(active)show()
    else cancel()
  })
  document.addEventListener('keydown',e=>{
    if(dock.hidden||clean()||route()!=='projects'||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return
    if(!opened&&(popup()||$('.rail').dataset.opened==='true'))return
    if(e.key.toLowerCase()==='v'&&!e.repeat){
      e.preventDefault()
      if(opened)hide()
      else{trigger.focus({preventScroll:true});trigger.click()}
      return
    }
    if(!opened||!e.key.startsWith('Arrow'))return
    e.preventDefault()
    const column=getComputedStyle(net).getPropertyValue('--vertical').trim()==='1'
    const path=column?[4,0,5,2]:[4,0,5]
    const row=column?[3,0,1]:[3,0,1,2]
    const steps=e.key==='ArrowUp'||e.key==='ArrowDown'?path:row
    const along=steps.indexOf(selected)
    const offset=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
    faces[steps[cycle((along<0?1:along)+offset,steps.length)]].focus({preventScroll:true});beep('hover')
  },true)
  pose({angle:ry,elevation:rx,roll:rz})
  return {pose,hide,update,showPrint}
}
