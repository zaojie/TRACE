import siteConfig from '../site.config.json' with {type:'json'}
import {preparedPlate,composePlate,steps} from './atlas-plate.js'
import {ridgePlate,lightRidge,preparedRidge} from './ridge-plate.js'
import {number} from './runtime.js'
import {notes,pitch,phases} from './harmonics.js'
import {wind} from './wave-plate.js'
import {stops} from './aperture.js'
import {diaphragm,meter} from './iris-plate.js'
import {lunation,phasePlate} from './lunation.js'
import {traction,treadPlate} from './traction.js'
import {overpass,sweepPass} from './overpass.js'
import {twilight,daybreak} from './twilight.js'

// 纸张、图形、字版共用一个 500 × 700 坐标系。预览分三次印，整张导出时直接叠到同一 SVG。
export const studies=[
  {en:'ATLAS',zh:'地形拓印',note:'平看是等高线。把纸面倾斜，山谷会从一叠细线中升起来。',paper:'#f3f2e9',ink:'#14181a',swatch:'#fff000',series:'RELIEF MAP',control:'倾角',start:66,format:v=>Math.round(v*.76)+'°',draw:atlas},
  {en:'SIGNAL',zh:'信号采集',note:'把一个周期折成圆环。调节振幅，看线圈随波形起伏。',paper:'#ffeb00',ink:'#111214',swatch:'#111214',series:'WAVEFORM',control:'振幅',start:44,format:v=>Math.round(v)+'%',draw:signal},
  {en:'RIDGE',zh:'山脊剖面',note:'从远到近排开九十四道山脊。日轮下沉时，山影沿着纸边移动。',paper:'#181a1d',ink:'#f3f1e9',swatch:'#ff5337',series:'ELEVATION',control:'日高',start:69,format:v=>Math.round(v*.9)+'°',draw:ridge},
  {en:'IRIS',zh:'光圈叶片',note:'九片叶片各自绕固定支点转动。光圈越小，留在孔内的风景越少。',paper:'#eaeef0',ink:'#1444d9',swatch:'#1444d9',series:'APERTURE',control:'光圈',start:25,format:v=>'ƒ/'+stops(v/100).toFixed(1),draw:iris},
  {en:'LUNA',zh:'月相推演',note:'拖动相位，看日照边界划过月面。再把角度带到月球臂上。',paper:'#10202b',ink:'#d9eeed',swatch:'#ffc337',series:'LUNATION',control:'相位',start:36,format:v=>Math.round(v*3.6)+'°',draw:lunation,bind:phasePlate},
  {en:'TRAIL',zh:'月面车辙',note:'内轮比外轮走得短。调节转角，对照两道车辙和前轮朝向。',paper:'#f4f2e6',ink:'#15181d',swatch:'#ff542a',series:'TRACTION',control:'转角',start:78,format:v=>Math.round((v-50)*.48)+'°',draw:traction,bind:treadPlate},
  {en:'PASS',zh:'卫星过境',note:'把站点的高程变成球面网点。沿弧线移动卫星，看太阳翼迎光的一面。',paper:'#174fc4',ink:'#eef1e9',swatch:'#efff40',series:'OVERPASS',control:'过境',start:67,format:v=>Math.round(v)+'%',draw:overpass,bind:sweepPass},
  {en:'DAWN',zh:'晨昏分界',note:'同一座山印两次。将冷色山脊倒过来，在晨光和夜色之间移动分界线。',paper:'#f8f0da',ink:'#151b2b',swatch:'#fc4d27',series:'TWILIGHT',control:'分界',start:47,format:v=>Math.round(v)+'%',draw:twilight,bind:daybreak}
]
import {stations} from './region.js'
export const terrains=stations.map(s=>s.name)
const seq=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const pt=(x,y)=>x.toFixed(1)+','+y.toFixed(1)
const dot=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const line=(d,w=1,color='currentColor',extra='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" '+extra+'/>'
const text=(x,y,value,size=11,weight=550,options='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" '+options+'>'+value+'</text>'
const fat=(x,y,value,w,size,extra='')=>text(x,y,value,size,930,'class="print-fat" lengthAdjust="spacingAndGlyphs" textLength="'+w+'" '+extra)
const cross=(x,y,w=5)=>'M'+(x-w)+' '+y+'h'+2*w+'M'+x+' '+(y-w)+'v'+2*w
const bracket=(x,y)=>'M'+x+' '+(y+14)+'v-14h14M'+(500-x)+' '+(y+14)+'v-14h-14M'+x+' '+(700-y-14)+'v14h14M'+(500-x)+' '+(700-y-14)+'v14h-14'
const {sin,cos,PI}=Math

const fix=u=>Number(u.toFixed(3))
function atlas(site){
  const yellow='#ffea00',ink='#161a1c'
  const plate=preparedPlate(site)
  const base='<g opacity=".27">'+line(seq(20,i=>'M'+(12.5+25*i)+' 50V637')+seq(24,i=>'M0 '+(52.5+25*i)+'H500'),.75,ink,'stroke-dasharray="1 4"')+'</g>'+
    '<circle cx="250" cy="333" r="228" fill="'+yellow+'"/>'+
    '<g transform="translate(250 358)">'+line(seq(180,i=>{
      const t=i*PI/90,r=i%15===0?194:i%5===0?201:206
      if(Math.abs(t-PI)>PI*.69)return ''
      return 'M'+pt(r*sin(t),-r*cos(t))+'L'+pt(211*sin(t),-211*cos(t))
    }),1.19)+'</g>'+
    line('M250 214V552M18 358H482',.85,ink,'stroke-dasharray="11 4 2 3"')+
    fat(21,225,'ATLAS',456,188,'data-underprint="" fill="#ff4b27" aria-hidden="true"')+
    fat(14,219,'ATLAS',456,188,'data-underprint="" fill="#00b8c4" aria-hidden="true"')+
    fat(18,223,'ATLAS',456,188,'data-underprint=""')
  const marks='<g data-atlas-site="'+site+'">'+plate.svg+'</g>'
  const label=line('M24 569H476',2)+
    line(cross(31,253,7)+cross(469,253,7)+cross(31,509,7)+cross(469,509,7),2.25)+
    text(25,557,'T–'+number(site+1)+'  /  '+['SNOWLINE','COAST','RED SAND'][site],11,680)+
    text(475,557,steps+' LEVELS',10,650,'text-anchor="end"')+
    text(24,617,'地形拓印',36,900,'class="print-zh"')+
    text(475,594,'0'+(site+1)+'  /  '+terrains[site],14,670,'text-anchor="end" class="print-zh"')+
    text(476,618,'',17,750,'data-reading="" text-anchor="end"')+
    line('M242 606h96',1.1)+line('M242 606h48',4)+line('M242 600v12m24-12v12m24-12v12m24-12v12m24-12v12',1.45)
  return [base,marks,label]
}
function signal(site){
  const coords=seq(53,i=>'M'+fix(25+450*i/52)+' 568v'+(i%13===0?10:i%4===0?6:3))
  return [
    line('M25 330H475M250 180V507',.83,'#6e681f','stroke-dasharray="3 6"')+
    fat(15,191,'SIGNAL',454,171,'data-underprint=""')+
    line(cross(30,216)+cross(470,216)+cross(30,490)+cross(470,490),1.8),
    '<path data-wave="'+site+'" fill="#ffeb00" stroke="currentColor" stroke-width="1.55"/>'+
    line('M25 538H475',.8,'currentColor','stroke-dasharray="1 4"')+
    line('',2.3,'currentColor','data-trace=""'),
    line('M24 511H476M24 562H476',1.7)+line(coords)+
    '<path d="M25 595h54v23H25z"/><g fill="#ffeb00">'+text(34,612,'S–'+number(site+1),12,750)+'</g>'+
    text(91,604,terrains[site],14,790,'class="print-zh"')+
    text(91,618,notes[site]+' / '+pitch(site).toFixed(1)+' Hz',10,680)+
    '<rect x="205" y="606" height="7" width="56" opacity=".21"/><rect x="205" y="606" height="7" data-meter=""/>'+
    text(313,614,'',15,700,'text-anchor="end" data-reading=""')+
    text(475,618,'信号采集',32,900,'text-anchor="end" class="print-zh"')+
    text(250,38,phases+' SAMPLES',10,600,'text-anchor="middle"')
  ]
}
function ridge(site,cut){
  const index=cut&&String(cut.row).padStart(3,'0')
  const sky='<g fill="#ff5035" data-star="">'+dot(0,0,111)+'</g>'+
    '<g opacity=".57">'+line(seq(19,i=>'M'+(25+i*25)+' 64V531')+seq(17,i=>'M24 '+(65+i*25)+'H476'),.8,'#fff1dc','stroke-dasharray="2 5"')+'</g>'+
    (cut?'':fat(15,619,'RIDGE',454,147,'data-underprint=""'))
  const marks=cut?ridgePlate(site,cut.row):preparedRidge(site).svg
  const bar=cut?'<g fill="#ffec06">'+text(24,507,'A   /   '+index,12,760)+text(476,507,'A′',12,750,'text-anchor="end"')+'</g>'+
    text(250,507,'94 SECTIONS',10,640,'text-anchor="middle"'):''
  return [
    sky,marks,
    text(24,97,cut?terrains[site]:'山脊剖面',33,900,'class="print-zh"')+
    text(25,121,(cut?'A—A′':'94 SECTIONS')+'  /  '+number(site+1),11,680)+
    (cut?'':text(174,96,terrains[site],16,760,'class="print-zh"'))+
    line(seq(19,i=>'M'+(280+i*7.5)+' 100v-'+(i%9?i%3?5:9:14)),1.38)+
    '<g data-altimeter=""><path d="M275 78l5 7 5-7Z"/>'+line('M280 85V106',2)+'</g>'+
    text(476,99,'',20,720,'text-anchor="end" data-reading=""')+
    line(cross(30,145,4)+cross(470,145,4),1.61)+bar+
    (cut?fat(16,615,'RIDGE',454,117):'')
  ]
}
function iris(site){
  return [
    fat(16,185,'IRIS',453,173,'data-underprint=""')+
    line(cross(30,216)+cross(470,216)+cross(30,523)+cross(470,523),1.94),
    diaphragm(site),
    text(24,619,'光圈叶片',32,900,'class="print-zh"')+
    text(186,601,'0'+(site+1)+'  /  '+terrains[site],14,770,'class="print-zh"')+
    text(186,619,'35 mm  /  9 BLADES',10,620)+
    text(475,619,'',26,750,'text-anchor="end" data-reading=""')
  ]
}
export function paperParts(n,site=0,cut){
  const study=studies[n],parts=study.draw(site,cut)
  const bars=seq(41,i=>'M'+(25+i*2.9).toFixed(1)+' 650v'+(i%3?19:24))
  parts[0]='<path fill="'+study.paper+'" d="M0 0H500V700H0Z"/>'+parts[0]
  parts[2]=line(bracket(10,10),.75)+
    text(25,38,siteConfig.name+'  /  VISUAL STUDIES',10,650)+text(475,38,number(n+1)+'  /  '+study.series,10,650,'text-anchor="end"')+
    line('M24 50H476')+parts[2]+line('M24 637H476',1.5)+line(bars,1)+line('M39 650V669M60 650V669M82 650V669M89 650V669M115 650V669M134 650V669',3)+
    text(166,657,'FORM EXERCISE   /   '+number(n+1),9,550)+text(166,673,'GRAPHIC DESIGN',9,550)+
    '<path d="M420 649h9l13 23h-9zm18 0h9l13 23h-9zm18 0h9l13 23h-9z"/>'
  return parts.map((body,i)=>'<g data-pass-ink="'+i+'">'+body+'</g>')
}
let serial=0
export function printSvg(n,body){
  const study=studies[n]
  // 印刷台和放大页可能同时挂载。每份图独立引用自己的活动边界。
  if(n===4||n===7){
    const prefix='ink-'+(++serial)+'-'
    body=body.replace(/(moon-pass|head-cut|base-cut)/g,id=>prefix+id)
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" class="print" viewBox="0 0 500 700" role="img" aria-label="'+study.zh+'海报" style="color:'+study.ink+'" fill="currentColor">'+body+'</svg>'
}
export function press(root,n){
  const one=selector=>root.querySelector(selector)
  const output=one('[data-reading]'),study=studies[n]
  let adjust
  if(n===0){
    adjust=composePlate(root)
  }else if(n===1){
    adjust=wind(root)
  }else if(n===2){
    adjust=lightRidge(root)
  }else if(n===3){
    adjust=meter(root)
  }else adjust=study.bind(root)
  let last
  return value=>{
    const v=fix(value)
    if(v===last)return
    last=v
    adjust(v/100)
    const label=study.format(value)
    if(output.textContent!==label)output.textContent=label
  }
}
