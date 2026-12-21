import {C,Drawing,rectangle,stencil,slats,fence,TAU} from './drawing.js'

export const pivotHeight=3.704
const walk=1.337
export const bearingRise=.219
const around=(r,h,a)=>[r*Math.sin(a),h,r*Math.cos(a)]

// 右侧检修梯只接固定平台。绕竖直轴运动的最低点在平台上方，扶手放在回转半径外。
function ladder(d){
  const n=10,step=.135,rise=(walk-.163)/n,x=1.213,z=.813
  for(let k=0;k<n;k++){
    const mid=x+(k+.5)*step,y=walk-rise*k
    d.box(mid,y-.028,z,step+.024,.054,.532,C.silver)
    d.box(mid+.058,y-.012,z,.029,.026,.542,C.yellow)
    d.line([mid-.027,y+.002,z-.238],[mid-.027,y+.002,z+.238],C.grey)
  }
  for(const s of [-1,1]){
    const side=z+s*.285
    const pt=(t,h)=>[x+t*step,walk-t*rise+h,side]
    d.beam(pt(-.086,-.056),pt(n+.47,-.056),.091,C.zinc,.078)
    for(const k of [0,3,6,9,10])d.beam(pt(k,-.072),pt(k,.501),.028,C.yellow)
    d.beam(pt(0,.505),pt(n,.505),.031,C.yellow)
    d.beam(pt(0,.281),pt(n,.281),.022,C.ochre)
    d.beam(pt(-.379,.498),pt(0,.505),.031,C.yellow)
    d.column(x+n*step,.166,side,.052,.152,C.grey,10)
  }
  d.box(2.103,.026,z,1.413,.239,.984,C.fog)
  d.box(2.547,.128,z,.544,.081,.801,C.zinc)
}

export function pedestal(primary=false,fine=true){
  const d=new Drawing()
  d.column(0,-.031,0,1.842,.421,C.silver,fine?56:24)
  d.column(0,.148,0,1.857,.177,C.chalk,fine?56:24)
  d.column(0,.266,0,1.368,.107,C.graphite,32)
  d.column(0,.669,0,1.19,.734,C.chalk,32,.917)
  d.column(0,1.043,0,1.192,.084,C.grey,32)
  d.column(0,1.147,0,1.237,.166,C.silver,36)
  const deck=rectangle(0,walk-.119,0,2.814,2.831,.213)
  d.solid(deck,deck.map(([x,,z])=>[x,walk,z]),C.white,C.silver)
  d.column(0,walk+.018,0,.984,.128,C.ink,36)
  d.column(0,walk+.121,0,1.048,.104,C.grey,36)
  d.column(0,walk+.166,0,1.019,.087,C.chalk,36)
  d.column(0,walk+.291,0,.937,bearingRise,C.zinc,36)
  d.column(0,walk+.344,0,.952,.053,C.graphite,36)
  d.box(0,.679,1.16,.952,.66,.122,C.fog)
  d.box(0,.392,1.239,.951,.062,.041,C.yellow)
  if(primary)stencil(d,'03',0,.742,1.227,.392,C.graphite)
  else d.box(0,.756,1.234,.487,.127,.067,C.zinc)
  // 配电箱和百叶布置在固定侧，旋转不会牵动梯子以下的管线。
  d.box(-1.178,.543,.566,.512,.642,.652,C.silver)
  d.box(-1.177,.863,.562,.57,.054,.693,C.chalk)
  d.box(-1.146,.548,.898,.353,.455,.05,C.fog)
  if(fine){
    slats(d,-1.136,.634,.933,.317,.174,7,C.zinc)
    d.box(-1.004,.431,.931,.034,.086,.039,C.ink)
    d.box(-1.257,.46,.929,.086,.056,.041,C.yellow)
    for(let i=0;i<3;i++){
      const x=-.891+i*.091
      d.column(x,.699,.974,.031,.923,C.steel,8)
      d.box(x,.718,.876,.044,.122,.197,C.silver)
    }
    for(let i=0;i<32;i++){
      const a=i*TAU/32
      d.column(...around(1.58,.255,a),.043,.046,C.steel,6)
      d.box(...around(1.844,.063,a),.032,.191,.024,i%8===0?C.yellow:C.grey,0,a)
      d.box(...around(1.042,walk+.102,a),.048,.092,.026,i%4?C.silver:C.ochre,0,a)
    }
    for(const s of [-1,1]){
      fence(d,[-1.153,walk,s*1.39],[1.149,walk,s*1.39],.358,C.grey,.388)
      d.beam([s*1.223,.368,0],[s*1.35,walk-.118,0],.095,C.zinc)
    }
    fence(d,[-1.38,walk,-1.171],[-1.38,walk,1.17],.358,C.grey,.393)
    if(primary){
      fence(d,[1.38,walk,-1.171],[1.38,walk,-.773],.358,C.grey,.387)
      fence(d,[1.38,walk,-.236],[1.38,walk,.427],.358,C.grey,.387)
    }else fence(d,[1.38,walk,-1.171],[1.38,walk,.427],.358,C.grey,.387)
    ladder(d)
  }else{
    d.beam([1.207,walk,.81],[2.614,.06,.81],.166,C.ochre,.504)
    d.box(2.459,.033,.81,.528,.124,.781,C.silver)
  }
  return d.finish({ink:.63})
}

