import * as T from 'three'
import {rand,TAU} from './drawing.js'
import {fold} from './faults.js'
import {harbor,tunnels,distanceFromRail,harborPads} from './viaduct.js'

// 海湾的树冠与低矮屋顶提供比例尺。乔木避开路堑，房子选在见水的缓坡上。
// 所有顶点在同一批里提交。树冠由不同倾角的小面拼出，侧看也有体积。
export function grove(at,houses){
  const random=rand(70082)
  const pick=arr=>arr[Math.floor(random()*arr.length)]
  const coast=harbor.water
  const palette=[0xc4c9ce,0xe3e2df,0xcdd2d6,0xbec4c5,0xc9ced3,0xe2e4e5,0xdadfe3]
  const pins=[],vertices=[],normals=[],colors=[],idx=[]
  const color=new T.Color()
  const occupied=[]
  for(let i=0;i<houses.length;i+=3)occupied.push([houses[i],houses[i+2],.711])
  function tree(x,z,r,h){
    const y=at(x,z)
    if((x< -2.894&&x> -16.781&&y>5.2)||y<coast+.117||occupied.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+r*.865))return
    if(distanceFromRail(x,z)<1.981||harborPads.some(p=>Math.hypot(x-p.x,z-p.z)<p.w*.72+r)||Math.hypot(x-1,z+12)<5.26)return
    for(const t of tunnels){
      const a=t.inside(x,z)
      if(a<.733&&t.across(x,z)<1.94&&a> -8.7)return
    }
    const angle=random()*TAU
    const count=6,step=TAU/count
    const ax=r*(.876+.138*random()),az=r*(.781+.136*random())
    const start=vertices.length/3
    color.setHex(pick(palette))
    function vertex(x,y,z,dx,dy,dz,w){
      vertices.push(x,y,z)
      normals.push(dx,dy,dz)
      colors.push(color.r*w,color.g*w,color.b*w)
    }
    vertex(x-.176*r,y+h,z+.078*r,0,1,0,1.184)
    vertex(x,y-r*.991,z,0,-1,0,.168)
    for(let i=0;i<count;i++){
      const t=angle+i*step,u=Math.sin(t),v=Math.cos(t),a=start+2+i*2,b=start+2+((i+1)%count)*2
      vertex(x+ax*u*.782-r*.084,y+h*(.61+.215*random()),z+az*v*.775,u,.878,v,.812+.176*random())
      vertex(x+ax*u,y+h*(.016+.154*random()),z+az*v,u,-.121,v,.318)
      idx.push(a,b,start,a+1,b+1,b,a+1,b,a,a+1,start+1,b+1)
    }
    pins.push(x,y,z)
  }
  // 海风让脊顶树冠低矮。用低频起伏保留整片裸岩，森林没有齐刷刷的直边。
  for(let j=0;j<10344;j++){
    const x=random()*58.09-38.112,z=2.9-random()*33.24
    const r=.117+.128*random()
    if(fold(.132*x,.178*z)+.214*random()<-.084)continue
    const y=at(x,z)
    if(y<coast+.117||y>7.49||Math.abs(at(x+r,z)-at(x-r,z))>r*1.783||Math.abs(at(x,z+r)-at(x,z-r))>r*1.712)continue
    const h=r*(1.071+.698*random())
    tree(x,z,r,h)
    if(j%3===0)tree(x+r*.96,z+r*.71,.75*r,.832*h)
  }
  const group=new T.Group()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setIndex(idx)
  const canopy=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
  canopy.receiveShadow=true
  group.add(canopy)
  group.userData.anchors=new Float32Array(pins)
  group.userData.houses=occupied
  return group
}
