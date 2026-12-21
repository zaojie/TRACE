// 直达地址只允许作品与公开的浏览状态。随记没有详情地址。
export const destinations={
  home:['map','dial','route'],
  projects:['frame','tape','node','rover','orbit'],
  ideas:['atlas','signal','ridge','iris','luna','trail','pass','dawn'],
  gallery:['snow','coast','array']
}
export function destination(fragment){
  const [page,name,...rest]=fragment.split('/')
  if(!name||rest.length||!Object.hasOwn(destinations,page))return null
  const index=destinations[page].indexOf(name)
  return index<0?null:{page,index,name}
}

// 只跟随从具体作品链接进入的访问。日常页面仍是原来的短地址，
// 换海报、器材或底片时不为每一张新增历史条目。
export function continueAt(page,index){
  if(!location.hash.startsWith('#'+page+'/'))return
  const name=destinations[page][index]
  const hash='#'+page+(name?'/'+name:'')
  if(hash===location.hash)return
  try{history.replaceState(history.state,'',hash)}catch{}
}
export function leaveOverlay(name){
  if(location.hash==='#home/'+name)continueAt('home',-1)
}
