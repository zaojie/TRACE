import {HALF,box,drum,makePart,m,ring} from '../solids.js'
import {columns,needleX} from './paper-path.js'

const sweep=Math.PI*1.18
const zero=needleX(0),width=needleX(columns-1)-zero
export const carriageFraction=x=>Math.max(0,Math.min(1,(x-zero)/width))
const dialAngle=x=>(carriageFraction(x)-.5)*sweep

// 16 个止位对着针床的整格。外圈可以转动，中间的送纸键只有轴向行程。
export function columnDial(model,body,key){
  const u=1.207,v=-.051
  const arrow=makePart(model)
  arrow.userData.moving=true
  arrow.position.set(u,v,1.176)
  // 将表圈抬到指针下方，近距离侧看时可减轻读数视差。
  ring(body,m.titanium,u,v,1.122,.357,.264,.075,.009)
  ring(body,m.black,u,v,1.171,.352,.272,.028,.006)
  ring(body,m.steel,u,v,1.182,.354,.347,.011,.002)
  ring(body,m.rubber,u,v,1.119,.281,.206,.105,.008)
  ring(body,m.titanium,u,v,1.186,.223,.193,.052,.005)
  ring(body,m.chrome,u,v,1.211,.206,.191,.016,.003)
  for(let i=0;i<columns;i++){
    const a=dialAngle(needleX(i)),long=i%5===0
    const r=long?.311:.322
    box(body,long?m.ceramic:m.ivory,u+Math.sin(a)*r,v+Math.cos(a)*r,1.186,
        long?.022:.015,long?.061:.037,.004,.001,-a)
  }
  ring(arrow,m.alum,0,0,.014,.268,.23,.024,.004,HALF)
  ring(arrow,m.dark,0,0,.023,.261,.242,.014,.001,HALF)
  box(arrow,m.black,0,.28,.023,.052,.1,.014,.003)
  box(arrow,m.light,0,.289,.032,.031,.067,.006,.002)
  drum(key,m.yellow,0,0,0,.18,.118)
  ring(key,m.rubber,0,0,.021,.183,.178,.009,.001)
  for(let i=0;i<48;i++){
    const a=2*Math.PI*i/48
    box(key,m.yellow,Math.sin(a)*.18,Math.cos(a)*.18,.041,.014,.007,.027,.002,-a)
  }
  drum(key,m.light,0,0,.061,.144,.012)
  box(key,m.dark,0,0,.071,.171,.021,.01)
  box(key,m.dark,0,0,.071,.021,.171,.01)
  key.position.set(u,v,1.278)
  return (x,press)=>{
    arrow.rotation.z=-dialAngle(x)
    key.position.z=1.278-.058*press
  }
}
