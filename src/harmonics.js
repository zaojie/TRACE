// 三站是同一个大三和弦里的三个音。各自的谐波幅度与相位不同。
// 每张纸铺开一个完整周期。音频、波形、线圈和网版读取同一条函数。
const full=2*Math.PI
export const notes=['C4','E4','G4']
export const pitch=site=>440*2**([-9,-5,-2][site]/12)
const partials=[
  [[1,.39,-.27],[2,.14,1.82],[3,.73,1.27],[5,.11,-.82]],
  [[1,.51,.22],[2,.69,-.84],[4,.29,1.41],[6,.11,-.34]],
  [[1,.34,-1.51],[3,.32,.72],[5,.61,-.28],[7,.16,1.23]]
]
function sum(site,radians){
  let value=0
  for(const [h,w,p] of partials[site])value+=w*Math.sin(h*radians+p)
  return value
}
const gains=[]
export function sample(site,radians){
  if(gains[site]===undefined){
    let peak=0
    for(let i=0;i<4096;i++)peak=Math.max(peak,Math.abs(sum(site,full*i/4096)))
    gains[site]=.9999/peak
  }
  return sum(site,radians)*gains[site]
}
export const phases=156
export const phase=t=>(t-.44)*1.24
export const voltage=(site,t,turn)=>t*sample(site,full*turn+phase(t))
export function noteBuffer(array,rate,site,t){
  const frequency=pitch(site)
  for(let i=0;i<array.length;i++)array[i]=voltage(site,t,frequency*i/rate)
}
