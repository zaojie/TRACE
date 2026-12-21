import {runner,smooth,limit} from '../kinetics.js'
import {passAngle} from '../ephemeris.js'

// 一只二维图幅里按三维姿态投影的小型测绘卫星。投影在图层之间，
// 海岸复用长椭圆的坐标系；另两站在日轮旁压印一段缩短的轨迹。
const NS='http://www.w3.org/2000/svg'
const {PI,sin,cos}=Math
const f=x=>+x.toFixed(3)
const axis=(a,b,c,d,x,y)=>'matrix('+[a,b,c,d,x,y].map(f).join(' ')+')'

const panel=Array.from({length:4},(_,k)=>{
  const x=15+k*9
  return '<path d="M'+x+' -8H'+(x+8.4)+'V8H'+x+'Z" fill="#202e41" stroke="#fff" stroke-width=".54"/>'+
    '<path d="M'+(x+4.1)+' -8v16m-4.1 -12h8.4m-8.4 4h8.4m-8.4 4h8.4" fill="none" stroke="#99b4ca" stroke-width=".53"/>'
}).join('')
const plates='<g stroke-linejoin="round" stroke-linecap="round">'+[-1,1].map(s=>
  '<g transform="scale('+s+' 1)"><path d="M5 0H32" stroke="#171a1e" stroke-width="3.8"/>'+
  '<path d="M14 -9H52V9H14Z" fill="#151b22" stroke="#fff" stroke-width="1.16"/>'+panel+
  '<path d="M14 -9.4h38v1.1H14Z" fill="#ffde00"/><path d="M13 -10h2v20h-2Z" fill="#cddae2"/></g>').join('')+'</g>'
const probe='<g data-wing="">'+plates+'</g>'+
  '<g data-hull="">'+
    '<path d="M-6 -8V-22M-11 -20H-1M5 11v7m-3-1h6" stroke="#161f28" stroke-width="1.79"/>'+
    '<ellipse cx="-6" cy="-21" rx="6.4" ry="2.65" fill="#feffff" stroke="#151f29" stroke-width="1"/>'+
    '<path d="M-12 -21L-6 -29L0 -21M-6 -28v7" stroke="#353e46" fill="none" stroke-width=".93"/>'+
    '<rect x="-7.5" y="-12" width="15" height="24" rx=".72" fill="#ffd700" stroke="#232829" stroke-width="1.25"/>'+
    '<path d="M-6 -7H6V-4H-6ZM-6 -2H6V5H-6Z" fill="#171d21"/>'+
    '<path d="M-6 7H6V10H-6Z" fill="#fff"/><circle cx="1" cy="1" r="2.47" fill="#203c5d" stroke="#c4e4fc" stroke-width="1.13"/>'+
  '</g>'+
  '<path data-wall="" fill="#151c20" stroke="#21282a" stroke-width=".7"/>'+
  '<path data-floor="" fill="#e3782a" stroke="#1a2226" stroke-width=".72"/>'
const sweep='<g fill="none" stroke="currentColor">'+
  '<ellipse rx="208" ry="39" pathLength="1000" stroke-dasharray="2 3" stroke-width=".66" opacity=".69"/>'+
  '<ellipse rx="208" ry="39" pathLength="1000" stroke-width="1.1" stroke-dasharray="0 94 187 59 52 19 63 506" opacity=".64"/>'+
  '<ellipse rx="208" ry="39" pathLength="1000" stroke="#fff" stroke-width="2.5" stroke-dasharray="0 144 45 226 62 548"/>'+
  '<ellipse rx="208" ry="39" pathLength="1000" stroke="#f6c700" stroke-width="1.52" stroke-dasharray="0 144 45 226 62 548"/>'+
  '<path d="M-187.4 11v12m-6-6h12M131.4 -36v12m-6-6h12" opacity=".69" stroke-width=".66"/>'+
