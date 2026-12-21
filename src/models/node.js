import * as T from 'three'
import {shift} from '../solids.js'
import {glazing} from './glazing.js'
import {monitor,monitorAt} from './scope.js'
import {m,PI,HALF,TAU,cos,sin,makePart,box,drum,ring,ribs,screw,mesh,label,logo,bars,image,texture,assemble} from '../solids.js'

function display(g){
  const screen=monitor()
  const {lcd}=screen
  box(g,m.titanium,0,.54,.559,2.201,1.53,.189,.064)
  shift(g,0,0,.035)
  box(g,m.enamel,0,.54,.643,1.923,1.263,.011)
  for(let i=0;i<3;i++){
    box(g,m.black,(i-1)*.55,.62,.649,.376,.295,.009)
    for(let j=0;j<11;j++)box(g,m.brass,(i-1)*.55+.03*(j-5),.436,.649,.016,.084,.008)
  }
  shift(g,0,0,.379)
  box(g,m.black,0,.54,.651,2.142,1.464,.06,.028)
  shift(g,0,0,.909)
  box(g,m.enamel,0,.54,.681,2.001,1.323,.012)
  image(g,lcd,0,.54,.688,1.996,1.302)
  shift(g,0,0,1.47)
  box(g,glazing(true),0,.54,.697,2.095,1.408,.041,.019)
  // 保护玻璃的抛光边和短定位钩。正面仍留出整块液晶读数。
  for(const s of [-1,1]){
    box(g,m.steel,s*1.08,.54,.674,.03,.936,.034,.008)
    box(g,m.titanium,s*1.045,.54,.693,.014,1.376,.026,.005)
    box(g,m.steel,0,.54+s*.698,.693,2.083,.014,.024,.004)
    for(const k of [-1,1])box(g,m.alum,s*1.061,.54+k*.443,.676,.028,.051,.014,.004)
  }
  shift(g)
  return screen
}
function dial(g,x,z,r){
  drum(g,m.black,x,1.792,z,r+.018,.157,0)
  shift(g,0,.131,0)
  drum(g,m.alum,x,1.893,z,r,.112,0)
  shift(g,0,.341,0)
  drum(g,m.dark,x,2.108,z,r,.367,0)
  ribs(g,m.titanium,x,2.111,z,r,.296,42,0,.023,.027)
  shift(g,0,.653,0)
  drum(g,m.yellow,x,2.302,z,r-.017,.043,0)
  shift(g,0,.985,0)
  drum(g,m.dark,x,2.345,z,r-.044,.059,0)
  ring(g,m.steel,x,2.372,z,r-.052,r-.07,.018,.003,0)
  box(g,m.polar,x,2.38,z+.146,.024,.016,.129)
  shift(g,0,.267,0)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    box(g,m.charcoal,x+.295*sin(a),1.953,z+.295*cos(a),.022,.051,.018).rotation.y=a
  }
  shift(g,0,.985,0)
  label(g,'VOL','#f5f4ef',x,2.38,z-.063,.253,.098,0,-HALF)
}
// 带芯与双色纱线在同一条曲线上扫掠，扣眼两面留出真正的穿绳口。
function lanyard(g){
  const x=-1.322,y=-1.746,z=-.082
  box(g,m.titanium,-1.203,y,z,.206,.242,.114,.038)
  ring(g,m.steel,x,y,z,.153,.092,.096,.017)
  ring(g,m.alum,x,y,z,.121,.096,.105,.008)
  const route=[
    [x-.013,y,z-.162],[-1.532,-1.739,-.232],[-1.81,-1.58,-.225],[-1.97,-1.105,-.25],
    [-1.957,-.527,-.195],[-1.891,-.291,-.077],[-1.726,-.404,-.032],[-1.573,-1.361,.027],
    [-1.514,-1.669,.09],[x-.013,y,z+.143],[x-.014,y,z]
  ].map(v=>new T.Vector3(...v))
  const path=new T.CatmullRomCurve3(route,true)
  mesh(g,new T.TubeGeometry(path,182,.039,12,true),m.yellow,0,0,0)
  const steps=440,frame=path.computeFrenetFrames(steps,true)
  for(const spin of [1,-1]){
    const twine=[]
    for(let i=0;i<steps;i++){
      const u=i/steps,a=TAU*30*u*spin
      twine.push(path.getPointAt(u).addScaledVector(frame.normals[i],cos(a)*.037)
        .addScaledVector(frame.binormals[i],sin(a)*.037))
    }
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(twine,true),steps,.0057,4,true),spin>0?m.brass:m.ivory,0,0,0)
  }
  box(g,m.grip,-1.584,-1.646,-.061,.164,.19,.423,.039,-.58)
  for(const r of [-1,1])box(g,m.charcoal,-1.584-.05*r,-1.646+.036*r,-.061,.034,.198,.43,.016,-.58)
}

