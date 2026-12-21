// 侧视纸路，单位与记录仪外壳一致，+y 向上，+z 朝使用者。两根轴都在 x 方向。
// 孔距、牵引轮周长、打击线位置和纸张贴图统一由这组尺寸推导。
export const pitch=.136,columns=16,cell=.111,webWidth=2.12
export const teeth=8,drive={y:.688,z:.288,r:pitch*teeth/(Math.PI*2)}
export const reel={y:1.053,z:-.627,r:.484}
export const head={y:.892,z:drive.z+drive.r}
export const needleX=i=>cell*(i-(columns-1)*.5)
export const strips=20

// 纸带的自由段从真实落针处起振。延迟取决于与该印位的距离，两侧纸边的相位不同。
// 每束纸纤维接下来各自求弧长，在进入针床和接触收卷的位置共同收紧。
export function flutter(x,impacts,time){
  let swing=0
  for(const hit of impacts){
    const d=Math.abs(x-hit.x),t=time-hit.start-d*.047
    if(t<=0||t>=.235)continue
    const envelope=(1-t/.235)**2*Math.exp(-t*6.52)/(1+d*d*.74)
    swing-=.125*envelope*Math.sin(43*t)
  }
  return swing
}
const nip=.727,contact=2.08
const [touchY,touchZ]=[reel.y+reel.r*Math.sin(contact),reel.z+reel.r*Math.cos(contact)]
const startArc=8,straight=4,bend=36,endArc=16
export const origin=startArc+straight,join=origin+bend*2,rows=join+endArc+1
const cubic=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3

// 从前辊圆弧进入垂直针床，再经过两个相切的三次曲线接触后卷。
// flex 改变纸弓的形状，不能改变纸长。每帧用量出的弧长反求拱高。
export function makePath(){
  const y=new Float64Array(rows),z=new Float64Array(rows),s=new Float64Array(rows)
  for(let i=0;i<=startArc;i++){
    const a=nip*(i/startArc-1)
    y[i]=drive.y+Math.sin(a)*drive.r;z[i]=drive.z+Math.cos(a)*drive.r
  }
  for(let i=1;i<=straight;i++){
    y[startArc+i]=drive.y+(head.y-drive.y)*i/straight
    z[startArc+i]=head.z
  }
  for(let i=1;i<=endArc;i++){
    const a=contact+(Math.PI-contact)*i/endArc
    y[join+i]=reel.y+Math.sin(a)*reel.r
    z[join+i]=reel.z+Math.cos(a)*reel.r
  }
  function measure(i,end){
    for(;i<=end;i++)s[i]=s[i-1]+Math.hypot(y[i]-y[i-1],z[i]-z[i-1])
    return s[end]
  }
  const at=measure(1,origin)
  function bow(lift,swing){
    const top=1.938+lift,peak=-.071+swing*.54
    for(let i=1;i<=bend;i++){
      const t=i/bend
      y[origin+i]=cubic(head.y,1.674+lift,top,top,t)
      z[origin+i]=cubic(head.z,head.z,.371+swing,peak,t)
      const b=origin+bend+i
      y[b]=cubic(top,top,touchY-.321*Math.cos(contact),touchY,t)
      z[b]=cubic(peak,-.459+swing*.37,touchZ+.321*Math.sin(contact),touchZ,t)
    }
    return measure(origin+1,join)-at
  }
  const length=bow(0,0)
  function place(extra=0,swing=0){
    const goal=length+extra
    let lift=.592*extra
    for(let i=0;i<5;i++){
      const error=goal-bow(lift,swing)
      if(Math.abs(error)<1e-7)break
      lift+=error*.628
    }
    measure(join+1,rows-1)
  }
  place()
  return {y,z,s,at,length,place}
}
