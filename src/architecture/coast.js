import * as T from 'three'
import {C,Drawing,rectangle} from './drawing.js'
import {harbor as h,harborRail as at,curvature as yaw,tunnels} from './landmarks.js'
import {pair,halfGauge} from './rolling.js'
import {tide} from './tide.js'
import {citadel} from './clifftown.js'
import {supportLocations} from './viaduct.js'
export {supportLocations}
import {tunnelLight} from './pigment.js'
const PI=Math.PI
const wire=h.size*1.504

// 主梁在中跨共用直线，两边曲线按弧长加密。相邻横断面共用完全相同的两条边。
export function railSections(cut){
  const [start,end]=cut?h.cut:h.portals
  const samples=[]
  const spans=[[start,Math.min(h.west,end),.214],[Math.max(start,h.west),Math.min(h.east,end),1.144],
    [Math.max(h.east,start),Math.min(h.back,end),.131],[Math.max(start,h.back),end,1.29]]
  for(const [from,to,span] of spans){
    if(from>=to)continue
    const n=Math.ceil((to-from)/span)
    for(let i=0;i<n;i++)samples.push(from+(to-from)*i/n)
  }
  samples.push(end)
  return samples
}

function superstructure(d,cut){
  const samples=railSections(cut),start=samples[0],end=samples.at(-1)
  const girder=(q,y,w,t,tone,edge=tone)=>{
    const section=u=>[at(u,y-t,q-w*.5),at(u,y,q-w*.5),at(u,y,q+w*.5),at(u,y-t,q+w*.5)]
    let prev=section(start)
    d.face(prev,edge,true)
    for(let i=1;i<samples.length;i++){
      const next=section(samples[i])
      // 正向是里侧壁、顶、外侧壁、底。
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        d.face([prev[j],prev[k],next[k],next[j]],j===1||j===3?tone:edge)
      }
      prev=next
    }
    d.face(prev,edge)
  }
  girder(0,-.238,1.408,.295,C.silver,C.chalk)
  girder(0,-.517,1.471,.073,C.grey,C.zinc)
  girder(0,-.165,2.102,.149,C.panel,C.snow)
  girder(0,-.075,1.041,.091,C.graphite)
  // 车底从侧置导电轨取电，天空中不再架接触网。
  girder(-.437,.079,.056,.063,C.zinc,C.ink)
  girder(-.437,.083,.032,.012,C.yellow)
  const pitch=(end-start)/Math.ceil((end-start)/.188)
  for(let u=start+pitch/2;u<end;u+=pitch)d.box(...at(u,-.069),.066,.044,.726,C.zinc,0,yaw(u))
  for(const s of [-1,1]){
    girder(s*halfGauge(h.size),0,.047,.062,C.silver,C.steel)
    girder(s*.523,-.069,.078,.11,C.white)
    girder(s*.967,-.096,.129,.074,C.zinc)
    girder(s*1.039,-.241,.051,.047,C.grey,C.steel)
    girder(s*1.049,-.159,.04,.051,C.white)
    // 内侧检修通道与拉索锚座错开。立柱和中间两根细扶手分开压印。
    const n=Math.ceil((end-start)/.389)
    for(let j=0;j<=n;j++){
      const u=start+j*(end-start)/n,v=start+(j+1)*(end-start)/n
      d.box(...at(u,-.01,s*.839),.023,.344,.024,C.graphite,0,yaw(u))
      if(j<n){
        d.beam(at(u,.15,s*.839),at(v,.15,s*.839),.022,C.ochre)
        d.line(at(u,.044,s*.839),at(v,.044,s*.839),C.grey)
        if(j%2===0){
          d.beam(at(u,-.493,s*.684),at(u,-.317,s*.938),.056,C.silver)
          d.line(at(u,-.299,s*1.056),at(u,-.17,s*1.056),C.steel)
        }
        if(j%3===0)d.line(at(u,-.321,s*.712),at(u,-.505,s*.712),C.grey)
      }
    }
  }
  for(const s of [-1,1]){
    const endOfLine=s<0?start:end
    if(cut){
      d.box(...at(endOfLine,-.392),.083,.587,2.1,C.grey,0,yaw(endOfLine))
      d.box(...at(endOfLine+s*.057,-.232),.056,.094,2.056,C.yellow,0,yaw(endOfLine))
    }
  }
}

