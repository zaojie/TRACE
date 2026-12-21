import * as T from 'three'
import {C,Drawing,TAU,rectangle,fence,slats,stencil} from './drawing.js'
import {tunnelLight} from './pigment.js'
import {relay} from './services.js'
import {cupola} from './cupola.js'
import {pair,halfGauge} from './rolling.js'
import {snow as s,fade} from './landmarks.js'

const first=s.portal,end=first+s.span*s.bays
export const trainScale=s.trainScale,leftCut=-7.64
const {sin,cos,PI}=Math

function berm(d,height,cut){
  const left=cut?leftCut:s.west-s.tunnel
  const right=end+.028,len=right-left,middle=(left+right)/2
  const {line,rail}=s
  // 轨道从坡面外缘的悬臂短桥过渡到削平的路床，两端留伸缩缝。
  d.box(middle,rail-.302,line,len,.278,1.238,C.fog)
  d.box(middle,rail-.176,line,len,.082,1.291,C.silver)
  d.box(middle,rail-.133,line,len,.062,.813,C.graphite)
  const count=Math.ceil(len/.163)
  for(let i=0;i<count;i++){
    const x=left+(i+.5)*len/count
    d.box(x,rail-.085,line,.063,.051,.587,C.zinc)
  }
  const gauge=halfGauge(trainScale)
  for(const side of [-1,1]){
    d.box(middle,rail-.034,line+side*gauge,len,.068,.038,C.steel)
    d.box(middle,rail-.012,line+side*gauge,len,.021,.051,C.silver)
    d.box(middle,rail-.113,line+side*.594,len,.146,.095,C.chalk)
    d.box(middle,rail-.243,line+side*.626,len,.046,.025,C.yellow)
  }
  fence(d,[left,rail-.035,line+.607],[right,rail-.035,line+.607],.266,C.steel,.449)
  if(cut){
    d.box(left,rail-.208,line,.055,.452,1.313,C.graphite)
    d.box(left-.037,rail-.161,line,.028,.07,1.346,C.yellow)
    for(const m of [-1,1]){
      const z=line+.401*m
      d.beam([left+.063,rail-.395,z],[left+.762,rail-.717,z],.061,C.steel)
    }
  }
  for(let x=s.firstSupport;x>=Math.max(s.west,left)-.01;x-=s.pierPitch){
    const v=height(x,line),y=rail-.443
    if(v>=y+.012)continue
    const foot=Math.min(y-.073,v-.106)
    d.box(x,(y+foot)*.5,line,.455,y-foot+.01,.93,C.zinc)
    d.box(x,foot+.024,line,.746,.22,1.02,C.steel)
    d.box(x,y-.039,line,.764,.136,1.135,C.white)
  }
}

function snowShed(d){
  const {west:x,line:z,rail:y,tunnel:l}=s
  const a=x-l*.5
  d.box(a,y+1.224,z,l+.851,.153,1.862,C.graphite)
  d.box(a,y-.446,z,l+.829,.188,1.864,C.steel)
  d.box(x-l,y+.488,z,.182,1.692,1.817,C.coal)
  for(const side of [-1,1]){
    d.box(a,y+.416,z+side*.803,l+.659,1.681,.182,C.steel)
    d.box(x-.359,y+.52,z+side*.889,1.98,2.617,.438,C.fog)
    d.box(x+.608,y+.518,z+side*.871,.181,1.902,.383,C.white)
    d.box(x+.721,y+.696,z+side*.818,.084,.451,.169,C.yellow)
    d.beam([x+.597,y+.923,z+.69*side],[x+.566,y+1.228,z+.423*side],.114,C.graphite)
    for(let k=0;k<6;k++){
      d.box(x-.887*k,y+.713,z+side*.704,.076,.221,.034,C.zinc)
      d.line([x-.863*k,y+1.008,z+side*.686],[x-.848-.863*k,y+1.008,z+side*.686],C.silver)
    }
  }
  d.box(x-.233,y+1.514,z,1.859,.499,2.346,C.chalk)
  d.box(x+.704,y+1.47,z,.046,.172,2.277,C.steel)
  d.box(x+.736,y+1.48,z,.048,.091,.964,C.yellow)
}