function grille(g){
  box(g,m.enamel,0,-1.35,.502,2.012,.47,.124,.053)
  box(g,m.black,.241,-1.35,.556,1.288,.343,.039,.017)
  // 蜂窝栅孔贯穿薄板，下方留出黑色的扬声器腔体。
  const panel=new T.Shape(),w=.632,h=.161
  panel.moveTo(-w,-h);panel.lineTo(-w,h);panel.lineTo(w,h);panel.lineTo(w,-h);panel.closePath()
  for(let j=-2;j<3;j++)for(let i=-9;i<10;i++){
    const x=i*.064+(j%2)*.032,y=j*.055
    const hole=new T.Path()
    hole.absarc(x,y,.021,0,TAU,false)
    panel.holes.push(hole)
  }
  const plate=new T.ExtrudeGeometry(panel,{depth:.018,bevelEnabled:false,curveSegments:5})
  mesh(g,plate,m.titanium,.241,-1.35,.576)
  for(const s of [-1,1])screw(g,.241+s*.691,-1.351,.568,.032)
  box(g,m.yellow,-.705,-1.354,.583,.374,.264,.049,.02)
  label(g,'03','#18191b',-.705,-1.354,.61,.225,.205)
}

function connectors(base,keypad,screen){
  // 接口隐藏在按键板和屏幕后面，拉开总成时能看到同位置的公母排针。
  box(keypad,m.enamel,0,-.952,.467,2.064,1.333,.068,.034)
  for(const y of [.497,-.821]){
    const board=y>0?screen:keypad
    box(base,m.enamel,0,y,.527,1.385,.449,.037,.014)
    box(base,m.black,0,y,.555,1.146,.236,.054,.016)
    box(board,m.titanium,0,y,.444,1.163,.219,.057,.024)
    for(let j=0;j<12;j++){
      const x=(j-5.5)*.086
      box(base,m.brass,x,y,.58,.048,.148,.03,.006)
      box(board,m.brass,x,y,.41,.048,.132,.025,.006)
    }
    for(const s of [-1,1]){
      for(const v of [-1,1])screw(base,s*.882,y+.392*v,.526,.039)
      box(base,m.enamel,s*.963,y,.524,.135,.436,.048,.017)
      for(let i=0;i<4;i++)box(base,m.steel,s*.966,y+(i-1.5)*.076,.551,.103,.024,.009)
    }
  }
  // 可拆顶盖座与防呆定位桩。
  box(base,m.titanium,0,1.731,0,1.873,.088,.562,.041)
  for(const s of [-1,1]){
    drum(base,m.black,s*.756,1.78,0,.126,.041,0)
    drum(base,m.brass,s*.756,1.813,0,.061,.052,0)
  }
  for(let i=0;i<9;i++)box(base,m.brass,(i-4)*.117,1.785,0,.058,.032,.27,.011)
}

function contacts(g,z,sign){
  box(g,m.rubber,0,.537,z,1.53,.512,.114,.053)
  for(let i=0;i<7;i++){
    const x=(i-3)*.19
    box(g,m.black,x,.537,z+.053*sign,.159,.398,.044,.018)
    box(g,m.brass,x,.537,z+.078*sign,.117,.31,.02,.01)
    if(sign<0)box(g,m.brass,x,.533,z+.092*sign,.092,.129,.043,.021)
  }
}

