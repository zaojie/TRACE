// 瞳孔后是一张固定的蓝晒风景。直接把全线长卷里的同一批建筑投到小底片上，
// 背景山脊取自所在站。叶片关闭时，画面大小不变，只有可见范围收窄。
import {Miniature,observatoryMini,pierMini,spireMini,dishMini,glass,yellow} from './miniature.js'
import {harbor,flats} from './architecture/landmarks.js'
import {altitude} from './altitude.js'

const q=n=>Math.round(n*100)/100
const ink='#062e96'
function subject(site){
  const floor=[20,10,19][site]
  const mag=[11.7,5.23,5.78][site]
  const frame=new Miniature((x,y,z)=>[(x+[.36,0,.6][site])*mag,floor-y*mag,z])
  if(site===0){
    observatoryMini(frame)
    spireMini(frame,5.318,0,-1.147,.491,true)
    frame.beam([3,.652,-1.065],[5.318,.652,-1.147],.327,1)
  }
  if(site===1){
    const lift=harbor.deck-harbor.water
    for(let n=-5;n<=5;n++){
      const x=n*5.51
      pierMini(frame,x,0,.16,-3.02,.79)
    }
    frame.block(0,-.535,0,55,.542,1.02,1)
    for(const side of [-1,1])frame.block(side*1.284,.038,0,2.457,.69,1,1)
    frame.block(9.3,-3,0,11.2,lift,1.02,1)
    spireMini(frame,9.87,lift-3,0,1.096)
    spireMini(frame,5.23,lift-3,0,.552)
    frame.block(13.357,lift-3,0,4.251,4.247,2,1)
    frame.beam([4.89,lift+.1,0],[10,lift+.1,0],.416,1)
    frame.beam([9.516,.082,0],[13.647,lift-1.198,0],.543,1)
    frame.block(13.287,lift-3,0,2.419,2.674,2.1,glass)
  }
  if(site===2){
    const [center,...others]=flats(false)
    dishMini(frame,0,0,0,1)
    const bearing=-31*Math.PI/180
    for(const p of others){
      const k=p.k/center.k
      const u=(p.x-center.x)*Math.cos(bearing)+(p.z-center.z)*Math.sin(bearing)
      dishMini(frame,u*1.414,0,p.z,k,false)
    }
  }
  const {vertices:v,indices:f}=frame
  let outline='',windows='',sunlit=''
  for(let i=0;i<f.length;i+=3){
    const path=f.slice(i,i+3).map(j=>[q(v[j*4]),q(v[j*4+1])])
    const [[x,y],[a,b],[u,w]]=path
    const d=(a-x)*(w-y)-(b-y)*(u-x)
    if(Math.abs(d)<.001)continue
    if(d<0)path.reverse()
    const shape='M'+path.map(pt=>pt.join(' ')).join('L')+'Z'
    outline+=shape
    if(site!==2&&v[4*f[i]+3]===glass)windows+=shape
    if(site!==2&&v[4*f[i]+3]===yellow)sunlit+=shape
  }
  const light=site!==2?'<path fill="#a0c8ff" d="'+windows+'"/><path fill="#ffe51a" d="'+sunlit+'"/>':''
  const train=site===1?'<path d="M-12.5 6.4h25v3.2h-25z" fill="#f9faf1"/><path d="M-12 7.2h24M0 6.4v3.2" stroke="'+ink+'" stroke-width=".92"/>':''
  return '<path fill="'+ink+'" d="'+outline+'"/>'+light+train
}
const memo=[]
export function negative(site){
  if(memo[site])return memo[site]
  const coast=site===1
  const ridge=(z,base,height,fill,shelf=0)=>{
    const surface=Array.from({length:181},(_,i)=>{
      const u=i/90-1,x=u*137
      const value=altitude(site,u,z)
      const h=base-height*value
      const y=Math.min(52,shelf?base+Math.max(0,Math.abs(x)-shelf)*(.1+.47*value):h)
      return q(x)+' '+q(y)
    })
    return '<path fill="'+fill+'" d="M'+surface.join('L')+'L137 54A148 148 0 0 1 -137 54Z"/>'
  }
  const subjectColor=subject(site)
  const sea=()=>{
    // 小景倒影沿水线翻转，用逐层错开的断线打散。
    let stripes=''
    for(let i=0;i<42;i+=2){
      const y=26.83+i*1.38+i*i*.017
      const width=Math.sqrt(145**2-y*y)
      const d=Math.sin(i*17.31)
      stripes+='<path d="M-'+q(width)+' '+q(y)+'H'+q(width)+'" stroke="'+(i%3?'#6392df':'#d7e6f7')+'" stroke-opacity=".52" stroke-width="'+q(.58+i*.018)+'" stroke-dasharray="'+
        [4+d*2,2+i%3,13-d*5,2,4+2*d,1,12*(1+.33*d),6].map(q).join(' ')+'"/>'
    }
    return '<path d="M-137 26H137V54A148 148 0 0 1 -137 54Z" fill="#91b4ee"/>'+
      '<g transform="translate(0 52) scale(1 -1)" opacity=".59">'+subjectColor+'</g>'+stripes
  }
  const shade=coast?sea():ridge(.24,site===0?19:18,0,ink,site===0?44:84)
  return memo[site]='<circle r="153" fill="#f9faf1"/>'+
    '<circle cx="'+[9,-16,-13][site]+'" cy="-21" r="34" fill="#ffe51a"/>'+
    ridge(-.72,4,66,'#b0ccee')+ridge(-.37,17,41,'#81a6e0')+
    shade+'<g data-sight="'+site+'">'+subjectColor+'</g>'
}
