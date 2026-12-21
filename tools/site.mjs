import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {lettering,mark} from '../src/lettering.js'

function check(ok,field,expected){
  if(!ok)throw Error('site.config.json · '+field+' 需要'+expected)
}
function fields(value,path,keys){
  check(value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k)),path,'包含这些字段且仅限这些字段 '+keys.join(', '))
}
function line(value,field,limit){
  check(typeof value==='string'&&value.trim().length&&[...value].length<=limit&&
    !/[\u0000-\u001f\u007f<>]/.test(value),field,'一行 1–'+limit+' 个字符的纯文本')
}
export function validate(site){
  fields(site,'根对象',['name','tagline','subtitle','bio','interests','description','projects','gallery','preferences'])
  check(typeof site.name==='string'&&/^[A-Z]{3,5}$/.test(site.name),'name','3–5 个大写英文字母')
  for(const [key,n] of Object.entries({tagline:7,subtitle:30,bio:19,description:108}))line(site[key],key,n)
  check(Array.isArray(site.interests)&&site.interests.length===3,'interests','3 个短标签')
  site.interests.forEach((s,i)=>line(s,'interests['+i+']',[12,5,4][i]))
  fields(site.projects,'projects',['frame','tape','node','rover','orbit'])
  for(const [id,item] of Object.entries(site.projects)){
    fields(item,id,['title','summary','link'])
    line(item.title,id+'.title',6)
    line(item.summary,id+'.summary',48)
    if(item.link==='')continue
    const url=typeof item.link==='string'&&URL.canParse(item.link)&&new URL(item.link)
    check(url&&url.protocol==='https:'&&!url.username&&!url.password&&item.link.startsWith('https://')&&!/[\s<>]/.test(item.link),id+'.link','不含账号密码的 HTTPS 地址，或留空')
  }
  check(Array.isArray(site.gallery)&&site.gallery.length===3,'gallery','3 段图片描述')
  site.gallery.forEach((value,i)=>line(value,'gallery['+i+']',108))
  fields(site.preferences,'preferences',['parallax','dialDay','sound'])
  for(const [key,val] of Object.entries(site.preferences))check(typeof val==='boolean',key,'true 或 false')
}
export function render(shell,site){
  validate(site)
  const markup={name:site.name,short:site.name.slice(0,2),letters:String(site.name.length),
    first:site.interests[0],second:site.interests[1],third:site.interests[2],
    tagline:site.tagline,subtitle:site.subtitle,bio:site.bio,description:site.description}
  return shell.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(!Object.hasOwn(markup,key))throw Error('未知模板字段 '+key)
    return markup[key].replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
  })
}
export async function prepare(){
  const site=JSON.parse(await readFile('site.config.json','utf8'))
  const page=render(await readFile('src/page.html','utf8'),site)
  const logo=site.name==='YHMX'?await readFile('src/wordmark.svg','utf8'):lettering(site.name)
  const symbol=site.name==='YHMX'?await readFile('src/mark.svg','utf8'):mark(site.name)
  await mkdir('media/icons',{recursive:true})
  await Promise.all([
    writeFile('index.html',page),
    writeFile('media/icons/mark.svg',symbol),
    writeFile('media/icons/wordmark.svg',logo)
  ])
}