function faceKey(name){
  if(!['left','right','hold'].includes(name))return null
  return texture(160,160,c=>{
    if(name==='hold'){
      c.fillStyle='#111317';c.fillRect(26,15,41,130);c.fillRect(93,15,41,130)
    }else{
      if(name==='left'){c.translate(160,0);c.scale(-1,1)}
      c.fillStyle='#fafafa'
      c.beginPath();c.moveTo(14,14);c.lineTo(109,80);c.lineTo(14,146);c.fill()
      c.fillRect(115,14,26,132)
    }
  })
}
function keys(g){
  const names=[['left','hold','right'],['−','SET','+']]
  const cap=m.yellow.clone(),pause=faceKey('hold')
  for(let row=0;row<2;row++)for(let n=0;n<3;n++){
    const x=(n-1)*.661,y=-.511-row*.39
    const yellow=n===1&&row===0
    box(g,m.black,x,y,.543,.599,.341,.107,.05)
    box(g,yellow?cap:m.titanium,x,y,.609,.549,.308,.123,.052)
    const name=names[row][n],icon=yellow?pause:faceKey(name)
    if(icon)image(g,icon,x,y,.673,.148,.148)
    else label(g,name,'#f9f9f8',x,y,.672,n===1?.276:.14,.152)
    if(yellow)for(const s of [-1,1])for(let i=0;i<3;i++)box(g,cap,x+s*(.156+i*.03),y,.672,.016,.134,.012,.005)
  }
  grille(g)
  return [cap,pause]
}
function battery(g){
  // 电池中央让出对接面，两侧导轨滑进端盖。七块焊盘与机背的弹片逐一对齐。
  box(g,m.charcoal,0,-.332,-.766,2.125,2.51,.202,.098)
  shift(g,0,0,.214)
  box(g,m.rubber,0,-.532,-.603,1.522,1.429,.215,.102)
  contacts(g,-.676,1)
  shift(g,0,0,-.083)
  for(const s of [-1,1]){
    box(g,m.enamel,s*.913,-.326,-.601,.267,2.215,.224,.045)
    box(g,m.steel,s*.866,-.326,-.58,.046,2.219,.05,.015)
    box(g,m.black,s*.913,.827,-.583,.25,.139,.139,.029)
    box(g,m.yellow,s*.913,.903,-.618,.161,.093,.077,.016)
    for(const v of [-1,1])screw(g,s*.891,v*1.056-.332,-.868,.052,-1)
    for(let k=0;k<6;k++)box(g,m.grip,s*.94,-.353+(k-2.5)*.139,-.876,.136,.073,.035,.013)
  }
  shift(g,0,0,-.667)
  box(g,m.titanium,0,-.33,-.865,1.65,1.941,.051,.024)
  shift(g,0,0,-.822)
  box(g,m.dark,0,-.33,-.89,1.57,1.863,.033,.016)
  label(g,'DC   /   7.4 V','#e7e7e4',0,.298,-.91,1.31,.215,PI)
  label(g,'3200 mAh   LI-ION','#abb8bd',0,.041,-.91,1.285,.134,PI)
  bars(g,0,-.959,-.91,1.241,.197,'#d0d5d6',PI)
  logo(g,0,-.383,-.91,.51,'#f5f5f3',PI)
  shift(g,0,.36,0)
  box(g,m.yellow,0,.914,-.721,.953,.239,.235,.043)
  for(let k=0;k<6;k++)box(g,m.charcoal,(k-2.5)*.131,.913,-.838,.038,.142,.018,0,-.43)
  shift(g)
  for(let k=0;k<10;k++)box(g,m.titanium,(k-4.5)*.132,-1.421,-.864,.035,.105,.017,.008)
}