function gallery(d){
  const {rail,line}=s
  const h=1.029,y=rail+h,m=(first+end)*.5,w=end-first
  const aft=line-.716,near=line+.629
  d.box(m,rail+.279,aft-.198,w+.26,1.696,.516,C.steel)
  d.box(m,rail+.407,aft+.066,w+.024,1.296,.111,C.ink)
  d.box(m,y-.052,line+.058,w,.062,1.186,C.graphite)
  d.box(m,rail-.091,aft+.206,w+.028,.584,.257,C.zinc)
  d.box(m,rail+.167,aft+.329,w,.063,.041,C.yellow)
  // 六间防雪廊沿山体开窗。侧沟、检修平台、钢梁和廊顶共用柱网。
  for(let k=0;k<=s.bays;k++){
    const x=first+k*s.span
    d.box(x,rail+.384,near,.134,1.312,.182,C.fog)
    d.box(x,rail-.055,near,.186,.239,.22,C.zinc)
    d.box(x,rail+.974,near-.065,.23,.113,.324,C.zinc)
    d.box(x,y-.058,line-.014,.121,.116,1.234,C.silver)
    d.box(x,rail+.537,aft+.073,.116,1.095,.19,C.silver)
    if(k===s.bays)break
    const mid=x+s.span/2
    d.box(mid,y+.087,line-.157,s.span-.017,.182,1.853,C.fog)
    d.box(mid,y+.099,near+.092,s.span-.013,.147,.102,C.silver)
    d.box(mid,y-.025,near,s.span-.037,.055,.165,C.steel)
    d.box(mid,y-.039,aft+.432,.443,.038,.063,C.lemon)
    d.line([mid-.276,rail+.302,aft+.131],[mid+.276,rail+.302,aft+.131],C.silver)
    for(const side of [-1,1]){
      d.beam([x+.066,rail+.751,line+side*.534],[x+.226,y-.03,line+side*.534],.033,C.graphite)
    }
  }
  fence(d,[first-.018,y+.184,near-.029],[end,y+.184,near-.029],.177,C.steel,.532)
  d.box(m,y+.177,line-.16,w+.088,.058,1.451,C.snow)
  for(const x of [first-.12,end-.164]){
    d.box(x,rail+.483,near+.114,.124,.53,.062,C.yellow)
    for(let j=0;j<3;j++)d.box(x,rail+.343+j*.136,near+.148,.124,.036,.009,C.ink,0,0,-.296)
  }
}

