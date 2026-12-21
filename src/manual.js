import {$,$$,animate,cycle,route,beep} from './runtime.js'
import {settle,snap} from './kinetics.js'
import {printMap} from './altitude.js'
import {insertSample} from './guide-art.js'

// 一页只解释所在场景和最接近的一层交互。桌面默认并排，小屏沿装订线翻面。
const guide=[
  [
    ['← →','沿线换站，点探索地形查看模型'],
    ['L','切换白模与线稿'],
    ['C','拆开地层，上下拖动调间距'],
    ['G O','开全线图，再切换俯视'],
    ['V','截取剖面，印成海报'],
    ['+ − 0','放大、缩小或回到全景']
  ],[
    ['← →','切换展品，拖动旋转'],
    ['+ −','缩放，按住 Shift 拖动平移'],
    ['C','分解展品，按 1 至 3 查看零件'],
    ['L R','点云显示与重置视角'],
    ['V','展开六面图，点选观察方向'],
    ['滑尺','调转角、方位或拆解行程']
  ],[
    ['← →','翻看八张海报，也可横拖'],
    ['空格','暂停或继续动图'],
    ['C','上滑拆版，下滑合版'],
    ['1 2 3','查看底纸、图形或字版'],
    ['X','打开大图，可保存图样'],
    ['Z','大图里开关校样镜，也可长按']
  ],[
    ['← →','换场景，滚轮切页，双击放大'],
    ['L  B','景深开关，海岸可换原画'],
    ['C','拖动分界线对照剪影'],
    ['V','拆开底片，按 1 至 4 看单层'],
    ['G R','构图网格与重置取景'],
    ['S','拍下画面，另存相纸']
  ],[
    ['J','打开信息终端'],
    ['站名','定位到记录所在的站点'],
    ['搜索','按日期或正文查找'],
    ['筛选','查看想法或吐槽'],
    ['滚动','沿时间线阅读'],
    ['Esc','退出搜索框或返回首页']
  ],[
    ['T','呼出转盘，右上角切换明暗'],
    ['N','展开导览，选中后回车'],
    ['↑ ↓','在首页和作品间切换'],
    ['M','开启或关闭界面音效'],
    ['J','打开信息终端'],
    ['Esc','退出当前视图或返回首页']
  ]
]
const gestures=[
  [
    ['拖动','单指转动，双指缩放，双击回正'],
    ['拖动标尺','沿线切换站点'],
    ['点站名','点当前站展开底片'],
    ['全线地形','切俯视或点站名定位'],
    ['模型工具','选分层，竖拖调整间距'],
    ['剖面制图','拖动剖切线，印成海报']
  ],[
    ['缩略图','点选要看的模型'],
    ['拖动','转模型或调节滑尺'],
    ['双指','缩放或平移画面'],
    ['分解零件','点编号，拖尺调间距'],
    ['视角工具','切换点云或查看六面图'],
    ['双击','回到初始视角']
  ],[
    ['左右滑','翻看八张海报'],
    ['上滑','分开三层印版'],
    ['下滑','合成整张海报'],
    ['印刷工具','调月相或前轮转角'],
    ['轻点','打开大图，可保存海报'],
    ['长按大图','移动校样镜查看细节']
  ],[
    ['缩略图','切换拍摄地点'],
    ['双指','捏合缩小，张开放大'],
    ['单指拖动','放大后移动取景范围'],
    ['取景工具','对照剪影，海岸可换原画'],
    ['拆片','逐层查看景物'],
    ['快门','拍下画面，另存相纸']
  ],[
    ['站名','查看随记所在的站点'],
    ['搜索','输入日期或正文片段'],
    ['筛选','切换想法或吐槽'],
    ['上下滑','阅读公开随记'],
    ['导航','切换其他栏目'],
    ['设置','调整音效和动效']
  ],[
    ['点导航','开转盘，可切换明暗'],
    ['拖动转盘','选栏目，点中心进入'],
    ['长按导航','滑向栏目，松手进入'],
    ['个人档案','点证件翻面'],
    ['站名','点站名回到全线图'],
    ['设置','调整音效和动效']
  ]
]
export function initManual(){
  const dialog=$('#settings')
  const sheet=$('.manual'),body=$('.setting-body'),content=$('.shortcuts'),digits=$('.chapter-no')
  const jump=$('.to-guide'),back=$('.to-settings')
  const tabs=$$('[data-guide-page]')
  const small=matchMedia('(max-width:815px),(max-height:532px)')
  const cover=$('.manual-print canvas')
  const history=[]
  const modes=$$('[data-guide-mode]',sheet)
  const sample=$('.manual-sample',sheet),insert=insertSample(sample)
  let input,preference
  let n=0,id=-1
  function move(...args){
    const a=animate(...args);if(a)history.push(a)
  }
  function stop(){
    history.forEach(a=>a.cancel());history.length=0
  }
  function show(page,initial=false,onlyMode=false){
    const prev=n
    n=cycle(page,guide.length)
    for(let i=0;i<tabs.length;i++)tabs[i].setAttribute('aria-pressed',n===i)
    for(const btn of modes)btn.setAttribute('aria-pressed',btn.dataset.guideMode===input)
    const hand=input==='hand'
    // 和栏目导航的六个方位一致，04 留给个人档案。
    digits.textContent=['06','01','02','03','05','?'][n]
    insert(n)
    const notes=(hand?gestures:guide)[n].map(row=>[...row])
    if(!__VISITOR__&&n===4&&$('.logbook').classList.contains('author')){
      if(hand)notes.splice(0,6,
        ['点输入区','写想法，也可以选吐槽'],
        ['写入','保存到本机，仅自己可见'],
        ['站名','在地图上查看记录位置'],
        ['搜索','按日期或正文查找'],
        ['挑选公开','预览并生成访客文件'],
        ['本机数据','备份或导入随记']
      )
      else notes.splice(0,6,
        ['J','打开终端，点输入区开始记录'],
        ['回车','换行，配合 Ctrl 或 ⌘ 保存'],
        ['站名','在地图上查看记录的位置'],
        ['搜索','按日期、正文或类型查找'],
        ['挑选公开','预览并生成访客文件'],
        ['本机数据','备份或导入随记']
      )
    }
    if(n===0&&$('#home').classList.contains('print-only')){
      if(hand){
        notes[0]=['白模','当前为静态图']
        notes[4][1]='切换线稿或地层剖图'
      }else notes[2][1]='展开地形剖层图'
    }
    if(n===1&&$('#model-view').classList.contains('fallback')){
      if(hand)notes.splice(0,6,
        ['点展品','切换静态预览'],
        ['轻点','逐个方向查看图纸'],
        ['左右滑','向前或向后翻图'],
        ['六面图','展开六个视角'],
        ['点图纸','查看该方向的线稿'],
        ['恢复原图','回到展品预览']
      )
      else notes.splice(0,6,
        ['← →','切换展品，静态图模式'],
        ['V','展开六面图'],
        ['← →','在六面图中选择方向'],
        ['回车','查看该方向的线稿'],
        ['A D','聚焦画面后翻图，也可横滑'],
        ['Esc','离开当前视图']
      )
    }
    content.classList.toggle('touch-guide',hand)
    content.innerHTML=notes.map(([keys,title])=>
      '<div><b>'+keys.split(' ').map(key=>'<kbd>'+key+'</kbd>').join('')+'</b><span>'+title+'</span></div>').join('')
    if(!initial){
      stop()
      const dx=(prev===5&&n===0||n>prev&&n-prev<5)?1:-1
      if(!onlyMode){
        move(digits,[{translate:dx*40+'px 0',opacity:0},{translate:'0 0',opacity:1}],390,0,snap)
        move(sample,[{translate:dx*-18+'px 22%',opacity:.25},{translate:'0 0',opacity:1}],470,0,settle)
      }
      for(const [i,row] of $$('div',content).entries())
        move(row,[{opacity:.16,translate:dx*22+'px 0'},{opacity:1,translate:'0 0'}],375,i*23,settle)
    }
  }
  function turn(reading,focus=true){
    dialog.dataset.leaf=reading?'manual':'controls'
    if(!focus)return
    const paper=reading?sheet:body
    stop()
    move(paper,[{opacity:.16,translate:(reading?-38:38)+'px 0'},{opacity:1,translate:'0 0'}],390,0,settle)
    const target=reading?tabs[n]:jump
    target.focus({preventScroll:true})
    dialog.scrollTop=0
  }
  for(const btn of modes)btn.onclick=()=>{
    if(input===btn.dataset.guideMode)return
    preference=input=btn.dataset.guideMode
    show(n,false,true)
  }
  jump.onclick=()=>turn(true)
  back.onclick=()=>turn(false)
  for(const [i,button] of tabs.entries())button.onclick=()=>show(i)
  dialog.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    const narrow=small.matches
    const guide=dialog.dataset.leaf==='manual'
    if(e.key==='Escape'&&guide&&narrow)turn(false)
    else if(!e.repeat&&e.key==='?'){
      if(narrow)turn(!guide)
      else $('.close',dialog).click()
    }else if((e.key==='ArrowRight'||e.key==='ArrowLeft')&&(!narrow||guide)){
      const delta=e.key==='ArrowRight'?1:-1
      show(n+delta)
      tabs[n].focus({preventScroll:true})
      beep('hover')
    }else return
    e.preventDefault();e.stopPropagation()
  })
  return reading=>{
    stop()
    input=preference||(!reading&&matchMedia('(pointer:coarse)').matches?'hand':'key')
    turn(reading,false)
    dialog.scrollTop=0
    show(['home','projects','ideas','gallery','log'].indexOf(route()),true)
    const next=Number($('#home').dataset.climate||1)-1
    if(id!==next){
      id=next;printMap(cover,id,{size:780,levels:24,width:1.45,color:'#16191b',dots:true})
    }
    move(dialog,[{opacity:0,translate:'0 18px',scale:'.934'},{opacity:1,translate:'0 0',scale:'1'}],390,0,settle)
    if(!small.matches)move(sheet,[{transform:'perspective(1100px) rotateY(56deg)'},{transform:'perspective(1100px) rotateY(0deg)'}],539,0,settle)
    if(reading)tabs[n].focus({preventScroll:true})
  }
}
