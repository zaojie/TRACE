import * as T from 'three'
import {Drawing,rand,C,fence,slats,stencil} from './drawing.js'
import {harborPads as lots,harbor,stationDeck,distanceFromRail} from './viaduct.js'
import {foundation,galleryLink,spire} from './spires.js'
import {fold} from './faults.js'

// 列车在临海高架上通过，站厅与高处门楼之间用两部斜行升降梯接驳。
// 北侧和南侧的承重墙分开，隧道内保留完整的双向检修通道。
function exchange(d){
  const {y}=stationDeck
  const z=-2*harbor.bend
  const base=harbor.water-.746
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const u=.042+i*.954
      d.box(u,(y+base)/2,z+side*1.608,.381,y-base,.423,C.silver)
      d.box(u,y-.428,z+side*1.628,.484,.313,.551,C.fog)
      d.box(u,harbor.deck+.661,z+side*1.608,.389,.113,.454,C.ochre)
    }
    d.box(1.323,y-.394,z+side*1.586,4.09,.377,.48,C.zinc)
    d.box(1.322,y-.311,z+side*1.847,4.163,.051,.066,C.yellow)
    d.box(1.511,y-.126,z+side*1.972,4.071,.174,.074,C.fog)
  }
  d.box(1.391,y-.162,z,4.352,.316,3.986,C.white)
  for(const [a,b]of [[-.683,1.245],[2.96,3.51]])
    fence(d,[a,y,z+1.95],[b,y,z+1.95],.242,C.steel,.34)
  // 三道套框围出门洞，下层是深色防风门，上层用天窗接自然光。
  const x=2.823,level=9.424,head=-14.098
  d.box(x,level+.688,head-1.018,3.26,4.42,1.677,C.fog)
  d.box(x,level+1.107,head-.085,2.47,2.377,.409,C.window)
  for(let j=0;j<3;j++){
    const w=1.377-.186*j,h=2.726-.207*j,b=j*.112+head
    const c=[C.white,C.zinc,C.yellow][j],post=j===2?.092:.258
    for(const s of [-1,1])d.box(x+w*s,(level+h/2),b,post,h,.587-j*.163,c)
    d.box(x,level+h,b,w*2+post,post,.587-j*.163,c)
  }
  for(const s of [-1,1]){
    d.box(x+s*1.574,level+.796,head-.107,.329,4.062,.762,C.chalk)
    d.box(x+s*1.594,level+1.738,head+.282,.137,.771,.043,C.steel)
    for(const j of [0,1,2])d.box(x+s*1.594,level+.217+.116*j,head+.279,.227,.078,.037,C.yellow)
    d.box(x+s*.476,level+.624,head+.213,.744,1.344,.443,C.silver)
    d.box(x+s*.476,level+.688,head+.452,.517,1.33,.045,C.graphite)
  }
  d.box(x,level+2.89,head-.717,3.614,.171,2.241,C.chalk)
  d.box(x,level+3.149,head-.719,1.851,.466,1.381,C.zinc)
  d.box(x,level+3.423,head-.718,1.912,.089,1.484,C.white)
  slats(d,x,level+3.161,head-.015,1.554,.353,16,C.silver)
  for(let j=0;j<6;j++)d.box(x-.57+.206*j,level+2.77,head+.328,.091,.186,.062,j===5?C.ink:C.yellow)
  const bottom=[1.969,y+.076,z+1.127],top=[x,level,head+.277]
  const span=top.map((v,j)=>v-bottom[j]),len=Math.hypot(...span)
  const grade=Math.atan2(span[1],Math.hypot(span[0],span[2]))
  const bearing=Math.atan2(-span[0],-span[2])
  // 梯槽、侧边钢板和导轨在同一局部坐标系放样。
  d.frame(...bottom,grade,bearing,0,()=>{
    d.box(0,-.22,-len*.5,2.114,.37,len+.132,C.white)
    for(const side of [-1,1]){
      d.box(.443*side,-.016,-len/2,.712,.066,len,C.graphite)
      d.box(.964*side,.067,-len/2,.211,.299,len,C.chalk)
      d.box(.988*side,.227,-len/2,.07,.036,len,C.yellow)
      for(const s of [-1,1])d.box(.443*side+s*.224,.051,-len/2,.045,.085,len,C.silver)
    }
    d.box(0,.071,-len*.5,.186,.253,len,C.silver)
    d.box(0,.208,-len*.5,.164,.048,len,C.white)
  })
  for(const x of [.19,-1.127]){
    d.box(x,7.653,-12.635,1.164,1.543,2.245,C.chalk)
    d.box(x,7.963,-11.487,1.018,.337,.065,C.graphite)
    d.box(x,8.473,-12.615,1.224,.126,2.378,C.white)
    d.box(x,8.061,-11.431,.34,.042,.034,C.ochre)
  }
  d.box(-.44,7.427,-11.12,2.704,.834,.473,C.fog)
  d.box(-.438,7.476,-10.865,2.49,.554,.073,C.zinc)
  d.box(-.438,7.471,-10.801,1.234,.774,.048,C.yellow)
  stencil(d,'02',-.438,7.477,-10.763,.564,C.graphite)
  return {bottom,top,grade,bearing,len}
}

