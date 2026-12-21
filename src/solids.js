import siteConfig from '../site.config.json' with {type:'json'}
import {initial} from './lettering.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PI=Math.PI, TAU=2*PI, HALF=PI/2
export const {sin,cos}=Math
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const geomCache=new Map()
const geo=(key,create)=>{if(!geomCache.has(key))geomCache.set(key,create());return geomCache.get(key)}
function finish(color,metalness=.1,roughness=.6,extra={}){
  return new T.MeshStandardMaterial({color,metalness,roughness,...extra})
}
export const m={
  polar:finish(0xe4e4df,.27,.384),
  ceramic:finish(0xf5f3e9,.09,.47),
  ivory:finish(0xbcbdb5,.08,.54),
  alum:finish(0xb9bcc0,.95,.28),
  chrome:finish(0xe8ebef,.99,.15),
  steel:finish(0x7f8991,.85,.33),
  titanium:finish(0x50525a,.79,.32),
  charcoal:finish(0x27282c,.48,.43),
  dark:finish(0x181a1e,.28,.56),
  rubber:finish(0x17181c,.04,.71),
  grip:finish(0x272a2d,.026,.65),
  enamel:finish(0x303940,.58,.276),
  magnet:finish(0x51362d,.46,.337,{side:T.DoubleSide}),
  vinyl:finish(0x3b2d26,.41,.351),
  black:finish(0x08090b,.25,.41),
  brass:finish(0xc79049,.92,.33),
  yellow:finish(0xffcb00,.06,.48,{emissive:0x3d2700}),
  accent:finish(0xff780c,.14,.38),
  light:finish(0xffe112,.02,.3,{emissive:0xf6cc10,emissiveIntensity:1.26}),
  red:finish(0xf74a25,.34,.2,{emissive:0x8c0e04}),
  glass:finish(0x141e30,.7,.08),
  clear:finish(0x9fa5b0,.39,.21,{transparent:true,opacity:.24,depthWrite:false}),
  smoke:finish(0x333a45,.66,.19,{transparent:true,opacity:.54,depthWrite:false})
}
for(const [key,mat] of Object.entries(m))mat.name=key
export function makePart(root,dx=0,dy=0,dz=0){
  const g=new T.Group()
  g.userData.axis=V(dx,dy,dz)
  root.add(g)
  return g
}
// 总成移动与组件内部行程相互独立。相同向量才能合批，以便镜片、压圈等沿轴分开。
export function shift(g,x=0,y=0,z=0){
  g.userData.travel=x||y||z?V(x,y,z):null
}
export function articulate(g,t){
  for(const mesh of g.children){
    const {travel,zero}=mesh.userData
    if(travel&&zero)mesh.position.copy(zero).addScaledVector(travel,t)
  }
}
export function mesh(g,geom,material,x,y,z,rx=0,ry=0,rz=0){
  const v=new T.Mesh(geom,material)
  v.position.set(x,y,z);v.rotation.set(rx,ry,rz);g.add(v)
  if(g.userData.travel)v.userData.travel=g.userData.travel
  return v
}
export function box(g,mat,x,y,z,w,h,d,r=0,rz=0){
  const key=[w,h,d,r].join('_')
  return mesh(g,geo(key,()=>r?new RoundedBoxGeometry(w,h,d,r>.08?3:r>.028?2:1,r):new T.BoxGeometry(w,h,d)),mat,x,y,z,0,0,rz)
}
export function drum(g,mat,x,y,z,r,depth,rx=HALF,segments=64,rBack=r){
  const key=['drum',r,rBack,depth,segments].join('_')
  return mesh(g,geo(key,()=>new T.CylinderGeometry(r,rBack,depth,segments)),mat,x,y,z,rx)
}
export function sphere(g,mat,x,y,z,w,h=w,d=w){
  const s=mesh(g,geo('lens',()=>new T.SphereGeometry(1,40,24)),mat,x,y,z)
  s.scale.set(w,h,d)
  return s
}
// 空心镜筒，正反两端保留实体倒角和内部侧壁。
export function ring(g,mat,x,y,z,r,inside,depth,bevel=.008,rx=HALF,segments=80){
  const key=['ring',r,inside,depth,bevel,segments].join('_')
  return mesh(g,geo(key,()=>{
    const b=Math.min(bevel,depth*.4,(r-inside)*.36),h=depth*.5
    const lathe=[[inside,-h+b],[inside+b,-h],[r-b,-h],[r,-h+b],[r,h-b],[r-b,h],[inside+b,h],[inside,h-b],[inside,-h+b]]
    return new T.LatheGeometry(lathe.map(([x,y])=>new T.Vector2(x,y)),segments)
  }),mat,x,y,z,rx)
}
export function cord(g,mat,points,r=.012){
  const path=new T.CatmullRomCurve3(points.map(v=>V(...v)))
  return mesh(g,new T.TubeGeometry(path,points.length*5,r,8,false),mat,0,0,0)
}
export function screw(g,x,y,z,r=.045,sign=1,mat=m.steel){
  drum(g,m.black,x,y,z,r*1.15,.01,HALF,20)
  drum(g,mat,x,y,z+sign*.006,r,.016,HALF,20)
  const slant=sin(27*x+7*y)*2
  for(const a of [slant,slant+HALF]){
    box(g,m.black,x,y,z+sign*.015,r*1.42,r*.23,.004,0,a)
  }
}
export function ribs(g,mat,x,y,z,r,depth,count,rx=HALF,w=.018,h=.016){
  for(let i=0;i<count;i++){
    const a=TAU*i/count,dx=r*sin(a),dy=r*cos(a)
    if(rx===HALF)box(g,mat,x+dx,y+dy,z,w,h,depth,0,-a)
    else box(g,mat,x+dx,y,z+dy,w,depth,h).rotation.y=a
  }
}
export function texture(w,h,draw,alpha=true){
  const canvas=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.textBaseline='middle';c.fillStyle='#fff'
  draw(c,w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:alpha?.32:0})
  material.userData.flat=true
  return material
}
export function image(g,mat,x,y,z,w,h,ry=0,rx=0,rz=0){
  return mesh(g,geo('print_'+w+'_'+h,()=>new T.PlaneGeometry(w,h)),mat,x,y,z,rx,ry,rz)
}
export function label(g,str,color,x,y,z,w,h,ry=0,rx=0,rz=0,weight=800){
  const ratio=w/h, dw=Math.ceil(ratio*80)
  const mat=texture(dw,80,(c,w,h)=>{
    c.font=weight+' 70px Arial'
    c.fillStyle=color
    c.textAlign='center'
    const size=c.measureText(str).width
    c.translate(w/2,h/2+4);c.scale(w/size,1)
    c.fillText(str,0,0)
  })
  return image(g,mat,x,y,z,w,h,ry,rx,rz)
}
export function bars(g,x,y,z,w,h,color='#111416',ry=0){
  image(g,texture(420,95,c=>{
    c.fillStyle=color
    for(let i=0;i<50;i++)c.fillRect(i*8.4,0,i%4?2+(i%3)*1.5:7,95)
  }),x,y,z,w,h,ry)
}
export function logo(g,x,y,z,w,color='#16181c',ry=0){
  image(g,texture(240,182,c=>{
    if(siteConfig.name!=='YHMX'){
      c.translate(29,0);c.scale(1.82,1.82)
      c.fillStyle=color
      c.fill(new Path2D(initial(siteConfig.name)),'evenodd')
      return
    }
    c.scale(4,4);c.fillStyle=color
    c.fill(new Path2D('M1 0h12l17 28L47 0h12L36 37v8H24v-8ZM13 30l8 14H5zM47 30l8 14H39Z'))
    c.fillStyle='#ffdf00';c.fill(new Path2D('M20 0h20L30 17Z'))
  }),x,y,z,w,w*.758,ry)
}
// 同一件内相同材质的结构合并为一次绘制，保留各个零件的移动轴。
export function assemble(root){
  for(const part of root.children){
    const clusters=new Map()
    shift(part)
    for(const child of part.children){
      const material=child.material,offset=child.userData.travel
      const key=material.id+'|'+(offset?offset.toArray().join(','):'')
      if(!clusters.has(key))clusters.set(key,[])
      clusters.get(key).push(child)
    }
    for(const children of clusters.values()){
      if(children.length<2)continue
      const mat=children[0].material
      const pieces=children.map(mesh=>{
        mesh.updateMatrix()
        const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone()
        g.applyMatrix4(mesh.matrix)
        return g
      })
      const combined=mergeGeometries(pieces)
      if(!combined)continue
      pieces.forEach(p=>p.dispose())
      part.remove(...children)
      const batch=mesh(part,combined,mat,0,0,0)
      if(children[0].userData.travel)batch.userData.travel=children[0].userData.travel
    }
    for(const v of part.children)if(v.userData.travel)v.userData.zero=v.position.clone()
  }
  geomCache.clear()
  return root
}
