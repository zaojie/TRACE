import siteConfig from '../../site.config.json' with {type:'json'}
import * as T from 'three'
import {texture} from '../solids.js'
import {regionProof} from '../region-print.js'
import {stations} from '../region.js'
import {columns,makePath,needleX,pitch,rows,webWidth,flutter,strips} from './paper-path.js'

// 底纹与油墨在同一条纸路上。站点地图只作一次静态制版，落针仅更新小尺寸的透明墨版。
const repeat=32,period=pitch*repeat
const coal='#15191e',saffron='#ffdb00'
const wrap=r=>r-repeat*Math.floor(r/repeat)
const blank=(w,h)=>typeof document==='undefined'?new OffscreenCanvas(w,h):Object.assign(document.createElement('canvas'),{width:w,height:h})
function plate(w,h,paint){
  const mat=texture(w,h,paint)
  const map=mat.map
  map.wrapT=T.RepeatWrapping
  mat.dispose()
  return map
}

function form(){
  return plate(1024,2048,(c,w,h)=>{
    c.fillStyle='#f9f7eb';c.fillRect(0,0,w,h)
    // 木浆纤维、浅蓝纵线和两侧模切。斜视时用 mip 逐渐收掉细屑。
    let seed=1063
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216
    c.fillStyle='#6044211c'
    for(let i=0;i<28500;i++)c.fillRect(rand()*w,rand()*h,1+6*rand(),1.4)
    c.fillStyle='#ffffffd1'
    for(let i=0;i<12000;i++)c.fillRect(rand()*w,rand()*h,1+4*rand(),1)
    const ink=c.createLinearGradient(0,0,w,0)
    ink.addColorStop(0,'#6d665223');ink.addColorStop(.06,'#75653c00')
    ink.addColorStop(.94,'#75653c00');ink.addColorStop(1,'#6d665223')
    c.fillStyle=ink;c.fillRect(0,0,w,h)
    for(const side of [56,965]){
      c.fillStyle='#5d646869';c.fillRect(side,0,2,h)
      c.fillStyle='#ffffff';c.fillRect(side+2,0,2,h)
    }
    c.fillStyle='#5368782b'
    for(let j=0;j<columns;j++)c.fillRect(w*(.5+needleX(j)/webWidth),0,1.4,h)
    for(let y=0;y<h;y+=h/repeat){
      for(let x=75;x<w-70;x+=17)c.fillRect(x,y,8,1.5)
      c.fillStyle='#6c859934'
    }
    for(let i=0;i<repeat;i++){
      const y=(i+.5)*h/repeat
      for(const x of [28,w-28]){
        c.fillStyle='#251f137a';c.beginPath();c.arc(x,y+1,14.3,0,7);c.fill()
        c.fillStyle='#fff';c.beginPath();c.arc(x,y-1,13.7,0,7);c.fill()
        c.save();c.beginPath();c.arc(x,y,12.6,0,7);c.clip();c.clearRect(x-15,y-15,30,30);c.restore()
      }
    }
  })
}