// 水线以上的转角磨损带、潮痕和桥墩阴影共享同一个标高。
function foot(d,depth,w,long){
  const low=h.water-h.deck
  const block=(y,a,b)=>rectangle(0,y,0,a,b,Math.min(.222,a*.17))
  const base=-Math.max(h.deck-depth+.116,1.032)
  if(base<low+.11){
    d.solid(block(low-.265,w,long),block(low+.146,w,long),C.steel,C.graphite)
    d.solid(block(low+.122,w,long),block(low+.381,w-.058,long-.068),C.silver,C.grey)
    d.solid(block(low+.328,w-.052,long-.062),block(low+.389,w-.052,long-.062),C.silver,C.fog)
    for(const s of [-1,1]){
      d.box(0,low+.289,s*(long*.5-.032),w*.412,.056,.029,C.yellow)
      if(long>2.2){
        // 水尺嵌在脚座正面，长短刻线交替，过了折角跟着台面收进去。
        for(let k=0;k<6;k++){
          d.box(.426*s,low+.048+.052*k,s*(long*.5-(k<2?0:.034)),k%3===0?.105:.057,.016,.027,C.ink)
        }
      }
    }
  }
  return Math.max(low+.306,base)
}

// 喇叭口桥墩。柱脚埋进海床，圆角柱身逐段展开成托座，最上方是两块独立支承。
function support(d,t,height){
  const [x,y,z]=at(t)
  d.frame(x,y,z,0,yaw(t),0,()=>{
    const depth=height(x,z),low=h.water-h.deck
    const bottom=Math.min(-2.652,foot(d,depth,1.278,1.765))
    const box=(h,w,l,c=.102)=>rectangle(0,h,0,w,l,c)
    const tone=[C.zinc,C.fog,C.chalk,C.fog,C.silver,C.chalk,C.panel,C.fog]
    d.solid(box(Math.min(depth-y-.224,bottom-.116),1.167,1.621),box(bottom+.103,1.137,1.542),C.fog,C.grey)
    const stand=bottom+.524
    d.solid(box(bottom-.031,1.055,1.467),box(stand,.838,1.315),C.fog,tone)
    d.solid(box(stand-.043,.838,1.315),box(-1.628,.701,1.134),C.white,tone)
    for(const side of [-1,1]){
      d.box(0,(stand-1.65)*.5,side*.605,.127,-1.599-stand,.102,C.silver)
      d.beam([side*.404,stand,.18],[side*.347,-1.547,.17],.034,C.silver)
      d.beam([side*.404,stand,-.18],[side*.347,-1.547,-.17],.034,C.silver)
      d.box(0,-1.619,.579*side,.098,.434,.062,C.white)
      d.box(0,stand-.036,.662*side,.167,.068,.042,C.yellow)
    }
    let prior
    for(let j=0;j<=6;j++){
      const k=j/6,s=k**2.67
      const top=box(-1.671+.819*k,.7+.877*s,1.135+.74*s,.086+.046*s)
      if(prior)for(let i=0;i<8;i++)d.face([prior[i],prior[(i+1)%8],top[(i+1)%8],top[i]],tone[i])
      prior=top
    }
    d.solid(box(-.853,1.583,1.873,.131),box(-.696,1.562,1.842,.088),C.chalk,C.zinc)
    for(const s of [-1,1]){
      d.box(0,-.65,s*.498,1.007,.139,.366,C.graphite)
      d.box(0,-.769,s*.923,.41,.078,.043,C.ochre)
      if(depth-y<=low+.104){
        const u=low+.224
        d.box(s*.637,u,0,.034,.143,.34,C.ink)
        d.box(s*.661,u,0,.022,.087,.129,C.yellow)
      }
    }
  })
}

function tunnel(gate,d,q,side){
  const [x,y,z]=at(q),angle=yaw(q)+(side>0?0:PI)
  d.frame(x,y,z,0,angle,0,()=>{
    const length=h.tunnel,mid=length/2
    d.box(length,.596,0,.105,2.902,2.347,0x010205)
    d.box(mid,1.791,0,length+.631,.092,2.313,0x0d1015)
    d.box(mid,-.756,0,length+.341,.262,2.261,0x14181f)
    // 洞内仍保留检修横撑和侧壁信号灯。
    d.box(mid,-.324,0,length,.555,1.134,0x11171e)
    d.beam([0,wire+.0095,0],[length,wire+.0095,0],.019,0x21262b)
    for(let k=1;k<=6;k++)d.box(1.273*k,wire+.172,0,.057,.311,.041,C.steel)
    for(const s of [-1,1]){
      d.box(mid,.617,s*1.064,length+.323,2.807,.149,0x13171b)
      d.box(mid,-.033,s*halfGauge(h.size),length,.066,.046,C.steel)
      d.box(mid,-.263,s*.79,length,.352,.471,C.graphite)
      for(let i=1;i<29;i++)d.box(i*.291,-.069,s*.291,.068,.042,.568,C.zinc)
    }
  })
  gate.frame(x,y,z,0,angle,0,()=>{
    for(const s of [-1,1]){
      gate.box(.627,.356,s*1.193,1.819,3.328,.348,C.zinc)
      for(let k=0;k<6;k++){
        const u=-.137+1.264*k
        gate.box(u,1.557,s*.994,.109,.06,.079,C.graphite)
        gate.box(u,1.552,s*.952,.083,.038,.013,k?0xffdc87:C.lemon)
      }
      gate.box(-.282,.207,s*1.198,.097,3.267,.361,C.fog)
      gate.box(-.329,.428,s*1.202,.064,.887,.157,C.yellow)
      gate.box(-.339,.329,s*1.207,.078,.185,.169,C.graphite)
    }
    gate.box(.591,2.13,0,1.906,.587,2.739,C.zinc)
    gate.box(-.357,2.341,0,.147,.127,2.881,C.snow)
    gate.box(-.367,2.069,0,.146,.257,.81,C.ink)
    gate.box(-.451,2.069,0,.044,.087,.714,C.yellow)
  })
}

