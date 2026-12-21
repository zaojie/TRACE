import {glazing} from './glazing.js'
import * as T from 'three'
import {shift} from '../solids.js'
import {coating} from './optics.js'
import {exposureSpeed} from '../aperture.js'
import {m,PI,HALF,TAU,cos,sin,makePart,box,drum,ring,ribs,screw,label,logo,bars,image,texture,assemble,cord} from '../solids.js'

function dial(g,x,z,r,y,top){
  drum(g,m.black,x,y,z,r+.017,.06,0)
  drum(g,m.brass,x,y+.043,z,.081,.084,0,24)
  shift(g,0,.845,0)
  drum(g,m.titanium,x,y+.081,z,r,.116,0)
  ribs(g,m.alum,x,y+.088,z,r,.096,52,0,.012,.012)
  shift(g,0,1.245,0)
  drum(g,m.steel,x,y+.152,z,r-.012,.026,0)
  drum(g,top,x,y+.175,z,r-.059,.039,0)
  if(top===m.yellow){
    drum(g,m.yellow,x,y+.207,z,r-.096,.055,0)
    ring(g,m.alum,x,y+.239,z,r-.112,r-.131,.012,.003,0,48)
    drum(g,m.charcoal,x,y+.236,z,.062,.012,0,32)
    drum(g,m.black,x,y+.245,z,.036,.009,0,24)
  }
  if(top===m.charcoal){
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      box(g,i===0?m.yellow:m.polar,x+(r-.11)*sin(a),y+.195,z+(r-.11)*cos(a),.016,.005,i%3?.043:.09).rotation.y=a
    }
    label(g,'A','#eef0ef',x,y+.197,z,.12,.105,0,-HALF)
  }
  shift(g,0,.475,0)
}
function rearScreen(g){
  box(g,m.rubber,-.31,-.12,-1.107,2.9,1.76,.18,.085)
  box(g,m.titanium,-.31,-.12,-1.206,2.76,1.63,.025,.013)
  const lcd=texture(900,518,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#313b4d');sky.addColorStop(1,'#bebeb4')
    c.fillStyle=sky;c.fillRect(0,0,w,h)
    c.fillStyle='#ffd500';c.beginPath();c.arc(627,196,81,0,TAU);c.fill()
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(0,h)
      for(let i=0;i<240;i++)c.lineTo(i*w/239,229+j*51+56*cos(i*.04+j*2)+35*sin(i*.09+j)+10*sin(i*.37)+7*cos(i*1.5))
      c.lineTo(w,h);c.fillStyle=['#5a626c','#3c434b','#252a32','#111519'][j];c.fill()
    }
    // 取景屏里的侧影与雪线站一致，沿站台接到右侧的升降井。
    c.fillStyle='#17212a'
    c.beginPath();c.moveTo(0,411)
    for(let i=0;i<=120;i++){
      const x=i*7.5
      const y=259+Math.max(0,377-x)*.5+Math.max(0,x-512)*.28+Math.min(12,Math.abs(x-410)*.19)*(sin(x*.16)+cos(x*.3))*.47
      c.lineTo(x,y)
    }
    c.lineTo(w,h);c.lineTo(0,h);c.fill()
    c.fillRect(332,248,278,19);c.fillRect(527,263,24,115)
    c.fillStyle='#445364';c.fillRect(527,264,20,112);c.fillRect(268,341,257,38)
    c.fillStyle='#151a1d'
    for(let i=0;i<6;i++)c.fillRect(275+i*42,347,35,32)
    c.fillRect(401,201,82,52);c.fillRect(484,220,109,32)
    c.beginPath();c.arc(442,201,41,PI,TAU);c.fill()
    c.fillStyle='#adbdc5';c.fillRect(403,207,79,10)
    for(let x=498;x<580;x+=26)c.fillRect(x,226,17,9)
    c.fillStyle='#ffdd10';c.fillRect(566,236,9,14)
    c.strokeStyle='#fff6';c.lineWidth=2
    for(let k=1;k<3;k++){c.beginPath();c.moveTo(w*k/3,0);c.lineTo(w*k/3,h);c.moveTo(0,h*k/3);c.lineTo(w,h*k/3);c.stroke()}
    c.strokeStyle='#ffe700';c.strokeRect(390,199,120,120)
    c.fillStyle='#fff';c.font='bold 26px Consolas, monospace'
    c.fillText('FRAME  /  01',26,36);c.fillText('RAW',790,36)
    c.fillStyle='#ff4b33';c.beginPath();c.arc(749,36,9,0,TAU);c.fill()
  },false)
  image(g,lcd,-.31,-.12,-1.221,2.63,1.5,PI).name='display'
  // 背屏处于回放时，读数跟照片走。前镜组仍会响应之后手调的光圈。
  let playback
  const reading=value=>{
    value=playback??value
    const {image}=lcd.map
    const c=image.getContext('2d')
    c.fillStyle='#111519';c.fillRect(0,450,900,68)
    c.fillStyle='#fff';c.font='bold 26px Consolas, monospace'
    c.fillText('A     1/'+exposureSpeed(value)+'     F'+value.toFixed(1)+'     ISO 200',28,483)
    lcd.map.needsUpdate=true
  }
  reading(2.8)
  box(g,glazing(true),-.31,-.12,-1.228,2.701,1.578,.033,.016)
  box(g,m.black,-1.6,.89,-1.142,.76,.42,.195,.05)
  box(g,m.glass,-1.6,.89,-1.244,.59,.286,.03,.015)
  box(g,m.rubber,1.76,.32,-1.096,.33,1.62,.21,.075)
  for(let i=0;i<5;i++)box(g,m.charcoal,1.76,.18+i*.12,-1.204,.22,.04,.02,.007)
  drum(g,m.black,1.413,-.2,-1.105,.25,.12)
  drum(g,m.steel,1.413,-.2,-1.169,.229,.01)
  drum(g,m.charcoal,1.413,-.2,-1.182,.194,.02)
  drum(g,m.polar,1.413,-.2,-1.216,.097,.06)
  for(let i=0;i<4;i++){
    box(g,i===0?m.yellow:m.charcoal,1.397,.31+i*.195,-1.113,.28,.14,.14,.045)
    box(g,m.dark,-.93+i*.42,.951,-1.093,.32,.13,.104,.04)
  }
  bars(g,1.45,-.75,-1.068,.39,.13,'#bbb',PI)
  const review=(pixels,fNumber)=>{
    const ctx=lcd.map.image.getContext('2d')
    ctx.putImageData(pixels,0,0)
    playback=fNumber
    reading(fNumber)
  }
  return {reading,review}
}
function lensGroup(root,x,y){
  const mount=makePart(root,0,0,.22), barrel=makePart(root,0,0,.94), front=makePart(root,0,0,1.94)
  ring(mount,m.alum,x,y,.101,1.044,.766,.126,.02)
  ring(mount,m.charcoal,x,y,.197,.997,.796,.131,.02)
  ring(mount,m.yellow,x,y,.265,.982,.87,.034)
  ring(mount,m.black,x,y,.239,.872,.742,.102,.012)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+.13
    box(mount,m.steel,x+.749*sin(a),y+.749*cos(a),.285,.4,.091,.062,.01,-a)
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4+.15
    screw(mount,x+.952*sin(a),y+.952*cos(a),.28,.027)
  }
  ring(barrel,m.black,x,y,.436,.963,.772,.352,.017)
  ring(barrel,m.titanium,x,y,.337,.969,.81,.041)
  ring(barrel,m.charcoal,x,y,.575,1.001,.813,.26,.021)
  for(let i=0;i<2;i++)ring(barrel,m.steel,x,y,.51+i*.14,1.007,.99,.015)
  for(let i=0;i<30;i++){
    const a=i*TAU/30
    box(barrel,i===0?m.yellow:m.polar,x+1.002*sin(a),y+1.002*cos(a),.582,.014,.01,i%5?.052:.104,0,-a)
  }
  ring(barrel,m.dark,x,y,.869,.958,.735,.35)
  for(let i=0;i<42;i++){
    const a=i*TAU/42
    box(barrel,i%7?m.ivory:m.yellow,x+.967*sin(a),y+.967*cos(a),.862,.012,.011,i%7?.029:.069,0,-a)
  }
  ring(barrel,m.titanium,x,y,.775,.978,.88,.096)
  ring(barrel,m.yellow,x,y,.921,.968,.94,.046)
  ring(barrel,m.black,x,y,.984,.978,.856,.06)
  shift(front,0,0,-.657)
  ring(front,m.rubber,x,y,1.219,1.016,.792,.414,.038)
  ribs(front,m.charcoal,x,y,1.224,1.016,.364,104,HALF,.029,.021)
  shift(front,0,0,.902)
  ring(front,m.titanium,x,y,1.455,1.007,.812,.087,.015)
  ring(front,m.chrome,x,y,1.508,.974,.72,.025,.006)
  shift(front,0,0,1.41)
  ring(front,m.black,x,y,1.566,.955,.662,.106,.022)
  ring(front,m.steel,x,y,1.615,.939,.919,.015,.004)
  ring(front,m.dark,x,y,1.625,.925,.668,.026,.004)
  shift(front,0,0,.872)
  for(let i=0;i<4;i++)ring(front,i===1?m.titanium:m.black,x,y,1.62-.039*i,.682-.046*i,.636-.046*i,.043)
  ring(front,m.brass,x,y,1.536,.571,.55,.024)
  shift(front)
  const adjust=coating(front,x,y,1.484,.526)
  shift(front,0,0,1.417)
  const nameplate=texture(768,768,(c,w)=>{
    c.translate(w/2,w/2);c.textAlign='center'
    c.fillStyle='#f4f4ed';c.font='bold 32px Arial'
    const around=(label,from,step,r=304)=>{
      c.save();c.rotate(from)
      for(const ch of label){
        c.save();c.translate(0,-r);if(step<0)c.rotate(PI);c.fillText(ch,0,0);c.restore()
        c.rotate(step)
      }
      c.restore()
    }
    around('FIELD OPTICS    35mm   1:1.4',-1.18,.085)
    around('ASPH.   /   F–35   Ø 52',4.18,-.091)
    c.fillStyle='#ffdf00';c.fillRect(-325,-8,42,16);c.fillRect(286,-8,42,16)
  })
  image(front,nameplate,x,y,1.641,2,2)
  for(let i=0;i<120;i++){
    const a=TAU*i/120
    box(front,i%10?m.titanium:m.alum,x+.883*sin(a),y+.883*cos(a),1.641,.007,i%10?.019:.044,.006,0,-a)
  }
  shift(front,0,0,1.79)
  for(const s of [-1,1])screw(front,x+.713*s,y-.31,1.643,.023)
  return adjust
}

