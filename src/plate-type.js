import {stations} from './region.js'
import {tau} from './ephemeris.js'
const {sin,cos}=Math
export const print=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export const fix=x=>+x.toFixed(2)
export const point=(x,y)=>fix(x)+' '+fix(y)
export const polar=(r,t)=>point(r*cos(t),r*sin(t))
export const line=(d,w=1,c='currentColor',more='')=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" d="'+d+'" '+more+'/>'
export const shape=(d,c='currentColor',more='')=>'<path fill="'+c+'" d="'+d+'" '+more+'/>'
export const open=(tr,more='')=>'<g transform="'+tr+'" '+more+'>'
export const radial=(a,b,r=0)=>open('translate('+point(a,b)+') rotate('+r+')')
export const dot=(r,c='currentColor',more='')=>'<circle r="'+fix(r)+'" fill="'+c+'" '+more+'/>'
export const ring=(r,w=1,c='currentColor',more='')=>dot(r,'none','stroke="'+c+'" stroke-width="'+w+'" '+more)
export const circle=(x,y,r)=>'M'+point(x-r,y)+'a'+fix(r)+' '+fix(r)+' 0 1 1 '+fix(2*r)+' 0a'+fix(r)+' '+fix(r)+' 0 1 1 '+fix(-2*r)+' 0'
export const spin=(el,t)=>el.setAttribute('transform','rotate('+fix(t)+')')
export const axis=(x,y,w=5)=>'M'+point(x-w,y)+'h'+2*w+'M'+point(x,y-w)+'v'+2*w
export const ticks=(n,r,w,h,main=6,off=0)=>print(n,i=>{
  const t=i*tau/n+off
  return 'M'+polar(r,t)+'L'+polar(r-(i%main?w:h),t)
})
export function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const roman=(x,y,value,size,weight=600,attrs='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" '+attrs+'>'+value+'</text>'
export const cover=(x,y,str,w,sz,color,other='')=>roman(x,y,str,sz,930,'class="print-fat" lengthAdjust="spacingAndGlyphs" data-underprint="" fill="'+color+'" textLength="'+w+'" '+other)
export function colophon(zh,id,second,code,tone='currentColor'){
  return line('M24 570H476',1.65)+
    roman(24,616,zh,34,910,'class="print-zh"')+
    roman(189,595,stations[id].code+' / '+stations[id].name,13,710,'class="print-zh"')+
    roman(189,616,second,10,680)+
    roman(475,594,code,10,600,'text-anchor="end"')+
    roman(475,620,'',23,740,'text-anchor="end" data-reading="" fill="'+tone+'"')
}
