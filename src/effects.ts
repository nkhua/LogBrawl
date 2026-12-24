import {roster,type Match} from './game'
import {ease,sleepStage,type SleepStage} from './motion'
const canvas=document.createElement('canvas')
canvas.width=1600;canvas.height=900
document.querySelector('#fx')!.appendChild(canvas)
const c=canvas.getContext('2d')!
const tau=2*Math.PI
function oval(x:number,y:number,r:number,color:string,h=r){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill()
}
function cookie(x:number,y:number,r:number){
 oval(x,y,r,'#421e18');oval(x,y,r*.86,'#ffba48')
 for(let j=0;j<5;j++)oval(x+Math.cos(j*4)*r*.59,y+Math.sin(j*4)*r*.53,r*.124,'#54232a')
}
function burst(x:number,y:number,r:number,color:string){
 if(r<=0)return
 c.beginPath()
 for(let j=0;j<24;j++){
  const angle=j*tau/24,len=r*(j%2?.42:1+.2*Math.sin(j*53))
  c.lineTo(x+len*Math.cos(angle),y+len*Math.sin(angle))
 }
 c.closePath();c.lineWidth=.045;c.strokeStyle='#231427';c.stroke();c.fillStyle=color;c.fill()
}
function outlinedText(text:string,x:number,y:number,color='#fff8da',size=.31){
 c.font='italic 900 '+size+'px Arial'
 c.textAlign='center';c.lineJoin='round';c.lineWidth=.05+size*.1
 c.strokeStyle='#201227';c.fillStyle=color
 c.strokeText(text,x,y);c.fillText(text,x,y)
}
function sleepHeight(height:number,phase:SleepStage){
 return height*(phase===0?1:phase===1?.72:phase===2?.5:.82)
}
function snooze(height:number,phase:SleepStage,dir:number,time:number){
 const baseline=-sleepHeight(height,phase)-.12
 if(phase===3){
  outlinedText('!',dir*.5,baseline,'#ffeb9e',.22)
  return
 }
 for(let j=0;j<3;j++){
  const f=(time*1.15+j/3)%1
  c.globalAlpha=Math.sin(f*Math.PI)*.92
  outlinedText(j===0?'z':'Z',dir*(.46+f*.45),baseline-.12-f*.48,'#e4dcff',.15+f*.11)
 }
 c.globalAlpha=1
}
function splash(t:number){
 for(const side of [-1,1]){
  c.save();c.translate(0,-1.28);c.scale(1,side)
  const wave=.14*Math.sin(t*27)
  c.beginPath();c.moveTo(1.12,.42)
  c.bezierCurveTo(.4,1.22+wave,-1.76,1.13,-2.23,.1)
  c.bezierCurveTo(-1.33,.64,-.1,1.04+wave,1.12,.42)
  c.fillStyle='#13caff';c.fill();c.lineWidth=.028;c.strokeStyle='#fff';c.stroke()
  for(let j=0;j<6;j++){
   const f=(j/6+t*2)%1,x=.49-f*2.7,y=.8+.27*Math.sin(f*4.5)+wave
   oval(x,y,.105,'#067ede',.063);oval(x,y,.084,'#a3f9ff',.045)
  }
  c.restore()
 }
}
export function effects(m:Match,t:number,project:(x:number,y:number)=>number[],zoom:number,u:number){
 c.resetTransform()
 c.clearRect(0,0,1600,900)
 function at(x:number,y:number,dir=1){
  const [left,top]=project(x,y)
  c.setTransform(80*zoom*dir,0,0,80*zoom,left*16,top*9)
  c.globalAlpha=1
 }
 for(const p of m.players){
  at(p.x,p.y,p.dir)
  const color=roster[p.id].color
  if(p.buff){
   for(let j=0;j<7;j++){
    const a=t*4+j*tau/7
    cookie(Math.cos(a)*1.38,-1.4+.48*Math.sin(2*a),.119)
   }
  }
  if(p.bounce){
   c.strokeStyle='#ffdf80';c.lineWidth=.06;c.globalAlpha=.6
   for(let j=0;j<3;j++){
    const f=(j/3+t*5)%1
    c.beginPath();c.ellipse(-f*.8,-1.45,1.35+f*.3,.9+f*.3,Math.sin(t*9)*.5,0,tau);c.stroke()
   }
   c.globalAlpha=1
  }
  if(p.locked){
   at(p.x,p.y)
   const height=roster[p.id].height
   const remaining=Math.ceil(p.locked/60)
   const phase=sleepStage(p)
   if(phase!==undefined){
    snooze(height,phase,p.dir,t)
    outlinedText('ASLEEP '+remaining+'s',0,-sleepHeight(height,phase)-.85,'#e6d8ff',.23)
   }else{
    for(let j=0;j<5;j++){
     const a=t*7+j*tau/5
     burst(Math.cos(a)*.56,-height-.07+Math.sin(a)*.21,.16,'#ffe76d')
    }
    outlinedText('STUNNED '+remaining+'s',0,-height-.52,'#ffe781',.23)
   }
  }
  if(p.defense){
   at(p.x,p.y)
   c.fillStyle='#1bd4ff24';c.strokeStyle='#48e6ff';c.lineWidth=.045
   c.beginPath();c.ellipse(0,-1.22,1.06,1.45,0,0,tau);c.fill();c.stroke()
   for(let j=0;j<5;j++)c.strokeRect(-.9+(.39*j),-2.18+.14*Math.sin(t*14+j),.17,.13)
  }
  if(p.attack>=8&&p.attack<=24&&(p.move==='dash'||p.move==='up')){
   at(p.x,p.y,p.dir)
   const up=p.move==='up'
   if(up){c.translate(0,-1);c.rotate(-Math.PI/2);c.translate(0,1)}
   if(p.id==='ip')splash(t)
   for(let j=0;j<14;j++){
    const f=(j/14+t*3)%1,y=-1.1+Math.sin(j*7)*(.46+f*.4)
    c.globalAlpha=1-f
    oval(-.64-f*1.95,y,.47*(1-f),p.id==='ip'?'#00bcff':color,.081)
    oval(-.66-f*1.95,y-.035,.43*(1-f),'white',.031)
   }
  }
  if((p.move==='heavy'||p.move==='hit'&&p.id!=='jovin')&&p.attack<=17&&p.attack>=7){
   at(p.x,p.y,p.dir)
   c.globalAlpha=ease(7,14,p.attack)
   c.beginPath();c.moveTo(.6,-.26);c.quadraticCurveTo(1.9,-.53,1.77,-1.98)
   c.quadraticCurveTo(2.16,-.57,.6,-.26);c.fillStyle='#fff4c2';c.fill()
  }
  if(p.taunt&&p.id==='ethan'){
   at(p.x,p.y)
   outlinedText('WHISTLE!',0,-roster.ethan.height-.25,'#fff4b0',.24)
  }
 }
 for(const ball of m.footballs){
  // The initial release drawing already contains the ball at the hand.
  if(ball.life===23)continue
  at(ball.x,ball.y)
  c.rotate(ball.life*.58)
  c.strokeStyle='#2a1c20';c.lineWidth=.06
  c.beginPath();c.ellipse(0,0,.26,.145,0,0,tau);c.stroke()
  oval(0,0,.26,'#a95822',.145)
  c.strokeStyle='#fff8e6';c.lineWidth=.022
  c.beginPath();c.moveTo(-.12,-.02);c.lineTo(.12,-.02);c.stroke()
  for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(j*.045,-.065);c.lineTo(j*.045,.02);c.stroke()}
 }
 if(u>=0){
  const actor=m.players[m.actor],target=m.players[1-m.actor]
  const dir=Math.sign(target.x-actor.x)||actor.dir
  const height=roster[actor.id].height
  at(actor.x,actor.y)
  switch(actor.id){
   case 'sam':
    c.fillStyle='#ff4783';c.font='bold .33px Arial';c.textAlign='center'
    for(let j=0;j<8&&u<.55;j++)c.fillText('♥',Math.sin(j*2.42)*1.57,-2-((j*.39+u*2)%1))
    if(u>.29&&u<.78)outlinedText('Nah, I’m good.',0,-3.1)
    break
   case 'ip':
    for(let j=0;j<13;j++){
     const f=(u*2.7+j/13)%1,a=j*2.4+f,r=2.07*(1-f)
     if(u<.72)cookie(.19+Math.cos(a)*r,-1.83+Math.sin(a)*r,.16-f*.08)
     else{
      c.globalAlpha=ease(1,.81,u)
      oval(Math.cos(a)*1.38,-1.49+Math.sin(a)*1.64,.09,'#50edff',.17)
     }
    }
    break
   case 'nathan':{
    const line=u<.3?'Dear fellow graduates…':u<.67?'I have 47 more slides.':'And one more thing…'
    outlinedText(line,0,-height-.6,'#fff6ca',.29)
    if(u>.17&&u<.91){
     at(actor.x,actor.y,dir)
     for(let j=0;j<3;j++){
      const f=(u*4+j/3)%1
      c.globalAlpha=(1-f)*.85
      c.strokeStyle='#ffe48b';c.lineWidth=.045
      c.beginPath();c.arc(.42,-height*.77,.36+f*1.25,-.7,.7);c.stroke()
     }
    }
    for(const rival of m.players){
     if(rival===actor||!rival.stocks)continue
     at(rival.x,rival.y)
     const h=roster[rival.id].height
     const phase=sleepStage(rival,u)
     if(phase!==undefined)snooze(h,phase,rival.dir,u*2.8)
    }
    break
   }
   case 'owen':
    if(u<.76)outlinedText('REP '+(1+Math.floor(u*5)),0,-3.68,'#fff099',.36)
    else outlinedText('GLUTE OVERLOAD!',0,-3.4,'#ffe16a',.33)
    break
   case 'jovin':
    if(u<.45)outlinedText('You’re such a good friend!',dir*.48,-height-.35,'#ffdcf3',.26)
    else if(u<.75)outlinedText('…',0,-height-.24,'#ffe9a2',.43)
    if(u>.86&&u<.97){
     at(target.x,target.y)
     burst(-dir*.3,-1.4,.6,'#ffd465')
    }
    break
   case 'ethan':
    if(u<.24){
     const hours=Math.min(7,Math.floor(u/.24*8))
     outlinedText(String(hours).padStart(2,'0')+':00:00',0,-3.05,'#ffed74',.34)
    }else if(u<.4)outlinedText('What’s your body count?',0,-3.05,'#fff4d2',.27)
    else if(u<.57)outlinedText('SLAP!',0,-3.12,'#ff7fba',.42)
    if(u>.84&&u<.97){
     at(target.x,target.y)
     burst(-dir*.3,-1.6,.6,'#ffb0e0')
    }
    break
  }
 }
 for(const e of m.effects){
  at(e.x,e.y)
  const f=1-e.t/20
  c.globalAlpha=1-f
  if(e.kind==='dust'){
   for(let j=-3;j<=3;j++)oval(j*(.14+f*.28),-f*.27,.16*(1-f),'#fff7df')
  }else if(e.kind==='KO'){
   outlinedText('KO!',0,-f,'#ffc32d',.86)
  }else if(e.kind==='speech'){
   c.strokeStyle='#ddd0ff';c.lineWidth=.055
   c.beginPath();c.ellipse(0,0,.5+f*.8,.2+f*.35,0,0,tau);c.stroke()
  }else if(e.kind==='shield'){
   burst(0,0,1.05-f*.55,'#58dfff')
  }else{
   if(f<.46){
    burst(0,0,.82-f,'#ffb400');burst(0,0,.52-f,'#fffde5')
   }
   for(let i=0;i<12;i++){
    const a=i*2.4,r=.52+f*(1.3+i%3*.35)
    oval(Math.cos(a)*r,Math.sin(a)*r+f*f*.56,.071*(1-f),'#ffed97')
   }
  }
 }
 c.resetTransform();c.globalAlpha=1
}
