// 部分移动浏览器只收缩 visualViewport。键盘还在屏幕上时，以可见区域摆放书写台。
// 不改页面缩放，不拦截浏览器的捏合和返回操作，也不影响桌面端的窗口缩放。
export function fitEditor(text,scroll){
  const area=window.visualViewport
  if(!area)return
  const book=document.getElementById('log')
  const machine=book.querySelector('.log-station')
  let frame=0,typing=false
  function measure(){
    frame=0
    const height=Math.floor(area.height)
    const open=document.activeElement===text||typing
    const covered=innerHeight-height>90&&Math.abs(area.scale-1)<.025
    const visible=book.classList.contains('current')&&!book.inert&&!document.querySelector('dialog[open]')
    if(!open||!covered||!visible){
      if(typing){
        delete book.dataset.keyboard
        machine.inert=false
        book.style.removeProperty('--visible')
        book.style.removeProperty('--lift')
        typing=false
      }
      return
    }
    const start=Math.min(innerHeight-height,Math.max(0,Math.round(area.offsetTop)))
    book.style.setProperty('--visible',height+'px')
    book.style.setProperty('--lift',start+'px')
    book.dataset.keyboard=height<240?'short':height<270?'compact':'open'
    machine.inert=true
    if(!typing)scroll.scrollTop=0
    typing=true
  }
  const update=()=>{if(!frame)frame=requestAnimationFrame(measure)}
  for(const type of ['resize','scroll'])area.addEventListener(type,update,{passive:true})
  for(const type of ['focus','blur'])text.addEventListener(type,update)
  addEventListener('fieldstate',update)
  addEventListener('resize',update)
}
