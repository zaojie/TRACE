import {cycle,animate,say,clean,popup,route} from './runtime.js'
import {settle} from './kinetics.js'

// 低配模式保留实物的装配关系。各页只提示当前方向确实看得到的地方。
const labels=['前','右','后','左','顶','底']
const notes=[
  [
    '横滑画面翻到相机正面，看看镜片下的光圈。也能从六面图直接选方向。',
    '从前面看，镀膜后的九片叶片围出通光孔。左边是握柄和机身挂带。',
    '镜筒朝左伸出。靠近挂耳下方的长方形盖板，标着 I/O。',
    '画框对准雪线的圆顶。六间防雪廊从山脚接到右侧的升降井。',
    '挂带穿过左边的金属环，背部略微凸出的是取景窗。',
    '两只滚花转盘之间是热靴。靠近后沿的两排触点藏在滑槽里。',
    '从底部看，长方形仓盖与圆形接口分居两侧。镜筒向前突出。'
  ],[
    '横滑翻图，看看透明壳里的磁带绕过了哪些导轮。也可以直接打开六面图。',
    'A 面朝上，左边带盘更满。两侧导轮让带基平直地贴着下沿经过。',
    '侧面有两条合缝。中间是深色框架，两面各压一块透明盖板。',
    'B 面朝上，较满的带盘来到右侧。可以对照轴孔和下沿的导轮。',
    '从左边看，侧边的定位块嵌在中框上。盖板外侧略微凸起的是轴圈。',
    '顶面两端各有一块凸起的卡舌，夹在盖板与中框之间。',
    '两边的角码保护导轮。中间留出一段带基，铜簧从背后托住压带垫。'
  ],[
    '横滑翻看终端的六个面，或者打开六面图，在顶视图里找一找两个拾音口。',
    '液晶屏下方是信号锁定键。看右下角的小孔阵列，扬声器藏在里面。',
    '连接开关在防滑条上方。右侧凸出机身的是电池外壳。',
    '电池上方标着解锁方向。顺着边缘可以看到扣位和两排防滑纹。',
    '锁定开关位于侧面上方，下方的挂绳从金属扣眼穿出。',
    '天线和音量旋钮之间有两枚独立的拾音口，分别接入左右声道。',
    '金属底托沿着机身的圆角收边。正面是扬声器，背后是可拆卸电池。'
  ],[
    '四个金属网轮支着仪器舱。点按或横滑浏览六个面，看看双目镜头和太阳翼。',
    '正面看到两组相机。高处是观测桅杆，前梁的两个小镜头朝向路面。',
    '右侧的前后轮通过连杆接入白色舱板下方，侧壁两处包有隔热层。',
    '车尾贴着条码，细桅杆与弯曲的通信盘朝两个方向伸出。',
    '左侧轮毂正对视线。看交错的轮辐和压着网胎的两圈金属轮缘。',
    '两片太阳翼在舱顶展开，电池片按六行七列组合。',
    '底梁架在四轮之间，转向节上伸出的两对拉杆连到车架。'
  ],[
    '内圈托住地球，月球沿最外侧刻度行走。六面图可以从上方看轮系。',
    '正面能看到地轴的倾角和金色子午圈。下方的小字标识仪器编号。',
    '右侧露出驱动旋钮、小轮和表圈下的间隙。',
    '背面的金属背圈和支座分别从上、下两端支承地轴。',
    '左视图里月球的支柱正好落在长臂上，与短臂的配重相对。',
    '从顶面看，大齿轮与小齿轮在刻度盘内侧啮合，月球臂指向其中一格。',
    '底板上一共四只减振脚，边缘是两圈材质不同的金属边。'
  ]
]
export const paperNote=(model,i)=>notes[model][i+1]
export const paperName=i=>i<0?'静态预览':labels[i]+'视图'

// 入口与六面展开图共用选中状态。鼠标、触摸、键盘一次只翻一张，首尾相接。
export function album(view,proof,original,show){
  let start=null,skip=false,n=-1,job
  const active=()=>route()==='projects'&&!popup()&&!clean()&&view.classList.contains('fallback')
  function caption(index,title){
    n=index
    job?.cancel()
    view.setAttribute('aria-label',title+'，'+paperName(n)+'。点按或横滑翻图，也可按 A 或 D。')
  }
  function turn(delta){
    if(!active())return
    show(cycle(n+1+delta,7)-1,true)
    say(paperName(n))
    job=animate(n<0?original:proof,[
      {opacity:0,translate:delta*22+'px 0',scale:'.96'},
      {opacity:1,translate:'0 0',scale:'1'}
    ],363,0,settle)
  }
  view.addEventListener('keydown',e=>{
    if(!active()||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(!['enter',' ','a','d'].includes(key))return
    e.preventDefault()
    turn(key==='a'?-1:1)
  })
  view.addEventListener('pointerdown',e=>{
    if(!active()||e.button)return
    skip=!e.isPrimary
    if(skip){start=null;return}
    start=[e.pointerId,e.clientX,e.clientY]
    view.setPointerCapture(e.pointerId)
  })
  view.addEventListener('pointerup',e=>{
    if(start?.[0]!==e.pointerId)return
    const dx=e.clientX-start[1],dy=e.clientY-start[2]
    start=null
    skip=Math.hypot(dx,dy)>12
    if(Math.abs(dx)>Math.max(26,Math.abs(dy)*1.17))turn(dx<0?1:-1)
  })
  view.addEventListener('pointercancel',()=>{start=null;skip=true})
  view.addEventListener('click',e=>{
    if(clean()){window.dispatchEvent(new Event('showcontrols'));return}
    if(e.detail===0||!skip)turn(1)
    skip=false
  })
  return caption
}