'</g>'
export function surveyProbe(root){
  const host=root.querySelector('.heliograph'),sea=root.querySelector('.sea-orbit')
  const sheet=document.createElementNS(NS,'svg')
  sheet.setAttribute('viewBox','-280 -280 560 560')
  sheet.setAttribute('class','survey-pass')
  sheet.style.cssText='opacity:1;mask-image:none;overflow:visible;pointer-events:none'
  sheet.innerHTML='<g class="relay-track">'+sweep+'</g>'
  host.append(sheet)
  const track=sheet.firstElementChild
  const ship=document.createElementNS(NS,'g')
  ship.innerHTML=probe;ship.setAttribute('class','relay')
  const [wing,hull,wall,floor]=ship.children

  const controls=[...document.querySelectorAll('.nav .utilities,.nav .mark,.nav-trigger,.rail-items,.home-info h1,.home-info .launch,.home-info .byline')]
  let live=false,moving=false,coast=false,portrait=false,t=.368,projection=null,blocked=[]
  let plate=track,last='',elapsed=0
  function fit(){
    if(!live)return
    // 只在画幅改变时读投影。光标视差和翼尖各留一个安全边距。
    projection=plate.getScreenCTM()
    blocked=document.body.classList.contains('clean')?[]:controls.map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height)
  }
  function draw(){
    const rx=coast?477:208,ry=coast?94:39,angle=passAngle(t)
    const c=cos(angle),s=sin(angle),x=rx*c,y=ry*s
    const size=(coast?.806:.545)*(.96+.192*s)*(portrait?1.156:1)
    ship.setAttribute('transform','translate('+f(x)+' '+f(y)+') rotate('+f(17*c+6)+') scale('+f(size)+')')
    if(projection&&blocked.length){
      const {a,b,c,d,e,f:py}=projection,X=x*a+y*c+e,Y=x*b+y*d+py
      const margin=52*size*Math.hypot(a,b)
      let dist=Infinity
      for(const box of blocked){
        dist=Math.min(dist,Math.hypot(X-limit(X,box.left,box.right),Y-limit(Y,box.top,box.bottom)))
      }
      ship.setAttribute('opacity',f(smooth((dist-margin-2)/13)))
    }else ship.removeAttribute('opacity')
    const u=-.451-.137*c,p=.437+.184*s
    // 面向观察者的一组侧板，翼面绕两根同轴铰链跟踪光源。
    const X=cos(u),Y=sin(p)*sin(u),Z=cos(p),L=sin(u),M=-sin(p)*cos(u)
    const plane=(x,y,z)=>[x*X+z*L,x*Y+y*Z+z*M].map(f).join(' ')
    const side=(a,b)=>'M'+plane(...a,-7)+'L'+plane(...a,7)+' '+plane(...b,7)+' '+plane(...b,-7)+'Z'
    const alpha=.495*sin(angle+.3)
    wing.setAttribute('transform',axis(X,Y,L*sin(alpha),Z*cos(alpha)+M*sin(alpha),0,0))
    hull.setAttribute('transform',axis(X,Y,0,Z,7*L,7*M))
    wall.setAttribute('d',side([7.5,12],[7.5,-12]))
    floor.setAttribute('d',side([7.5,12],[-7.5,12]))
  }

  const cycle=runner(dt=>{
    if(!live||!moving)return false
    t+=dt/41;elapsed+=dt
    if(elapsed>=1/30){
      elapsed%=1/30
      draw()
    }
    return true
  })
  function realign(){
    if(!live)return
    fit();draw()
  }
  // 站号移入、字体到位和转场结束后，重取一次绝对位置。
  root.addEventListener('transitionend',event=>{
    if(event.target===host)realign()
  })
  document.fonts?.ready.then(realign)
  // 图形本身会运动，不监听它的包围盒。字号、图幅变化后再读一次布局。
  let fitting=0
  const observer=new ResizeObserver(()=>{
    if(live&&!fitting)fitting=requestAnimationFrame(()=>{fitting=0;realign()})
  })
  for(const node of [host,...controls])observer.observe(node)
  return (id,w,h,vertical,on,reduced,clean)=>{
    const key=[id,w,h,vertical,on,reduced,clean].join('/')
    if(last===key)return
    last=key
    live=!!(on&&w&&h)
    moving=live&&!reduced
    coast=id===1
    portrait=vertical
    plate=coast?sea:track
    if(ship.parentElement!==plate)plate.appendChild(ship)
    sheet.style.display=coast||!live?'none':''
    ship.setAttribute('visibility',live?'visible':'hidden')
    if(!live){cycle.stop();return}
    // 竖屏把过境线抬到云上。小横屏压低轨迹，给右上角工具让位。
    const turn=portrait?-14:id===2?-21:-14
    const dx=portrait?5:id===2?-18:-28
    const dy=portrait?limit(19-h*.255,-181,-82):(id===2?-108:-124)+limit((420-h)*.28,0,50)
    track.setAttribute('transform','translate('+dx+' '+f(dy)+') rotate('+turn+')')
    realign()
    if(moving)cycle()
    else cycle.stop()
  }
}
