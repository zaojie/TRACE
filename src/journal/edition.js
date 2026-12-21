import {publicNote} from './records.js'
import {checkResources,publicPaths} from '../public-assets.js'

// 以构建时生成的空白读者页为底稿。这里没有 DOM 快照、浏览记录、草稿或本机数据库。
const empty='<script id="public-records" type="application/json">[]</script>'
const safeJSON=data=>JSON.stringify(data).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
export function typeset(frame,assets,records=[],reader=null){
  const {body,code,resources}=frame
  if(!body.includes(empty)||!body.includes('</body>')||!code)throw new Error('网站模板不完整')
  checkResources(resources)
  const all={}
  for(const file of resources){
    if(!assets[file]?.startsWith('data:'))throw new Error('网站资源不完整')
    all[file]=assets[file]
  }
  const entries=records.map(publicNote)
  const data=empty.replace('[]',()=>safeJSON(entries))
  const script='window.fieldArchive='+safeJSON(all)+';\n'+(reader?'window.fieldReader='+safeJSON(reader)+';\n':'')+code
  return body.replace(/@@asset:([^@\s]+)@@/g,(_,key)=>{
    if(!all[key])throw new Error('找不到资源 '+key)
    return all[key]
  }).replace(empty,()=>data)
    .replace('</body>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>\n</body>')
}

async function readAsset(url){
  const response=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error'})
  if(!response.ok)throw new Error('无法读取发布模板')
  return response
}
async function dataUri(file){
  const blob=await (await readAsset(file)).blob()
  return new Promise((accept,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>accept(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
export async function readerSite(records){
  if(window.fieldReader)return typeset(window.fieldReader,window.fieldArchive,records)
  const frame=await (await readAsset('./dist/visitor.txt')).json()
  checkResources(frame.resources)
  const pairs=await Promise.all(publicPaths.map(async file=>[file,await dataUri(file)]))
  return typeset(frame,Object.fromEntries(pairs),records)
}
export function download(text,type,name){
  const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