export function node(){
  const root=new T.Group(),base=makePart(root,0,-.26,-.43),keypad=makePart(root,0,-.74,.994)
  const head=makePart(root,0,.676,-.43),panel=makePart(root,0,0,1.245),cells=makePart(root,0,-.26,-1.784)
  box(base,m.rubber,0,-.08,0,2.554,3.685,.987,.184)
  box(base,m.polar,0,-.118,.048,2.562,3.426,.895,.163)
  box(base,m.charcoal,0,-.156,.471,2.311,3.152,.096,.048)
  for(const s of [-1,1]){
    box(base,m.grip,s*1.201,-.753,-.079,.279,2.207,1.01,.105)
    for(let i=0;i<11;i++)box(base,m.charcoal,s*1.341,-.585-i*.103,-.08,.064,.055,.741,.018)
    box(base,m.titanium,s*1.297,.702,-.037,.126,.94,.685,.061)
    box(base,m.rubber,s*1.359,.645,-.005,.04,.684,.401,.019)
    box(base,m.yellow,s*1.389,s<0?.546:.742,-.005,.096,.302,.384,.037)
    for(let i=0;i<3;i++)box(base,m.dark,s*1.437,(s<0?.546:.742)+.072*(i-1),-.005,.014,.024,.24,.007)
    label(base,s<0?'HOLD':'LINK','#f2f2ef',s*1.364,1.056,-.025,.298,.105,s*HALF)
    box(base,m.enamel,s*1.174,1.281,0,.122,.037,.686,.016)
    for(const t of [-1,1])screw(base,s*1.128,t*1.464-.123,.514,.043)
  }
  box(base,m.yellow,0,-1.872,0,2.461,.233,.939,.106)
  box(base,m.titanium,0,-1.992,0,1.971,.108,.699,.053)
  // 顶盖含天线、音量旋钮和回放指示灯。
  box(head,m.dark,0,1.594,.003,2.651,.397,1.082,.112)
  box(head,m.titanium,0,1.66,.534,2.158,.221,.071,.035)
  label(head,'NODE   /   FIELD RECORDER','#f5f6f7',-.214,1.66,.574,1.524,.121)
  drum(head,m.black,.832,1.657,.556,.112,.042)
  ring(head,m.alum,.832,1.657,.581,.096,.074,.02,.004)
  drum(head,m.light,.832,1.657,.591,.071,.043)
  dial(head,.847,-.064,.306)
  shift(head,0,.134,0)
  drum(head,m.black,-.836,1.868,-.092,.251,.348,0)
  drum(head,m.steel,-.836,2.048,-.092,.218,.105,0)
  drum(head,m.yellow,-.836,2.12,-.092,.183,.139,0)
  shift(head,0,.44,0)
  drum(head,m.dark,-.836,2.55,-.092,.105,.853,0,36,.168)
  drum(head,m.charcoal,-.836,2.995,-.092,.117,.105,0)
  for(let k=0;k<5;k++)drum(head,m.titanium,-.836,2.245+k*.047,-.092,.181-k*.006,.026,0)
  shift(head)
  // 左右声道有各自的拾音口，在天线和电位器之间。
  box(head,m.titanium,.006,1.816,-.063,.721,.078,.771,.037)
  for(const s of [-1,1]){
    const x=s*.166
    drum(head,m.dark,x,1.862,-.163,.141,.037,0)
    ring(head,m.alum,x,1.878,-.163,.135,.116,.031,.006,0,36)
    for(let i=-2;i<=2;i++){
      const span=Math.sqrt(.112**2-(i*.041)**2)
      box(head,m.steel,x,1.889,-.163+i*.041,span*2,.021,.024,.01)
    }
    label(head,s<0?'L':'R','#d4dad7',x,1.857,.109,.091,.112,0,-HALF)
  }
  for(const s of [-1,1])screw(head,s*1.185,1.57,-.542,.054,-1)
  contacts(base,-.482,-1)
  box(base,m.black,0,.989,-.516,1.094,.174,.045,.019)
  label(base,'RELEASE','#d4d8d7',0,1.238,-.497,.64,.098,PI)
  for(const s of [-1,1])box(base,m.ivory,s*.435,1.211,-.496,.013,.128,.014,.005,.65*s)
  lanyard(base)
  const lcd=display(panel),key=keys(keypad)
  battery(cells)
  connectors(base,keypad,panel)
  // 模型的装配中心略低于天线，让主体处在取景环中部。
  root.children.forEach(part=>part.children.forEach(mesh=>{mesh.position.y-=.31}))
  assemble(root)
  const cap=keypad.children.filter(m=>key.includes(m.material)).map(m=>[m,m.position.z])
  root.userData.tune=lcd.set
  root.userData.sweep=(time,assembled)=>{
    const {phase,press}=monitorAt(time)
    lcd.sweep.value=phase
    for(const [node,z]of cap)node.position.z=z-(assembled?.036:0)*press
  }
  return root
}
