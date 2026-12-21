import {leaves,arc,hub,offset,at,blade,opening,stops} from './aperture.js'
import {negative} from './iris-projection.js'

const {PI,log}=Math
const R=171,paper='#eaeef0',blue='#1444d9',dark='#00267f'
const seq=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('')
const q=n=>Number(n.toFixed(3))
const pt=([x,y])=>q(x*R)+' '+q(y*R)
const point=(a,r)=>pt(at(a,r/R))
const line=(d,w,color=blue,rest='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" '+rest+'/>'
const colors=['#1854ce','#173dc9','#092fa1']
const irisXY='translate(250 355)'
const circle=(r,fill='none',border=blue,w=1)=>'<circle r="'+r+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+w+'"/>'
function cap(){
  return '<g transform="translate('+pt(at(offset,hub))+')">'+
    circle(8.6,dark,'#96bbfb',1.3)+circle(5.76,paper,'none',0)+
    '<path d="M-4 0H4" data-slot="" stroke="'+dark+'" stroke-width="2.25"/></g>'
}
function petal(i){
  return '<g transform="rotate('+i*40+')">'+
    '<path data-blade="" fill="'+colors[i%3]+'" stroke="'+dark+'" stroke-width="1.47"/>'+
    '<path data-shade="" fill="#012273" opacity=".68"/>'+
    '<path data-hatch="" fill="none" stroke="#d0deff" stroke-width="1.38"/>'+
    '<path data-edge="" fill="none" stroke="#edf4ff" stroke-width="1.42"/></g>'
}
const scale=[1.4,2,2.8,4,5.6,8,11,16,22]
const dial=f=>q(29+442*log(f/1.4)/log(22/1.4))
export function diaphragm(site){
  const ticks=seq(144,i=>{
    const a=PI*i/72-PI/2
    return 'M'+point(a,i%16?i%4?185:181:177)+'L'+point(a,192)
  })
  const hubs=seq(leaves,i=>'<g transform="rotate('+i*40+')">'+cap()+'</g>')
  const body='<g transform="'+irisXY+'" data-optical="'+site+'">'+
    circle(199,paper,paper,3)+circle(197)+line(ticks,1.43)+circle(175.7)+
    circle(R,blue,dark,2)+negative(site)+
    seq(leaves,petal)+circle(R,'none',dark,2.23)+hubs+'</g>'
  const major=scale.map(f=>'M'+dial(f)+' 557v11').join('')
  const minor=seq(8,i=>seq(7,j=>'M'+q(dial(scale[i])+(j+1)/8*(dial(scale[i+1])-dial(scale[i])))+' 562v6'))
  return body+line(major,2)+line(minor,.87)+line('M24 569H476',1.4)+
    '<path data-pointer="" d="M0 571l6 7H-6Z"/>'
}

function drawing(t){
  const r=opening(stops(t))
  const a=blade(r),b=blade(r,1)
  const end='A'+R+' '+R+' 0 0 1 '
  const area='M'+pt(a.tip)+'L'+pt(a.rim)+end+pt(b.rim)+'L'+pt(b.tip)+'Z'
  const edge='M'+pt(a.rim)+'L'+pt(a.tip)+'L'+pt(b.tip)
  const bridge=(u,p=a.tip,q=b.tip)=>[p[0]*(1-u)+q[0]*u,p[1]*(1-u)+q[1]*u]
  const shade='M'+pt(b.tip)+'L'+pt(b.rim)+'A'+R+' '+R+' 0 0 0 '+pt(at(b.outer-.059,1))+'L'+pt(bridge(.835))+'Z'
  const hatch=seq(8,i=>{
    const u=(i+8.53)/16
    return 'M'+pt(bridge(u*.775))+'L'+pt(at(a.outer+arc*(.014+.573*u),.995))
  })
  return {area,hatch,shade,edge,slot:'rotate('+q(a.angle*180/PI)+')'}
}
export function meter(root){
  const fields=['blade','hatch','shade','edge','slot'].map(n=>Array.from(root.querySelectorAll('[data-'+n+']')))
  const needle=root.querySelector('[data-pointer]')
  return t=>{
    const {area,hatch,shade,edge,slot}=drawing(t)
    const values=[area,hatch,shade,edge,slot]
    fields.forEach((set,i)=>set.forEach(node=>node.setAttribute(i===4?'transform':'d',values[i])))
    needle.setAttribute('transform','translate('+q(29+442*t)+' 0)')
  }
}
