import {preparePaper} from './relief.js'
import {regionProof} from './region-print.js'

// 两张衬纸只用同一组等高线，不含站标。它们和卷在滚筒上的小地图不同，
// 无需跟着站点重新计算。直接进入终端时也可以独立开始印刷。
let started=false
export function layPaper(){
  if(started)return
  started=true
  const jobs=[
    {canvas:document.querySelector('.terminal-background'),opts:{width:1230,height:1230,ink:'#dbe1ed',line:false}},
    {canvas:document.querySelector('.log-topology'),opts:{width:1536,height:955,ink:'#333d46',line:false}}
  ].filter(job=>job.canvas)
  preparePaper(jobs,()=>jobs.forEach(({canvas,opts})=>regionProof(canvas,0,opts)))
}
