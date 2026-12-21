import {develop} from './etch.js'

self.onmessage=({data:{id,n,distance,object}})=>{
  try{
    const parts=develop(n,distance,object).map(canvas=>canvas.transferToImageBitmap())
    postMessage({id,parts},parts)
  }catch{
    postMessage({id,parts:null})
  }finally{
    object.close()
    distance?.close()
  }
}
