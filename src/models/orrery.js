import siteConfig from '../../site.config.json' with {type:'json'}
import * as T from 'three'
import {m,PI,HALF,TAU,sin,cos,V,box,ring,drum,sphere,mesh,makePart,shift,ribs,label,texture,assemble,image,logo,screw} from '../solids.js'
import {strut,studs,spindle,pivot,relocate,skin} from './joints.js'
import {demoPhase} from '../ephemeris.js'
import {axle,gearing,outline,pitchRadius,transmission} from '../gear-train.js'
const {teeth,pinion,arm}=transmission
const globeY=.768,tilt=-.402

// 一张弯成球面的印花铜版。陆块和等深海面在本地画出，不拉取地图服务。
function enamel(){
  const globe=texture(1536,768,(c,w,h)=>{
    c.fillStyle='#254552';c.fillRect(0,0,w,h)
    const at=(x,y)=>[(x+180)/360*w,(90-y)/180*h]
    // 为了小尺寸可读性，海岸只取出能辨认陆块方向的拐点与岛链。
    const land=[
      [[-168,66],[-150,71],[-121,69],[-105,73],[-91,71],[-88,58],[-82,52],[-76,57],[-78,62],[-66,60],[-62,54],[-56,51],[-63,45],[-69,43],[-76,37],[-81,32],[-80,25],[-88,30],[-96,28],[-97,20],[-92,18],[-86,21],[-88,16],[-77,7],[-84,9],[-94,16],[-103,18],[-106,23],[-113,31],[-116,29],[-123,42],[-126,53],[-139,60],[-150,60],[-159,56],[-153,61]],
      [[-53,60],[-59,66],[-56,72],[-70,77],[-51,83],[-17,80],[-24,71],[-42,60]],
      [[-79,8],[-72,11],[-62,10],[-52,5],[-50,0],[-40,-3],[-35,-6],[-39,-15],[-41,-22],[-53,-27],[-56,-36],[-63,-41],[-69,-53],[-74,-55],[-73,-42],[-71,-30],[-70,-19],[-78,-8],[-81,-4]],
      [[-17,15],[-12,25],[-7,34],[2,36],[11,35],[15,30],[22,33],[33,31],[35,22],[44,12],[51,12],[47,6],[41,-1],[39,-11],[35,-19],[30,-31],[24,-35],[18,-34],[13,-21],[11,-16],[13,-10],[10,1],[8,5],[-4,5],[-10,7]],
      [[-9,37],[-9,43],[-1,44],[-4,48],[8,54],[10,57],[17,55],[8,59],[15,67],[27,71],[32,69],[39,64],[45,66],[60,70],[70,72],[69,67],[81,72],[101,76],[119,72],[143,73],[160,69],[175,70],[180,65],[171,62],[157,61],[161,53],[155,51],[151,58],[139,56],[135,45],[130,41],[128,34],[125,39],[120,38],[119,33],[122,30],[115,23],[107,21],[108,11],[103,9],[101,14],[100,6],[104,1],[98,7],[97,16],[88,22],[81,16],[77,8],[73,15],[68,23],[59,26],[53,27],[58,22],[54,17],[44,13],[39,22],[36,28],[35,35],[31,36],[29,41],[25,40],[23,37],[19,42],[13,45],[17,39],[15,37],[9,43],[5,43],[1,40]],
      [[113,-23],[123,-13],[130,-14],[135,-11],[139,-17],[143,-11],[150,-23],[153,-27],[151,-34],[146,-39],[136,-34],[131,-32],[120,-35],[113,-30]],
      [[130,-1],[142,-2],[151,-8],[143,-8],[137,-5],[132,-5]],
      [[95,5],[103,-1],[107,-7],[101,-5]],[[108,6],[117,7],[119,0],[115,-4],[109,-2]],
      [[-7,50],[0,51],[-3,58],[-6,58]],[[131,33],[141,39],[144,44],[141,36]],
      [[47,-13],[50,-16],[45,-25],[43,-23]],[[165,-47],[176,-38],[174,-43]],
      [[-180,-73],[-130,-71],[-80,-73],[-61,-65],[-58,-77],[-17,-74],[23,-69],[61,-67],[106,-65],[136,-67],[180,-76],[180,-90],[-180,-90]]
    ]
    const body=new Path2D()
    let seed=751
    const wobble=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)
    for(const list of land){
      body.moveTo(...at(...list[0]))
      for(let j=0;j<list.length;j++){
        const [a,b]=list[j],[x,y]=list[(j+1)%list.length],n=3+Math.round(Math.hypot(a-x,b-y))
        for(let k=1;k<=n;k++){
          const w=k===n?0:.96
          body.lineTo(...at(a+(x-a)*k/n+w*wobble(),b+(y-b)*k/n+w*wobble()))
        }
      }
      body.closePath()
    }
    for(const [width,tone]of [[28,'#305766'],[17,'#426876'],[8,'#608292'],[3,'#f1ce78']]){
      c.strokeStyle=tone;c.lineJoin='round';c.lineWidth=width;c.stroke(body)
    }
    c.fillStyle='#c5d5c4';c.fill(body)
    c.save();c.clip(body)
    for(let i=0;i<21500;i++){
      const x=(.5+wobble())*w,y=(.5+wobble())*h
      c.fillStyle=sin(x*.035+sin(y*.029)*2.74)>0?'#657b7466':'#fcf5d987'
      c.fillRect(x,y,3,3)
    }
    c.restore()
    for(let i=1;i<36;i++){
      const s=i%3===0
      c.strokeStyle=s?'#fff8d3aa':'#eaf3e558'
      c.lineWidth=s?1.93:1.23
      c.beginPath();c.moveTo(i*w/36,0);c.lineTo(i*w/36,h)
      if(i<18){c.moveTo(0,i*h/18);c.lineTo(w,i*h/18)}
      c.stroke()
    }
    c.fillStyle='#ffce32';c.fillRect(0,h/2-2,w,4)
    for(let i=0;i<5;i++){
      const x=w*(i/5+.072)
      c.fillStyle='#eff6dd';c.font='700 15px Arial';c.textAlign='center'
      c.fillText(String((i*72+48)%360)+'°',x,h/2+16)
    }
  },false).map
  const mat=new T.MeshStandardMaterial({map:globe,color:0xe8eee6,roughness:.306,metalness:.23})
  mat.name='ocean'
  return mat
}
function porcelain(){
  // 陨坑向球内凹，坑口有短亮边。深度与颜色分开，为转动留下反光变化。
  const map=texture(640,320,(c,w,h)=>{
    c.fillStyle='#a5a5a4';c.fillRect(0,0,w,h)
    let seed=931
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    for(let j=0;j<1210;j++){
      const x=random()*w,y=random()*h,r=j<5?20+random()*21:.55+random()**5*9
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,j<5?'#686966':'#646465');g.addColorStop(.75,'#757675')
      g.addColorStop(.866,'#dad9d3');g.addColorStop(1,'#b8b9b200')
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
    }
  },false).map
  const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.026,roughness:.72,color:0xfffaeb})
  mat.name='stone';return mat
}