// 测量浮标在主跨航槽外侧，黄色护笼和顶标会跟着水缓慢起落。
function soundingMark(){
  const d=new Drawing()
  d.column(0,.015,0,.203,.207,C.ink,18,.84)
  d.column(0,.097,0,.194,.144,C.yellow,18,.814)
  d.column(0,.182,0,.151,.058,C.fog,18)
  d.column(0,.228,0,.104,.076,C.steel,12)
  d.column(0,.381,0,.03,.341,C.silver,10)
  d.column(0,.541,0,.08,.061,C.yellow,12)
  d.column(0,.602,0,.054,.083,C.ink,12)
  d.column(0,.662,0,.041,.045,C.white,10)
  for(let i=0;i<4;i++){
    d.frame(0,0,0,0,i*PI/2,0,()=>{
      d.beam([.094,.247,0],[.053,.548,0],.019,C.yellow)
      d.box(.109,.178,0,.019,.066,.048,C.yellow)
    })
  }
  const obj=d.finish()
  return (x,z,phase)=>{
    const unit=obj.clone()
    unit.position.set(x,h.water,z)
    const update=t=>{
      const a=t*1.728+phase,b=t*.893-phase
      unit.position.y=h.water+.033*Math.sin(a)+.012*Math.cos(b)
      unit.rotation.set(.094*Math.cos(a+.703),0,.142*Math.sin(b))
    }
    return {unit,update}
  }
}

export function journey(time,cut){
  // 分层只留下模型内的一小段往返。完整引桥中，上一班车离开后才有下一班出洞。
  if(cut)return -2.718+10.19*Math.sin(.287*time+.579)
  const [left,right]=h.portals
  const first=left-h.tail,span=right+h.tail-first
  return (time*2.792+3.123-first)%span+first
}
export function coast(height,cut=false){
  const group=new T.Group(),d=new Drawing()
  superstructure(d,cut)
  for(const q of supportLocations(cut))support(d,q,height)
  const train=pair(h.size,at)
  const lining=new Drawing()
  if(!cut)for(const {station,side} of tunnels)tunnel(d,lining,station,side)
  else{
    // 沙盘只切去西岬。东弯仍要回接到山城的门洞。
    const q=h.cut[1]
    d.frame(...at(q),0,yaw(q),0,()=>{
      d.box(-.201,.503,0,.066,2.379,2.087,C.graphite)
      for(const s of [-1,1]){
        d.box(-.174,.48,1.159*s,.327,2.968,.254,C.fog)
        d.box(-.367,.684,1.113*s,.07,.653,.116,C.yellow)
      }
      d.box(-.177,1.889,0,.352,.346,2.713,C.chalk)
    })
  }
  const structure=d.finish({ink:.771})
  const town=citadel(height,cut)
  structure.add(town.group)
  if(!cut){
    const tubes=lining.finish()
    tunnelLight(tubes,tunnels)
    tunnelLight(train.group,tunnels)
    structure.add(tubes)
  }
  const bay=tide(cut)
  const mark=soundingMark(),floats=h.buoys.map(args=>mark(...args))
  for(const item of floats)group.add(item.unit)
  group.add(structure,bay.model,train.group)
  return {
    group,structure,train,floats,town,
    anchors:[at(h.main[0],-.678,.88),[.327,17.4,-15.649],at(h.east,-.881,.677)],
    update(time,p){
      town.move(time)
      bay.move(time)
      for(const item of floats)item.update(time)
      return train.move(journey(time,cut))
    }
  }
}
