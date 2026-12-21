// 首页白模边缘的透明度与纸张加网。以下只有连续曲线和几何纹理，不含建筑或文字。
// 把每张固定的版膜压成一层 Alpha，首屏和实时材质都用这一层对版。
import sharp from 'sharp'
import {tickPrints} from './ticks.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const sat=n=>Math.max(0,Math.min(1,n))
const blend=(a,b,t)=>a+(b-a)*sat(t)
const union=(a,b)=>1-(1-a)*(1-b)
function stops(...s){
  return t=>{
    for(let i=2;i<s.length;i+=2)if(t<=s[i])return blend(s[i-1],s[i+1],(t-s[i-2])/(s[i]-s[i-2]))
    return s.at(-1)
  }
}
const oval=(x,y,u,v,a,b)=>Math.hypot((x-u)/a,(y-v)/b)
const slope=(deg,aspect=1.61)=>{
  const tilt=deg*Math.PI/180
  const a=aspect*Math.sin(tilt),b=-Math.cos(tilt)
  return (x,y)=>.5+((x-.5)*a+(y-.5)*b)/(Math.abs(a)+Math.abs(b))
}
const along=slope(98),longitude=slope(93)
const west=stops(.14,0,.24,1/15,.35,8/15,.48,1)
const north=stops(.01,0,.11,4/15,.19,1,.75,1,.85,4/15,.90,0)
const type=stops(.56,0,.71,2/15,.98,1)
const edge=(x,y)=>{
  const shadow=1-sat(1-x/.61)*sat((.48-y)/.2)
  return west(along(x,y))*north(y)*type(oval(x,y,.136,.38,.38,.34))*shadow
}
const grain=(x,y)=>{
  const hot=sat((.99-oval(x,y,.63,.43,.30,.28))/.69)
  const high=sat((.98-oval(x,y,1,.12,.29,.29))/.9)
  const low=sat((.91-oval(x,y,.09,.9,.23,.23))/.84)
  return union(hot,union(high,low))
}
const ridge=stops(.02,11/15,.37,7/15,.88,0)
const margin=(x,y)=>union(
  ridge(oval(x,y,.02,.04,.51,.48)),
  10/15*sat((.96-oval(x,y,.02,.92,.47,.44))/.89)
)
const reg=stops(.03,1,.11,7/15,.23,0,.45,.8,.86,1)
const masks=[...tickPrints]
const press=async(name,width,height,fn,rgb=0)=>{
  const bytes=Buffer.alloc(width*height*4)
  for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k+=4){
    bytes[k]=rgb>>16;bytes[k+1]=(rgb>>8)&255;bytes[k+2]=rgb&255
    bytes[k+3]=Math.round(255*sat(fn((i+.5)/width,(j+.5)/height)))
  }
  const output=await sharp(bytes,{raw:{width,height,channels:4}}).webp({lossless:true,effort:5}).toBuffer()
  masks.push('--paper-'+name+':url(data:image/webp;base64,'+output.toString('base64')+');')
}
await press('plate',512,356,edge)
await press('grain',320,188,grain)
await press('ridge',282,302,margin)
await press('register',360,90,(x,y)=>reg(longitude(x,y)))
// 静止的台面投影按中心到边缘的距离预印，实时部件仍由三维场景投影。
const center=(x,y)=>oval(x,y,.5,.5,.5,.5)
await press('floor',164,68,(x,y)=>161/255*(1-center(x,y)),0x0b0e13)
const penShadow=stops(0,69/255,.51,33/255,1,0)
await press('desk',152,72,(x,y)=>penShadow(center(x,y)),0x0e171f)
await press('datum',184,184,(x,y)=>(.70-center(x,y)/Math.SQRT2)/.23)
// 以 file:// 双击时跨文件的 mask-image 会变成透明。内嵌版膜，保留本地打开能力。
await mkdir('dist',{recursive:true})
await writeFile('dist/paper.css',':root{\n'+masks.join('\n')+'\n}\n')
