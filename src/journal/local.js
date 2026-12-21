import {localNote,token,newRecords,order} from './records.js'

export class Changed extends Error {}
const conflict=()=>new Changed('另一窗口已更改这些记录。请核对最新内容再操作。')
const request=operation=>new Promise((resolve,reject)=>{
  operation.onsuccess=()=>resolve(operation.result)
  operation.onerror=()=>reject(operation.error)
})
const name='yh-mx-field-journal'
export function openJournal(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1)
    let blocked=false
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('notes',{keyPath:'id'})
      req.result.createObjectStore('desk')
    }
    req.onblocked=()=>{blocked=true;reject(new Changed('另一窗口正在更新终端，请关掉旧窗口再重试。'))}
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      if(blocked){req.result.close();return}
      resolve(repository(req.result))
    }
  })
}

function repository(db){
  db.onversionchange=()=>db.close()
  // 用户看到“已保存”前等待整个事务提交，包括草稿清除和公开版清单的修改。
  // 事务里只等待 IndexedDB 自己的请求，兼容会在异步间隙关闭事务的浏览器。
  function transaction(mode,run){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['notes','desk'],mode)
      let result,failure
      tx.oncomplete=()=>resolve(result)
      tx.onabort=()=>reject(failure||tx.error||new Error('未写入'))
      Promise.resolve(run(tx.objectStore('notes'),tx.objectStore('desk'))).then(value=>{result=value},e=>{
        failure=e
        try{tx.abort()}catch{reject(e)}
      })
    })
  }
  const write=run=>transaction('readwrite',run)
  const fetchNote=async(notes,known)=>{
    const item=await request(notes.get(known.id))
    if(!item||item.version!==known.version)throw conflict()
    return item
  }
  async function checkDraft(desk,expected){
    const current=await request(desk.get('draft'))
    if((current?.version||null)!==expected)throw new Changed('另一窗口改过草稿。文字已留在输入框，仍可保存成独立记录。')
  }
  return {
    close(){db.close()},
    async read(){
      const [all,draft]=await transaction('readonly',(notes,desk)=>Promise.all([
        request(notes.getAll()),request(desk.get('draft'))
      ]))
      return {list:all.sort(order),draft}
    },
    draft(data,expected){
      return write(async(_,desk)=>{
        await checkDraft(desk,expected)
        if(!data.text){desk.delete('draft');return null}
        const version=token()
        desk.put({version,text:data.text,kind:data.kind,station:data.station},'draft')
        return version
      })
    },
    add(data,expected){
      return write(async(notes,desk)=>{
        const note=localNote(data)
        const draft=await request(desk.get('draft'))
        // 另一标签页的新草稿必须保留。只有本次写入对应的草稿才能被清除。
        if(draft&&draft.version===expected)desk.delete('draft')
        notes.add(note)
        return note
      })
    },
    edit(known,data){
      return write(async notes=>{
        const original=await fetchNote(notes,known)
        const updated=localNote(data,original)
        notes.put(updated)
        return updated
      })
    },
    remove(known){
      return write(async notes=>{
        await fetchNote(notes,known)
        notes.delete(known.id)
      })
    },
    import(entries){
      return write(async notes=>{
        const rows=newRecords(await request(notes.getAll()),entries)
        for(const entry of rows)notes.add(entry)
        return rows.length
      })
    },
    // 公开清单与用户刚刚看过的正文版本绑定。切换到别的窗口修改后必须重新确认。
    select(snapshot,ids){
      return write(async notes=>{
        const versions=new Map(snapshot.map(n=>[n.id,n.version]))
        const rows=await request(notes.getAll())
        if(rows.length!==versions.size||rows.some(row=>versions.get(row.id)!==row.version))throw conflict()
        for(const row of rows){
          const selected=ids.has(row.id)
          if(row.selected!==selected)notes.put({...row,selected,version:token()})
        }
      })
    }
  }
}
