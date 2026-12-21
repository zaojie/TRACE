import {tau,illuminated,terminator}from './ephemeris.js'
import {fix,point,print,line,shape,radial,dot,ring,circle,spin,axis,ticks,random,roman,cover,colophon} from './plate-type.js'

const {sin,cos,sqrt,PI}=Math
const paper='#10202b',ice='#d9eeed',saffron='#ffc337',aqua='#67dbd4',lead='#203747'
const r=151
// 刻线的长度是球面的弦长。把较小的冲击坑压扁放到边缘，大坑留出阴影侧和反光侧。
function maria(){
  const rand=random(3096)
  const patch=(x,y,rx,ry,offset)=>{
    let d=''
    const a1=rand()*tau,a2=rand()*tau
    for(let i=0;i<110;i++){
      const a=i*tau/110,k=1+.14*sin(3*a+a1)+.122*sin(7*a+a2)+.062*sin(15*a)+.12*(rand()-.5)
      d+=(i?'L':'M')+point(x+rx*cos(a)*k+sin(offset)*ry*sin(a),y+ry*sin(a)*k)
    }
    return d+'Z'
  }
  let swell=''
  for(const l of [[-63,-19,31,49,-.65],[-49,-61,49,26,-.2],[-102,0,29,43,.211],[7,-34,37,26,.15],
    [59,-51,26,32,.451],[96,-23,19,29,-.48],[34,16,38,22,.63],[-36,39,26,28,-.54],[-78,73,21,13,.44],[11,70,14,21,-.18]])swell+=patch(...l)
  const craters=print(92,i=>{
    const t=rand()*tau,s=sqrt(rand())*134
    const x=cos(t)*s,y=sin(t)*s,rad=(i<8?8:1)+6*rand()**3
    const f=fix(sqrt(1-(s/152)**2)),k=fix(rad)
    return '<g transform="translate('+point(x,y)+') rotate('+fix(t*180/PI)+') scale('+f+' 1)">'+
      ring(k,.76,lead)+dot(k*.75,lead,'opacity=".52"')+
      line('M'+point(-k*.98,0)+'a'+point(k,k)+' 0 0 1 '+point(1.96*k,0),i<8?1.52:.58,'#fffce1')+'</g>'
  })
  const circles=print(168,i=>{const t=rand()*tau,d=sqrt(rand())*148
    return circle(d*cos(t),d*sin(t),.36+rand()*1.78)})
  const light=print(99,i=>{
    const y=(i-49)*3,x=sqrt(r*r-y*y)
    return 'M'+point(-x,y)+'H'+fix(x)
  })
  return shape(swell,'#855e2a','opacity=".45"')+
    line(light,.69,lead,'opacity=".59" transform="rotate(-21)"')+shape(circles,lead,'opacity=".79"')+
    craters+line(print(6,i=>'M'+point(41,69)+'l'+point((i-2)*7+22,33-i*4)),.85,'#fff1b2','opacity=".75"')
}
export function lunation(site){
  const stars=random(23+site)
  const dust=print(175,()=>circle(26+448*stars(),69+461*stars(),.34+stars()**4))
  const indices=print(8,i=>openMoon(i))
  const printHead=shape(dust,'#8dd4cf','opacity=".57"')+
    cover(20,217,'LUNA',456,183,'#d89427')+cover(17,213,'LUNA',456,183,ice)+
    line('M28 66H178M355 66H472M255 60V556',.64,aqua,'stroke-dasharray="1.6 4"')+
    radial(260,326,-21)+ring(211,.68,aqua,'stroke-dasharray=".9 5"')+
    ring(190,.54,ice,'opacity=".76"')+line(ticks(180,190,4,12,5),1.03,ice)+
    line('M-229 0H223M0 -187V198',.71,ice,'stroke-dasharray="23 4 2 4"')+'</g>'
  const inking=radial(260,326)+
    '<ellipse rx="229" ry="75" transform="rotate(-24)" fill="none" stroke="'+aqua+'" stroke-width="1.3"/>'+
    '<ellipse rx="226" ry="69" transform="rotate(-24)" fill="none" stroke="'+aqua+'" stroke-dasharray="1.7 4.6"/>'+
    ring(168,1.04,aqua)+line(ticks(60,168,3,7,15),1.4,saffron)+
    dot(r,lead)+
    line(print(26,i=>{const y=11*i-137.5,u=sqrt(r*r-y*y);return 'M'+point(-u,y)+'H'+fix(u)}),.62,ice,'opacity=".25"')+
    '<defs><clipPath id="moon-pass"><path data-phase-rim=""/></clipPath></defs>'+
    '<g clip-path="url(#moon-pass)">'+dot(r,saffron)+maria()+'</g>'+
    ring(r,1.3,ice)+
    '<path d="" data-phase-arc="" fill="none" stroke="'+ice+'" stroke-width="1.18"/>'+
    '<g data-dial-hand=""><path fill="'+saffron+'" d="M0 -171l-7 -12h14zM-2 -195v-20h4v20z"/>'+
      '<circle cx="0" cy="-210" r="7.5" stroke="'+saffron+'" fill="'+paper+'" stroke-width="2"/></g>'+
    '<g transform="rotate(-24)"><g data-probe="">'+dot(5,ice,'stroke="'+paper+'" stroke-width="2"')+
    line(axis(0,0,11),.93,ice)+'</g></g></g>'+
    indices+'<path data-phase-step="" fill="'+saffron+'" d="M-12 0H12V3H-12Z"/>'+
    line('M46 310H108M291 176L339 118H416',.86,ice,'opacity=".73"')+
    shape('M317 143h5v5h-5zM70 307h5v5h-5Z',saffron)
  const letter=roman(25,263,'L / 0'+(site+1),11,770)+
    roman(25,280,'NORTH',10,600)+roman(25,295,'UP',10,600)+
    roman(25,506,'LIGHT',10,640)+roman(24,523,'',12,720,'data-pct="" fill="'+saffron+'"')+
    line(axis(29,366)+axis(469,329)+axis(30,218),1.36,ice)+
    colophon('月相推演',site,'SYNODIC ARC','PHASE',saffron)
  return [printHead,inking,letter]
}
function openMoon(n){
  return radial(94+46*n,538)+dot(10.16,lead)+shape(terminator(n/8,10.16),ice)+ring(10.16,.86,aqua)+'</g>'
}
export function phasePlate(node){
  const find=s=>node.querySelector(s)
  const face=find('[data-phase-rim]'),arm=find('[data-dial-hand]'),pointAt=find('[data-probe]')
  const arc=find('[data-phase-arc]'),reading=find('[data-pct]'),step=find('[data-phase-step]')
  return t=>{
    face.setAttribute('d',terminator(t,r))
    arc.setAttribute('d',terminator(t,r))
    spin(arm,360*t)
    pointAt.setAttribute('transform','translate('+point(229*cos(t*tau),75*sin(t*tau))+')')
    reading.textContent=Math.round(100*illuminated(t))+'%'
    step.setAttribute('transform','translate('+(94+46*(Math.round(t*8)%8))+' 554)')
  }
}
