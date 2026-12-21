import {smooth,mix} from '../kinetics.js'
import {columns,drive,pitch,reel,needleX} from './paper-path.js'

// 这一层没有文本。只有落针、退格、回车和送出一张站签这几种动作。
// 用一段段绝对行程算两个卷轴，低帧率下跨过动作边界也不能少走一格。
const timing={strike:.109,back:.115,line:.356,issue:1.41}
export const contactTime=.052
const span=(t,start,duration)=>smooth((t-start)/duration)
const pulse=(t,start,duration)=>t<start||t>start+duration?0:Math.sin((t-start)/duration*Math.PI)**2
const issued=t=>2*span(t,.105,.244)+6*span(t,.698,.464)
const imprint=t=>span(t,.365,.308)
const trip=(kind,t)=>kind==='issue'?issued(t):kind==='line'?span(t,.026,.201):0
const silent=()=>{}
export class Transport {
  constructor(mark=silent,sound=silent){
    this.mark=mark;this.sound=sound
    this.queue=[]
    this.reset()
  }
  reset(){
    this.queue.length=0
    this.action=null
    this.col=this.feed=this.take=this.driveAngle=this.reelAngle=this.lag=0
    this.flick=this.hit=this.press=this.response=this.beam=0
    this.x=needleX(0)
    this.time=0;this.impacts=[]
    this.tail=1
  }
  get moving(){return !!this.action||this.queue.length>0||this.tail<.27}
  push(kind,steps=1){
    // 试机期间只跑一张样签。输入随时接管，不把粘贴数量排成漫长动画。
    if(kind==='proof'){
      if(this.moving)return
      this.queue.push(...Array.from({length:7},()=>({kind:'strike',steps:1,demo:true})),{kind:'issue',steps:1,demo:true})
      return
    }
    if(!Object.hasOwn(timing,kind))return
    this.queue=this.queue.filter(a=>!a.demo)
    if(kind==='strike'||kind==='back'){
      let count=Math.max(1,Math.min(6,Math.round(steps)||1))
      const last=this.queue.at(-1)
      if(last?.kind===kind&&this.queue.length>=2){
        last.steps=Math.min(columns,last.steps+count);return
      }
      // 单击有独立行程。输入法提交词组和粘贴至多占两个连续的短行程。
      if(count>1&&this.queue.length<2){
        this.queue.push({kind,steps:1})
        count--
      }
      this.queue.push({kind,steps:count})
    }else this.queue.push({kind,steps:1})
    if(this.queue.length>6){
      const i=this.queue.findIndex(a=>a.kind!=='issue')
      this.queue.splice(i<0?0:i,1)
    }
  }
  begin(){
    const a=this.queue.shift()
    a.time=0;a.row=Math.round(this.feed/pitch);a.start=this.x;a.print=-1
    a.at=this.time
    if(a.kind==='strike'){
      // 输入法确认的一个词可以跨行。余下的针脚放在回车之后，避免到纸边时丢掉。
      const remaining=a.steps-(columns-this.col)
      if(remaining>0)this.queue.unshift({kind:'strike',steps:remaining,demo:a.demo})
      a.steps=Math.min(a.steps,columns-this.col)
      a.from=this.col;this.col+=a.steps
      if(this.col>=columns)this.queue.unshift({kind:'line',steps:1,demo:a.demo})
    }else if(a.kind==='back')this.col=Math.max(0,this.col-a.steps)
    else this.col=0
    a.end=needleX(Math.min(this.col,columns-1))
    this.action=a
    this.sound(a.kind)
  }
  frame(a){
    const {kind,time:t,row,start,end}=a
    const issuing=kind==='issue',line=kind==='line',strike=kind==='strike'
    const before=trip(kind,t),after=trip(kind,t-(issuing?.069:.052))
    this.feed=(row+before)*pitch
    this.take=(row+after)*pitch
    this.lag=this.feed-this.take
    this.driveAngle=-this.feed/drive.r
    this.reelAngle=-this.take/reel.r
    this.press=issuing?pulse(t,0,.208):0
    this.beam=0
    if(issuing){
      const scan=imprint(t)
      this.x=mix(start,end,span(t,.052,.234))+cellSpan*(scan-span(t,.727,.274))
      this.beam=span(t,.335,.056)*(1-span(t,.667,.053))
      this.hit=this.beam*(.8+.19*Math.cos(scan*Math.PI*30))
      if(t>=.36&&a.print!==1){
        this.mark('issue',row+2,scan)
        if(a.print<0)this.sound('scan')
        a.print=scan
      }
      if(t>=.70&&!a.exit){a.exit=true;this.sound('out')}
      if(t>=1.175&&!a.brake){a.brake=true;this.sound('brake')}
      this.response=Math.max(this.beam,this.press,pulse(t,.656,.615))
    }else{
      this.x=mix(start,end,line?span(t,.01,.237):strike?span(t,contactTime+.003,.054):span(t,0,.077))
      this.hit=strike?pulse(t,.001,.102):0
      if(strike&&t>=contactTime&&a.print<0){
        this.impacts.push({x:start,start:a.at+contactTime})
        this.mark('strike',row,a.from,a.steps)
        a.print=1
      }
      this.response=Math.max(this.hit,line?pulse(t,0,.313):pulse(t,0,.107)*.71)
    }
    // 落针后的薄纸会轻微颤动。摆幅只作用于针床以外的自由段。
    this.flick=issuing?.046*Math.sin(17*t)*pulse(t,0,1.4):
      line?.043*Math.sin(21*t)*pulse(t,0,.356):
        (strike?0:.017)*Math.sin(t*40)*Math.sin(t*Math.PI/timing[kind])
    this.tail=0
    this.lastImpulse=line||issuing?.22:strike?1:.36
  }
  step(dt){
    let left=Math.max(0,dt)
    while(left>0&&(this.action||this.queue.length)){
      if(!this.action)this.begin()
      const a=this.action,duration=timing[a.kind]
      const elapsed=Math.min(duration-a.time,left)
      a.time+=elapsed;this.time+=elapsed
      left-=elapsed
      if(duration-a.time<1e-8){a.time=duration;this.action=null}
      this.frame(a)
    }
    this.time+=left
    while(this.impacts.length&&this.time-this.impacts[0].start>.336)this.impacts.shift()
    if(!this.action&&left>0&&this.tail<.27){
      this.tail=Math.min(.27,this.tail+left)
      if(this.tail===.27)this.impacts.length=0
      const decay=this.lastImpulse*(1-this.tail/.27)**2
      this.flick=this.lastImpulse===1?0:.023*Math.sin(45*this.tail)*decay
      this.response=.32*Math.sin(15*this.tail)*decay
    }
    return this.moving
  }
}
const cellSpan=needleX(columns-1)-needleX(0)
