// 页面、备份和读者文件各有固定字段，读者版不会包含本地标识或精确时间。
export const limit=4000
export const kinds={idea:'想法',rant:'吐槽'}
export const format='YHMX-LOCAL-NOTES/1'
const invalid=message=>{throw new Error(message)}
const two=n=>String(n).padStart(2,'0')
const isoDay=/^\d{4}-\d\d-\d\d$/
export function localDay(at){
  const d=new Date(at)
  return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())
}
export const localTime=at=>{
  const d=new Date(at)
  return two(d.getHours())+':'+two(d.getMinutes())
}
export const order=(a,b)=>b.created-a.created||a.id.localeCompare(b.id)
const validDay=day=>typeof day==='string'&&isoDay.test(day)&&Number.isFinite(Date.parse(day))&&
  new Date(day).toISOString().slice(0,10)===day
export const validBody=text=>typeof text==='string'&&text.length<=limit&&!!text.trim()
function fields(note){
  if(!note||!validBody(note.text)||!['idea','rant'].includes(note.kind)||![0,1,2].includes(note.station))
    invalid('记录的内容、类型或站点不正确。')
  return {text:note.text,kind:note.kind,station:note.station}
}
export function publicNote(note){
  if(!validDay(note?.day))invalid('记录日期无效。')
  return {day:note.day,...fields(note)}
}
export function backupNote(note){
  if(!Number.isSafeInteger(note?.created)||note.created<0||note.created>253402300799999)invalid('备份中的时间无效。')
  return {created:note.created,...publicNote(note)}
}
export const token=()=>{
  if(globalThis.crypto?.randomUUID)return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
}
export function localNote(data,original,at=Date.now()){
  const created=original?.created??at
  return {id:original?.id??token(),version:token(),created,day:original?.day??localDay(created),
    ...fields(data),selected:false}
}
export function backup(records){
  return JSON.stringify({format,entries:records.map(backupNote)},null,2)
}
export function restore(source){
  let data
  try{data=JSON.parse(source)}catch{invalid('无法解析文件，请选用从本机数据导出的 JSON 备份。')}
  if(!data||data.format!==format||!Array.isArray(data.entries))invalid('随记备份格式无效。')
  return data.entries.map(backupNote)
}
export function newRecords(existing,imported){
  const key=item=>JSON.stringify(backupNote(item))
  const known=new Set(existing.map(key)),add=[]
  for(const item of imported){
    const id=key(item)
    if(known.has(id))continue
    known.add(id)
    add.push(localNote(item,{created:item.created,day:item.day}))
  }
  return add
}
export function matching(list,query,filter){
  const phrase=query.toLocaleLowerCase().trim()
  return list.filter(row=>(!filter||filter==='all'||(filter==='selected'?row.selected:row.kind===filter))&&
    (!phrase||row.text.toLocaleLowerCase().includes(phrase)||row.day.includes(phrase)))
}