function capsules(slope){
  return [-1,1].map(s=>{
    const d=new Drawing()
    // 两对滑块的下缘与导轨顶面平齐。舱底留出一条通长的阴缝。
    for(const side of [-1,1])for(const end of [-1,1])
      d.box(side*.224,.116,end*.298,.042,.045,.198,C.zinc)
    d.box(0,.203,0,.508,.158,.892,C.steel)
    d.box(0,.314,0,.556,.193,.742,C.window)
    d.box(0,.445,0,.527,.094,.713,C.chalk)
    d.box(0,.503,0,.356,.037,.424,C.ochre)
    d.box(0,.319,.379,.367,.054,.025,C.yellow)
    const panel=d.finish(),rig=new T.Group()
    rig.rotation.order='YXZ'
    rig.rotation.set(slope.grade,slope.bearing,0)
    rig.position.set(...slope.bottom)
    rig.add(panel)
    panel.position.x=s*.443
    return {rig,panel,move:t=>panel.position.z=-slope.len*.5+s*(slope.len*.5-.921)*Math.tanh(2.736*Math.sin(t*.53+.215))}
  })
}

export function citadel(height,cut=false){
  const group=new T.Group(),d=new Drawing(),active=cut?lots.slice(0,3):lots
  const slope=exchange(d)
  const towers=active.map((p,i)=>{
    const base=p.y+.23
    const low=height(p.x,p.z)
    foundation(d,p.x,p.z,low-.62,base,p.w*.953,p.d*.939)
    const tower=spire(i===0)
    tower.position.set(p.x,base,p.z);tower.scale.setScalar(p.k);tower.rotation.y=.347-i*.116
    group.add(tower)
    return tower
  })
  for(const u of [-1.089,.721]){
    d.box(u,9.387,-15.013,.47,1.236,1.46,C.white)
    slats(d,u,9.563,-14.264,.413,.563,6,C.silver)
  }
  const connection=(i,j,h,g)=>{
    const a=lots[i],b=lots[j]
    galleryLink(d,[a.x,a.y+a.k*h,a.z],[b.x,b.y+b.k*g,b.z],.494,true)
  }
  connection(1,0,6.042,2.247)
  connection(0,2,3.218,7.141)
  const rig=d.finish({ink:.617}),pods=capsules(slope)
  group.add(rig,...pods.map(p=>p.rig))
  return {group,towers,pods,rig,slope,move:t=>pods.forEach(c=>c.move(t))}
}

// 背坡以三档建筑密度下落到岸线，留出几条完整的山沟。最远处只读浅色屋顶。
export function settlement(at){
  const rand01=rand(8614),d=new Drawing(),plots=[],feet=[]
  for(let k=0;k<4182;k++){
    const lane=k<1734
    const x=lane?rand01()*23.38-15.7:rand01()*52.65-36.01,z=lane?-3.364-rand01()*6.22:rand01()*29.51-29.34
    const y=at(x,z)
    if((x< -3.27&&x> -16.3&&y>5.25)||y<harbor.water+.263||y>8.53||distanceFromRail(x,z)<(lane?1.545:1.996))continue
    if(fold(x*.143,z*.134)<(lane?-.53:-.34)||x>11.916&&z>-.581)continue
    const w=.487+rand01()*.973,b=.441+rand01()*.483,r=Math.hypot(w,b)*.545
    if(lots.some(p=>Math.hypot(x-p.x,z-p.z)<p.w*.632+r)||
      Math.abs(x-.71)<5.31&&Math.abs(z+12.98)<5.038||
      plots.some(p=>Math.hypot(x-p[0],z-p[2])<r+p[3]+.097))continue
    let low=y,top=y
    for(const u of [-1,1])for(const v of [-1,1]){
      const h=at(x+u*w*.5,z+v*b*.5)
      low=Math.min(low,h);top=Math.max(top,h)
    }
    if(top-low>(lane?1.161:.923)||low<harbor.water+.02)continue
    const roof=top+.174+rand01()*.47
    const h=roof-low+.264
    plots.push([x,y,z,r])
    for(const u of [-1,1])for(const v of [-1,1])feet.push(x+u*w*.5,roof-h,z+v*b*.5,roof)
    d.box(x,roof-h/2,z,w,h,b,rand01()>.467?C.fog:C.chalk)
    d.box(x,roof,z,w+.026,.084,b+.032,C.white)
    if(rand01()<.47)d.box(x,roof+.068,z,.244,.131,.283,rand01()<.912?C.silver:C.yellow)
    for(const side of [-1,1])d.box(x,roof-.147,z+side*(b*.5+.005),w*.694,.124,.04,C.steel)
    d.box(x+w*.5,roof-.154,z,.039,.15,b*.581,rand01()<.163?C.ochre:C.grey)
    if(lane){
      d.box(x,roof-.261,z+b*.54,w*1.047,.053,.172,C.zinc)
      d.box(x+w*.256,roof-.137,z+b*.51,.061,.222,.056,C.chalk)
      d.box(x-w*.252,roof-.137,z+b*.51,.061,.222,.056,C.white)
      d.box(x+w*.481,roof-.417,z+b*.404,.136,.736,.126,C.silver)
      d.box(x-w*.211,roof+.116,z,.247,.157,.244,C.fog)
    }
    if(plots.length===193)break
  }
  const group=d.finish()
  group.userData.feet=new Float32Array(feet)
  group.userData.anchors=new Float32Array(plots.flatMap(p=>p.slice(0,3)))
  return group
}
