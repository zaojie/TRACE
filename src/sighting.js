import {lookout,plain,strait} from './corridor.js'

// 标记用地表上的两个基向量，在镜头转动时重新投到纸上。
// 地形的陡崖会遮住检修道，测绘符号留在站坪的平面，避免盘面被陡坡撕开。
const points=[
  [lookout.x,lookout.z,lookout.top,.194],
  [.024,strait.line-.078,strait.deck,.226],
  [.533,-.25,plain,.207]
]
function ticks(n,r0,r1,skip=1){
  let path=''
  for(let i=0;i<n;i+=skip){
    const a=i*2*Math.PI/n,x=Math.cos(a),y=Math.sin(a)
    const short=i%4?r0:r0-3.6
    path+='M'+(x*short).toFixed(3)+' '+(y*short).toFixed(3)+'L'+(x*r1).toFixed(3)+' '+(y*r1).toFixed(3)
  }
  return path
}
export function sighting(host){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.classList.add('map-survey')
  svg.setAttribute('aria-hidden','true')
  const compass=ticks(72,123,125),offsets=[-29,55,173]
  const mark='<path fill="currentColor" stroke="none" d="M-6 -132H6L0 -122Z"/>'
  const notch='<path fill="currentColor" stroke="none" d="M-9 0l9 -7V7zM-18 0l8 -7V7zm-9 0 8 -7V7z"/>'
  svg.innerHTML='<defs><pattern id="plate-sight" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">'+
     '<path d="M1 0V4" stroke="currentColor" stroke-width=".93"/></pattern></defs>'+
     points.map((_,i)=>
     '<g data-survey="'+i+'" fill="none" stroke="currentColor" stroke-width=".72">'+
        '<g transform="rotate('+offsets[i]+')">'+
          '<path class="scope-zone" stroke="none" fill="url(#plate-sight)" fill-rule="evenodd" transform="rotate(37)" d="M106 0A106 106 0 1 1 -106 0A106 106 0 1 1 106 0M72 0A72 72 0 1 1 -72 0A72 72 0 1 1 72 0Z"/>'+
          '<circle r="106" stroke-width=".87" stroke-dasharray="1 3" opacity=".74"/>'+
          '<path class="datum-fine" d="'+compass+'" opacity=".88"/><circle class="datum-fine" r="124.5" stroke-width=".79" stroke-dasharray="151 7 21 24 115 56"/>'+
          '<circle r="76" stroke-dasharray="82 36 9 130" stroke-width=".94" opacity=".75"/>'+
          '<g class="datum-fine">'+mark+'<path d="M-133 0h15m118 118v14m118-132h15" stroke-width="2.3"/></g>'+
          '<g class="scope-beam"><circle r="124" stroke="#212327" stroke-width="4" stroke-dasharray="66 734" transform="rotate(11)"/>'+
          '<circle r="124" stroke="#ffed00" stroke-width="2.74" stroke-dasharray="66 734" transform="rotate(11)"/></g>'+
          '<circle r="109" stroke-width="1.9" stroke-dasharray="6 270" opacity=".76"/>'+
        '</g><g class="datum-fine" transform="rotate('+(offsets[i]+111)+') translate(6 -134) scale(.76)">'+notch+'</g>'+
      '</g>').join('')
  host.prepend(svg)
  const rings=[...svg.querySelectorAll('[data-survey]')]
  let last=''
  return {
    light:n=>rings.forEach((ring,i)=>ring.classList.toggle('live',i===n)),
    project(to,w,h){
      const a=to(0,0,.1),b=to(.26,.1,.5),code=[w,h,a.x,a.y,b.x,b.y].join('/')
      if(last===code)return
      last=code
      points.forEach(([x,z,y,r],i)=>{
        const p=to(x,z,y),across=to(x+r,z,y),down=to(x,z+r,y)
        const tx=(across.x-p.x)*w*.01,ty=(across.y-p.y)*h*.01
        const ux=(down.x-p.x)*w*.01,uy=(down.y-p.y)*h*.01
        const area=Math.abs(tx*uy-ty*ux)
        const ring=rings[i]
        ring.setAttribute('transform','matrix('+[tx,ty,ux,uy,p.x*w,p.y*h].map(n=>n.toFixed(5)).join(' ')+')')
        ring.style.opacity=Math.max(0,Math.min(1,(area-.028)*8)).toFixed(3)
      })
    }
  }
}
