import * as T from 'three'
import {shift} from '../solids.js'
import {m,PI,TAU,cos,sin,HALF,makePart,box,drum,ring,screw,logo,bars,image,mesh,texture,assemble,label} from '../solids.js'
import {glazing} from './glazing.js'
import {spoolX,spoolY,rollerX,rollerY,winding,rollerRadius,bottom,reelPath,coat,wind} from './reel-path.js'

function wheel(g,x,y,z,r){
  ring(g,m.vinyl,x,y,z,r,.348,.269,.006,HALF,128)
  ring(g,m.charcoal,x,y,z,.411,.29,.29)
  shift(g,0,0,.204)
  ring(g,m.yellow,x,y,z,.388,.302,.298)
  ring(g,m.steel,x,y,z,.342,.239,.318)
  shift(g,0,0,.79)
  ring(g,m.ceramic,x,y,z,.308,.205,.382)
  for(const s of [-1,1]){
    shift(g,0,0,s*.027)
    for(let i=0;i<15;i++){
      const radius=.421+(r-.43)*i/14
      // 面线代替重复的整圈实体，跟随内外卷径改变间距。
      mesh(g,new T.RingGeometry(radius-(i%4?.005:.007),radius,112),i%4?m.magnet:m.titanium,x,y,z+s*.135,0,s>0?0:PI)
    }
    shift(g,0,0,s*.274)
    ring(g,m.alum,x,y,z+s*.148,.397,.389,.006,0)
    ring(g,m.steel,x,y,z+s*.147,r+.009,r-.005,.009,.003,HALF,112)
    for(let i=0;i<3;i++){
      const a=i*TAU/3+(x>0?.19:.44)
      const turn=(r-.44)/2,p=.421+turn
      box(g,m.charcoal,x+p*sin(a),y+p*cos(a),z+s*.151,.04,turn*2,.013,.004,-a)
      box(g,m.yellow,x+(r-.045)*sin(a),y+(r-.045)*cos(a),z+s*.16,.062,.059,.01,0,-a)
    }
  }
  shift(g,0,0,.79)
  for(let i=0;i<6;i++){
    const a=i*TAU/6+(x>0?.19:.44),k=a+TAU/12
    box(g,m.ceramic,x+.189*sin(k),y+.189*cos(k),z,.083,.103,.357,.014,-k)
    for(const s of [-1,1]){
      drum(g,m.dark,x+.266*sin(a),y+.266*cos(a),z+s*.19,.018,.014,HALF,18)
      box(g,m.charcoal,x+.369*sin(a),y+.369*cos(a),z+s*.15,.051,.017,.007,0,-a)
    }
  }
}

function windowSheet(g,d){
  const outline=new T.Shape()
  outline.moveTo(-2.129,-1.392)
  outline.lineTo(-2.129,1.392);outline.lineTo(2.129,1.392)
  outline.lineTo(2.129,-1.392);outline.closePath()
  const open=(x,y,r)=>{
    const cut=new T.Path()
    cut.absarc(x,y,r,0,TAU,false)
    outline.holes.push(cut)
  }
  for(const s of [-1,1]){
    open(s*spoolX,spoolY,.297)
    open(s*.641,-1.218,.079);open(s*1.124,-1.213,.104)
  }
  const pane=new T.ExtrudeGeometry(outline,{depth:.043,bevelSegments:2,bevelSize:.005,bevelThickness:.005,curveSegments:36})
  mesh(g,pane,glazing(),0,0,d*.314-.0215)
}

