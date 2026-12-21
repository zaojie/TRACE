import {relief,resolution,clips,bayLevel} from './altitude.js'
import {frames} from './atlas-plate.js'
import {figures} from './ridge-figures.js'
import {limit} from './kinetics.js'

export const sheets=94
const {cos,sin,PI}=Math
const floor='#17191c'
const last=new Map()
export function sunAt(t){
  const a=limit(t,0,1)*PI/2
  return {x:261+156*cos(a),y:378-156*sin(a)}
}
const px=n=>Math.round(n*10)/10
export function projection(site,row){
  const custom=row!==undefined
  const cache=site*2+Number(custom)
  if(last.has(cache)&&last.get(cache).row===row)return last.get(cache)
  const frame=custom?clips[site]:frames[site]
  const {heights}=relief(site,frame)
  const stride=resolution+1
  const extent=custom?row:resolution
  const width=custom?452:502
  const left=(500-width)*.5
  const ground=custom?479:534,depth=custom?164:178
  const gain=custom?167:[207,197,219][site]
  const place=(x,h,z)=>[250+width*x*.5,ground-depth+depth*(z+1)*.5*resolution/extent-gain*h]
  const rows=Array.from({length:sheets},(_,j)=>{
    const r=j*extent/(sheets-1)
    const k=Math.floor(r),l=Math.min(resolution,k+1),f=r-k
    const y=ground-depth+depth*j/(sheets-1)
    const points=Array.from({length:stride},(_,i)=>{
      const h=(1-f)*heights[k*stride+i]+f*heights[l*stride+i]
      return [left+width*i/resolution,y-gain*h,h]
    })
    return {r,points}
  })
  // 从每个采样点往后看。找出斜上方挡光最深的那一道山脊，
  // 记下越过它所需的最小日高。角度由测区实际的高差和水平距离计算。
  const dx=.526*frame.d/frame.w,dz=2*frame.d*Math.hypot(1,.526)/resolution
  for(let j=0;j<sheets;j++){
    const line=rows[j]
    const target=rows.slice(0,j).reverse()
    line.horizon=line.points.map(([,,h],i)=>{
      let slope=0
      for(const ridge of target){
        const delta=line.r-ridge.r
        const x=i+delta*dx
        if(x>=resolution)break
        const k=Math.floor(x)
        const a=ridge.points[k][2],b=ridge.points[k+1][2]
        slope=Math.max(slope,(a+(b-a)*(x-k)-h)*frame.span/(delta*dz))
      }
      return Math.atan(slope)*180/PI
    })
    line.tokens=line.points.map(([x,y])=>px(x)+','+px(y))
  }
  const model={row,rows,left,place,width,depth,gain,extent,custom,frame}
  last.set(cache,model)
  return model
}

function lightPath(line,deg){
  const {horizon,tokens}=line
  let result='',open=false
  for(let i=1;i<horizon.length;i++){
    if((horizon[i-1]+horizon[i])*.5<=deg){
      if(!open)result+='M'+tokens[i-1]
      result+='L'+tokens[i]
      open=true
    }else open=false
  }
  return result
}
function waterline(points,level){
  let x,path=''
  for(let j=0;j<points.length;j++){
    if(points[j][2]<bayLevel){
      if(x===undefined)x=points[j][0]
    }else if(x!==undefined){
      path+='M'+px(x)+','+px(level)+'H'+px(points[j][0]);x=undefined
    }
  }
  if(x!==undefined)path+='M'+px(x)+','+px(level)+'H'+px(points.at(-1)[0])
  return path?'<path stroke="#a7ccd0" stroke-width="1.23" stroke-dasharray="22 7 3 6" d="'+path+'"/>':''
}
export function ridgePlate(site,row){
  const model=projection(site,row)
  const {rows,left,width,custom}=model,facades=figures(site,model)
  const right=left+width
  // 用这一角度最靠下的轮廓收住油墨，让最前面几刀吃进 RIDGE 的字肩。
  // 自选印版保留完整的黄线、端点与下方剖面编号。
  let edge='V485H'+left+'Z'
  if(!custom){
    const boundary=rows[0].points.map(([x],k)=>px(x)+','+px(Math.max(...rows.map(s=>s.points[k][1]))+.63))
    edge='L'+boundary.reverse().join('L')+'Z'
  }
  const lines=rows.map(({points,tokens,r},j)=>{
    const shape='M'+tokens.join('L')
    const mass='<path d="'+shape+edge+'" fill="'+floor+'" stroke="none"/>'
    if(custom&&j===sheets-1)return '<g data-sample="'+site+'/'+row+'">'+mass+
      '<path d="'+shape+'" stroke="#00c3ca" stroke-width="2.4" transform="translate(-.8 3.6)"/>'+
      '<path d="'+shape+'" stroke="#ffeb05" stroke-width="4.1"/>'+
      '<g fill="#ffeb05"><circle cx="'+left+'" cy="'+points[0][1]+'" r="4"/>'+
      '<circle cx="'+right+'" cy="'+points.at(-1)[1]+'" r="4"/></g></g>'
    const heavy=j%13===0
    const surf=site===1&&j%9===3?waterline(points,model.place(0,bayLevel,2*r/resolution-1)[1]):''
    return '<g data-slope="'+j+'" stroke-width="'+(heavy?1.56:1.09)+'">'+mass+
      '<path d="'+shape+'" stroke="'+(heavy?'#c9654b':'#9c342a')+'"/>'+
      '<path data-lit="" stroke="'+(heavy?'#ffceb3':'#ff5738')+'"/>'+surf+'</g>'+facades[j]
  })
  return '<g data-hills="'+site+'" data-last-row="'+(row??'')+'" fill="none" stroke-linejoin="round" stroke-linecap="round">'+lines.join('')+'</g>'
}

const staged=new Map()
export function preparedRidge(site,ready){
  if(staged.has(site))return staged.get(site)
  if(!ready){
    const svg=ridgePlate(site)
    const rows=projection(site).rows.map(({horizon,tokens})=>({horizon,tokens}))
    ready={svg,rows}
    last.delete(site*2)
  }
  staged.set(site,ready)
  return ready
}
export function lightRidge(root){
  const disk=root.querySelector('[data-star]')
  const hand=root.querySelector('[data-altimeter]')
  const group=root.querySelector('[data-hills]')
  const {hills,lastRow}=group.dataset
  const {rows}=lastRow===''?preparedRidge(+hills):projection(+hills,+lastRow)
  const lines=Array.from(group.querySelectorAll('[data-lit]'))
  let printed=-1
  return t=>{
    const sun=sunAt(t)
    disk.setAttribute('transform','translate('+px(sun.x)+' '+px(sun.y)+')')
    hand.setAttribute('transform','translate('+px(t*135)+' 0)')
    const angle=Math.round(t*90)
    if(angle===printed)return
    printed=angle
    for(let j=0;j<lines.length;j++){
      const d=lightPath(rows[j],angle)
      if(lines[j].getAttribute('d')!==d)lines[j].setAttribute('d',d)
    }
  }
}
