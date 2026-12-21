import site from '../../site.config.json' with {type:'json'}
import {$,say} from '../runtime.js'
import {backup,restore,newRecords,localDay} from './records.js'
import {readerSite,download} from './edition.js'
import {Changed} from './local.js'

// 文件的读取、预览、确认、生成均在本机发生。取消窗口不会保存勾选。
export function initPanels({openPanel,closePanel,notes,data,refresh,noteRow,afterRemove}){
  const local=$('#local-data'),remove=$('#remove-note'),edition=$('#edition')
  const file=$('#backup-file'),result=$('.backup-result'),confirm=$('.import-notes')
  const backupKey=$('.backup-notes'),load=$('.load-backup')
  let incoming=null,reading=0
  function resetImport(){
    reading++
    incoming=null
    result.textContent=''
    $('footer',local).hidden=true
    file.value=''
  }
  local.addEventListener('close',resetImport)
  backupKey.onclick=()=>{
    if(!data())return
    resetImport()
    try{
      download(backup(notes()),'application/json',site.name+'-private-'+localDay(Date.now())+'.json')
      result.textContent='已请求下载 '+notes().length+' 条记录。请确认备份文件已保存。'
    }catch{result.textContent='系统未能下载备份。请检查浏览器权限。'}
  }
  load.onclick=()=>{resetImport();file.click()}
  file.onchange=async()=>{
    const source=file.files?.[0]
    if(!source)return
    const serial=++reading
    result.textContent='正在检查备份…'
    try{
      const raw=await source.text()
      if(serial!==reading||!local.open)return
      const entries=restore(raw)
      const n=newRecords(notes(),entries).length
      incoming=entries
      result.textContent=n?'将新增 '+n+' 条私密随记，跳过 '+(entries.length-n)+' 条重复记录。':
        '没有新记录可导入。'
      $('footer',local).hidden=!n
      if(n)confirm.focus()
    }catch(e){if(serial===reading)result.textContent=e instanceof DOMException?'无法读取所选文件。':e.message}
  }
  confirm.onclick=async()=>{
    if(!incoming||!data())return
    confirm.disabled=load.disabled=backupKey.disabled=true
    try{
      const n=await data().import(incoming)
      resetImport()
      result.textContent='已添加 '+n+' 条私密随记。'
      await refresh()
    }catch{result.textContent='导入失败，请检查本机存储空间后重试。'}
    finally{confirm.disabled=load.disabled=false;backupKey.disabled=!notes().length}
  }
  const removeKey=$('.confirm-removal')
  function removeItem(note){
    $('.remove-result').textContent=''
    $('.remove-example').replaceChildren(noteRow(note,{item:'div',local:true,link:false}))
    removeKey.onclick=async()=>{
      removeKey.disabled=true
      try{
        await data().remove(note)
        afterRemove(note)
        await refresh()
        if(remove.open)closePanel()
        say('随记已删除')
      }catch(e){
        $('.remove-result').textContent=e instanceof Changed?e.message:'删除失败，请稍后重试。'
        if(e instanceof Changed)await refresh(false)
      }finally{removeKey.disabled=false}
    }
    openPanel('remove-note')
  }
  remove.addEventListener('close',()=>{$('.remove-example').replaceChildren();removeKey.onclick=null})

  const items=$('.edition-list'),container=$('.sheet-body',edition),none=$('.edition-empty')
  const save=$('.edition-save'),preview=$('.edition-preview'),counter=$('.selection-count')
  const unselect=$('.unselect'),warning=$('.edition-error')
  let rows=[],selected=new Set(),ready=false,only=false,generating=false,sequence=0
  function update(){
    const n=selected.size
    counter.textContent='已选 '+n+' / '+rows.length
    counter.setAttribute('aria-pressed',only)
    unselect.disabled=!n
    none.hidden=items.children.length>0
    none.textContent=ready?'访客页将不含随记。':rows.length?'没有勾选的随记。':'还没有可挑选的随记。'
  }
  function paint(){
    const group=document.createDocumentFragment()
    for(const note of rows){
      if((ready||only)&&!selected.has(note.id))continue
      const item=document.createElement('li')
      if(ready)item.append(noteRow(note,{item:'div',link:false}))
      else{
        const row=noteRow(note,{item:'label',link:false,local:true})
        const box=document.createElement('input')
        box.type='checkbox'
        box.checked=selected.has(note.id)
        box.onchange=()=>{
          if(box.checked)selected.add(note.id)
          else selected.delete(note.id)
          if(only&&!box.checked){
            const next=item.nextElementSibling||item.previousElementSibling
            item.remove()
            ;(next?.querySelector('input')||counter).focus({preventScroll:true})
          }
          update()
        }
        row.prepend(box)
        item.append(row)
      }
      group.append(item)
    }
    items.replaceChildren(group)
    update()
  }
  function mode(isPreview){
    ready=isPreview
    edition.classList.toggle('previewing',ready)
    $('#edition-h').textContent=ready?'访客预览 · '+selected.size+' 条':'挑选公开'
    for(const el of ['.edition-tools','.edit-instructions','.edition-cancel','.edition-preview'])$(el).hidden=ready
    for(const el of ['.preview-instructions','.edition-back','.edition-save'])$(el).hidden=!ready
    warning.hidden=true
    save.disabled=generating
    paint()
    container.scrollTop=0
    if(edition.open)container.focus({preventScroll:true})
  }
  counter.onclick=()=>{only=!only;paint()}
  unselect.onclick=()=>{selected.clear();only=false;paint();counter.focus()}
  preview.onclick=()=>mode(true)
  $('.edition-back').onclick=()=>mode(false)
  $('.pick-notes').onclick=()=>{
    if(!data())return
    sequence++
    rows=notes().slice()
    selected=new Set(rows.filter(n=>n.selected).map(n=>n.id))
    only=false
    mode(false)
    openPanel('edition')
  }
  edition.addEventListener('close',()=>{
    sequence++
    rows=[]
    selected.clear()
    items.replaceChildren()
  })
  save.onclick=async()=>{
    if(generating||!ready||!edition.open)return
    const serial=sequence
    generating=save.disabled=true
    $('.edition-back').disabled=true
    warning.hidden=true
    try{
      const html=await readerSite(rows.filter(n=>selected.has(n.id)))
      if(serial!==sequence||!edition.open)return
      await data().select(rows,selected)
      if(serial===sequence&&edition.open){
        download(html,'text/html',site.name+'-public.html')
        closePanel()
        say('已生成公开版，请确认文件已下载')
      }
      await refresh()
    }catch(e){
      if(serial!==sequence)return
      warning.hidden=false
      warning.textContent=e instanceof Changed?'记录有变动。请关闭窗口，重新挑选并核对内容。':
        '未能生成文件，请检查站点资源或下载权限后重试。'
      if(e instanceof Changed)await refresh(false)
    }finally{
      generating=save.disabled=false
      $('.edition-back').disabled=false
    }
  }
  return removeItem
}
