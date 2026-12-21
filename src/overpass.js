import {print,point,fix,line,shape,cover,roman,radial,dot,ring,ticks,random,circle,axis,colophon} from './plate-type.js'
import {altitude} from './altitude.js'
import {passAngle} from './ephemeris.js'
const {sin,cos,sqrt,PI}=Math
const white='#eef1e9',blue='#174fc4',night='#101e31',lemon='#efff40',aqua='#85dfed'

function probe(){
  const panels=print(2,j=>{
    const cells=print(3,i=>{
      const x=21+i*16
      const etched=print(4,h=>'M'+point(x+4*h,-14)+'v28')+'M'+point(x,-7)+'h15m0 7h-15m0 7h15'
      return '<path d="M'+point(x,-14)+'h15v28h-15Z" fill="'+blue+'" stroke="'+white+'" stroke-width=".88"/>'+line(etched,.48,white)
    })
    return '<g transform="scale('+(j?1:-1)+' 1)">'+shape('M15 -2h14v4H15ZM19 -16H70V16H19Z',night)+cells+
        shape('M18 15h53v3H18ZM17 -17h3v33h-3Z',white)+'</g>'
  })
  return '<g stroke-linejoin="round">'+panels+
    shape('M-16 -23L7 -23 16 -15V22H-16Z',lemon,'stroke="'+night+'" stroke-width="2"')+
    shape('M6 -23L16 -15V22L6 14Z',night)+shape('M-16 14H6L16 22H-16Z','#f48839')+
    line('M-7 -23V-35M-12 -31H-1M-3 22V31M12 22V29M-10 0H14M0 -21V14',1.65,night)+
    shape('M-13 4H3V10H-13Z',night)+line('M-10 6H0M8 3H14',1,white)+
    '<ellipse cx="-6" cy="-31" rx="10" ry="4" fill="'+white+'" stroke="'+night+'" stroke-width="1.3"/>'+
    line('M-14 -32L-6 -42L1 -32',1,white)+line('M-6 -41v8',1.64,night)+'</g>'
}
function casting(site){
  // 取站点的高度数据，在球面上排成不同直径的点。经线和纬线与网点同一投影。
  const source=random(6921+site),layers=['','','','']
  let grid=''
  for(let y=-38;y<=38;y++){
    const t=y*PI/78,s=cos(t)
    const n=Math.min(110,Math.round(109*s))
    for(let i=0;i<=n;i++){
      const a=PI*((i+(.5*(y&1)))/n-.5)
      const x=sin(a),v=sin(t)
      const h=altitude(site,x,v)
      const light=sin(a)*-.28-sin(t)*.31+cos(a)*.65
      const c=Math.max(0,Math.min(3,Math.floor(1.6*h+2.86*light-1.38+.12*source())))
      const rad=(.44+1.88*h)*(.56+.49*cos(a))
      const px=168*x*s,py=168*v
      if(rad>.8||source()>.35)layers[c]+=circle(px,py,rad)
    }
    if(y%6===0)grid+='M'+point(-170*s,170*sin(t))+'H'+fix(170*s)
  }
  for(let i=-6;i<=6;i++){
    const a=i*PI/14
    grid+=print(41,k=>{const y=(k/40-.5)*PI
      return (k?'L':'M')+point(170*sin(a)*cos(y),170*sin(y))})
  }
  return dot(170,night)+layers.map((d,i)=>shape(d,[blue,'#3879df',aqua,white][i])).join('')+line(grid,.58,white,'opacity=".6"')+
    ring(171,2.45,aqua)+ring(178,.81,white,'stroke-dasharray="9 3 2 3"')+
    line(ticks(100,178,3,8,5),.86,white)
}
const wire=(rx,ry,color,attrs,w=1)=>'<ellipse rx="'+rx+'" ry="'+ry+'" fill="none" stroke-width="'+w+'" stroke="'+color+'" '+attrs+'/>'
export function overpass(site){
  const dice=random(447+site),stars=print(134,()=>circle(32+dice()*436,62+484*dice(),.54+1.02*dice()))
  const back=shape(stars,white,'opacity=".79"')+cover(19,213,'PASS',455,188,night)+cover(16,210,'PASS',455,188,white)+
    line('M25 258H476M25 461H476M134 58V554M374 58V554',.7,white,'stroke-dasharray="9 6" opacity=".52"')+
    radial(227,357,16)+wire(198,186,aqua,'stroke-dasharray="2 5"')+
    line(ticks(96,195,7,15,8),1,aqua)+'</g>'
  const printbase=radial(244,333,-26)+
    wire(190,101,lemon,'',2.23)+wire(219,114,white,'stroke-dasharray="5 3 2 4"')+
    wire(232,118,white,'opacity=".7"')+'<g data-side="far">'+probe()+'</g></g>'+
    radial(229,345,17)+casting(site)+'</g>'
  const image=printbase+radial(244,333,-26)+
    line('M-190 0A190 101 0 0 0 190 0',2.45,lemon)+line('M-219 0A219 114 0 0 0 219 0',1.2,white,'stroke-dasharray="5 2"')+
    '<path data-link-ground="" fill="none" stroke="'+aqua+'" stroke-dasharray="3 3" stroke-width=".96"/>'+
    '<g data-side="near">'+probe()+'</g></g>'+
    line(axis(39,258,7)+axis(456,461,9)+axis(423,525,5),1.6,white)+
    shape('M24 533h18l-9 11Zm21 0h18l-9 11Zm21 0h18l-9 11Z',lemon)+
    line('M94 540H474',1,white)+line(ticks(12,17,3,6,3),1,lemon,'transform="translate(442 246)"')+
    '<path data-orbit-progress="" fill="none" stroke="'+lemon+'" stroke-width="6"/>'
  const stamp=roman(25,235,'LOW ORBIT',11,725)+roman(475,522,'FLIGHT 0'+(site+1),11,640,'text-anchor="end"')+
    roman(474,557,'AOS   —   LOS',10,670,'text-anchor="end"')+
    colophon('卫星过境',site,'GROUND TRACK','TRACK',lemon)
  return [back,image,stamp]
}
export function sweepPass(node){
  const far=node.querySelector('[data-side=far]'),front=node.querySelector('[data-side=near]')
  const guide=node.querySelector('[data-link-ground]'),rail=node.querySelector('[data-orbit-progress]')
  return t=>{
    const a=passAngle(t),x=190*cos(a),y=101*sin(a)
    const k=.58+.46*sin(a)
    const transform='translate('+point(x,y)+') rotate('+fix(-5+18*cos(a))+') scale('+fix(k)+')'
    const side=y>=0?front:far
    side.setAttribute('transform',transform)
    front.setAttribute('visibility',y>=0?'visible':'hidden')
    far.setAttribute('visibility',y<0?'visible':'hidden')
    guide.setAttribute('d',y>=0?'M'+point(x,y)+'L-19 -1M'+point(x,y)+'L'+point(x*.78,y*.45):'M0 0')
    rail.setAttribute('d','M94 540H'+fix(94+380*t))
  }
}
