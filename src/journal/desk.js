import author from './author.html'
import {$,$$,route,say,popup} from '../runtime.js'
import {fillIcons,icon} from '../icons.js'
import {here,onStation} from '../journey.js'
import {stations} from '../region.js'
import {openJournal,Changed} from './local.js'
import {limit,validBody} from './records.js'
import {initPanels} from './panels.js'
import {listenToKeys} from './keystrokes.js'
import {fitEditor} from './viewport.js'

export function initDesk({show,openPanel,closePanel,scroller,recorder,noteRow}){
  const desk=$('.log-desk')
  desk.innerHTML=author
  fillIcons(desk)
  for(const panel of $$('dialog',desk))document.body.append(panel)
  const text=$('#note-text'),retry=$('.note-retry'),copy=$('.copy-note'),notice=$('.note-notice')
  const choosing=$('.pick-notes'),buttons=$$('[data-kind]',desk),cancel=$('.end-edit'),post=$('.note-save')
  $('.feed-head').append(choosing)
  $('#find-kind').add(new Option('已选公开版','selected'))
  let db,connecting=false,rows=[],kind='idea',index=here(),editing=null,original=null,submitting=false
  let writing=Promise.resolve(),timer=0,draftVersion=null,dirty=false,failed=false,conflicted=false
  let revision=0,refreshNumber=0,channel
  const fields=()=>({text:text.value,kind,station:index})
  const pendingEdit=()=>editing&&(text.value!==editing.text||kind!==editing.kind)
  function beforeLeave(e){
    if(!dirty&&!pendingEdit())return
    e.preventDefault();e.returnValue=true
  }
  function update(){
    text.readOnly=connecting||submitting
    const enabled=!!db&&!connecting&&!submitting
    post.disabled=!enabled||!validBody(text.value)||!!editing&&!pendingEdit()
    cancel.hidden=!editing
    cancel.disabled=submitting
    for(const b of buttons){
      b.setAttribute('aria-pressed',kind===b.dataset.kind)
      b.disabled=text.readOnly
    }
    text.placeholder=kind==='idea'?'此刻在想什么？':'有什么想吐槽的？'
    $('.word-count').textContent=text.value.length+' / '+limit
    $('#note-location span').textContent=stations[index].name
    $('.note-privacy span').textContent=editing?'修改后仅自己可见':dirty?'草稿未保存':text.value&&draftVersion?'私密草稿已保存':'仅自己可见 · 本机'
    $('.note-save span').textContent=editing?'保存修改':'写入'
    choosing.disabled=!enabled
    $('.backup-notes').disabled=!enabled||!rows.length
    $('.load-backup').disabled=!enabled
    for(const b of $$('.manage-entry button'))b.disabled=!enabled||!!editing
    if(dirty||pendingEdit())addEventListener('beforeunload',beforeLeave)
    else removeEventListener('beforeunload',beforeLeave)
  }
  function report(message='',canRetry=false,canCopy=false){
    notice.hidden=!message
    $('.note-notice span').textContent=message
    retry.hidden=!canRetry
    copy.hidden=!canCopy
  }
  function showDraft(data){
    text.value=data?.text||''
    kind=data?.kind||'idea'
    index=data?.station??here()
    dirty=conflicted=false
    update()
  }
  function problem(e){
    const changed=e instanceof Changed
    failed=true
    if(changed)conflicted=true
    report(changed?e.message:'暂时无法保存。文字已留在输入框，请检查浏览器的存储权限和可用空间。',!changed,true)
    update()
  }
  function persist(){
    clearTimeout(timer)
    if(!db||editing||!dirty||submitting||conflicted)return writing
    const data=fields(),serial=revision
    writing=writing.then(async()=>{
      if(serial!==revision||conflicted)return
      draftVersion=await db.draft(data,draftVersion)
      if(serial===revision){
        dirty=failed=false
        report();update()
      }
    }).catch(problem)
    return writing
  }
  function typed(){
    if(!editing){
      if(!text.value)index=here()
      dirty=true
      revision++
      clearTimeout(timer)
      // 只合并同一轮输入，写入本机，不把正文广播到别的窗口。
      if(!failed&&!conflicted)timer=setTimeout(persist,160)
    }
    update()
  }
  listenToKeys(text,recorder.key)
  fitEditor(text,scroller)
  text.oninput=typed
  for(const b of buttons)b.onclick=()=>{
    if(kind===b.dataset.kind)return
    kind=b.dataset.kind
    if(!editing&&!text.value){update();return}
    typed()
  }
  onStation(i=>{if(!editing&&!text.value){index=i;update()}})
  function focusInput(){
    scroller.scrollTop=0
    text.focus({preventScroll:true})
  }
  function edit(note){
    if(editing||submitting)return
    if(dirty)persist()
    original={...fields(),dirty,conflicted}
    editing=note
    showDraft(note)
    report(note.selected?'保存修改后，这条随记会从下一份公开版中移除。':'')
    focusInput()
    text.setSelectionRange(text.value.length,text.value.length)
  }
  function stopEdit(){
    if(!editing)return
    editing=null
    showDraft(original)
    dirty=original.dirty;conflicted=original.conflicted
    original=null
    report()
    if(dirty)persist()
    update()
  }
  cancel.onclick=()=>{stopEdit();focusInput()}
  async function refresh(broadcast=true,options={}){
    const serial=++refreshNumber
    if(broadcast)channel?.postMessage('update')
    const result=await db.read()
    if(serial!==refreshNumber)return
    rows=result.list
    show(rows,options);update()
  }
  function restoreEditor(draft){
    draftVersion=draft?.version||null
    if(text.value||dirty){
      conflicted=!!draft&&draft.text!==text.value
      if(conflicted)report('本机另有草稿。保存这条随记后将恢复原草稿。',false,true)
      else if(dirty)persist()
      update()
    }else showDraft(draft)
  }
  async function connect(){
    if(connecting)return
    connecting=true;failed=false;report();update()
    try{
      db?.close()
      db=await openJournal()
      const {list,draft}=await db.read()
      rows=list
      show(rows)
      restoreEditor(draft)
      if(!channel&&window.BroadcastChannel)try{
        channel=new BroadcastChannel('field-records-updated')
        channel.onmessage=()=>{if(db&&!connecting)refresh(false).catch(problem)}
      }catch{}
    }catch{
      db?.close();db=null;failed=true
      show(rows,{problem:'本机数据不可用。'})
      report('无法打开本机数据。暂时只能输入和复制，离开前请保留正文。',true,true)
    }finally{connecting=false;update()}
  }
  retry.onclick=()=>{
    if(!db){connect();return}
    if(editing){report('请重新保存修改。',false,true);return}
    failed=false;persist()
  }
  copy.onclick=async()=>{
    if(!text.value){focusInput();return}
    try{await navigator.clipboard.writeText(text.value);say('已复制正文')}
    catch{focusInput();text.select();say('已全选正文，请手动复制')}
  }
  function afterRemove(note){
    if(note.id===editing?.id)stopEdit()
  }
  const remove=initPanels({openPanel,closePanel,data:()=>db,notes:()=>rows,refresh,noteRow,afterRemove})
  text.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229)return
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat&&!post.disabled)post.click()
    }
  })
  $('.compose').onsubmit=async e=>{
    e.preventDefault()
    if(post.disabled||submitting||!db)return
    const data=fields(),previous=editing,entry=text===document.activeElement
    const queue=persist()
    submitting=true
    update()
    try{
      await queue
      if(previous){
        await db.edit(previous,data)
        stopEdit()
      }else{
        await db.add(data,conflicted?null:draftVersion)
        draftVersion=null;revision++
        showDraft(null)
      }
      failed=false
      report()
      if(route()==='log'&&!popup()&&entry)focusInput()
      say(previous?'修改已私密保存':'随记已私密保存')
      // 只在本地事务已成功时送纸。跨窗口刷新、草稿和类别切换均不触发。
      recorder.print()
      try{
        await refresh(true,{recent:!previous})
        if(!previous){
          const {draft}=await db.read()
          if(draft){
            restoreEditor(draft)
            report('已写入。输入区已恢复另一窗口留下的草稿。')
          }
        }
      }catch{report('随记已保存，请刷新查看最新列表。')}
    }catch(e){
      if(e instanceof Changed&&previous){
        report('这条随记已在另一窗口更改。请先复制本次修改，再取消编辑并核对原文。',false,true)
        await refresh(false).catch(()=>{})
      }else problem(e)
    }finally{
      submitting=false;update()
      if(entry&&route()==='log'&&!popup())focusInput()
    }
  }
  let active=false
  function updateState(){
    const on=route()==='log'
    if(!on&&active)persist()
    if(on&&!active){
      if(!db&&!failed)connect()
      else if(db)refresh(false).catch(problem)
    }
    active=on
  }
  addEventListener('fieldstate',updateState)
  addEventListener('pagehide',persist)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)persist()
    else if(active&&db&&!connecting)refresh(false).catch(problem)
  })
  update()
  return function controls(row,note){
    const rack=document.createElement('div')
    rack.className='manage-entry'
    const state=note.selected?'已选入公开版，修改后需重选':'仅自己可见'
    rack.innerHTML='<span class="note-flag" title="'+state+'" aria-label="'+state+'">'+icon(note.selected?'reveal':'lock')+(note.selected?'已选':'')+'</span>'+
      '<button class="edit-entry" aria-label="编辑随记" title="编辑随记">'+icon('edit')+'</button>'+
      '<button class="delete-entry" aria-label="删除随记" title="删除随记">'+icon('remove')+'</button>'
    $('.edit-entry',rack).onclick=()=>edit(note)
    $('.delete-entry',rack).onclick=()=>remove(note)
    for(const b of $$('button',rack))b.disabled=!!editing||submitting
    $('.note-meta',row).append(rack)
  }
}
