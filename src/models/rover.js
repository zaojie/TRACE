import * as T from 'three'
import {m,TAU,PI,HALF,sin,cos,shift,makePart,mesh,sphere,box,drum,ring,ribs,label,bars,logo,cord,screw,image,texture,assemble} from '../solids.js'
import {wheels,steering,frontYaw,rollRatio,demoTurn} from '../ephemeris.js'
import {relocate,skin,strut,spindle,pivot,studs} from './joints.js'

const axleY=-.91
const halfTrack=wheels.width*.5,halfBase=wheels.base*.5
const plate=new T.MeshStandardMaterial({color:0x202c4b,metalness:.58,roughness:.214,envMapIntensity:.73})
plate.name='cells'
const gold=new T.MeshStandardMaterial({color:0xf6a835,metalness:.82,roughness:.273,side:T.DoubleSide})
gold.name='brass'
const silver=new T.MeshStandardMaterial({color:0x85919b,metalness:.83,roughness:.48,side:T.DoubleSide})
silver.name='sinter'
const coating=new T.MeshStandardMaterial({color:0x245070,metalness:.59,roughness:.113,envMapIntensity:1.34})
coating.name='coating'
// 每侧三根杆件交汇在转向节上。前轮转轴与手记的车辙使用同一个瞬心。
function suspension(g,s,forward){
  const x=s*halfTrack,z=forward*halfBase,c=s*1.062
  const mount=[c,axleY+.034,z]
  for(const sign of [-1,1]){
    const base=[s*.772,-.522,z+.206*sign]
    strut(g,m.titanium,base,mount,.059)
    strut(g,m.alum,[s*.729,-.291,z+.203*sign],[c,axleY+.267,z],.041)
    box(g,m.yellow,base[0],base[1],base[2],.117,.159,.104,.019)
  }
  spindle(g,c,axleY+.147,z,.089,.391,m.charcoal)
  strut(g,m.steel,mount,[x,axleY,z],.109,24)
  const spring=[]
  for(let j=0;j<=54;j++){
    const v=j/54,a=TAU*4*v
    spring.push([c+.035*cos(a),axleY+.223+.361*v,z+.035*sin(a)])
  }
  cord(g,m.brass,spring,.0125)
  box(g,m.steel,c,axleY+.552,z,.169,.083,.187,.011)
  box(g,m.enamel,c,axleY+.64,z,.081,.186,.115,.015)
  box(g,m.yellow,s*.932,axleY+.658,z,.309,.085,.131,.019)
}
function hub(g,s,z){
  const x=s*halfTrack,r=wheels.radius,w=wheels.track
  // 轮组局部朝向 +Z，完成后连同内部丝杆的运动向量一起转到车轴。
  ring(g,m.titanium,0,0,0,.184,.103,.255,.006,HALF,48)
  drum(g,m.enamel,0,0,-.112,.141,.258,HALF,38,.116)
  drum(g,m.alum,0,0,.011,.114,.197,HALF,40)
  shift(g,0,0,.401)
  ring(g,m.brass,0,0,.16,.176,.125,.052,.003,HALF,36)
  ring(g,m.charcoal,0,0,.198,.144,.077,.046,.004,HALF,48)
  for(let j=0;j<10;j++){
    const a=j*TAU/10
    drum(g,m.steel,.107*cos(a),.107*sin(a),.228,.012,.032,HALF,6)
  }
  shift(g,0,0,.755)
  drum(g,m.polar,0,0,.237,.088,.122,HALF,32,.105)
  drum(g,m.yellow,0,0,.298,.072,.024,HALF,20)
  drum(g,m.dark,0,0,.313,.034,.019,HALF,6)
  shift(g,0,0,-.61)
  const at=(a,v,offset=0)=>{
    const rho=r-.033*Math.pow(2*v/w,4)+offset
    return [rho*cos(a),rho*sin(a),v]
  }
  // 两组交错的金属斜丝和胎面上的人字形抓地片均为独立几何体。
  skin(g,silver,58,7,(u,v)=>at(u*TAU,(v-.5)*w,-.018))
  for(let dir of [-1,1]){
    for(let i=0;i<42;i++){
      const a=TAU*i/42
      let origin=at(a,-w/2,-.009)
      for(let k=1;k<=6;k++){
        const next=at(a+dir*k*.062,(-.5+k/6)*w,-.009)
        strut(g,m.charcoal,origin,next,.0065,4)
        origin=next
      }
    }
    const e=.5*w*dir
    ring(g,m.steel,0,0,e*.98,r-.031,r-.057,.026,.004,HALF,42)
    ring(g,m.dark,0,0,e,r-.063,r-.087,.027,.005,HALF,42)
    for(let i=0;i<15;i++){
      const a=i*TAU/15
      const active=dir===1&&i%5===0
      strut(g,active?m.yellow:m.charcoal,
        [.163*cos(a+.232),.163*sin(a+.232),.109*dir],
        [(.431)*cos(a),.431*sin(a),e],.019,5)
      strut(g,m.steel,[.152*cos(a-.112),.152*sin(a-.112),.107*dir],
        [.437*cos(a),.437*sin(a),e],.009,5)
    }
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    for(const s of [-1,1]){
      const t=i%6===0?m.yellow:m.alum
      strut(g,t,at(a,-.005*s,.002),at(a+.106,.16*s,.006),.019,5)
      strut(g,t,at(a+.106,.16*s,.006),at(a+.144,.21*s,.008),.018,5)
    }
  }
  for(let side of [-1,1])ring(g,m.alum,0,0,side*.123,.211,.181,.023,.004,HALF,32)
  shift(g,0,0,-1.027)
  ring(g,m.titanium,0,0,-.185,.202,.155,.04,.007,HALF,36)
  ring(g,m.yellow,0,0,-.216,.169,.135,.026,.005,HALF,36)
  shift(g)
  relocate(g,0,x,axleY,z,0,s*HALF)
  return pivot(g,x,axleY,z)
}