export function frame(){
  const root=new T.Group(),body=makePart(root,0,0,-.7),grip=makePart(root,-.62,0,-.7)
  const top=makePart(root,0,.64,-.7),back=makePart(root,0,0,-1.56)
  // 白色合金外壳，底板沿边缘露出暗色接缝。
  box(body,m.rubber,0,-.022,-.506,4.22,2.175,1.097,.14)
  box(body,m.polar,0,-.174,-.472,4.216,1.8,1.108,.14)
  box(body,m.steel,0,-1.081,-.49,4.20,.187,1.099,.073)
  box(body,m.dark,0,-1.169,-.493,4.01,.07,.983,.034)
  box(body,m.black,-.41,-1.193,-.5,1.2,.034,.717,.017)
  drum(body,m.chrome,.651,-1.216,-.51,.154,.055,0)
  drum(body,m.black,.651,-1.248,-.51,.095,.014,0)
  for(const s of [-1,1]){
    const x=s*2.114
    box(body,m.titanium,x,.487,-.48,.13,.362,.32,.058)
    const hook=ring(body,m.alum,x+s*.126,.484,-.48,.146,.078,.092,.016)
    hook.rotation.x=HALF
    screw(body,s*1.899,.508,.087,.044)
    screw(body,s*1.87,-.886,.085,.041)
  }
  box(body,m.charcoal,2.112,-.319,-.523,.044,1.065,.679,.021)
  box(body,m.dark,2.139,-.319,-.523,.023,.986,.558,.012)
  label(body,'I/O','#ccc',2.154,-.076,-.51,.23,.104,HALF)
  for(let i=0;i<4;i++)box(body,m.titanium,2.157,-.35-.063*i,-.512,.016,.021,.337)
  // 传感器和卡口内部，在分解视图中可见。
  const x=.28,y=-.09
  drum(body,m.black,x,y,.085,.878,.082)
  drum(body,m.alum,x,y,.125,.833,.023)
  drum(body,m.dark,x,y,.142,.772,.023)
  box(body,m.steel,x,y,.162,.978,.684,.04,.015)
  box(body,m.glass,x,y,.194,.883,.589,.04,.012)
  box(body,m.titanium,x+.791,y,.214,.09,.293,.092,.018)
  for(const sign of [-1,1])box(body,m.brass,x+sign*.466,y,.193,.016,.495,.024,.006)
  for(let i=0;i<4;i++)screw(body,x+(i%2?-.526:.526),y+(i>1?.371:-.371),.169,.028)
  for(let i=0;i<8;i++)drum(body,m.brass,x+(i-3.5)*.067,y-.532,.168,.021,.018,HALF,12)
  // 手柄和联接带。
  box(grip,m.black,-1.43,-.179,.101,1.171,1.731,.291,.139)
  for(const y of [.411,-.677]){
    drum(grip,m.steel,-1.64,y,.256,.12,.075)
    ring(grip,m.brass,-1.64,y,.296,.109,.073,.018,.002)
    screw(grip,-1.64,y,.312,.058)
  }
  shift(grip,-.256,0,.385)
  box(grip,m.grip,-1.662,-.193,.204,.81,1.724,.519,.184)
  for(let i=0;i<27;i++){
    const row=i%2===1
    box(grip,row?m.black:m.charcoal,-1.678,.508-i*.054,.465,.44,.021,.022,.006,-.18)
  }
  shift(grip,.152,0,.721)
  box(grip,m.yellow,-1.146,-.183,.267,.172,1.692,.103,.045)
  label(grip,'YH–01','#151616',-1.145,.273,.321,.496,.115,0,0,-HALF)
  shift(grip,.152,0,1.014)
  box(grip,m.steel,-1.151,-.67,.334,.187,.25,.101,.027)
  shift(grip,.152,0,1.365)
  screw(grip,-1.15,-.668,.386,.052,1,m.charcoal)
  cord(body,m.yellow,[[-2.24,.48,-.51],[-2.434,.36,-.38],[-2.467,.105,-.247],[-2.393,-.16,-.246],[-2.32,-.22,-.359],[-2.247,.04,-.38],[-2.219,.44,-.503]],.024)
  // 闪光灯、测距窗和机顶旋钮。
  box(top,m.titanium,0,.719,-.493,4.226,.075,1.08,.037)
  shift(top,0,.139,0)
  box(top,m.enamel,0,.791,-.502,3.892,.047,.869,.02)
  for(let i=0;i<8;i++)box(top,m.brass,(i-3.5)*.392,.824,-.248,.203,.033,.079)
  shift(top,0,.408,0)
  box(top,m.ceramic,0,.981,-.496,4.237,.486,1.119,.089)
  shift(top,0,.646,0)
  box(top,m.alum,0,1.221,-.497,4.133,.053,1.061,.025)
  shift(top,0,.408,0)
  box(top,m.titanium,-1.432,.98,.071,1.036,.266,.055,.027)
  box(top,m.dark,-1.432,.98,.107,.97,.211,.026,.013)
  box(top,m.ivory,-1.503,.98,.127,.738,.158,.016,.008)
  for(let i=0;i<19;i++)box(top,m.polar,-1.826+i*.036,.98,.139,.021,.151,.014)
  drum(top,m.red,-1.001,.988,.13,.047,.026,HALF,24)
  box(top,m.black,1.512,.978,.077,.716,.32,.109,.042)
  box(top,m.titanium,1.512,.978,.145,.594,.276,.038,.019)
  shift(top,0,.408,.35)
  box(top,m.glass,1.512,.978,.167,.531,.226,.023,.011)
  shift(top,0,.408,0)
  box(top,m.charcoal,.908,.977,.065,.341,.259,.062,.03)
  box(top,m.glass,.908,.977,.105,.26,.184,.021,.01)
  logo(body,1.657,.278,.086,.381)
  label(body,'FRAME','#1a1c20',1.662,-.006,.086,.51,.133)
  label(body,'F–01','#191a1a',1.67,-.174,.086,.283,.076)
  bars(body,1.647,-.755,.086,.424,.118)
  box(body,m.yellow,1.658,-.542,.089,.488,.09,.024)
  for(let i=0;i<4;i++)box(body,m.dark,1.495+i*.09,-.542,.104,.039,.094,.01,0,-.36)
  shift(top,0,.684,0)
  dial(top,-1.514,-.536,.345,1.25,m.yellow)
  shift(top,0,.684,0)
  dial(top,1.485,-.47,.398,1.25,m.charcoal)
  shift(top,0,.911,0)
  drum(top,m.black,-.869,1.286,-.733,.141,.089,0)
  drum(top,m.steel,-.869,1.329,-.733,.114,.042,0)
  box(top,m.charcoal,.066,1.281,-.619,.713,.073,.751,.024)
  for(const s of [-1,1]){
    box(top,m.alum,.066+s*.292,1.338,-.619,.116,.076,.689,.022)
    for(let i=0;i<3;i++)drum(top,m.brass,.066+s*.105,1.327,-.745+i*.126,.034,.032,0,24)
  }
  // 背屏拆下后可见的两列插座。装好时沉入背板的内侧。
  for(const s of [-1,1]){
    box(body,m.enamel,s*.944-.31,-.122,-1.051,.344,.948,.049,.021)
    for(let k=0;k<9;k++)box(body,m.brass,s*.944-.31,(k-4)*.082-.124,-1.08,.191,.034,.017,.005)
  }
  root.userData.fNumber=2.8
  Object.assign(root.userData,rearScreen(back))
  root.userData.aperture=lensGroup(root,x,y)
  return assemble(root)
}
