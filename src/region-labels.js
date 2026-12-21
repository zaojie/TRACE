import {sighting} from './sighting.js'
import {stations} from './region.js'
import {positionSigns} from './region-view.js'

const offset=(n)=>Number(n.toFixed(1))
// 先独立定位，按压弹性只缩放按钮自身，避免把相对画面原点的整段位移一起缩小。
const rect=(x,y)=>'calc('+offset(x)+'px - 50%) calc('+offset(y)+'px - 50%)'

// 标签只标真实的三个建筑。保持正读，优先向图外伸出。
// 当地图转到侧面、三个站落在同一列时让标牌从左右两侧让开。
export function stationLabels(host,pick){
  const marks=sighting(host)
  const flags=stations.map(({name,code},i)=>{
    const el=document.createElement('button')
    el.innerHTML='<i aria-hidden="true"></i><span>'+code+'</span><b>'+name+'</b>'
    el.onclick=()=>pick(i)
    el.dataset.station=i
    host.append(el)
    return el
  })
  function show(n){
    marks.light(n)
    flags.forEach((el,i)=>{
      el.setAttribute('aria-pressed',i===n)
      el.setAttribute('aria-label',(i===n?'进入':'选择')+stations[i].name)
      el.title=el.getAttribute('aria-label')
    })
  }
  function layout(project,w,h,frame,scale){
    marks.project(project,w,h)
    const sizes=flags.map(el=>({ww:el.offsetWidth,hh:el.offsetHeight}))
    for(const {x:bx,y:by,tipX:x,tipY:y,i} of positionSigns(project,w,h,frame,scale,sizes)){
      const el=flags[i]
      el.style.translate=rect(bx,by)
      const stem=el.firstChild
      stem.style.width=offset(Math.hypot(bx-x,by-y))+'px'
      stem.style.rotate=Math.atan2(y-by,x-bx).toFixed(5)+'rad'
    }
  }
  return {show,layout}
}
