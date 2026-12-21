// 展示机芯的外啮合齿轮。转臂与大轮同轴，小轮在固定支承上反向传动。
// 模数只用于绘图比例，压角和前缘余隙不作为加工参数。
const {PI,cos,sin,tan,acos,max}=Math
export const transmission={teeth:40,pinion:20,module:.047,bevel:.00142,pressure:20*PI/180,arm:1.472}
const drive=transmission
export const pitchRadius=n=>drive.module*n*.5
const center=pitchRadius(drive.teeth+drive.pinion)
export const axle={x:center*cos(.583),z:center*sin(.583)}
export function gearing(t){
  const theta=t*PI*2
  return {ring:theta-.583,pinion:PI-.583+PI/drive.pinion-theta*drive.teeth/drive.pinion,angle:theta}
}
export function outline(teeth){
  const unit=drive.module,pitch=pitchRadius(teeth),base=pitch*cos(drive.pressure)
  const top=pitch+.953*unit,root=pitch-1.25*unit,start=max(root,base)
  const flank=t=>tan(t)-t
  const half=r=>PI*.472/teeth+flank(drive.pressure)-flank(acos(base/r))
  const p=[]
  const write=(r,t)=>p.push([r*cos(t),r*sin(t)])
  for(let i=0;i<teeth;i++){
    const t=i*PI*2/teeth,a=half(start)
    write(root,t-a)
    if(root<start)write(start,t-a)
    for(let k=1;k<=5;k++){
      const r=start+(top-start)*k/5
      write(r,t-half(r))
    }
    for(let k=5;k>0;k--){
      const r=start+(top-start)*k/5
      write(r,t+half(r))
    }
    if(root<start)write(start,t+a)
    write(root,t+a)
  }
  return p
}