function shell(g,d){
  const x=2.18,y=1.415,z=.314*d
  shift(g,0,0,d*.29)
  windowSheet(g,d)
  shift(g)
  for(const s of [-1,1]){
    box(g,m.titanium,s*(x-.068),0,z*.79,.166,2.87,.232,.074)
    box(g,m.titanium,0,s*(y-.049),z*.79,4.30,.144,.244,.071)
    box(g,m.ivory,s*(x-.088),0,z,.108,2.759,.062,.024)
    box(g,m.ivory,0,s*(y-.069),z,4.215,.092,.064,.029)
    for(const v of [-1,1]){
      shift(g)
      drum(g,m.titanium,s*1.989,v*1.237,z,.148,.104,HALF,40)
      shift(g,0,0,d*.937)
      screw(g,s*1.989,v*1.237,z+.05*d,.081,d,m.alum)
    }
    shift(g)
    for(let i=0;i<14;i++)box(g,m.steel,s*2.064,(i-6.5)*.081,z+.036*d,.072,.023,.026,.007)
    // 真正的轴孔、透明盖板内侧的限位圈和外侧凸起的防刮环。
    shift(g,0,0,d*.307)
    ring(g,m.enamel,s*spoolX,spoolY,d*.255,.335,.291,.099)
    shift(g,0,0,d*.575)
    ring(g,m.steel,s*spoolX,spoolY,d*.341,.333,.3,.019,.004)
    ring(g,m.black,s*spoolX,spoolY,d*.344,.346,.331,.011,.002)
    for(const [cx,cy,r]of [[.641,-1.218,.079],[1.124,-1.213,.104]]){
      ring(g,m.dark,s*cx,cy,d*.29,r+.057,r-.006,.172,.013)
      ring(g,m.alum,s*cx,cy,d*.379,r+.025,r,.02,.006)
    }
    shift(g)
    for(let i=0;i<6;i++)box(g,m.charcoal,s*(1.506+i*.053),-1.167,.379*d,.024,.276,.042,.009,-.22*s)
  }
  // 读数窗两面各有一条，紧贴外壳表面。
  const scale=texture(632,212,(c,w,h)=>{
    c.fillStyle='#f2f3ed';c.font='bold 61px Arial';c.textAlign='center'
    for(let i=0;i<=12;i++){
      const x=76+i*40
      if(i%6===0)c.fillText(String(i*50/6),x,54)
      c.fillRect(x-4,i%3?126:103,8,i%3?52:91)
    }
  })
  shift(g,0,0,d*.298)
  image(g,scale,0,-.36,d*.344,.718,.252,d===1?0:PI)
}
function tapeLabel(g,side){
  const sticker=texture(1536,272,(c,w,h)=>{
    c.fillStyle='#edede8';c.fillRect(0,0,w,h)
    c.fillStyle='#111215';c.fillRect(0,0,243,h)
    c.font='900 252px Arial';c.fillStyle='#ffdc00';c.fillText(side===1?'A':'B',31,149)
    c.fillStyle='#14161b';c.font='900 85px Arial'
    c.fillText('FIELD  /  TAPE',290,80)
    c.fillRect(290,137,830,6)
    c.font='bold 52px Consolas, monospace'
    c.fillText('STEREO   2 × 45 MIN',292,200)
    c.fillStyle='#ffdb00';c.fillRect(1165,0,371,h)
    c.font='900 164px Arial';c.fillStyle='#131419';c.fillText('90',1286,106)
    c.font='900 38px Arial';c.fillText('TYPE II   CrO',1209,220)
    const sub=1210+c.measureText('TYPE II   CrO').width
    c.font='900 24px Arial';c.fillText('2',sub,234)
    c.beginPath();c.moveTo(1186,140);c.lineTo(1186,49);c.lineTo(1248,94);c.fill()
  },false)
  box(g,m.ceramic,0,.98,.355*side,3.66,.644,.042,.013)
  image(g,sticker,0,.98,.377*side,3.65,.633,side===1?0:PI)
  box(g,m.ivory,0,.662,.361*side,3.65,.061,.019)
  const slip=texture(1400,32,(c,w,h)=>{
    c.fillStyle='#22252d';c.fillRect(0,0,w,h)
    c.fillStyle='#ffdb00'
    for(let i=0;i<36;i++){
      c.beginPath();c.moveTo(i*40,0);c.lineTo(i*40+22,0);c.lineTo(i*40+4,h);c.lineTo(i*40-18,h);c.fill()
    }
  },false)
  image(g,slip,0,.595,side*.346,3.62,.083,side===1?0:PI)
  box(g,m.black,0,-.842,.32*side,3.514,.317,.11,.035)
  label(g,'YH–02   /   ANALOG ARCHIVE','#f1f2ed',0,-.84,.382*side,1.706,.126,side===1?0:PI)
  bars(g,-1.346*side,-.834,.381*side,.543,.154,'#d6dadc',side===1?0:PI)
  logo(g,1.466*side,-.837,.385*side,.278,'#fafafa',side===1?0:PI)
}

