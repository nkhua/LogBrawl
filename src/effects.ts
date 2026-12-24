import type {Match} from './game'
import {ease} from './motion'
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
 c.beginPath()
 for(let j=0;j<24;j++){
  const angle=j*tau/24,len=r*(j%2?.42:1+.2*Math.sin(j*53))
  c.lineTo(x+len*Math.cos(angle),y+len*Math.sin(angle))
 }
 c.closePath();c.lineWidth=.045;c.strokeStyle='#231427';c.stroke();c.fillStyle=color;c.fill()
}
export function effects(m:Match,t:number,project:(x:number,y:number)=>number[],zoom:number,u:number){
 c.clearRect(0,0,1600,900)
 function at(x:number,y:number,dir=1){
  const [left,top]=project(x,y)
  c.setTransform(80*zoom*dir,0,0,80*zoom,left*16,top*9)
  c.globalAlpha=1
 }
 for(const [i,p] of m.players.entries()){
  at(p.x,p.y,p.dir)
  if(p.buff){
   for(let j=0;j<7;j++){
    const a=t*4+j*tau/7
    cookie(Math.cos(a)*1.38,-1.4+.48*Math.sin(2*a),.119)
   }
  }
  if(i===m.actor&&u>=0){
   if(p.ip){
    for(let j=0;j<13;j++){
     const f=(u*2.7+j/13)%1,a=j*2.4+f
     const r=2.07*(1-f)
     if(u<.72)cookie(.19+Math.cos(a)*r,-1.83+Math.sin(a)*r,.16-f*.08)
     else{
      c.globalAlpha=ease(1,.81,u)
      oval(Math.cos(a)*1.38,-1.49+Math.sin(a)*1.64,.09,'#50edff',.17)
     }
    }
   }else{
    c.scale(p.dir,1)
    c.fillStyle='#ff4783';c.font='bold .33px Arial';c.textAlign='center'
    for(let j=0;j<8&&u<.55;j++)c.fillText('♥',Math.sin(j*2.42)*1.57,-2-((j*.39+u*2)%1))
    if(u>.29&&u<.78){
     c.font='italic 900 .31px Arial';c.lineWidth=.085;c.strokeStyle='#241225';c.fillStyle='#fff8da'
     c.strokeText("Nah, I’m good.",0,-3.1);c.fillText("Nah, I’m good.",0,-3.1)
    }
   }
  }
  if(p.attack>=8&&p.attack<=24&&p.move!=='hit'){
   const up=p.move==='up'
   if(up){c.translate(0,-1);c.rotate(-Math.PI/2);c.translate(0,1)}
   if(p.ip){
    for(const side of [-1,1]){
     c.save()
     c.translate(0,-1.28)
     c.scale(1,side)
     const wave=.14*Math.sin(t*27)
     c.beginPath()
     c.moveTo(1.12,.42)
     c.bezierCurveTo(.4,1.22+wave,-1.76,1.13,-2.23,.1)
     c.bezierCurveTo(-1.33,.64,-.1,1.04+wave,1.12,.42)
     c.fillStyle='#13caff';c.fill()
     c.lineWidth=.028;c.strokeStyle='#fff';c.stroke()
     for(let j=0;j<6;j++){
      const f=(j/6+t*2)%1
      const x=.49-f*2.7,y=.8+.27*Math.sin(f*4.5)+wave
      oval(x,y,.105,'#067ede',.063)
      oval(x,y,.084,'#a3f9ff',.045)
     }
     c.restore()
    }
   }
   for(let j=0;j<14;j++){
    const f=(j/14+t*3)%1,y=-1.1+Math.sin(j*7)*(.46+f*.4)
    c.globalAlpha=1-f
    oval(-.64-f*1.95,y,.47*(1-f),p.ip?'#00bcff':'#ffe76b',.081)
    oval(-.66-f*1.95,y-.035,.43*(1-f),'white',.031)
   }
  }
  if(p.move==='hit'&&p.attack<=16&&p.attack>=7){
   c.globalAlpha=ease(7,14,p.attack)
   c.beginPath();c.moveTo(.6,-.26);c.quadraticCurveTo(1.9,-.53,1.77,-1.98)
   c.quadraticCurveTo(2.16,-.57,.6,-.26);c.fillStyle='#fff4c2';c.fill()
  }
 }
 for(const e of m.effects){
  at(e.x,e.y)
  const f=1-e.t/20
  c.globalAlpha=1-f
  if(e.kind==='dust'){
   for(let j=-3;j<=3;j++)oval(j*(.14+f*.28),-f*.27,.16*(1-f),'#fff7df')
  }else if(e.kind==='KO'){
   c.font='italic 1000 .86px Arial';c.fillStyle='#ffc32d';c.lineWidth=.09;c.strokeStyle='#140e25'
   c.strokeText('KO!',-.6,-f);c.fillText('KO!',-.6,-f)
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