function press(){
  const map=plate(640,1280,()=>{}),charts=[]
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.anisotropy=1
  const {width:w,height:h}=map.image,step=h/repeat
  const c=map.image.getContext('2d')
  let site=0,next=1
  function strip(row,fn){
    const y=(wrap(row)+.5)*step
    for(const offset of y<step*2?[y,y+h]:y>h-step*6?[y,y-h]:[y]){
      c.save();c.translate(0,offset);fn(c);c.restore()
    }
    map.needsUpdate=true
  }
  function sign(ctx,progress){
    ctx.beginPath();ctx.rect(42,-49,(w-84)*progress,step*7);ctx.clip()
    ctx.fillStyle='#faf8ed';ctx.fillRect(42,-49,w-84,98)
    if(progress===1){
      ctx.drawImage(charts[site],45,54,w-90,126)
      ctx.fillStyle=coal
      ctx.fillRect(42,184,w-84,2.7)
      ctx.font='800 17px monospace';ctx.fillText(stations[site].en,43,203)
      for(let i=0;i<53;i++)ctx.fillRect(204+i*7.4,194,i%5?1.45:2.7,i%5?11:18)
    }
    ctx.fillStyle=coal
    ctx.fillRect(42,-48,w-84,3.5)
    ctx.fillRect(42,43,w-84,4.5)
    ctx.font='1000 72px Arial';ctx.fillText(siteConfig.name,43,2)
    ctx.fillStyle=saffron;ctx.fillRect(485,-41,113,81)
    ctx.fillStyle=coal;ctx.font='900 64px monospace';ctx.fillText(stations[site].code,503,1)
    ctx.transform(1,0,-.44,1,0,0)
    for(let i=0;i<12;i++)ctx.fillRect(309+12.55*i,-29,6.4,56)
  }
  function dots(ctx,x,n){
    // 固定针脚的索引纹。它只随字车位置改变，与输入法、字符种类和具体内容无关。
    for(let i=x;i<x+n;i++){
      const a=Math.round(w*(.5+needleX(i)/webWidth))
      ctx.fillStyle=saffron;ctx.fillRect(a-16,-16,33,32)
      ctx.fillStyle=coal
      for(let j=0;j<4;j++)for(let k=0;k<5;k++){
        if(k===(j+i)%6)continue
        ctx.fillRect(a-13+j*6.6,-13+k*5.54,5.3,4.9)
      }
    }
  }
  function mark(kind,row,x,n=1){
    if(kind==='issue')strip(row,c=>sign(c,x))
    else strip(row,c=>dots(c,x,n))
  }
  function reset(index){
    site=index;next=1
    if(!charts[site]){
      charts[site]=blank(1,1)
      regionProof(charts[site],index,{width:1180,height:338,ink:'#142430',accent:saffron,weight:5})
    }
    c.clearRect(0,0,w,h)
    for(let i=1;i<=2;i++)mark('issue',2-i*8,1)
  }
  function advance(feed){
    // 油墨循环缓存远长于可见段。下一面抵达纸槽前先把上一次的针脚清掉。
    const to=Math.floor(feed/pitch)
    while(next<=to){
      strip(next+9,c=>c.clearRect(0,-step*.5,w,step))
      next++
    }
  }
  return {map,advance,mark,reset}
}

export function paper(root){
  const roller=makePath(),ink=press()
  const stock=new T.MeshStandardMaterial({roughness:.89,side:T.DoubleSide,alphaTest:.47})
  stock.onBeforeCompile=shader=>{
    shader.uniforms.pressInk={value:ink.map}
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\nuniform sampler2D pressInk;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec4 dotInk=texture2D(pressInk,vMapUv);
        diffuseColor.rgb=mix(diffuseColor.rgb,dotInk.rgb,dotInk.a*(gl_FrontFacing?1.0:0.06));`)
  }
  stock.customProgramCacheKey=()=> 'tape-with-ink'
  const segments=strips
  const surface=new T.PlaneGeometry(webWidth,1,segments,rows-1)
  const pos=surface.getAttribute('position'),uv=surface.getAttribute('uv')
  const sheet=new T.Mesh(surface,stock)
  sheet.frustumCulled=false
  sheet.userData.moving=true
  root.add(sheet)
  let lastF=-1,lastLag=-1,lastFlex=-1,lastRipple=false
  function feed(distance=0,lag=0,flex=0,impacts=[],time=0){
    const ripple=impacts.length>0
    if(!ripple&&!lastRipple&&distance===lastF&&lag===lastLag&&flex===lastFlex)return
    lastF=distance;lastLag=lag;lastFlex=flex;lastRipple=ripple
    ink.advance(distance)
    const {at,y,z,s}=roller,offset=distance%period+pitch*.5
    for(let k=0;k<=segments;k++){
      const x=(k/segments-.5)*webWidth
      if(!k||ripple)roller.place(lag,flex+flutter(x,impacts,time))
      for(let i=0;i<rows;i++){
        const j=rows-1-i,id=i*(segments+1)+k
        pos.setY(id,y[j]);pos.setZ(id,z[j])
        uv.setY(id,(s[j]-at-offset)/period)
      }
    }
    pos.needsUpdate=true;uv.needsUpdate=true
    surface.computeVertexNormals()
  }
  function setSite(n){
    stock.map??=form()
    ink.reset(n)
    feed()
  }
  setSite(0)
  return {feed,setSite,mark:ink.mark}
}
