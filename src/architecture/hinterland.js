// 场地向外延伸的山脉。近处用测窗高程，远处按分水岭和侵蚀方向建立连续曲面。
// 所有坐标都在地面上，镜头转向时山口向一侧移动，山体不会跟着镜头转向。
import {mix,limit} from '../kinetics.js'
import {clips} from '../altitude.js'
import {fold} from './faults.js'
import {snow,snowHeight,coastHeight,arrayTerrain,fade} from './landmarks.js'

const {abs,max,min,hypot,exp}=Math
const sq=a=>a*a
// 从三张摄影稿读取分水岭的相对高度，依次放在冰川谷、入海口和戈壁盆地的远端。
// 此处的视向始终是勘测基线，不取实时相机值。转动时会看见山脊的侧坡和遮挡。
const profiles=[
  {a:-.18,eye:6.41,offset:29,scale:1.11,
    far:[25,29,32,36,35,38,37,53,44,40,44,55,52,65,58,64,53,56,51,54,47,41,45,47,40],
    mid:[-23,-17,-26,-31,-28,-29,-36,-24,-31,-23,-14,-15,-24,-3,12,15,23,17,9,12,13,5,14,7,3],
    lower:[-79,-73,-83,-98,-103,-115,-94,-84,-77,-62,-72,-55,-63,-65,-76,-56,-53,-82,-96,-71,-66,-72,-90,-83,-89]},
  {a:.865,eye:4.77,offset:14,scale:1.68,
    far:[109,121,125,111,104,117,93,87,76,64,70,72,67,58,77,104,102,113,131,142,151,130,138,132,124],
    mid:[71,72,61,47,38,28,13,37,23,18,25,2,1,8,3,23,29,56,61,53,66,59,68,63,66],
    lower:[28,54,57,36,29,17,-35,-41,-62,-82,-95,-101,-105,-95,-79,-76,-49,-33,-26,9,17,25,6,28,17]},
  {a:0,eye:5.4,offset:18.4,scale:1.45,
    far:[-7,-2,11,2,13,15,39,55,52,66,85,64,51,47,31,12,21,8,12,-2,3,4,-2,14,30],
    mid:[-16,-31,-29,-38,-37,-29,-22,-14,-5,7,6,4,-6,-5,-14,-25,-26,-29,-25,-29,-23,-18,-32,-23,-21],
    lower:[-55,-48,-61,-59,-55,-51,-52,-43,-45,-47,-51,-43,-47,-53,-46,-54,-41,-44,-56,-53,-55,-43,-48,-46,-44]}
].map(p=>({...p,sin:Math.sin(p.a),cos:Math.cos(p.a)}))
function reliefLine(line,t){
  const u=limit(12+t*12,.001,23.999)
  const i=Math.floor(u)
  return mix(line[i],line[i+1],u-i)*.001
}
function mountain(x,z,r,id){
  const ref=profiles[id]
  const a=x*ref.cos-z*ref.sin,b=ref.offset-z*ref.cos-x*ref.sin
  const ray=a/(Math.max(18,b)*ref.scale)
  // 先放出谷底，再挤出三道不平行的山梁。以不同的倾向和沟宽形成向山脚展开的支脉。
  const bend=fold(a*.013,b*.017)
  const u=a+3.41*fold(x*.018,z*.02)+.81*fold(z*.062,x*.063)
  const v=b+5.17*bend+1.76*fold(z*.043,x*.03)
  const seam=abs(fold(.056*u+.018*v,.019*v))
  const texture=fold(u*.027,v*.022)*.896-seam*.44+.257*fold(u*.102,v*.058)+.139*fold(x*.211,z*.195)
  const crest=reliefLine(ref.far,ray)
  const spur=reliefLine(ref.mid,ray)
  const foot=reliefLine(ref.lower,ray)
  const snow=id===0,tide=id===1
  const low=snow?-11.46:tide?-2.5:.081
  const grade=(beam,axis,slope,h)=>
    ref.eye+beam*b-abs(v-axis+2.59*texture)*slope+texture*h
  let y=max(low+.62*texture,grade(crest,143+11*bend,snow?.498:.357,snow?2.13:1.64),
    grade(spur,94-12*bend-.038*u,snow?.398:.247,1.304),grade(foot,58+6.73*bend+.06*u,snow?.345:.242,1.07))
  // 海湾前两道岬角只从两侧伸出。主航道留一段看得见水的缺口。
  if(tide){
    const channel=fade(Math.abs(ray+.087)-.126,.371)
    const bank=grade(foot,43.25+5.044*bend-.037*u,.217,1.32)
    y=max(y,mix(low,bank,channel))
  }
  const flank=low+(.71+.432*texture+.176*bend)*(snow?12.73:tide?8.29:5.28)*fade(r-19,46.225)
  return mix(flank,y,fade(b-6,24.24))
}

export function heights(id){
  const sample=id===0?snowHeight:id===1?coastHeight:arrayTerrain()
  const {x:cx,z:cz,w,d:h}=clips[id]
  return (x,z)=>{
    const xGap=abs(x-cx)-w,zGap=abs(z-cz)-h
    const delta=max(xGap,zGap)
    if(delta<=0)return sample(x,z)
    const d=hypot(x,z)
    const far=mountain(x,z,d,id)
    if(!id){
      // 岩肩在站房后向右连接，不让铁路线停在半空。
      const right=exp(-sq((x-11.48+.245*z)/7.19)-sq((z+5.91)/11.3))
      const shoulder=14.11*right+1.948*fold(x*.085,z*.075)+.943*fold(.246*x,.152*z)
      const mass=mix(far,far+shoulder,1-fade(d-15,18.244))
      const raw=mix(sample(x,z),mass,fade(delta,9.254))
      if(x> -13.531)return raw
      const r=-x+snow.west,off=abs(z-snow.line)
      if(r>18.2||off>14.47)return raw
      const rock=fold(.481*x-.314*z,.247*z+.114*x)
      const rise=fade(r+.74+.593*off+.136*rock,1.916)
      const ridge=fade(12.832-off+1.162*rock,11.63)*fade(16.564-r,8.917)
      const westPeak=2.911+.484*rock+.353*fold(x*.171,z*.136)+min(1.94,max(0,r)*.381)
      const deck=snow.railbed-.403+.117*rock
      const toes=mix(raw,deck,fade(5.325+r,4)*fade(4.447-off,3.316))
      const cut=mix(toes,max(toes,westPeak),rise*ridge)
      return off<.799&&r<.237?min(cut,deck):cut
    }
    if(id===1){
      const terrain=delta>16?-4:sample(x,z)
      // 路基和洞门之后保留完整覆盖。海面继续穿过前景直到取景框下方。
      return mix(terrain,far,fade(delta-3.21,12.31))
    }
    // 检修路末端在平原里落地，其后的岗地不接出一道直墙。
    const off=max(0,abs(x+1)-29.68,abs(z+8.2)-22)
    if(off>11.71)return far
    return mix(sample(x,z),far,fade(off,11.71))
  }
}
