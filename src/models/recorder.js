import siteConfig from '../../site.config.json' with {type:'json'}
import * as T from 'three'
import {HALF,TAU,assemble,bars,box,cord,drum,image,label,logo,makePart,m,ring,screw,texture} from '../solids.js'
import {drive,head,needleX,reel,teeth} from './paper-path.js'
import {paper} from './paper-web.js'
import {columnDial,carriageFraction} from './column-dial.js'
import {sample} from '../harmonics.js'
import {stations} from '../region.js'

const color='#15191d',yellow='#ffe518'
function monitor(g){
  box(g,m.black,-.36,-.053,1.083,1.945,.753,.125,.083)
  box(g,m.titanium,-.36,-.053,1.144,1.857,.665,.035,.055)
  box(g,m.glass,-.36,-.053,1.167,1.792,.603,.026,.038)
  const mat=texture(840,270,()=>{},false)
  image(g,mat,-.36,-.053,1.182,1.678,.513)
  const ctx=mat.map.image.getContext('2d')
  // 用与纸面信号相同的基波和泛音。示波线保持相位，游标与实物字车重合。
  function draw(site,{x,hit,lag,press,response}){
    const at=carriageFraction(x),impulse=Math.max(hit,Math.abs(response),Math.min(1,5*lag),press)
    const c=ctx
    c.fillStyle='#12191c';c.fillRect(0,0,840,270)
    c.fillStyle='#404845'
    for(let x=295;x<838;x+=18)for(let y=22;y<265;y+=18)c.fillRect(x,y,3,3)
    c.fillStyle=yellow;c.textAlign='left'
    c.font='bold 165px monospace';c.fillText(stations[site].code,21,103)
    c.font='bold 43px monospace';c.fillText('LINE',32,221)
    c.fillRect(238,14,5,244)
    const path=t=>132-85*sample(site,t*TAU*2)
    const ix=284+512*at
    c.strokeStyle=yellow;c.lineWidth=9;c.lineJoin='round'
    c.beginPath()
    for(let i=0;i<=216;i++)c.lineTo(284+512*i/216,path(i/216))
    c.stroke()
    if(impulse>.001){
      c.globalAlpha=impulse
      c.fillStyle='#ffe43348';c.fillRect(ix-13,21,26,220)
      c.fillStyle=yellow;c.fillRect(ix-2,29,4,205)
      c.fillStyle='#fffbe4'
      c.beginPath();c.arc(ix,path(at),14,0,TAU);c.fill()
      c.globalAlpha=1
    }
    c.fillStyle='#121a22a1'
    for(let i=0;i<270;i+=5)c.fillRect(0,i,840,1)
    mat.map.needsUpdate=true
  }
  return draw
}
function spool(g){
  // 卷芯、压盘和辐条同轴转动，支架固定在机壳上。
  drum(g,m.ceramic,0,0,0,reel.r-.002,2.161,HALF,80)
  for(const dir of [-1,1]){
    for(let i=0;i<12;i++)ring(g,m.ivory,0,0,dir*1.081,.45-i*.025,.446-i*.025,.008,.001,HALF,54)
    ring(g,m.charcoal,0,0,dir*1.106,.514,.429,.053)
    drum(g,m.rubber,0,0,dir*1.148,.28,.106)
    ring(g,m.alum,0,0,dir*1.189,.222,.15,.038)
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      box(g,m.charcoal,Math.sin(a)*.356,Math.cos(a)*.356,dir*1.124,.072,.232,.038,.012,-a)
    }
    drum(g,m.alum,0,0,dir*1.303,.114,.253)
    drum(g,m.yellow,0,0,dir*1.431,.218,.135)
    box(g,m.black,0,.165,dir*1.502,.047,.101,.01,.004)
    for(const v of [-1,1])box(g,m.steel,v*.038,0,dir*1.535,.021,.088,.018,.004,.64)
    box(g,m.yellow,0,.469,dir*1.133,.088,.061,.018,.004)
    drum(g,m.dark,0,0,dir*1.5,.111,.035)
    drum(g,m.alum,0,0,dir*1.519,.076,.018)
    for(let i=0;i<32;i++){
      const a=i*TAU/32
      box(g,m.yellow,Math.sin(a)*.211,Math.cos(a)*.211,dir*1.427,.032,.029,.108,0,-a)
    }
  }
}

