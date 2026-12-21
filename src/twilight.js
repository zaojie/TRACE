import {print,point,fix,line,shape,radial,dot,ring,ticks,random,circle,axis,colophon,roman,cover} from './plate-type.js'
import {altitude} from './altitude.js'

const ink='#151b2b',red='#fc4d27',paper='#f8f0da',blue='#1530a2',aqua='#77dee2'
const {cos,max}=Math,move=65

// 两组取样共用一条岭线。前后两次印刷用相同的横坐标和截面，
// 下半张沿水平方向翻版，留出一组反向的冷色脊。
function mountain(site,reverse){
  const tint=reverse?blue:red
  const group=print(16,i=>{
    const row=reverse?i/12-.38:.38-i/12
    const first=reverse?19:14
    let trace=''
    for(let k=0;k<=146;k++){
      const x=k/73-1
      const sample=altitude(site,x,row)
      const h=sample*(140+12*cos(x*2.1))*max(.66,1-i*.017)
      const y=-first-h+7.41*i
      trace+=(k?'L':'M')+point(222*x,y)
    }
    const edge=i>8?paper:tint
    const body=i>8?(i===13?ink:tint):paper
    const layer=shape(trace+'V125H-222Z',body)
    return layer+line(trace,i===0||i===8||i===13?2.18:1.1,edge)
  })
  return group
}
export function twilight(site){
  const dice=random(337+site)
  const stars=print(123,()=>circle(29+dice()*442,226+dice()*332,.34+dice()**3))
  const step='M24 63H476M24 550H476'
  const background=cover(22,215,'DAWN',451,164,blue)+cover(18,211,'DAWN',451,164,red)+
    shape(stars,blue,'opacity=".54"')+
    line(step,.91)+line(print(8,i=>'M'+(42+i*60)+' 176V542'),.81,red,'stroke-dasharray="1 5"')+
    line('M251 60V545',.81,ink,'stroke-dasharray="9 5 1 5"')+
    radial(251,344)+ring(206,.87,ink,'stroke-dasharray="5 5"')+line(ticks(180,209,2,9,15),.84,ink)+'</g>'
  const imposition='<defs><clipPath id="head-cut"><rect data-above="" x="24" y="158" width="452" height="186"/></clipPath>'+
    '<clipPath id="base-cut"><rect data-below="" x="24" y="344" width="452" height="200"/></clipPath></defs>'+
    '<g clip-path="url(#head-cut)">'+
     '<g data-red="">'+dot(139,red)+ring(143,1.35,red)+ring(148,.87,red)+
      line(print(86,i=>{const y=-137+i*3.2,x=Math.sqrt(139*139-y*y)
        return 'M'+point(-x,y)+'H'+fix(x)}),.83,paper,'opacity=".48"')+
      line('M-138 -31H138M0 -139V120',1,paper,'stroke-dasharray="1.5 3"')+'</g>'+
     '<g data-ridge="day">'+mountain(site,false)+'</g></g>'+
    '<g clip-path="url(#base-cut)">'+
     '<g data-blue="">'+dot(139,blue)+ring(143,1.3,blue)+ring(148,.93,blue)+
       line(print(26,i=>{const x=-125+i*10,y=Math.sqrt(139*139-x*x)
         return 'M'+point(x,-y)+'V'+fix(y)}),1.25,aqua)+dot(55,ink)+ring(60,1,aqua)+'</g>'+
     '<g data-ridge="night">'+mountain(site,true)+'</g></g>'+
    '<g data-boundary="">'+shape('M25 -4H475V4H25Z',ink)+
     line('M25 0H475',1.42,paper)+shape('M16 -10L32 0 16 10ZM484 -10L468 0 484 10Z',red)+
     shape('M250 -9L259 0L250 9L241 0Z','#fff180')+'</g>'+
    line(axis(36,194)+axis(464,495)+axis(36,495)+axis(464,194),1.86,ink)+
    line(print(50,i=>'M24 '+(203+i*5.5)+'h'+(i%5?4:10)+'M476 '+(203+i*5.5)+'h-'+(i%5?4:10)),.864,ink)
  return [background,imposition,
    roman(25,562,'AM  /  RIDGE',10,700,'fill="'+red+'"')+
    roman(475,562,'PM  /  MIRROR',10,700,'text-anchor="end" fill="'+blue+'"')+
    colophon('晨昏分界',site,'DUAL EXPOSURE','HORIZON',blue)]
}
export function daybreak(node){
  const find=s=>node.querySelector(s)
  const day=find('[data-ridge="day"]'),night=find('[data-ridge="night"]')
  const up=find('[data-above]'),base=find('[data-below]'),edge=find('[data-boundary]')
  const red=find('[data-red]'),blue=find('[data-blue]')
  return t=>{
    const y=fix(347+move*(2*t-1)),center=fix(244+91*(t-.5))
    up.setAttribute('height',fix(y-158));base.setAttribute('y',y);base.setAttribute('height',fix(545-y))
    day.setAttribute('transform','translate('+point(250,y-19)+')')
    night.setAttribute('transform','translate('+point(250,y+17)+') scale(1 -1)')
    red.setAttribute('transform','translate('+point(center,340-90*(t-.5))+')')
    blue.setAttribute('transform','translate('+point(500-center,352-82*(t-.5))+')')
    edge.setAttribute('transform','translate(0 '+y+')')
  }
}
