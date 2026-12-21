import {print,line,shape,point,fix,polar,radial,axis,dot,ring,random,roman,cover,colophon,ticks,circle} from './plate-type.js'
import {tau,tracks,steering,frontYaw} from './ephemeris.js'
const {sin,cos,PI}=Math
const stock='#f4f2e6',ink='#15181d',rust='#ff542a',olive='#ada997'
const xy=(r,t)=>[r*cos(t),r*sin(t)]
function barrelFace(){
  const spokes=print(24,i=>{
    const t= i*tau/24,a=polar(115,t)
    return 'M'+a+'L'+polar(42,t+.18)+'M'+a+'L'+polar(39,t-.158)
  })
  const claws=print(24,i=>radial(0,0,i*15)+shape('M-9 -129H9V-115H-9z',i%6?ink:rust)+
      line('M-7 -124H6',.96,stock)+'</g>')
  const nut=print(12,i=>{
    const a=i*tau/12
    return circle(...xy(37,a),2.46)
  })
  return dot(131,ink)+ring(127,1.5,stock)+dot(122,olive)+dot(117,ink)+claws+
    dot(111,stock)+line(spokes,2,ink)+
    line(ticks(120,114,5,10,5),1.4,ink)+
    ring(95,.92,rust,'stroke-dasharray="4 6"')+
    dot(48,ink)+ring(44,1.2,stock)+shape(nut,stock)+
    dot(31,rust)+dot(25,ink)+ring(20,1.8,stock)+
    shape('M-12 -6L0 -14L12 -6V6L0 14L-12 6Z',stock)+dot(7,ink)+line(axis(0,0,6),1.21,stock)
}
function layout(n){
  const randomize=random(81+n*251)
  const gravel=print(593,()=>circle(25+450*randomize(),67+485*randomize(),.31+1.6*randomize()**3))
  const back=shape('M35 64H117L386 558H304Z',rust)+shape('M128 64H136L406 558H398Z',ink)+
    shape(gravel,ink,'opacity=".512"')+
    line(print(16,i=>'M24 '+(208+i*21)+'H476'),.6,ink,'opacity=".5" stroke-dasharray="1 4"')+
    cover(18,218,'TRAIL',454,182,ink)+
    line('M24 240H476',1.7,ink)+line('M24 238V558',1,ink,'stroke-dasharray="21 4 2 4"')
  const metal='<g data-steering="" data-site="'+n+'">'+
    '<path data-trail-paint="" fill="'+rust+'" opacity=".84"/>'+
    '<path data-trail-ink="" fill="'+ink+'"/>'+
    '<path data-trail-rule="" stroke="'+ink+'" stroke-width="1.13" stroke-dasharray="9 3 1 3" fill="none"/>'+
    '<g transform="rotate(-23 256 304)">'+
    '<g data-rim-b="">'+dot(130,ink)+ring(115,3.2,stock)+'</g>'+
    '<path data-wheel-body="" fill="'+ink+'"/>'+
    '<path data-rim-cross="" fill="none" stroke="'+olive+'" stroke-width=".887" opacity=".87"/>'+
    '<path data-rim-ridge="" fill="'+stock+'"/>'+
    '<path data-rim-accent="" fill="'+rust+'"/>'+
    '<g data-rim-f="">'+barrelFace()+'</g></g></g>'+
    line('M135 317H46V282M341 350L412 417H474M316 248H459',1.02,ink)+
    shape('M45 279h6v6h-6zM408 412h9v9h-9Z',ink)+
    line(axis(468,258,8)+axis(392,334,6)+axis(31,538,6),1.7,rust)+
    radial(412,483)+ring(39,1.14)+ring(30,.745)+line(ticks(36,39,3,6,3),1)+
    line('M0 -46V46M-48 0H48',.76,ink)+
    '<g data-trail-hand="">'+shape('M-4 -44H4V27H-4Z',rust)+dot(8,ink)+dot(3,stock)+'</g></g>'
  const label=roman(25,261,'R0'+(n+1)+'   /  HUB',11,740)+
    roman(476,232,'FRONT AXLE',10,730,'text-anchor="end"')+
    roman(476,408,'RIM',10,650,'text-anchor="end"')+
    colophon('月面车辙',n,'SURVEY ROVER','STEERING',ink)
  return [back,metal,label]
}
export const traction=layout
export function treadPlate(node){
  const one=s=>node.querySelector(s)
  const path=one('[data-trail-ink]'),mark=one('[data-trail-paint]'),rule=one('[data-trail-rule]')
  const near=one('[data-rim-f]'),far=one('[data-rim-b]'),shroud=one('[data-wheel-body]')
  const wire=one('[data-rim-cross]'),accent=one('[data-rim-accent]'),panels=one('[data-rim-ridge]')
  const hand=one('[data-trail-hand]')
  return t=>{
    const angle=steering(t),deviation=frontYaw(angle,1)
    const skew=.904-deviation*.73,f=cos(skew),depth=sin(skew)*126
    const x=261+11*sin(angle),y=308
    const hub=(local)=>'translate('+point(x+local,y)+') scale('+fix(f)+' 1)'
    near.setAttribute('transform',hub(.5*depth))
    far.setAttribute('transform',hub(-.5*depth))
    shroud.setAttribute('d','M'+point(x-.5*depth,y-130)+'h'+fix(depth)+'v260h-'+fix(depth)+'Z')
    const at=(u,v)=>point(x+u*depth-129*f*cos(v),y+129*sin(v))
    let mesh='',tread='',red=''
    for(let i=0;i<=74;i++){
      const a=-PI*.5+i*PI/74
      mesh+='M'+at(-.49,a)+'L'+at(.49,a+.19)+'M'+at(-.49,a)+'L'+at(.49,a-.19)
    }
    for(let i=0;i<15;i++){
      const a=-PI*.5+(i+.285)*PI/15
      const bar='M'+at(-.506,a)+'L'+at(-.07,a+.083)+'L'+at(.514,a)+'L'+at(.514,a+.058)+'L'+at(-.069,a+.162)+'L'+at(-.506,a+.055)+'Z'
      if(i%5===1)red+=bar
      else tread+=bar
    }
    wire.setAttribute('d',mesh);panels.setAttribute('d',tread);accent.setAttribute('d',red)
    // 按弧长排列接地点。两条车辙是同心弧，车轮转角跟着各自的半径走。
    const pos=(side,d,across=0)=>{
      const [u,v,h]=tracks(angle,side,d)
      return point(192+u*44.1+v*7.4+across*cos(h)*38,284+v*42-across*sin(h)*38)
    }
    let a='',b='',c=''
    for(const side of [-1,1]){
      for(let j=0;j<17;j++){
        const d=.37*j+.12
        const q=(offset,extra)=>pos(side,d+extra,offset)
        const strip='M'+q(-.36,0)+'L'+q(0,.107)+'L'+q(.36,0)+'L'+q(.36,.142)+'L'+q(0,.255)+'L'+q(-.36,.142)+'Z'
        if(!(j%4))a+=strip
        else b+=strip
      }
      c+=print(48,j=>(j?'L':'M')+pos(side,6.35*j/47,.51))
    }
    path.setAttribute('d',b);mark.setAttribute('d',a);rule.setAttribute('d',c)
    hand.setAttribute('transform','rotate('+fix(angle/PI*180)+')')
  }
}
