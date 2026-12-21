import {stops} from './aperture.js'

// 只记这次打开网页后亲手调过的光圈。自动演示不改相机设定，不写浏览器存储。
export let fNumber=2.8
export function setAperture(value){
  fNumber=stops(value/100)
}

// 手动调幅后取下这一帧。切到其他站点、继续自动演变，都不改变本次读数。
export let signal=null
export function takeSignal(station,value){
  signal={station,level:value*.01}
}

// 自动翻印没有操作权。只有亲手改变参数才同步到展台。
export let phase=null,turn=null
export function choosePhase(value){phase=value==null?null:value/100;return phase}
export function chooseTurn(value){turn=value==null?null:value/100;return turn}
