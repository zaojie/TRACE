import {measure} from './architecture/samples.js'

// 一次任务只计算一个地点，返回数组后主动交出缓冲区。
self.onmessage=({data:id})=>{
  if(!Number.isInteger(id)||id<0||id>2)return
  const field=measure(id)
  self.postMessage({id,field},[field.buffer])
}
