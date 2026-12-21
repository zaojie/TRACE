// 依次为银色圆顶、高架列车、主天线接收面。以原片中的像素位置为准。
export const fullWidth=1672,fullHeight=941
export const subjects=[[1031,389],[1184,534],[1155,324]]

// 进入影像时图幅可能已经缩放和平移。对焦点离开取景框后退回当前画幅中心。
export function sight(site,plate,window,box){
  const [u,v]=subjects[site]
  const px=plate.left+u/fullWidth*plate.width-window.left
  const py=plate.top+v/fullHeight*plate.height-window.top
  const inside=px>.12*window.width&&px<.88*window.width&&py>.12*window.height&&py<.88*window.height
  const x=inside?px:window.width*.5,y=inside?py:window.height*.5
  return {x:window.left+x-box.left,y:window.top+y-box.top,origin:x+'px '+y+'px'}
}
