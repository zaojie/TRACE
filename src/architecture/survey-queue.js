import job from 'virtual:earth-worker'

// 主画面开始印刷前先测当前站，其他两站紧随其后。三张表交接完就释放线程。
// 无线程或切得太快时由渲染器现场计算，不等待预热。
export function surveyQueue(send){
  let worker,done=false
  const waiting=new Map()
  const release=()=>{
    worker?.terminate()
    worker=null
    done=true
  }
  function start(site){
    if(done||worker||typeof Worker!=='function'||document.hidden)return
    let path
    try{
      path=URL.createObjectURL(new Blob([job],{type:'text/javascript'}))
      worker=new Worker(path,{name:'观测站测量'})
      const order=[site,(site+1)%3,(site+2)%3]
      const run=()=>{
        if(order.length)worker.postMessage(order.shift())
        else release()
      }
      worker.onerror=e=>{e.preventDefault();release()}
      worker.onmessage=({data:{id,field}})=>{
        if(!send(id,field))waiting.set(id,field)
        run()
      }
      run()
    }catch{release()}
    finally{if(path)URL.revokeObjectURL(path)}
  }
  return {
    start,flush(){for(const pair of waiting)send(...pair);waiting.clear()},
    stop(){release();waiting.clear()}
  }
}