function lift(d){
  const {deck,rail,line,shaft:x}=s
  const top=deck-.04,low=rail-.456
  const z=2.384+s.reach,face=3.479+s.reach,width=1.002
  // 井的下端与站台齐平，顶端伸入出站厅，窄窗内能看到升降机通过。
  const core=rectangle(x,low,z,width,2.148,.066)
  d.solid(core,core.map(([x,,z])=>[x,top,z]),C.chalk,[C.zinc,C.white,C.chalk,C.fog])
  d.box(x,(low+top)*.5,face-.009,width-.11,top-low,.041,C.zinc)
  d.box(x,top-.112,z,width+.147,.214,2.349,C.white)
  d.box(x,low+.164,face-.53,width+.143,.369,1.21,C.silver)
  d.box(x,(top+rail)/2,face+.01,.309,top-rail-.646,.055,C.ink)
  for(const m of [-1,1]){
    d.box(x+.199*m,(low+top)*.5,face+.049,.097,top-low-.314,.162,C.fog)
    d.box(x+.136*m,(top+rail)*.5,face+.091,.015,top-rail-.608,.042,C.steel)
    for(let i=0;i<6;i++)d.box(x+m*.336,rail+.298+i*.639,face+.019,.119,.023,.028,C.silver)
  }
  for(let i=0;i<5;i++)d.box(x,rail+.549+i*.813,face+.151,.377,.038,.049,C.graphite)
  d.box(x-.448,rail+.551,face+.078,.135,.592,.136,C.yellow)
  // 井口凸出岩壁，顶端有能从平台走到的电梯间。
  const lobbyZ=2.672+s.reach
  d.frame(x,deck,lobbyZ,0,0,0,()=>{
    d.box(0,.474,0,.836,.947,1.063,C.fog)
    for(const side of [-1,1]){
      d.box(.417*side,.589,0,.029,.412,.732,C.window)
      d.box(.435*side,.589,0,.025,.444,.027,C.zinc)
      d.box(.439*side,.786,0,.051,.034,.79,C.silver)
    }
    d.box(0,.68,.537,.597,.28,.046,C.graphite)
    d.box(0,.68,.574,.527,.289,.044,C.yellow)
    stencil(d,'01',0,.679,.602,.227,C.coal)
    d.box(0,.427,-.542,.611,.886,.034,C.ink)
    for(const i of [-1,1])d.box(i*.141,.427,-.569,.257,.834,.043,C.zinc)
    d.box(0,.971,-.047,.946,.087,1.252,C.zinc)
    d.box(0,1.014,-.047,.889,.018,1.156,C.snow)
    d.box(.024,1.053,.051,.438,.072,.581,C.grey)
    for(let k=0;k<5;k++)d.box(.024,1.092,.074*k-.096,.366,.036,.046,C.silver)
  })
  for(const side of [-1,1]){
    d.frame(x+width*.5*side,rail+.53,z,0,side*PI/2,0,()=>{
      for(let i=0;i<5;i++){
        d.box(0,i*.682,0,1.985,.018,.026,C.grey)
        d.box(-.462,i*.682+.341,0,.354,.437,.032,C.steel)
        d.box(-.462,i*.682+.341,.017,.316,.363,.021,C.window)
      }
      d.box(.142,1.634,.043,.041,3.959,.051,C.steel)
    })
  }
  const car=new Drawing()
  car.box(0,0,0,.245,.558,.063,C.yellow)
  car.box(0,.076,.036,.198,.228,.015,C.window)
  car.box(0,-.125,.035,.24,.036,.015,C.ink)
  const g=car.finish({cast:false})
  g.position.set(x,rail+.656,face+.077)
  return g
}

// 主体坐在整平岩脊上。板缘的短悬挑由锚入岩面的钢三角承担。
function terrace(d,height){
  const y=s.deck
  const slab=(level,h,w,depth,tone,side)=>{
    const at=v=>rectangle(-.018,v,-.412,w,depth,.428)
    d.solid(at(level-h),at(level),tone,side)
  }
  slab(y-.118,.266,7.14,3.074,C.silver,C.zinc)
  slab(y-.049,.072,7.854,3.391,C.silver,C.steel)
  slab(y,.059,7.884,3.438,C.chalk,C.white)
  const corners=rectangle(-.018,y,-.414,7.698,3.248,.414)
  for(let i=0;i<8;i++){
    const a=corners[i],b=corners[(i+1)%8]
    if(i===3){
      fence(d,a,[1.177,y,b[2]],.358,C.steel)
      fence(d,[2.401,y,b[2]],b,.358,C.steel)
    }else fence(d,a,b,.358,C.steel)
  }
  d.box(s.shaft,y-.117,1.351+s.reach*.5,1.165,.241,.562+s.reach,C.zinc)
  for(const side of [-1,1]){
    const x=s.shaft+side*.575
    fence(d,[x,y,1.144],[x,y,3.371+s.reach],.358,C.steel,.362)
  }
  fence(d,[s.shaft-.575,y,3.371+s.reach],[s.shaft+.575,y,3.371+s.reach],.358,C.steel,.371)
  d.box(s.shaft,y-.015,2.396+s.reach*.5,1.16,.043,2.229+s.reach,C.panel)
  for(const side of [-1,1])for(const z of [-1.546,-.627,.372,.868]){
    const x=side*3.087,ground=height(x,z)
    const start=Math.min(ground-.281,y-.723)
    d.box(x,(start+y-.182)/2,z,.27,y-.152-start,.284,C.grey)
    d.beam([x,start+.106,z],[side*3.716,y-.087,z],.083,C.steel)
  }
  for(let k=-5;k<=6;k++){
    const x=k*.56
    if(x>1.12&&x<2.4)continue
    d.box(x,y-.287,1.086,.164,.496,.356,C.silver)
    d.beam([x,y-.61,.956],[x,y-.14,1.24],.091,C.graphite)
  }
  for(let k=0;k<4;k++){
    d.line([-3.271,y+.006,k*.582-1.317],[3.26,y+.006,k*.582-1.317],C.silver)
  }
  d.box(-1.093,y-.154,1.329,.942,.093,.051,C.yellow)
  for(let k=0;k<5;k++)d.box(-1.438+k*.134,y-.154,1.362,.042,.092,.023,C.coal,0,0,-.277)
}

