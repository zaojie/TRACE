// 海报与展台共用无量纲相位和转向几何。相位零点在太阳方向。
// 这是一组演示值，不使用系统日期或位置数据。
const {sin,cos,tan,atan,PI,abs}=Math
export const tau=2*PI
export const wheels={width:2.946,base:2.216,radius:.509,track:.454}
export const steering=value=>(value-.5)*PI*48/180
// 过境海报只截取一段可见弧，首页从同一段往前走完整圈。
export const passAngle=t=>Math.PI*(1.126-1.252*t)
export const demoTurn=time=>.5+.262*sin(time*.69+.88)
export const demoPhase=time=>(.205+time*.038)%1
export const illuminated=t=>(1-cos(t*tau))*.5

// 以前轴中点给出的角度构造同一个转弯圆心。内轮偏角大于外轮，直行时回零。
export function frontYaw(steer,side){
  const k=tan(steer)
  return atan(wheels.base*k/(wheels.base-side*wheels.width*.5*k))
}
// 同一时间内，以后轴中点行程为 1，四轮到转弯圆心的距离决定各自的滚动路程。
export function rollRatio(steer,side,forward){
  const tangent=tan(steer)
  return Math.hypot(1-side*wheels.width*.5*tangent/wheels.base,forward===1?tangent:0)
}
export function tracks(steer,side,distance){
  const k=tan(steer)/wheels.base
  const turn=distance*k
  const drop=abs(k)<1e-7?0:(1-cos(turn))/k
  const length=abs(k)<1e-7?distance:sin(turn)/k
  const wheelOffset=side*wheels.width/2
  return [drop+wheelOffset*cos(turn),length-wheelOffset*sin(turn),turn]
}

// 地面看见的亮面由外圆与日照分界的半椭圆围成。两次弦月用直线，
// 避免半轴接近零时 SVG 在不同浏览器走到另一侧。
export function terminator(t,r){
  const phase=t-Math.floor(t)
  if(phase<1e-8||phase>1-1e-8)return 'M0 0Z'
  const out=phase<.5?1:0,arc=cos(tau*phase),k=+(abs(arc)*r).toFixed(4)
  const back=k<.001?'L0 '+(-r):'A'+k+' '+r+' 0 0 '+(arc<0?out:1-out)+' 0 '+(-r)
  return 'M0 '+(-r)+'A'+r+' '+r+' 0 0 '+out+' 0 '+r+back+'Z'
}
