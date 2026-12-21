import {inflateSync} from 'fflate'

export const sizes=[256,128,64,32,16,8]
const count=sizes.reduce((sum,n)=>sum+6*n*n,0)
// 数值保持 half float 的原始位型。先恢复按颜色分开的相邻像素差分，再加回上一个通道。
// Alpha 只参与渲染目标的存储，反射采样只取 RGB。
export function unpackTent(compressed){
  const source=inflateSync(compressed)
  if(source.length!==count*6)throw Error('灯棚尺寸与纹理不符')
  const rgba=new Uint16Array(count*4)
  for(let c=0;c<3;c++){
    const a=c*2*count,b=a+count
    let n=0
    for(let i=0,j=c;i<count;i++,j+=4){
      const v=source[a+i]|(source[b+i]<<8)
      n+=((v>>>1)^-(v&1))
      rgba[j]=n+(c?rgba[j-1]:0)
      if(c===0)rgba[j+3]=0x3c00
    }
  }
  return rgba
}