function buildings(d){
  // 由圆厅进连廊再到站房。黄门的正面留出通往井口的走廊。
  const y=s.deck,z=.253
  d.box(.653,y+.573,-.591,1.167,1.146,1.202,C.white)
  d.box(.653,y+1.191,-.591,1.229,.121,1.309,C.zinc)
  slats(d,.683,y+.727,.043,.548,.258,7)
  d.box(2.125,y+.133,-.752,2.676,.266,1.985,C.steel)
  d.box(2.125,y+.841,-.752,2.592,1.472,1.919,C.panel)
  d.box(2.125,y+1.573,-.752,2.685,.083,2.032,C.silver)
  d.box(2.125,y+1.638,-.752,2.723,.066,2.074,C.snow)
  d.box(2.125,y+1.682,-.752,2.463,.029,1.822,C.zinc)
  for(let k=0;k<38;k++){
    const x=.896+k*.066
    d.box(x,y+.821,z-.032,.023,1.388,.042,k%5?C.fog:C.zinc)
  }
  for(let k=0;k<26;k++){
    const at=-1.666+k*.072
    for(const side of [-1,1])d.box(2.125+side*1.304,y+.816,at,.048,1.378,.02,C.fog)
  }
  for(const [x,w]of [[1.386,.539],[2.104,.652],[2.907,.619]]){
    d.box(x,y+1.101,z,w+.057,.454,.061,C.steel)
    d.box(x,y+1.101,z+.046,w,.355,.035,C.window)
    d.box(x,y+1.315,z+.084,w+.094,.048,.147,C.fog)
    d.box(x,y+1.101,z+.074,.031,.391,.044,C.zinc)
  }
  d.box(2.876,y+.435,z+.038,.489,.869,.047,C.graphite)
  d.box(2.876,y+.411,z+.079,.397,.821,.056,C.yellow)
  d.box(2.876,y+.656,z+.121,.274,.132,.015,C.window)
  d.box(3.011,y+.347,z+.14,.031,.129,.064,C.graphite)
  d.box(2.876,y+.027,z+.266,.554,.076,.391,C.zinc)
  slats(d,1.432,y+.312,z+.041,.836,.408,12,C.zinc)
  slats(d,2.225,y+.333,z+.041,.349,.425,5,C.zinc)
  d.frame(3.435,y,-.765,0,PI/2,0,()=>{
    d.box(0,1.017,0,1.136,.547,.088,C.zinc)
    for(let i=-1;i<=1;i++)d.box(i*.327,1.024,.071,.247,.417,.051,C.window)
    d.box(.586,.311,.083,.279,.517,.199,C.grey)
    slats(d,-.211,.414,.032,.561,.277,8,C.silver)
  })
  for(const side of [-1,1]){
    const x=1.043+.11*side
    d.column(x,y+1.034,.384,.021,2.033,C.steel,8)
    for(const h of [.194,1.387])d.box(x,y+h,.31,.042,.059,.156,C.steel)
  }
  for(let i=0;i<14;i++)d.box(1.043,y+.135+.143*i,.391,.235,.02,.022,C.grey)
  const roof=rectangle(2.125,y+1.684,-.75,2.516,1.851)
  for(let n=0;n<4;n++)fence(d,roof[n],roof[(n+1)%4],.256,C.steel,.368)
  d.box(2.534,y+1.836,-1.189,.509,.291,.465,C.silver)
  slats(d,2.534,y+1.84,-.956,.419,.186,7,C.graphite)
  for(const x of [1.242,1.343])d.box(x,y+1.796,-1.26,.093,.203,.418,C.white)
  return cupola(d,s.dome,y,s.depth)
}

