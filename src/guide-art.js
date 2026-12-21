import {fileUrl,number} from './runtime.js'
import {here} from './journey.js'
import {siteImage} from './architecture/atlas.js'
import {paperParts,printSvg,press} from './printworks.js'

// 插页按站取材。用本身的缩图和一张独立的九叶蓝晒，永远不取正文、随记或访客内容。
const blueprints=[]
function blueprint(place){
  if(!blueprints[place]){
    const plate=document.createElement('div')
    plate.innerHTML=printSvg(3,paperParts(3,place).join(''))
    press(plate,3)(24)
    blueprints[place]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(plate.firstElementChild))
  }
  return blueprints[place]
}
export function insertSample(mount){
  const frames=['frame','tape','node']
  let key=''
  return chapter=>{
    const place=here(),id=number(place+1),tag=place+'-'+chapter
    if(key===tag)return
    key=tag
    const item=new Image()
    item.alt=''
    item.draggable=false
    item.src=[
      ()=>siteImage(place),
      ()=>fileUrl('./media/models/'+frames[place]+'.webp'),
      ()=>blueprint(place),
      ()=>fileUrl('./media/visual/thumb-'+id+'.webp'),
      ()=>fileUrl('./media/models/recorder-'+id+'.webp'),
      ()=>fileUrl('./media/icons/mark.svg')
    ][chapter]()
    mount.dataset.sample=String(chapter)
    mount.replaceChildren(item)
  }
}
