import * as T from 'three'
import {pigment} from './pigment.js'

// 模型按材料和关节分批。成排百叶、立柱、桁架等构件只需一次绘制调用。
export const C={
  snow:0xfffef7,white:0xf4f4ef,fog:0xdde0dd,chalk:0xebeee9,silver:0xb6bec3,
  grey:0x88959e,steel:0x52606d,graphite:0x30363b,ink:0x11171e,coal:0x232529,
  window:0x132b3b,zinc:0xacb8c0,panel:0xf1ede4,yellow:0xffda00,lemon:0xfcf032,ochre:0xc79d02,blue:0x469fae,coral:0xff5337
}
export const TAU=Math.PI*2
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function rand(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
const colors=new Map()
function color(c){
  if(!colors.has(c))colors.set(c,new T.Color(c))
  return colors.get(c)
}
const cube=new T.BoxGeometry(1,1,1)
const samples=new Map()
const prim=(key,generate)=>{
  if(!samples.has(key))samples.set(key,generate())
  return samples.get(key)
}
const up=V(0,1,0)
const p=V(),q=V(),buf=V(),rotation=new T.Quaternion(),scale=V(),transform=new T.Matrix4()
const outer=new T.Matrix4(),m=new T.Matrix4(),euler=new T.Euler()
const axis=V()
export const arr=point=>Array.isArray(point)?point:[point.x,point.y,point.z]

export class Drawing{
  constructor(){
    this.xyz=[];this.rgb=[];this.ink=[];this.stroke=[]
    this.origin=new T.Matrix4()
  }
  // 构件可以在局部坐标系里反复使用。
  frame(x,y,z,rx,ry,rz,fn){
    const prev=this.origin
    const next=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    next.setPosition(x,y,z)
    this.origin=prev.clone().multiply(next)
    fn()
    this.origin=prev
    return this
  }
  geometry(g,t,c){
    const co=color(c),indices=g.index?.array,positions=g.attributes.position.array
    const count=indices?indices.length:positions.length/3
    const matrix=outer.multiplyMatrices(this.origin,t),el=matrix.elements
    for(let i=0;i<count;i++){
      const j=(indices?indices[i]:i)*3,x=positions[j],y=positions[j+1],z=positions[j+2]
      this.xyz.push(el[0]*x+el[4]*y+el[8]*z+el[12],
        el[1]*x+el[5]*y+el[9]*z+el[13],el[2]*x+el[6]*y+el[10]*z+el[14])
      this.rgb.push(co.r,co.g,co.b)
    }
    return this
  }
  box(x,y,z,w,h,d,c=C.white,rx=0,ry=0,rz=0){
    rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    transform.compose(p.set(x,y,z),rotation,scale.set(w,h,d))
    return this.geometry(cube,transform,c)
  }
  column(x,y,z,r,h,c=C.white,faces=20,ratio=1,rx=0,ry=0,rz=0){
    const shape=prim('col'+faces+'/'+ratio,()=>new T.CylinderGeometry(ratio,1,1,faces))
    rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    transform.compose(p.set(x,y,z),rotation,scale.set(r,h,r))
    return this.geometry(shape,transform,c)
  }
  ring(x,y,z,r,tube,c,rx=0,ry=0,rz=0,span=TAU,n=104){
    const k='arc'+tube/r+'/'+n+'/'+span
    const shape=prim(k,()=>new T.TorusGeometry(1,tube/r,6,n,span))
    rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    return this.geometry(shape,transform.compose(p.set(x,y,z),rotation,scale.set(r,r,r)),c)
  }
  beam(a,b,w,c=C.white,d=w,round=false){
    p.fromArray(arr(a));q.fromArray(arr(b))
    axis.subVectors(q,p)
    const length=axis.length()
    if(length<.00001)return this
    rotation.setFromUnitVectors(up,axis.normalize())
    transform.compose(p.lerp(q,.5),rotation,scale.set(w,length,d))
    const shape=round?prim('rod',()=>new T.CylinderGeometry(.5,.5,1,8)):cube
    return this.geometry(shape,transform,c)
  }
  face(points,c,flip=false){
    const co=color(c)
    for(let i=1;i<points.length-1;i++){
      const ids=flip?[0,i+1,i]:[0,i,i+1]
      for(const id of ids){
        buf.fromArray(arr(points[id])).applyMatrix4(this.origin)
        this.xyz.push(buf.x,buf.y,buf.z)
        this.rgb.push(co.r,co.g,co.b)
      }
    }
    return this
  }
  line(a,b,c=C.ink){
    const co=color(c)
    for(const v of [a,b]){
      buf.fromArray(arr(v)).applyMatrix4(this.origin)
      this.ink.push(buf.x,buf.y,buf.z);this.stroke.push(co.r,co.g,co.b)
    }
    return this
  }
  path(points,c,width=0){
    for(let i=1;i<points.length;i++){
      if(width)this.beam(points[i-1],points[i],width,c)
      else this.line(points[i-1],points[i],c)
    }
    return this
  }
  // 直线放样，底面与顶面的顶点数需要一致。
  solid(base,cap,c=C.white,edge=c){
    this.face(cap,c);this.face(base,c,true)
    for(let i=0;i<cap.length;i++){
      const j=(i+1)%cap.length
      this.face([base[i],base[j],cap[j],cap[i]],Array.isArray(edge)?edge[i%edge.length]:edge)
    }
    return this
  }
  finish({shade=true,cast=true,ink=.67,ground=false}={}){
    const group=new T.Group()
    const build=(p,c)=>{
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      return g
    }
    if(this.xyz.length){
      const g=build(this.xyz,this.rgb)
      g.computeVertexNormals()
      const material=shade?pigment(ground):
        new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
      const model=new T.Mesh(g,material)
      model.castShadow=cast;model.receiveShadow=shade
      group.add(model)
    }
    if(this.ink.length){
      const g=build(this.ink,this.stroke)
      const material=new T.LineBasicMaterial({vertexColors:true,transparent:ink<1,opacity:ink,depthWrite:false})
      const drawing=new T.LineSegments(g,material)
      group.add(drawing)
    }
    this.xyz=this.ink=this.rgb=this.stroke=null
    return group
  }
}

export function rectangle(x,y,z,w,d,bevel=0){
  const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5,s=bevel
  if(!bevel)return [[a,y,c],[a,y,e],[b,y,e],[b,y,c]]
  return [[a+s,y,c],[a,y,c+s],[a,y,e-s],[a+s,y,e],[b-s,y,e],[b,y,e-s],[b,y,c+s],[b-s,y,c]]
}

// 数字在建筑表面同样是实体，远处缩小也不会依赖屏幕字重。
const digit=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
export function stencil(d,text,x,y,z,s,c=C.graphite){
  const dx=s*.72,stroke=s*.116
  let start=x-dx*(text.length-1)*.5
  for(const n of String(text)){
    const marks=digit[Number(n)]||''
    for(const seg of marks){
      const horizontal=seg==='a'||seg==='d'||seg==='g'
      const tx=horizontal?0:seg==='e'||seg==='f'?-.238:.238
      const ty=seg==='a'?.46:seg==='d'?-.46:seg==='g'?0:seg==='f'||seg==='b'?.222:-.222
      d.box(start+tx*s,y+ty*s,z,horizontal?.55*s:stroke,horizontal?stroke:.43*s,s*.022,c)
    }
    start+=dx
  }
}

// 交替明暗的格栅和成排护栏。先算分段数，末端不会超出基座。
export function slats(d,x,y,z,w,h,count,c=C.silver){
  d.box(x,y,z,w,h,.045,C.graphite)
  for(let i=0;i<count;i++)d.box(x-w*.5+(i+.5)*w/count,y,z+.028,w/count*.55,h,.067,c)
}
export function fence(d,a,b,height=.19,color=C.ink,step=.37){
  const n=Math.ceil(V(...a).distanceTo(V(...b))/step)
  const to=(u,v)=>[u[0],u[1]+v,u[2]]
  d.beam(to(a,height),to(b,height),.021,color)
  d.line(to(a,height*.52),to(b,height*.52),color)
  for(let i=0;i<=n;i++){
    const q=V(...a).lerp(V(...b),i/n).toArray()
    d.beam(q,to(q,height),.015,color)
  }
}