function anemometer(d,x,y,z,h,r){
  const head=new Drawing()
  d.column(x,y+.092,z,.123,.184,C.graphite,12)
  d.column(x,y+.226,z,.086,.146,C.yellow,12)
  d.column(x,y+h*.484,z,.039,h*.967,C.steel,12,.69)
  d.column(x,y+h-.132,z,.077,.183,C.zinc,12)
  head.column(0,0,0,.049,.126,C.steel,10)
  for(let k=0;k<3;k++){
    head.frame(0,0,0,0,k*TAU/3,0,()=>{
      head.box(r*.523,0,0,r,.021,.021,C.graphite)
      head.column(r,0,0,r*.273,r*.3,C.graphite,12,.562,PI/2)
      head.column(r,0,-r*.151,r*.216,.016,C.steel,12,1,PI/2)
    })
  }
  const g=head.finish({cast:false})
  g.position.set(x,y+h,z)
  return g
}

function weather(d){
  const deck=s.deck
  // 四周风障留空，迎风侧的风杯立在屋檐和栏杆上方。
  const high=anemometer(d,1.705,deck+1.685,-.809,1.393,.347)
  const west=anemometer(d,-3.039,deck,.238,1.744,.259)
  for(const [x,y,z,h]of [[3.036,deck+1.68,-.682,1.486],[-3.221,deck,-.722,1.972],[3.274,deck+1.68,-1.514,1.056]]){
    d.column(x,y+.206,z,.082,.421,C.silver,10)
    d.column(x,y+h*.49,z,.026,h*.984,C.steel,8)
    d.column(x,y+h,z,.043,.123,C.yellow,8)
    d.column(x,y+h+.163,z,.017,.273,C.ink,8)
    for(const side of [-1,1]){
      d.beam([x,y+h*.422,z],[x-.131*side,y,z+.138],.021,C.zinc)
    }
  }
  for(const z of [-1.261,-.291]){
    d.box(-2.65,deck+.298,z,.523,.627,.407,C.fog)
    slats(d,-2.65,deck+.35,z+.219,.407,.278,6,C.steel)
    d.box(-2.65,deck+.601,z,.574,.082,.469,C.zinc)
  }
  return {west,high}
}

// 两端停车等候。车站的轨距与海湾列车按同一比例缩放。
export function snowTrip(time,cut){
  const t=(time+(cut?3.603:5.828))%24
  const weight=fade(t,8.63)-fade(t-12.06,8.63)
  const depart=cut?-5.354:s.west-3.24
  const berth=-1.181
  const lift=fade(t-8.882,3.036)-fade(t-17.94,3.304)
  return {center:depart+(berth-depart)*weight,lift}
}

export function observatory(height,cut=false){
  const group=new T.Group(),d=new Drawing()
  terrace(d,height);berm(d,height,cut);gallery(d)
  const elevator=lift(d),roof=buildings(d)
  const {high,west}=weather(d)
  const coach=pair(trainScale,x=>[x,s.rail,s.line])
  const tower=relay(d,height)
  if(!cut){
    snowShed(d)
    tunnelLight(coach.group,[{x:s.west,z:s.line,dx:-1,dz:0}])
  }
  const structure=d.finish({ink:.61})
  structure.add(tower)
  group.add(structure,elevator,roof.ring,high,west,coach.group)
  return {
    group,structure,tower,elevator,roof,high,west,coach,
    anchors:[[s.portal+s.span*.5,s.rail+1.178,3.423+s.reach],[s.dome,s.deck+3.217,s.depth],[s.shaft,s.deck-1.472,3.497+s.reach]],
    update(time,progress){
      high.rotation.y=time*1.873+.328*sin(.639*time)
      west.rotation.y=time*1.092-.253*sin(.91*time)
      roof.move(time,progress)
      const trip=snowTrip(time,cut)
      elevator.position.y=s.rail+.792+trip.lift*(s.deck-s.rail-1.589)
      return coach.move(trip.center)
    }
  }
}
