// 圆盘分度不需要在浏览器首帧构造环形渐变。保留矢量线宽、角度和半透明油墨。
const unit=d=>d*Math.PI/180
function point(deg,r){
  return (500+Math.sin(unit(deg))*r).toFixed(2)+','+(500-Math.cos(unit(deg))*r).toFixed(2)
}
function ticks(n,r,w,ink,angle=0){
  let d=''
  for(let j=0;j<n;j++){
    const a=j*360/n+angle
    d+='M'+point(a,r)+'L'+point(a,499.4)
  }
  return '<path d="'+d+'" stroke="'+ink+'" stroke-width="'+w+'"/>'
}
function track(){
  return [[19,36,'#fff9'],[41,46,'#fff9'],[95,157,'#eee6'],[232,256,'#ffed00e0'],[263,336,'#f6faff70']]
    .map(([a,b,c])=>'<path d="M'+point(a,497.94)+'A497.94,497.94 0 0 1 '+point(b,497.94)+'" fill="none" stroke="'+c+'" stroke-width="3.44"/>').join('')
}
function pupil(){
  const outer=t=>point(t,520),inner=t=>point(t,124)
  let d=''
  for(let k=0;k<360;k+=40)d+='M'+outer(k)+'Q'+point(k+19,352)+' '+inner(k+65)+'L'+inner(k+105)+'Q'+point(k+43,352)+' '+outer(k+23)+'Z'
  return '<rect width="1000" height="1000" fill="#faf9f3"/><path d="'+d+'" fill="#1643da"/>'
}
function icon(name,content){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">'+content+'</svg>'
  return '--paper-'+name+':url(data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+');'
}
export const tickPrints=[
  icon('gauge',ticks(144,488.5,1.58,'#ebf2ff5e',.09)),
  icon('vernier',ticks(24,485.3,2.13,'#f4f8ffac',.115)),
  icon('arc',track()),
  icon('wheel',ticks(144,481.5,2.76,'#3f484d',.14)),
  icon('iris',pupil()),
  icon('speed',ticks(60,470,8.6,'white',.43)),
  icon('sash','<rect width="1000" height="1000" fill="#171819"/><path d="M30 0H190V1000H30ZM850 0H920V1000H850Z" fill="#ffef00"/>')
]
