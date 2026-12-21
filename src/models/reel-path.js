// 在盒内平面上求卷盘外圆与两只导轮的公外切线，直线和圆弧共享切点。
// 保留单独的几何参数，正面、背面和拆开时都能看到同一条平整的带基。
export const spoolX=.918,spoolY=-.028,rollerX=1.847,rollerY=-.951
export const winding=[.807,.642],rollerRadius=.139,coat=.012
export const bottom=rollerY-rollerRadius

export function reelPath(segments=20){
  const side=(sign,r)=>{
    const dx=rollerX-spoolX,dy=rollerY-spoolY
    const distance=Math.hypot(dx,dy),ratio=(r-rollerRadius)/distance
    const theta=Math.atan2(dy,dx)+Math.acos(ratio)
    const point=(x,y,r,a)=>[sign*(x+r*Math.cos(a)),y+r*Math.sin(a)]
    const part=[point(spoolX,spoolY,r,theta)]
    for(let i=0;i<=segments;i++){
      const a=theta-(theta+Math.PI/2)*(i/segments)
      part.push(point(rollerX,rollerY,rollerRadius,a))
    }
    return part
  }
  return [...side(-1,winding[0]),...side(1,winding[1]).reverse()]
}

// 短时走带演示。先加速再匀速，在末端收停，解析积分保持不同帧率下的读数相同。
// 只走约一圈带长，可见卷径固定，两只轴的切向速度相同，角速度随卷径变化。
export const cueDuration=3.5
const easeDistance=(s,span)=>{
  const t=Math.max(0,Math.min(1,s/span))
  return span*t*t*t*(1-.5*t)+Math.max(0,s-span)
}
export function ribbonTravel(t){
  const time=Math.max(0,Math.min(cueDuration,t))
  return 1.87*(easeDistance(time-.37,.31)-easeDistance(time-3.04,.46))
}
export function wind(t){
  const distance=ribbonTravel(t)
  return winding.map(r=>distance/r)
}
