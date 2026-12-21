import {preparedPlate} from './atlas-plate.js'
import {preparedRidge} from './ridge-plate.js'

// 只接收公开的站号。手选剖线按需留在观察者的页面里。
self.onmessage=({data:site})=>{
  if(![0,1,2].includes(site))return
  self.postMessage({atlas:preparedPlate(site),ridge:preparedRidge(site)})
}