function ribbon(g){
  const path=reelPath(),p=[],index=[],uv=[]
  for(let i=0;i<path.length;i++){
    const [x,y]=path[i],s=x<0?-1:1
    const onRoll=i===0||i===path.length-1
    const dx=x-s*(onRoll?spoolX:rollerX),dy=y-(onRoll?spoolY:rollerY)
    const d=coat/Math.hypot(dx,dy)
    for(const k of [0,1])for(const side of [-1,1]){
      p.push(x+k*dx*d,y+k*dy*d,side*.1345)
      uv.push(i/path.length,side*.5+.5)
    }
    if(i>0)for(const [a,b]of [[0,1],[1,3],[3,2],[2,0]]){
      const first=(i-1)*4
      index.push(first+a,first+b,first+4+b,first+a,first+4+b,first+4+a)
    }
  }
  const web=new T.BufferGeometry()
  web.setAttribute('position',new T.Float32BufferAttribute(p,3))
  web.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  web.setIndex(index)
  const crisp=web.toNonIndexed()
  crisp.computeVertexNormals()
  mesh(g,crisp,m.magnet,0,0,0)
  // 弹簧有温暖的黄铜色，平整的氧化物涂层保持深褐色。
  for(const s of [-1,1]){
    shift(g,s*.115,0,.11)
    drum(g,m.alum,s*rollerX,rollerY,0,rollerRadius,.308)
    shift(g,s*.115,0,-.367)
    drum(g,m.dark,s*rollerX,rollerY,0,.105,.384)
    for(const d of [-1,1]){
      shift(g,s*.115,0,d*.619)
      ring(g,m.steel,s*rollerX,rollerY,d*.161,.155,.101,.026,.005,HALF,40)
      shift(g,s*.115,0,d*.951)
      drum(g,m.yellow,s*rollerX,rollerY,d*.205,.059,.037)
      screw(g,s*rollerX,rollerY,d*.225,.034,d)
    }
    shift(g,0,0,-.456)
    // 磁头窗口后方的铜簧与两端定位柱。
    drum(g,m.black,s*.641,-.919,0,.088,.34)
    ring(g,m.brass,s*.641,-.919,0,.1,.088,.191,.003,HALF,36)
    box(g,m.brass,s*.512,-.981,0,.31,.016,.195,.007,.417*s)
  }
  box(g,m.brass,0,-1.04,0,.755,.019,.195,.007)
  box(g,m.ivory,0,bottom+.021,0,.324,.042,.24,.011)
  box(g,m.enamel,0,-.94,0,.75,.094,.285,.019)
  for(const s of [-1,1])box(g,m.enamel,s*.381,-.897,0,.077,.166,.285,.017)
}

export function tape(){
  const root=new T.Group(),tray=makePart(root),cover=makePart(root,0,.13,1.48)
  const back=makePart(root,0,0,-1.4),film=makePart(root,0,-.53,.09)
  const rollA=makePart(root,-.41,.55,.57),rollB=makePart(root,.45,.55,.57)
  shell(cover,1);shell(back,-1)
  shift(cover,0,0,.773)
  tapeLabel(cover,1);tapeLabel(back,-1)
  wheel(rollA,-spoolX,spoolY,0,winding[0]);wheel(rollB,spoolX,spoolY,0,winding[1])
  ribbon(film)
  root.userData.wind=time=>{
    const angles=wind(time)
    // 坐标已经含有分解位移。在每一帧中先放好两侧的转轴，再绕各自的中心旋转。
    for(let i=0;i<2;i++){
      const roll=i?rollB:rollA,a=angles[i]
      const x=i?spoolX:-spoolX,y=spoolY
      roll.rotation.z=a
      roll.position.x+=x*(1-cos(a))+y*sin(a)
      roll.position.y+=y*(1-cos(a))-x*sin(a)
    }
  }
  for(const s of [-1,1]){
    box(tray,m.dark,s*2.115,0,0,.13,2.788,.35,.045)
    box(tray,m.black,s*1.713,-1.367,0,.765,.136,.362,.038)
    box(tray,m.steel,s*1.664,1.263,0,.442,.283,.357,.05)
    box(tray,m.yellow,s*2.183,.636,0,.054,.56,.286,.02)
    box(tray,m.rubber,s*1.664,1.389,0,.27,.12,.261,.028)
    box(tray,m.charcoal,s*1.69,-1.246,0,.517,.22,.431,.03)
    for(const end of [-1,1])drum(tray,m.steel,s*1.989,end*1.237,0,.122,.467)
    // 横向加强筋和角码把上档固定在两边的立框上。
    box(tray,m.enamel,s*1.03,.903,0,1.878,.057,.422,.017)
    box(tray,m.enamel,s*1.96,.945,0,.22,.205,.422,.017)
    box(tray,m.titanium,s*1.613,.942,0,.288,.054,.422,.013,.266*s)
    for(const side of [-1,1]){
      box(tray,m.smoke,s*1.807,-.007,.242*side,.352,1.468,.031,.015)
      box(tray,m.dark,s*.843,.566,.226*side,1.296,.094,.062,.012)
      box(tray,m.enamel,s*1.001,-.815,.205*side,1.371,.129,.07,.014)
    }
  }
  box(tray,m.black,0,1.367,0,4.212,.136,.362,.038)
  box(tray,m.charcoal,0,1.18,0,2.621,.258,.37,.056)
  return assemble(root)
}