function chassis(body){
  // 两层喷砂外壳、弹性脚垫、散热格栅和提手。
  for(const x of [-1.24,1.24])for(const z of [-.746,.746]){
    box(body,m.rubber,x,-.925,z,.59,.166,.49,.068)
    box(body,m.steel,x,-.849,z,.61,.055,.49,.023)
  }
  box(body,m.dark,0,-.708,-.044,3.492,.321,2.159,.114)
  box(body,m.steel,0,-.55,-.036,3.475,.114,2.154,.038)
  box(body,m.polar,0,-.068,-.04,3.476,.885,2.159,.151)
  box(body,m.black,0,.321,-.045,3.444,.119,2.13,.042)
  box(body,m.ceramic,0,.424,-.05,3.464,.181,2.13,.057)
  // 面板，电源指示灯和有刻度的按键。
  box(body,m.charcoal,0,-.055,1.001,3.262,.842,.171,.081)
  for(const x of [-1.528,1.528])for(const y of [-.345,.235])screw(body,x,y,1.089,.045)
  for(let i=0;i<3;i++)drum(body,m.black,.716,-.24+i*.184,1.106,.067,.062)
  drum(body,m.light,.716,.128,1.142,.043,.015)
  label(body,'FIELD RECORDER   /   '+siteConfig.name, '#eff1ec',-.74,-.694,1.041,1.191,.114)
  bars(body,.996,-.694,1.041,.681,.114,'#f5f4e7')
  for(const side of [-1,1]){
    const x=side*1.734
    box(body,m.titanium,x,-.077,-.04,.058,.614,1.552,.024)
    box(body,m.dark,x+side*.041,-.082,-.04,.038,.56,1.503,.018)
    for(let i=0;i<13;i++)box(body,m.steel,x+side*.071,-.086,-.672+i*.106,.047,.466,.052,.016)
    for(let i=0;i<5;i++)box(body,m.rubber,x+side*.022,-.699,-.79+i*.377,.041,.188,.229,.015)
    for(const z of [-.714,.637]){
      box(body,m.rubber,side*1.68,-.092,z,.245,1.099,.159,.062)
      box(body,m.yellow,side*1.718,.403,z,.202,.203,.174,.035)
    }
    // 顶盖防磨条及卷纸支座。
    box(body,m.dark,side*1.53,.52,-.115,.214,.092,1.833,.038)
    for(const z of [-.918,.726])drum(body,m.alum,side*1.53,.572,z,.064,.038,0)
    box(body,m.charcoal,side*1.312,.79,reel.z,.163,.627,.673,.068)
    drum(body,m.titanium,side*1.305,reel.y,reel.z,.335,.176).rotation.set(0,0,-HALF)
    drum(body,m.dark,side*1.374,reel.y,reel.z,.303,.06,0,48).rotation.z=HALF
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      box(body,i?m.steel:m.light,side*1.406,reel.y+.274*Math.cos(a),reel.z+.274*Math.sin(a),.009,.042,.014).rotation.x=a
    }
    box(body,m.alum,side*1.307,.584,-.627,.226,.127,.756,.042)
  }
  // 右侧钢制护环和带织纹的指示带。
  for(const z of [-.66,.576])drum(body,m.steel,1.81,.025,z,.127,.262).rotation.set(0,0,-HALF)
  cord(body,m.chrome,[[1.875,.025,-.66],[2.06,.025,-.66],[2.124,.025,-.532],[2.124,.025,.455],[2.06,.025,.576],[1.875,.025,.576]],.053)
  box(body,m.yellow,2.129,.025,-.034,.162,.183,.724,.037)
  label(body,siteConfig.name,color,2.212,.025,-.035,.53,.117,HALF)
  logo(body,-1.569,.431,1.018,.136)
}

