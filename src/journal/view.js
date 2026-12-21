import {$,route,say,animate} from '../runtime.js'
import {icon} from '../icons.js'
import {seal,stations} from '../region.js'
import {arrive} from '../journey.js'
import {initDesk} from './desk.js'
import {initRecorder} from './recorder.js'
import {matching,publicNote,localTime,kinds} from './records.js'

const batch=32
// 为本机与访客使用同一套阅读排版。正文交给文本节点，绝不解释为标记。
export function noteRow(note,{item='li',local=false,link=true}={}){
  const row=document.createElement(item),station=stations[note.station]
  row.className='note-row'
  const el=link?'a':'span'
  row.innerHTML='<div class="note-meta"><strong class="note-kind">'+icon(note.kind==='idea'?'ideas':'rant')+kinds[note.kind]+'</strong>'+
    '<time></time><'+el+' class="note-station"'+(link?' href="#home" data-atlas="'+note.station+'" title="在地图上查看'+station.name+'"':'')+'>'+
    seal(note.station)+station.short+'</'+el+'></div><p dir="auto"></p>'
  const time=$('time',row)
  time.textContent=note.day.replaceAll('-','.')+(local?'  '+localTime(note.created):'')
  time.dateTime=local?new Date(note.created).toISOString():note.day
  $('p',row).textContent=note.text
  return row
}
function readerNotes(){
  return JSON.parse($('#public-records').textContent).map(publicNote)
}
function onDevice(){
  return top===self&&((location.protocol==='file:'&&!!window.fieldReader)||
    (['http:','https:'].includes(location.protocol)&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)))
}
export function initJournal(openPanel,closePanel){
  const book=$('#log'),tools=$('#note-filters'),find=$('#find-text'),kind=$('#find-kind')
  const list=$('.log-list'),more=$('.log-more'),count=$('.log-count'),zero=$('.log-zero')
  const search=$('.find-note'),scroller=$('.log-scroll')
  let records=[],matched=[],drawn=0,controls,pending=true,error=''
  const local=!__VISITOR__&&onDevice()
  const recorder=initRecorder()
  function next(n){
    const group=document.createDocumentFragment()
    for(const note of matched.slice(drawn,drawn+n)){
      const li=noteRow(note,{local})
      controls?.(li,note)
      group.append(li)
      drawn++
    }
    more.hidden=drawn>=matched.length
    list.append(group)
  }
  function render(keep=false){
    matched=matching(records,find.value,kind.value)
    list.replaceChildren()
    const n=keep?Math.max(batch,drawn):batch
    drawn=0
    next(n)
    count.textContent=pending?'':String(matched.length).padStart(2,'0')
    zero.hidden=matched.length>0
    zero.textContent=error||(pending?'正在读取随记…':records.length?'没有找到匹配的随记。':
      local?'还没有随记。写下第一条想法或吐槽吧。':'还没有公开的随记。')
  }
  function toggleSearch(open){
    search.setAttribute('aria-expanded',open)
    tools.hidden=!open
    if(open)find.focus()
    else{
      find.value='';kind.value='all';render()
      search.focus({preventScroll:true})
    }
  }
  search.onclick=()=>toggleSearch(tools.hidden)
  find.oninput=()=>render()
  kind.onchange=()=>render()
  tools.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){
      e.preventDefault();e.stopPropagation()
      toggleSearch(false)
    }
  })
  more.onclick=()=>{
    const last=drawn
    next(batch)
    const li=list.children[last]
    $('.note-station',li)?.focus({preventScroll:true})
    li.scrollIntoView({block:'nearest'})
    say('已显示 '+drawn+' 条')
  }
  function show(rows,{recent,problem=''}={}){
    pending=false;error=problem
    records=rows
    if(recent){
      find.value='';kind.value='all'
    }
    render(!recent)
    if(recent){
      scroller.scrollTop=0
      animate(list.firstElementChild,[{opacity:0,translate:'0 -18px'},{opacity:1,translate:'0 0'}],370)
    }
  }
  if(!__VISITOR__&&local){
    book.classList.add('author')
    $('#feed-title').textContent='我的随记'
    controls=initDesk({show,openPanel,closePanel,scroller,recorder,noteRow})
    if(pending)render()
  }else{
    $('.log-desk').remove()
    book.classList.add('reader')
    let notes
    try{notes=readerNotes()}catch{show([],{problem:'公开记录读取失败。'})}
    if(notes){
      // 从公开页链接直达时先落在首条记录的站点。站内切换、刷新仍沿用原来的位置。
      if(location.hash==='#log'&&notes.length&&!Number.isInteger(history.state?.station))arrive(notes[0].station,0)
      show(notes)
    }
  }
  let reading=false
  addEventListener('fieldstate',()=>{
    if(route()==='log'){
      if(!reading)scroller.scrollTop=0
      reading=true
    }else if(reading){
      reading=false
      if(!tools.hidden){
        tools.hidden=true;find.value='';kind.value='all'
        search.setAttribute('aria-expanded','false');render()
      }
    }
  })
}