// 被子有硬边缝接，细小三角面交错反光，包覆在设备舱侧面。
function jacket(g,x,y,z,w,h,angle){
  const start=g.children.length
  const skinMesh=skin(g,gold,24,11,(u,v,i,j)=>{
    const f=Math.sin(64*i+41.97*j+Math.sin(i*4.23)*5.713)
    const grain=Math.sin(23*j+u*7.1+v*.52)*.009+f*.012
    const rise=Math.min(u,v,1-u,1-v,.1)*10
    return [w*(u-.5),h*(v-.5),.004+(grain+.019)*rise]
  })
  skinMesh.geometry=skinMesh.geometry.toNonIndexed()
  skinMesh.geometry.computeVertexNormals()
  for(const s of [-1,1]){
    box(g,m.rubber,w*s*.498,0,.016,.027,h+.026,.043,.008)
    box(g,m.charcoal,0,s*h*.49,.016,w,.03,.043,.007)
  }
  for(let i=-1;i<2;i++)box(g,m.steel,i*w*.29,-h*.482,.042,.054,.043,.013)
  relocate(g,start,x,y,z,0,angle)
}

function carriage(g){
  box(g,m.dark,0,-.522,0,1.611,.158,2.792,.062)
  box(g,m.ivory,0,-.246,0,1.768,.484,2.914,.083)
  box(g,m.titanium,0,-.057,0,1.804,.079,2.949,.016)
  box(g,m.ceramic,0,.013,0,1.827,.103,2.952,.037)
  // 前脸带检修号、行车双目与两个独立的保护窗。
  box(g,m.polar,0,-.194,1.461,1.696,.393,.069,.031)
  box(g,m.rubber,0,-.163,1.499,1.421,.241,.064,.031)
  box(g,m.yellow,0,-.531,1.42,1.655,.093,.163,.022)
  for(const s of [-1,1]){
    for(const f of [1,-1])suspension(g,s,f)
    const x=.547*s
    drum(g,m.titanium,x,-.151,1.545,.107,.074,HALF,24)
    drum(g,m.glass,x,-.151,1.586,.076,.021,HALF,32)
    ring(g,m.alum,x,-.151,1.605,.081,.064,.015,.004,HALF,28)
    drum(g,m.light,x-.064*s,-.336,1.496,.024,.026,HALF,12)
    box(g,m.dark,s*.891,-.265,.017,.064,.397,1.452)
    jacket(g,s*.926,-.261,-.019,1.354,.33,s*HALF)
    box(g,m.black,s*.878,-.322,-.986,.034,.295,.443)
    jacket(g,s*.894,-.281,.989,.481,.312,s*HALF)
    for(let i=0;i<11;i++)box(g,m.polar,s*.904,-.33,-.794-i*.038,.029,.235,.018)
    box(g,m.steel,s*.87,-.55,0,.103,.059,2.887,.01)
    for(let i=0;i<5;i++)box(g,m.rubber,s*.87,-.54,-1.232+i*.62,.118,.102,.069,.013)
    // 与伸缩桅杆分开的斜拉撑。
    strut(g,m.steel,[.169*s,.301,.782],[.631*s,.089,1.211],.025)
    box(g,m.enamel,s*.753,.089,1.173,.177,.086,.359,.02)
    for(let i=0;i<3;i++)box(g,m.alum,s*.749,.151,1.044+.085*i,.143,.037,.039)
    for(const f of [-1,1])screw(g,s*.793,-.2+f*.125,1.511,.031)
    cord(g,m.rubber,[[s*.63,-.48,1.413],[s*.77,-.615,1.355],[s*.936,-.61,1.219],[s*1.075,-.83,1.092]],.019)
  }
  label(g,'R O V E R   /   Y H   0 4','#fdfdf9',0,-.16,1.538,.704,.112)
  for(let j=-2;j<=2;j++)box(g,m.black,j*.094,-.532,1.505,.036,.086,.006,0,-.36)
  box(g,m.polar,0,-.19,-1.465,1.667,.327,.07,.027)
  bars(g,-.392,-.191,-1.504,.62,.145,'#232429',PI)
  logo(g,.426,-.201,-1.507,.356,'#111',PI)
  box(g,m.enamel,0,.103,-.174,1.453,.084,1.29,.031)
  for(let j=0;j<11;j++)box(g,m.steel,0,.132,.201-j*.081,1.031,.082,.023)
  // 测距杆从座内伸出，小横杆与阵列基座使用同一专色。
  const u=-.707,z=-1.274
  drum(g,m.black,u,.137,z,.132,.168,0)
  spindle(g,u,.628,z,.026,.926,m.alum)
  drum(g,m.yellow,u,1.088,z,.034,.121,0)
  drum(g,m.red,u,1.162,z,.035,.049,0)
  for(let i=0;i<4;i++){
    const v=i*.028
    box(g,m.titanium,u,.719+v,z,.195-.032*i,.012,.024)
  }
}
function mast(g){
  const z=.791
  drum(g,m.charcoal,0,.13,z,.292,.144,0,32)
  studs(g,0,.213,z,.247,11,.024)
  spindle(g,0,.307,z,.184,.217,m.ivory)
  ring(g,m.yellow,0,.396,z,.194,.168,.061,.007,0,32)
  shift(g,0,.18,0)
  spindle(g,0,.876,z,.088,.97,m.alum)
  for(let i=0;i<4;i++)ring(g,m.titanium,0,.472+i*.063,z,.113,.076,.037,.004,0,28)
  for(const s of [-1,1])strut(g,m.titanium,[s*.086,.458,z],[s*.193,1.362,z-.045],.026)
  cord(g,m.rubber,[[0,.452,z-.054],[.174,.62,z-.118],[.172,.991,z-.107],[0,1.302,z-.118]],.023)
  shift(g,0,.516,0)
  spindle(g,0,1.374,z,.23,.181,m.charcoal)
  spindle(g,0,1.489,z,.148,.153,m.yellow)
  box(g,m.steel,0,1.561,z,.457,.097,.428,.035)
  shift(g,0,.828,0)
  box(g,m.polar,0,1.783,z,1.045,.385,.441,.054)
  box(g,m.black,0,1.775,z+.208,.968,.307,.087,.027)
  box(g,m.ivory,0,1.985,z,1.118,.067,.563,.025)
  box(g,m.yellow,.343,1.991,z+.271,.282,.047,.034,.008)
  label(g,'04','#d6dddf',0,1.77,z+.258,.15,.125)
  for(const s of [-1,1]){
    for(let k=0;k<4;k++)box(g,m.dark,s*.514,1.735+.046*k,z-.018,.035,.021,.229)
    shift(g,0,.828,.113)
    const x=.302*s
    ring(g,m.titanium,x,1.782,z+.27,.136,.095,.149,.009,HALF,32)
    drum(g,m.glass,x,1.782,z+.328,.101,.046,HALF,32)
    shift(g,0,.828,.42)
    ring(g,m.alum,x,1.782,z+.35,.132,.106,.027,.005,HALF,32)
    drum(g,m.glass,x,1.782,z+.37,.102,.024,HALF,32)
    sphere(g,coating,x,1.782,z+.379,.083,.083,.026)
    shift(g,0,.828,.707)
    ring(g,s===1?m.yellow:m.steel,x,1.782,z+.39,.129,.087,.047,.004,HALF,40)
    shift(g,0,.828,0)
  }
  shift(g)
}
function solar(g){
  const z=-.412
  for(const s of [-1,1]){
    const start=g.children.length
    box(g,m.enamel,0,0,0,1.735,.065,1.585,.025)
    shift(g,0,.16,0)
    box(g,m.alum,0,.033,0,1.699,.039,1.542,.008)
    shift(g,0,.348,0)
    for(let j=0;j<6;j++)for(let i=0;i<7;i++){
      const x=.232*(i-3),y=(j-2.5)*.246
      box(g,plate,x,.068,y,.225,.025,.236,.009)
      for(let n=-1;n<=1;n++)box(g,m.titanium,x+n*.057,.082,y,.002,.002,.226)
    }
    shift(g,0,.688,0)
    for(let k of [-1,1]){
      box(g,m.steel,k*.841,.063,0,.034,.079,1.564)
      box(g,m.polar,0,.052,.774*k,1.725,.088,.033)
      box(g,m.yellow,s*.695,.056,k*.781,.247,.103,.045,.013)
    }
    shift(g)
    const x=s*1.115
    relocate(g,start,x,.438,z,0,0,.166*s)
    for(const side of [-1,1]){
      const u=z+side*.601
      strut(g,m.alum,[s*.162,.204,u],[s*.331,.296,u],.062,12)
      strut(g,m.steel,[s*.227,.287,u],[s*.227,.287,u+.091],.083,12)
      strut(g,m.titanium,[s*.948,.366,u],[s*.51,.088,u],.022)
    }
  }
  box(g,m.ivory,0,.225,z,.457,.132,1.355,.032)
  for(let i=0;i<7;i++)box(g,m.dark,0,.286,z-.415+i*.081,.376,.028,.034,.004)
  const emblem=g.children.length
  logo(g,0,0,0,.221,'#111419')
  relocate(g,emblem,0,.301,z+.375,-HALF)
}
function relay(g){
  const x=.406,z=-1.248
  spindle(g,x,.547,z,.054,1.031,m.titanium)
  drum(g,m.polar,x,.263,z,.113,.342,0,32)
  drum(g,m.yellow,x,1.018,z,.081,.125,0,24)
  const start=g.children.length,r=.432
  const focus=.32
  const dish=skin(g,m.ivory,48,7,(u,v)=>[r*v*cos(u*TAU),r*r*v*v/(4*focus),r*v*sin(u*TAU)])
  dish.material=m.ivory.clone();dish.material.side=T.DoubleSide
  for(let i=0;i<12;i++){
    const a=i*PI/6
    strut(g,m.steel,[0,-.021,0],[.429*cos(a),.134,.429*sin(a)],.009,6)
    if(i%4===0)strut(g,m.titanium,[.335*cos(a),.088,.335*sin(a)],[0,focus,0],.009,6)
  }
  drum(g,m.yellow,0,focus,0,.037,.067,0,12)
  ring(g,m.polar,0,.141,0,.444,.423,.023,.005,0,48)
  relocate(g,start,x,1.068,z,.398,1.19,.004)
}
export function rover(){
  const root=new T.Group()
  const body=makePart(root,0,-.122,-.013)
  carriage(body)
  const wheelPivots=[]
  for(const forward of [1,-1])for(const s of [-1,1]){
    const g=makePart(root,s*.773,-.174,forward*.341)
    g.userData.moving=true
    wheelPivots.push({rotate:hub(g,s,forward*halfBase),forward,side:s,spin:0})
  }
  const head=makePart(root,0,.699,.459),wings=makePart(root,.093,.858,-.843),dish=makePart(root,-.111,.599,-1.129)
  mast(head);solar(wings);relay(dish)
  let previous=0
  root.userData.pose=(time,value,open)=>{
    const command=value??demoTurn(time)
    const steer=steering(command)
    const interval=time<previous?time:time-previous
    for(const wheel of wheelPivots){
      const {rotate,forward,side}=wheel
      if(time<previous)wheel.spin=0
      const yaw=forward===1?frontYaw(steer,side):0
      wheel.spin+=interval*.415*rollRatio(steer,side,forward)
      rotate(wheel.spin,yaw,0)
    }
    previous=time
    const z=.791
    head.rotation.y=(1-open)*.311*sin(time*.384)
    head.position.x-=z*sin(head.rotation.y)
    head.position.z+=z*(1-cos(head.rotation.y))
    return command
  }
  return assemble(root)
}