// 输纸轴两端是八齿牵引轮。牵引齿正好落在纸边的模切孔，侧边手轮可看出转向。
function tractor(g){
  drum(g,m.rubber,0,0,0,drive.r-.003,2.165,HALF,56)
  for(const side of [-1,1]){
    const x=side*1.002
    drum(g,m.steel,0,0,x,drive.r-.001,.093,HALF,40)
    drum(g,m.alum,0,0,side*1.139,.11,.245,HALF,32)
    drum(g,m.charcoal,0,0,side*1.265,.181,.103,HALF,48)
    ring(g,m.brass,0,0,side*1.319,.151,.103,.02,.005,HALF,40)
    drum(g,m.steel,0,0,side*1.328,.083,.046,HALF,24)
    for(let i=0;i<teeth;i++){
      const a=(i+.5)*TAU/teeth
      drum(g,m.ceramic,-drive.r*Math.cos(a),drive.r*Math.sin(a),x,.014,.034,0,10,.018).rotation.z=HALF-a
    }
    for(let i=0;i<24;i++){
      const a=i*TAU/24
      box(g,i===1?m.yellow:m.steel,.179*Math.sin(a),.179*Math.cos(a),side*1.265,.02,.019,.095,0,-a)
    }
    box(g,m.yellow,0,.113,side*1.339,.04,.116,.024,.004)
  }
}

function bed(g,lift){
  box(g,m.steel,0,.524,.535,2.796,.081,.835,.043)
  box(g,m.black,0,.555,.51,2.59,.047,.766,.013)
  box(g,m.charcoal,0,.889,head.z-.024,2.182,.115,.041,.01)
  // 色带在纸面与撞针之间，墨槽外露，上下两根金属导杆不跟着字车跑。
  box(g,m.charcoal,0,.669,.494,2.139,.181,.033,.009)
  box(g,m.alum,0,.749,.517,2.116,.024,.035,.006)
  box(lift,m.rubber,0,0,head.z+.016,2.237,.076,.015,.004)
  box(lift,m.red,0,-.032,head.z+.023,2.16,.01,.003)
  for(const side of [-1,1])box(lift,m.alum,side*1.097,0,head.z+.031,.062,.104,.022,.006)
  for(const [y,z,r] of [[.68,.65,.034],[.802,.65,.024],[.591,.816,.016]]){
    drum(g,m.chrome,0,y,z,r,2.46,0,32).rotation.z=-HALF
  }
  for(const side of [-1,1]){
    const x=side*1.16
    // 齿轴支承、可拆压纸夹和导轨机械止位。
    box(g,m.charcoal,x,.682,.341,.106,.34,.38,.03)
    box(g,m.titanium,x,.72,.652,.171,.335,.346,.04)
    box(g,m.rubber,side*1.126,.862,.495,.103,.161,.156,.015)
    box(g,m.alum,side*1.115,.951,.489,.117,.028,.173,.011)
    box(g,m.yellow,x,.879,.708,.145,.061,.156,.016)
    for(const y of [.68,.802]){
      drum(g,m.black,side*1.078,y,.65,.049,.069,0,20).rotation.z=HALF
      screw(g,x,y,.827,.029)
    }
    for(let i=0;i<4;i++)box(g,m.steel,x-.046+i*.031,.91,.731,.011,.006,.067)
  }
  // 钢尺和黄色归零标。实物只标出 16 个印位。
  box(g,m.charcoal,0,.571,.912,2.53,.102,.145,.018)
  box(g,m.alum,0,.625,.91,2.331,.009,.108,.003)
  for(let i=0;i<31;i++){
    const x=needleX(i*.5)
    box(g,m.dark,x,.632,.908,.009,.004,i%2?.027:i%8?.051:.09)
  }
  for(const side of [-1,1]){
    box(g,m.yellow,side*1.013,.634,.91,.238,.016,.116,.004)
    for(let i=-1;i<2;i++)box(g,m.black,side*1.013+i*.06,.644,.91,.03,.006,.116).rotation.y=-.39
  }
}

