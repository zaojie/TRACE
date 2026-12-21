// 仅在本机编辑框内判断动作。短词组分两次落针，粘贴按一次快进表示。
// 输入法的候选窗会多次替换同一段预编辑文字，只把最后一次确认交给机构。
export function listenToKeys(field,act){
  let composing=false,awaitingCommit=false,commit=0
  const count=value=>{
    if(!value)return 1
    if(value.length>12)return 6
    const n=Array.from(value).length
    return n===1?1:n===2?2:n<=4?3:6
  }
  function finish(){
    clearTimeout(commit);awaitingCommit=false
  }
  field.addEventListener('compositionstart',()=>{
    composing=true;finish()
  })
  field.addEventListener('compositionend',e=>{
    composing=false
    if(!e.data)return
    // Safari 也可能在 compositionend 后再递交一次 insertText。
    const steps=count(e.data)
    awaitingCommit=true
    commit=setTimeout(()=>{awaitingCommit=false;act('strike',steps)},0)
  })
  field.addEventListener('input',e=>{
    if(composing||e.isComposing)return
    const type=e.inputType||''
    if(awaitingCommit)finish()
    if(type==='insertLineBreak'||type==='insertParagraph')act('line',1)
    else if(type.startsWith('delete')||type==='historyUndo')act('back',1)
    else if(type==='insertFromPaste'||type==='insertFromDrop')act('strike',6)
    else act('strike',count(e.data))
  })
}
