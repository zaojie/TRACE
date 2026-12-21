import {texture} from '../solids.js'
import {phases,notes,voltage,pitch} from '../harmonics.js'
import {stations} from '../corridor.js'
import {smooth} from '../kinetics.js'

const sweepDuration=1.91
export {sweepDuration}
export function monitorAt(time){
  const phase=Math.min(1,Math.max(0,(time-.3)/1.24))
  const press=smooth((time-1.465)/.074)*(1-smooth((time-1.564)/.182))
  return {phase,press}
}

function draw(c,site,t){
  const warm='#ffdf00',white='#eef4f4'
  const f=pitch(site),count=phases*2
  c.fillStyle='#10171c';c.fillRect(0,0,840,548)
  c.fillStyle='#252e34';c.fillRect(0,0,840,94)
  c.fillStyle=warm;c.fillRect(42,23,77,51)
  c.fillStyle='#181d23';c.font='bold 42px Consolas, monospace'
  c.fillText(stations[site].code,57,49)
  c.fillStyle=white;c.font='bold 40px Consolas, monospace'
  c.fillText(stations[site].en+'  /  '+notes[site],150,51)
  for(let n=0;n<4;n++)c.fillRect(708+n*23,36,16,32)
  c.strokeStyle='#dde4e8';c.lineWidth=4
  c.strokeRect(698,28,106,48);c.fillRect(806,40,8,23)
  c.font='bold 123px Consolas, monospace';c.fillText(f.toFixed(1),39,176)
  c.font='bold 60px Consolas, monospace';c.fillText('Hz',446,195)
  c.fillStyle=warm;c.font='bold 71px Consolas, monospace'
  c.textAlign='right';c.fillText(Math.round(t*100)+'%',801,181);c.textAlign='left'
  for(let j=0;j<=6;j++){
    c.fillStyle=j===3?'#64717a':'#29343e'
    c.fillRect(46,254+j*33,748,j===3?3:2)
  }
  for(let j=0;j<=16;j++){
    c.fillStyle=j%8?'#29343e':'#62707b';c.fillRect(46+j*46.75,254,j%8?2:3,201)
  }
  c.save()
  c.beginPath();c.rect(45,248,752,214);c.clip()
  c.lineWidth=4;c.fillStyle='#443916';c.strokeStyle=warm
  for(let i=0;i<=count;i++){
    const turn=i/phases
    const x=46+i*748/count,h=voltage(site,t,turn)*98
    if(!i)c.beginPath()
    if(!(i%2))c.fillRect(x,354,3,-h)
    c.lineTo(x,354-h)
  }
  c.lineWidth=7;c.lineJoin='round';c.stroke()
  c.restore()
  c.font='bold 34px Consolas, monospace';c.fillStyle='#d0d8db'
  c.fillText('SYNTH    /    2T',45,504)
  c.textAlign='right';c.fillText((2000/f).toFixed(2)+' ms',798,504);c.textAlign='left'
  c.fillStyle='#0c101426'
  for(let y=0;y<548;y+=4)c.fillRect(0,y,840,1)
}

// 只在更改输入信号时重印屏幕。游标在片元着色器中扫过，不在每帧上传贴图。
export function monitor(){
  const lcd=texture(840,548,()=>{},false),sweep={value:1}
  let station=-1,level
  const set=(s,t)=>{
    if(s===station&&t===level)return
    station=s;level=t
    draw(lcd.map.image.getContext('2d'),s,t)
    lcd.map.needsUpdate=true
  }
  set(2,.44)
  lcd.customProgramCacheKey=()=> 'wave-display'
  lcd.onBeforeCompile=shader=>{
    shader.uniforms.sweep=sweep
    shader.fragmentShader='uniform float sweep;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uvMeter=(vMapUv-vec2(46./840.,94./548.))*vec2(840./748.,548./200.);
      if(sweep<1.&&uvMeter.x>=0.&&uvMeter.x<=1.&&uvMeter.y>=0.&&uvMeter.y<=1.){
        float edge=uvMeter.x-sweep;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.029,.034),.87*smoothstep(-.002,.004,edge));
        diffuseColor.rgb+=vec3(1.,.82,.23)*(.18*exp(-abs(edge)*33.)+1.-smoothstep(.001,.005,abs(edge)));
      }
    `)
  }
  return {lcd,set,sweep}
}