const driveDistance=1.607
const driveRadius=.15
const hubX=driveDistance*Math.sin(.395)
const hubY=pivotHeight-driveDistance*Math.cos(.395)
export const rollerTurn=tilt=>-1.4545*tilt/driveRadius
export function rollers(){
  const d=new Drawing()
  for(const sign of [-1,1]){
    d.column(0,0,sign*.651,driveRadius,.099,C.ink,28,1,Math.PI/2)
    d.column(0,0,sign*.701,.121,.022,C.silver,24,1,Math.PI/2)
    d.box(.081,0,sign*.714,.075,.042,.009,C.yellow)
    d.column(0,0,sign*.717,.045,.022,C.graphite,10,1,Math.PI/2)
  }
  const pair=d.finish()
  pair.position.set(hubX,hubY,0)
  return pair
}

export function yoke(fine=true){
  const d=new Drawing(),p=pivotHeight
  d.column(0,1.597,0,.922,.152,C.steel,36)
  d.column(0,1.677,0,1.178,.109,C.fog,36)
  d.box(.089,1.818,0,2.323,.212,2.19,C.fog)
  d.box(0,1.737,0,2.241,.051,2.232,C.grey)
  d.box(.681,2.099,0,.684,.42,1.069,C.zinc)
  d.box(.681,2.329,0,.689,.073,1.113,C.white)
  for(const s of [-1,1]){
    const z=s*1.028
    d.box(.147,1.908,z,2.526,.241,.276,C.chalk)
    d.beam([-1.018,1.899,z],[-.095,p-.086,z],.333,C.fog,.274)
    d.beam([1.318,1.886,z],[.127,p-.083,z],.351,C.chalk,.282)
    d.beam([1.214,1.839,z],[.012,p-.196,z],.342,C.silver,.188)
    d.box(.356,2.519,z,.139,1.24,.143,C.grey)
    d.box(.071,p-.38,z,.728,.269,.33,C.white)
    d.column(0,p,z,.466,.379,C.silver,36,1,Math.PI/2)
    d.column(0,p,1.246*s,.414,.127,C.chalk,36,1,Math.PI/2)
    d.column(0,p,1.319*s,.344,.068,C.fog,36,1,Math.PI/2)
    d.column(0,p,1.361*s,.13,.038,C.silver,24,1,Math.PI/2)
    if(!fine)continue
    d.column(hubX,hubY,s*.557,.067,.192,C.steel,16,1,Math.PI/2)
    for(let k=0;k<12;k++){
      const a=k*TAU/12
      d.column(Math.cos(a)*.294,p+.294*Math.sin(a),s*1.362,.024,.035,C.grey,6,1,Math.PI/2)
    }
    for(let k=0;k<6;k++){
      const a=(k+.5)/6
      d.box(1.333-1.218*a,1.896+1.736*a,s*1.172,.083,.042,.03,k===1?C.yellow:C.zinc,0,0,.525)
    }
    // 编码器线束先贴着立臂回到驱动箱。
    const path=[[.198,p-.074,1.234*s],[.482,p-.307,1.246*s],[.672,p-.85,1.238*s],[1.076,2.22,1.221*s],[1.163,1.887,1.157*s]]
    d.path(path,C.steel,.033)
    d.path(path.map(([x,y,z])=>[x+.073,y,z]),C.grey,.024)
    d.box(1.063,1.881,1.191*s,.478,.149,.052,C.yellow)
    d.box(1.175,1.881,1.223*s,.105,.083,.029,C.ink)
  }
  return d.finish()
}
