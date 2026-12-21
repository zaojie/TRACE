// 与 CSS 变换同一顺序，算出胶片四角、定位孔和拉线的实际投影。
// 扫过零度的两面角和竖屏俯视均按整组投影包围盒定取景，切换比例不用猜测偏移。
const W=1000,H=941/1672*W,D=4800
const rad=Math.PI/180
const corners=[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]]
const fmt=n=>Number(n.toFixed(3))
export function perspective({width,height,turn,elevation,roll,gap,select,lift}){
  const a=turn*rad,b=elevation*rad,c=roll*rad
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  const rotate=([x,y],z)=>{
    const X=x*ca+z*sa,Z=-x*sa+z*ca
    const Y=y*cb-Z*sb,P=D/(D-y*sb-Z*cb)
    return [(X*cc-Y*sc)*P,(X*sc+Y*cc)*P]
  }
  const compact=width<height
  const pitch=gap*(compact?638:598)
  const stack=Array.from({length:4},(_,i)=>{
    const z=pitch*(i-1.5)
    const points=corners.map(p=>rotate(p,z))
    return {points,z,mid:rotate([0,0],z)}
  })
  const points=stack.flatMap(v=>v.points)
  const least=d=>Math.min(...points.map(q=>q[d]))
  const most=d=>Math.max(...points.map(q=>q[d]))
  const span=most(0)-least(0),rise=most(1)-least(1)
  const ratio=Math.min((width-28)/span,(height-28)/rise)
  const scale=ratio*(.974-.017*lift)
  const dx=-(least(0)+most(0))*.5*scale,dy=-(least(1)+most(1))*.5*scale
  const screen=([x,y])=>[width*.5+dx+x*scale,height*.5+dy+y*scale]
  const transform='translate('+dx+'px,'+dy+'px) perspective('+(D*scale)+'px) scale3d('+[scale,scale,scale].join(',')+') '+
    'rotateZ('+roll+'deg) rotateX('+elevation+'deg) rotateY('+turn+'deg)'
  const layers=stack.map(({points,z,mid},i)=>{
    const pos=points.map(screen)
    const top=compact?(turn>=0?1:0):(elevation<0?0:3)
    const pin=pos[top]
    return {pos,mid:screen(mid),pin:pin.map(fmt),
      transform:transform+' translateZ('+z+'px)',
      opacity:select===i?1:1-lift}
  })
  const segment=(a,b)=>'M'+a.map(fmt)+'L'+b.map(fmt)
  const braces=corners.map((_,i)=>segment(layers[0].pos[i],layers[3].pos[i])).join('')
  const centre=segment(layers[0].mid,layers[3].mid)
  return {layers,braces,centre,scale}
}