function scale(g,r,y,width,black=false){
  const stencil=texture(1500,1500,(c,w,h)=>{
    c.translate(w/2,h/2)
    const m=w/(r*2.144)
    for(let i=0;i<360;i+=2){
      const t=TAU*i/360
      // 正的 Y 轴转角指向俯视图左侧，盘面数字从正上方逆时针增加。
      c.save();c.rotate(-t)
      c.fillStyle=i%90===0?'#ffbe02':black?'#24313a':'#f3f0df'
      const major=i%30===0
      const len=major?width*.31:i%10===0?width*.24:width*.135
      c.fillRect(-.008*m,-(r-.018)*m,(major?.021:.011)*m,len*m)
      if(major){
        c.font='800 '+Math.round(width*.416*m)+'px Arial';c.textAlign='center'
        c.fillText(String(i).padStart(3,'0'),0,-(r-width*.56)*m)
      }
      c.restore()
    }
    c.strokeStyle=black?'#1c242d':'#fcebad';c.lineWidth=3
    c.beginPath();c.arc(0,0,(r-width*.895)*m,0,TAU);c.stroke()
  })
  image(g,stencil,0,y,0,r*2.144,r*2.144,0,-HALF)
}
function base(g){
  drum(g,m.rubber,0,-1.362,0,1.712,.095,0,96)
  drum(g,m.titanium,0,-1.276,0,1.867,.141,0,96,1.796)
  ring(g,m.brass,0,-1.198,0,1.902,1.765,.064,.016,0,96)
  drum(g,m.enamel,0,-1.156,0,1.864,.128,0,96)
  drum(g,m.black,0,-1.068,0,1.769,.081,0,96)
  ring(g,m.steel,0,-1.023,0,1.751,1.689,.055,.008,0,96)
  ring(g,m.yellow,0,-1.132,0,1.899,1.851,.026,.003,0,128)
  ribs(g,m.titanium,0,-1.254,0,1.867,.086,162,0,.033,.021)
  for(let i=0;i<8;i++){
    const a=TAU*(i+.26)/8,x=1.658*cos(a),z=1.658*sin(a)
    if(i!==7&&i!==0){
      spindle(g,x,-.87,z,.068,.406,m.alum)
      drum(g,m.brass,x,-.822,z,.071,.09,0,20)
    }
    if(i%2===0)drum(g,m.rubber,x*.837,-1.442,z*.837,.204,.147,0,36)
  }
  drum(g,m.alum,0,-.951,0,.313,.147,0,48)
  drum(g,m.brass,0,-.61,0,.136,.821,0,56)
  drum(g,m.dark,axle.x,-.892,axle.z,.112,.352,0,32)
  for(let i=0;i<7;i++){
    const a=.61+i*.277
    drum(g,m.steel,1.16*cos(a),-1.035,1.16*sin(a),.055,.034,0,16)
    drum(g,m.black,1.16*cos(a),-1.018,1.16*sin(a),.024,.015,0,6)
  }
  const start=g.children.length
  box(g,m.rubber,0,-1.114,1.878,.973,.261,.041,.016)
  box(g,m.brass,0,-1.114,1.905,.884,.215,.034,.008)
  box(g,m.enamel,0,-1.114,1.925,.78,.161,.012,.005)
  label(g,siteConfig.name+'  /  05','#fff5d3',0,-1.114,1.933,.657,.118)
  for(let s of [-1,1])screw(g,s*.435,-1.114,1.918,.027,1,m.chrome)
  relocate(g,start,0,0,0,0,.18,0)
}
function gear(g,x,y,z,count){
  const radius=pitchRadius(count),big=count===teeth
  const body=new T.Shape(outline(count).map(([a,b])=>new T.Vector2(a,b)))
  body.closePath()
  const bore=new T.Path()
  bore.absarc(0,0,radius*.777,0,TAU,true)
  body.holes.push(bore)
  const profile=new T.ExtrudeGeometry(body,{depth:.085,bevelEnabled:true,bevelSegments:1,
    bevelThickness:.004,bevelSize:transmission.bevel,curveSegments:36})
  mesh(g,profile,big?m.brass:m.alum,x,y-.0425,z,-HALF)
  ring(g,big?m.alum:m.brass,x,y+.045,z,radius*.815,radius*.784,.011,.003,0,72)
  const k=big?6:5
  for(let i=0;i<k;i++){
    const a=i*TAU/k+PI/2
    box(g,big?m.brass:m.steel,x+radius*.499*cos(a),y,z+radius*.499*sin(a),
      radius*.666,.075,big?.113:.064,.013).rotation.y=-a
  }
  const hub=big?.185:.122
  ring(g,m.enamel,x,y,z,hub*1.316,hub*.795,.119,.012,0,48)
  shift(g,0,.268,0)
  ring(g,m.brass,x,y+.074,z,hub*1.34,hub*.776,.042,.005,0,48)
  shift(g,0,.51,0)
  studs(g,x,y+.106,z,hub*1.06,big?9:6,big?.019:.014,m.alum)
  if(!big){
    shift(g,0,.745,0)
    spindle(g,x,y+.201,z,.08,.212,m.alum)
    ring(g,m.charcoal,x,y+.309,z,.126,.055,.124,.017,0,52)
    ribs(g,m.steel,x,y+.315,z,.125,.099,28,0,.016,.013)
    drum(g,m.yellow,x,y+.378,z,.122,.023,0,42)
    box(g,m.dark,x,y+.392,z+.054,.022,.005,.099)
  }
  shift(g)
}
function deck(g){
  ring(g,m.titanium,0,-.666,0,1.913,1.567,.143,.023,0,112)
  ring(g,m.alum,0,-.63,0,1.938,1.896,.077,.012,0,112)
  shift(g,0,.186,0)
  ring(g,m.brass,0,-.566,0,1.935,1.588,.064,.011,0,112)
  ring(g,m.charcoal,0,-.529,0,1.895,1.61,.016,.003,0,112)
  scale(g,1.892,-.518,.276)
  shift(g,0,.471,0)
  ring(g,m.alum,0,-.516,0,1.946,1.894,.04,.004,0,124)
  shift(g)
}
function globe(g){
  const r=.778
  spindle(g,0,.054,0,.118,.574,m.alum)
  const start=g.children.length
  sphere(g,enamel(),0,0,0,r)
  shift(g,0,.415,0)
  ring(g,m.brass,0,.013,0,r+.021,r-.009,.029,.005,0,120)
  shift(g)
  drum(g,m.alum,0,0,0,.059,2.174,0,36)
  for(const s of [-1,1]){
    shift(g,0,s*.313,0)
    drum(g,m.titanium,0,s*.821,0,.127,.088,0,42)
    drum(g,m.brass,0,s*.874,0,.106,.057,0,36)
    shift(g,0,s*.598,0)
    drum(g,m.yellow,0,s*1.064,0,.085,.086,0,24)
    drum(g,m.chrome,0,s*1.12,0,.057,.056,0,22)
  }
  shift(g)
  relocate(g,start,0,globeY,0,0,0,tilt)
}
function meridian(g){
  ring(g,m.brass,0,globeY,0,1.064,1.002,.099,.009,HALF,128)
  ring(g,m.enamel,0,globeY,.053,1.057,1.014,.014,.003,HALF,128)
  for(let i=0;i<120;i++){
    const a=i*TAU/120
    const major=i%10===0
    box(g,major?m.yellow:m.polar,1.037*sin(a),globeY+1.037*cos(a),.07,
      major?.02:.009,major?.065:.024,.007,0,-a)
  }
  shift(g,0,0,-.357)
  ring(g,m.titanium,0,globeY,-.063,1.054,1.021,.038,.008,HALF,112)
  shift(g)
  drum(g,m.steel,0,-.255,0,.089,.146,0,24)
  box(g,m.polar,0,-.271,0,.323,.137,.21,.036)
}
function lunar(g){
  ring(g,m.alum,0,-.413,0,.242,.147,.163,.012,0,48)
  ring(g,m.yellow,0,-.379,0,.253,.241,.041,.005,0,48)
  // 月球指针在固定刻度面之上，收短的配重臂留出驱动旋钮的高度。
  for(const s of [-1,1])strut(g,m.brass,[s*.149,-.412,-.062],[s*.049,-.405,-arm],.04,10)
  strut(g,m.steel,[0,-.399,.085],[0,-.4,.74],.049)
  drum(g,m.titanium,0,-.397,.778,.154,.152,0,28)
  drum(g,m.alum,0,-.312,.778,.135,.029,0,28)
  shift(g,0,.252,0)
  drum(g,m.brass,0,-.397,-arm,.111,.172,0,28)
  spindle(g,0,.066,-arm,.029,.977,m.alum)
  ring(g,m.yellow,0,-.306,-arm,.125,.052,.037,.005,0,32)
  box(g,m.yellow,0,-.376,-arm-.162,.078,.039,.199,.013)
  shift(g,0,.469,0)
  drum(g,m.steel,0,.529,-arm,.068,.131,0,24)
  drum(g,m.brass,0,.588,-arm,.107,.039,0,28)
  shift(g,0,.84,0)
  sphere(g,porcelain(),0,.804,-arm,.241)
  shift(g,0,1.103,0)
  drum(g,m.titanium,0,1.052,-arm,.046,.036,0,26)
  drum(g,m.yellow,0,1.087,-arm,.029,.043,0,20)
  shift(g)
}
export function orrery(){
  const model=new T.Group()
  const stand=makePart(model,0,-1,0),crown=makePart(model,0,-.605,0)
  const drive=makePart(model,.587,-.611,.341),rim=makePart(model,0,-.251,0)
  const pointer=makePart(model,-.386,.067,-.052),planet=makePart(model,0,.819,.202)
  const hoop=makePart(model,0,.791,-.695)
  base(stand);gear(crown,0,-.88,0,teeth);gear(drive,axle.x,-.88,axle.z,pinion)
  deck(rim);lunar(pointer);globe(planet);meridian(hoop)
  const spin=pivot(drive,axle.x,0,axle.z)
  crown.userData.moving=drive.userData.moving=pointer.userData.moving=true
  model.userData.pose=(time,phase,open)=>{
    const angle=phase??demoPhase(time)
    const q=gearing(angle)
    crown.rotation.y=q.ring
    spin(0,q.pinion,0)
    const excursion=Math.atan2(sin(q.angle-HALF),cos(q.angle-HALF))
    pointer.rotation.y=HALF+excursion*(1-open)
    return angle
  }
  pointer.rotation.y=HALF
  return assemble(model)
}