// 黄移标与滑架沿 x 平移。撞针组件单独沿 z 做短行程，回位簧在两侧护片之间。
function printHead(truck,hammer){
  for(const y of [.68,.802]){
    drum(truck,m.titanium,0,y,.65,.059,.313,0,32).rotation.z=HALF
    for(const x of [-.143,.143])drum(truck,m.alum,x,y,.65,.061,.02,0,32).rotation.z=HALF
  }
  box(truck,m.black,0,.755,.718,.219,.214,.145,.017)
  box(truck,m.yellow,0,.736,.804,.214,.155,.062,.023)
  for(const x of [-.08,.08])screw(truck,x,.733,.837,.018)
  box(truck,m.black,0,.729,.836,.09,.04,.005,.003)
  box(truck,m.light,0,.729,.84,.054,.015,.005)
  box(truck,m.charcoal,0,.89,.76,.214,.116,.233,.026)
  for(const x of [-.099,.099]){
    box(truck,m.steel,x,.904,.704,.02,.116,.144,.006)
    box(truck,m.yellow,x,.941,.704,.026,.019,.123,.004)
  }
  box(hammer,m.brass,0,0,-.076,.081,.071,.162,.017)
  box(hammer,m.black,0,0,-.161,.071,.079,.025,.006)
  box(hammer,m.alum,0,.012,.024,.131,.119,.122,.012)
  box(hammer,m.yellow,0,.095,-.021,.141,.079,.214,.011)
  // 读线的缺口指向纸面上的下一格，金属芯后行程止于色带。
  box(hammer,m.dark,0,.136,.004,.021,.004,.131)
  box(hammer,m.yellow,0,.032,.203,.105,.136,.071,.014)
  box(hammer,m.steel,0,.032,.155,.047,.075,.095,.012)
  box(hammer,m.rubber,0,.029,.24,.039,.082,.006)
}

export function recorder(){
  const model=new T.Group()
  const body=makePart(model),roller=makePart(model),key=makePart(model)
  const cog=makePart(model),truck=makePart(model),hammer=makePart(model)
  const lift=makePart(model)
  for(const part of [key,truck,hammer,lift])part.userData.moving=true
  chassis(body);bed(body,lift);tractor(cog);spool(roller);printHead(truck,hammer)
  roller.position.set(0,reel.y,reel.z);roller.rotation.y=HALF
  cog.position.set(0,drive.y,drive.z);cog.rotation.y=HALF
  const screen=monitor(body)
  const dial=columnDial(model,body,key)
  const status=(y,color,emission)=>{
    const lamp=m.enamel.clone()
    lamp.color.setHex(color);lamp.emissive.setHex(emission)
    return drum(body,lamp,.716,y,1.142,.043,.015)
  }
  const motor=status(-.24,0x872804,0xff6c04),needle=status(-.056,0x183331,0x84ffdc)
  assemble(model)
  const sheet=paper(model)
  function pose({x=needleX(0),feed=0,lag=0,flick=0,press=0,hit=0,impacts,time,driveAngle=0,reelAngle=0}={}){
    cog.rotation.z=driveAngle
    roller.rotation.z=reelAngle
    truck.position.x=x
    lift.position.y=head.y-.096*(1-Math.min(1,hit*1.55))
    hammer.position.set(x,head.y+.014*(1-hit),.748-.092*hit)
    dial(x,press)
    motor.material.emissiveIntensity=.04+2.5*Math.max(press,Math.min(1,lag*5))
    needle.material.emissiveIntensity=.015+1.64*hit
    sheet.feed(feed,lag,flick,impacts,time)
  }
  pose()
  return {model,screen,sheet,pose}
}
