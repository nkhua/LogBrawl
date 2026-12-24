import {cutIn,water,blast,type Match,type Fighter,type Event} from './game'
import type {MoveId} from './moves'
import {ease,mix} from './motion'

// Hand-drawn style impact art on a 2D canvas above the WebGL stage.
const canvas=document.createElement('canvas')
canvas.width=1600;canvas.height=900
document.querySelector('#fx')!.appendChild(canvas)
const c=canvas.getContext('2d')!
const tau=2*Math.PI,ink='#1b1024'
const intro=[0,1].map(i=>{const im=new Image();im.src='./'+(i?'ip':'sam')+'-intro.webp';return im})
const rnd=(a:number,b:number)=>a+Math.random()*(b-a)

type Bit={kind:string,x:number,y:number,vx:number,vy:number,g:number,drag:number,life:number,max:number,size:number,color:string,rot:number,spin:number,text?:string,edge?:string}
let bits:Bit[]=[]
function add(kind:string,x:number,y:number,o:Partial<Bit>={}){
 if(bits.length>420)bits.shift()
 const max=o.max??24
 bits.push({kind,x,y,vx:0,vy:0,g:0,drag:.94,life:max,size:.2,color:'#fff',rot:0,spin:0,...o,max})
}
const theme=(ip:boolean)=>ip?{main:'#19c3ff',light:'#c9f7ff',deep:'#0a63d8'}:{main:'#ffc21f',light:'#fff6c4',deep:'#ff7a1a'}
function puffs(x:number,y:number,n:number,spread:number,size:number,up=.6){
 for(let i=0;i<n*1.6;i++){
  const s=rnd(-1,1)
  add('puff',x+s*spread*.35,y+rnd(.02,.2),{vx:s*spread*rnd(.03,.075),vy:rnd(.004,.04)*up,drag:.88,size:size*rnd(.45,1.2)*(1.1-Math.abs(s)*.45),max:Math.round(rnd(12,26))})
 }
}
function spray(x:number,y:number,n:number,power:number,color=theme(true),angle=Math.PI/2,wide=1){
 for(let i=0;i<n;i++){
  const a=angle+rnd(-wide,wide),v=rnd(.3,1)*power
  add('drop',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.011,drag:.985,size:rnd(.06,.15),max:Math.round(rnd(22,46)),color:Math.random()<.4?'#fff':Math.random()<.5?color.light:color.main})
 }
}
function crumbs(x:number,y:number,n:number,power:number){
 for(let i=0;i<n;i++){const a=rnd(0,tau),v=rnd(.3,1)*power;add('crumb',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v+.05,g:.012,drag:.98,size:rnd(.05,.13),rot:rnd(0,6),spin:rnd(-.3,.3),color:Math.random()<.25?'#54232a':Math.random()<.5?'#f3a63d':'#ffc766',max:Math.round(rnd(20,44))})}
}
export function resetEffects(){bits=[]}
export function burstEffects(events:Event[],match:Match){
 for(const e of events){
  const p=match.players[e.who],q=match.players[1-e.who]
  if(e.kind==='hit'){
   const k=e.power!,big=Math.min(1.7,.5+k*.04),t=theme(q.ip),a=e.angle!
   add('star',e.x,e.y,{size:big,color:e.lethal?'#ff3b30':t.main,rot:rnd(0,1),max:k>15?11:8})
   add('ring',e.x,e.y,{size:big*1.1,color:'#fff',max:k>15?18:12})
   if(k>15)add('ring',e.x,e.y,{size:big*1.9,color:t.main,max:24})
   for(let i=0;i<8+k*.6;i++){
    const d=a+rnd(-.75,.75)*(i%3?1:4),v=rnd(.12,.34)*big
    add('spark',e.x,e.y,{vx:Math.cos(d)*v,vy:Math.sin(d)*v,drag:.88,size:rnd(.05,.1)*big,color:i%3?t.main:'#fff',max:Math.round(rnd(11,22))})
   }
   if(q.ip)spray(e.x,e.y,Math.round(4+k*.5),.24*big,t,a,1)
   add('text',e.x+rnd(-.2,.2),e.y+1,{text:String(e.dmg),vy:.055,drag:.93,size:Math.min(1.05,.42+e.dmg!*.03),color:e.dmg!>=14?'#ffdf3a':'#fff',max:38})
   bits=bits.filter(b=>b.kind!=='text'||b.edge!=='combo')
   if(q.combo>=2)add('text',e.x,e.y+1.7,{text:q.combo+' HITS',vy:.03,size:.5,color:t.main,max:40,edge:'combo'})
   if(e.move==='ult'&&!q.ip)for(let i=0;i<34;i++){const d=rnd(0,tau),v=rnd(.08,.36);add(i%3?'heart':'petal',e.x,e.y,{vx:Math.cos(d)*v,vy:Math.sin(d)*v+.04,g:.005,drag:.95,size:rnd(.14,.34),spin:rnd(-.2,.2),rot:rnd(-.5,.5),color:i%3?'#ff4f8b':'#e32345',max:Math.round(rnd(30,60))})}
   if(e.lethal)for(let i=0;i<4;i++)add('bolt',e.x,e.y,{rot:a+i*tau/4+.5,size:rnd(3,5),color:'#fff',max:16})
  }
  if(e.kind==='trample'){
   add('star',e.x+rnd(-.4,.4),e.y,{size:.95,color:'#ff5c9e',rot:rnd(0,1),max:8})
   for(let i=0;i<7;i++)add(i%2?'heart':'petal',e.x,e.y,{vx:rnd(-.16,.16),vy:rnd(.04,.2),g:.007,size:rnd(.13,.25),spin:rnd(-.2,.2),rot:rnd(0,6),color:i%2?'#ff4f8b':'#e32345',max:40})
   add('text',e.x+rnd(-.7,.7),e.y+.9,{text:String(e.dmg),vy:.06,size:.5,color:'#ffd7e6',max:26})
   puffs(e.x,p.y,4,1.6,.3)
  }
  if(e.kind==='inhale')puffs(e.x,e.y,6,2,.3)
  if(e.kind==='gulp'){add('star',e.x+p.dir*.6,e.y+1.7,{size:1,color:'#2fd2ff',max:9});add('ring',e.x,e.y+1.4,{size:2.2,color:'#fff',max:16});add('text',e.x,e.y+3.5,{text:'GULP!',vy:.02,size:.9,color:'#8df0ff',max:36})}
  if(e.kind==='chew'){
   add('text',e.x+rnd(-1,1),e.y+3.2+rnd(0,.4),{text:['CRUNCH','MUNCH','CHOMP'][Math.floor(rnd(0,3))],vy:.03,size:.55,color:'#ffdf8a',max:22})
   crumbs(e.x+p.dir*.3,e.y+2,12,.17)
  }
  if(e.kind==='cookie'){
   add('star',e.x,e.y+.8,{size:1.7,color:'#ffb63d',max:12});add('ring',e.x,e.y+.8,{size:2.8,color:'#ffe2a0',max:20});crumbs(e.x,e.y+.8,26,.3);puffs(e.x,e.y+.5,8,2,.4)
   add('text',q.x,q.y+3.6,{text:'BURP!',vy:.02,size:.8,color:'#c9f7ff',max:44})
  }
  if(e.kind==='bite'){crumbs(e.x,e.y,20,.26);add('text',q.x,q.y+3.2,{text:'YUM +6',vy:.04,size:.55,color:'#a8ff9c',max:40})}
  if(e.kind==='wiggle'){crumbs(e.x,e.y+.8,4,.14)}
  if(e.kind==='crumble'){add('star',e.x,e.y+.8,{size:1.4,color:'#ffb63d',max:11});add('ring',e.x,e.y+.8,{size:2.6,color:'#fff',max:18});crumbs(e.x,e.y+.8,34,.34);for(let i=0;i<7;i++){const a=i*tau/7;add('shard',e.x,e.y+.8,{vx:Math.cos(a)*.16,vy:Math.sin(a)*.16+.07,g:.011,drag:.985,size:rnd(.28,.42),rot:rnd(0,6),spin:rnd(-.2,.2),max:50})}}
  if(e.kind==='jump'){puffs(e.x,e.y,5,1.3,.25);add('ring',e.x,e.y+.05,{size:.8,color:'#fff',max:12,edge:'flat'})}
  if(e.kind==='double'){add('ring',e.x,e.y,{size:1.05,color:theme(p.ip).light,max:16,edge:'flat'});spray(e.x,e.y,6,.12,theme(p.ip),-Math.PI/2,1.1)}
  if(e.kind==='land')puffs(e.x,e.y,e.power!>13?8:5,e.power!>13?2.2:1.4,e.power!>13?.36:.25)
  if(e.kind==='step'&&(p.buff||Math.abs(p.vx)>4)){puffs(e.x-e.dir!*.4,e.y,p.buff?4:2,p.buff?1:.5,p.buff?.28:.17);if(p.buff)spray(e.x,e.y+.1,5,.16)}
  if(e.kind==='dodge')puffs(e.x,e.y+(p.ground?0:.8),4,1.1,.22)
  if(e.kind==='grab')for(let i=0;i<5;i++)add('spark',Math.sign(e.x)*7,-.1,{vx:rnd(-.12,.12),vy:rnd(0,.14),size:.07,color:'#fff',max:14})
  if(e.kind==='bounce'){puffs(e.x,e.y,9,2.8,.42);add('ring',e.x,e.y+.05,{size:1.7,color:'#fff',max:16,edge:'flat'})}
  if(e.kind==='rise'){
   if(p.ip){spray(e.x,e.y,26,.34,theme(true),Math.PI/2,.5);add('column',e.x,e.y,{size:1,max:22})}
   else{add('ring',e.x,e.y,{size:1.5,color:'#ffd84a',max:16,edge:'flat'});puffs(e.x,e.y,6,1.8,.3)}
  }
  if(e.kind==='release'){puffs(e.x-e.dir!*.3,e.y,5,1.3,.3);if(p.ip)spray(e.x+e.dir!*.6,e.y+1.3,8+e.power!*.3,.3,theme(true),e.dir!>0?.3:Math.PI-.3,.7)}
  if(e.kind==='charged'){add('ring',e.x,e.y+1.2,{size:1.9,color:'#fff39a',max:14});add('star',e.x+e.dir!*-.4,e.y+1.6,{size:.6,color:'#fff39a',max:8})}
  if(e.kind==='slam'){spray(e.x,e.y+.1,34,.36,theme(true),Math.PI/2,1.25);add('ring',e.x,e.y+.05,{size:2.6,color:'#8deaff',max:20,edge:'flat'});puffs(e.x,e.y,8,3,.36)}
  if(e.kind==='splash'){spray(e.x,water,24,.27,theme(true),Math.PI/2,.55);add('column',e.x,water,{size:.8,max:20});add('ring',e.x,water,{size:1.8,color:'#fff',max:26,edge:'flat'})}
  if(e.kind==='ult')for(let i=0;i<18;i++){const a=i*tau/18;add('spark',e.x+Math.cos(a)*3,e.y+1.3+Math.sin(a)*3,{vx:-Math.cos(a)*.2,vy:-Math.sin(a)*.2,drag:.95,size:.09,color:p.ip?'#4fe3ff':'#ff7fb0',max:16})}
  if(e.kind==='burst'){
   for(let i=0;i<3;i++)add('ring',e.x,e.y+1.2,{size:3+i*2.2,color:i%2?'#fff':'#35dcff',max:20+i*9})
   spray(e.x,e.y+1,60,.42,theme(true),Math.PI/2,Math.PI);add('star',e.x,e.y+1.3,{size:2.1,color:'#2fd2ff',max:10})
   for(let i=0;i<16;i++){const a=rnd(0,tau);add('cookie',e.x,e.y+1.3,{vx:Math.cos(a)*rnd(.12,.3),vy:Math.sin(a)*rnd(.12,.3)+.05,g:.007,size:rnd(.16,.32),spin:rnd(-.25,.25),drag:.985,max:60})}
   for(const s of [-1,1])for(let i=0;i<3;i++)add('column',e.x+s*(1.4+i*1.3),e.y,{size:1.25-i*.25,max:22+i*7})
   puffs(e.x,e.y,11,4,.5)
  }
  if(e.kind==='ko'){
   const low=e.y<=blast.bottom+.1,high=e.y>=blast.top-.1,a=low?Math.PI/2:high?-Math.PI/2:e.x>0?Math.PI:0
   add('beam',e.x,low?water:e.y,{rot:a,size:1,color:theme(p.ip).main,edge:theme(p.ip).light,max:46})
   if(low){spray(e.x,water,70,.5,theme(true),Math.PI/2,.5);add('column',e.x,water,{size:2.6,max:44})}
   for(let i=0;i<26;i++){const d=a+rnd(-.6,.6);add('spark',e.x,low?water:e.y,{vx:Math.cos(d)*rnd(.2,.65),vy:Math.sin(d)*rnd(.2,.65),drag:.95,size:rnd(.08,.18),color:i%2?'#fff':theme(p.ip).main,max:Math.round(rnd(22,42))})}
  }
 }
}
export function stepEffects(match:Match){
 for(const b of bits){b.x+=b.vx;b.y+=b.vy;b.vx*=b.drag;b.vy=b.vy*b.drag-b.g;b.rot+=b.spin;b.life--}
 bits=bits.filter(b=>b.life>0)
 if(match.freeze)return
 for(const p of match.players){
  if(p.stun&&p.tumble)add('puff',p.x-p.vx*.055+rnd(-.2,.2),p.y+1.2-p.vy*.055+rnd(-.25,.25),{size:rnd(.16,.44),vx:rnd(-.012,.012),vy:rnd(-.004,.014),max:Math.round(rnd(14,30))})
  if(p.move==='dash'&&p.t>6&&p.t<22&&p.ip)spray(p.x-p.dir*.9,p.y+.5,2,.2,theme(true),p.dir>0?2.5:.65,.6)
  if(p.move==='dash'&&p.t>6&&p.t<22&&!p.ip&&p.ground&&p.t%3===0)puffs(p.x-p.dir*.7,p.y,2,.6,.24)
  if(p.move==='up'&&p.t>3&&p.t<14)p.ip?spray(p.x,p.y,2,.12,theme(true),-Math.PI/2,.6):add('spark',p.x+rnd(-.5,.5),p.y+rnd(0,1),{vy:-.14,size:.08,color:'#ffd84a',max:16})
  if(p.charge&&p.charge<54&&p.charge%3===0){const a=rnd(0,tau);add('spark',p.x+Math.cos(a)*1.9,p.y+1.2+Math.sin(a)*1.9,{vx:-Math.cos(a)*.15,vy:-Math.sin(a)*.15,drag:.97,size:.07,color:theme(p.ip).light,max:12})}
  if(p.buff&&match.time%9===0)add('drop',p.x+rnd(-.7,.7),p.y+rnd(.2,2),{vy:.05,g:-.001,size:.08,color:'#8df0ff',max:26})
 }
 // Ambient leaves drifting across the lake.
 if(match.time%64===0)add('leaf',rnd(-12,12),9,{vx:rnd(-.03,.03),vy:-.03,drag:1,size:.14,spin:.04,rot:rnd(0,6),color:Math.random()<.5?'#9ed13a':'#e8a53a',max:300})
}
function blob(x:number,y:number,r:number,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,tau)}
function cookie(x:number,y:number,r:number,rot=0){
 c.save();c.translate(x,y);c.rotate(rot)
 blob(0,0,r);c.fillStyle='#421e18';c.fill();blob(0,0,r*.86);c.fillStyle='#f3a63d';c.fill()
 blob(-r*.12,-r*.14,r*.6);c.fillStyle='#ffc766';c.fill();c.fillStyle='#54232a'
 for(let j=0;j<5;j++){blob(Math.cos(j*2.5+.4)*r*.5,Math.sin(j*2.5+.4)*r*.48,r*.15);c.fill()}
 c.restore()
}
function star(r:number,color:string,seed:number,points=11){
 const shape=(k:number)=>{c.beginPath();for(let j=0;j<points*2;j++){const a=j*Math.PI/points,l=r*k*(j%2?.46:1+.34*Math.sin(j*37+seed*50));c.lineTo(l*Math.cos(a),l*Math.sin(a))}c.closePath()}
 c.lineJoin='round'
 shape(1);c.lineWidth=.13;c.strokeStyle=ink;c.stroke();c.fillStyle=color;c.fill()
 shape(.62);c.fillStyle='#fffbe0';c.fill()
}
function word(s:string,x:number,y:number,size:number,color:string){
 c.font='italic 900 '+size+'px "Arial Black",Arial,sans-serif';c.textAlign='center';c.lineJoin='round'
 c.lineWidth=size*.26;c.strokeStyle=ink;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
function heart(r:number){
 c.beginPath();c.moveTo(0,r*.9);c.bezierCurveTo(-r*1.5,-r*.1,-r*.8,-r*1.2,0,-r*.45);c.bezierCurveTo(r*.8,-r*1.2,r*1.5,-r*.1,0,r*.9)
}
const cloud=(b:Bit)=>{const f=1-b.life/b.max;return b.size*(.55+.75*ease(0,.4,f))*(1-ease(.5,1,f)*.85)}
function paint(b:Bit){
 const f=1-b.life/b.max,fade=Math.min(1,b.life/b.max*2.4)
 c.globalAlpha=fade
 if(b.kind==='spark'){
  const v=Math.hypot(b.vx,b.vy),l=Math.max(.12,v*4.2);c.rotate(-Math.atan2(b.vy,b.vx));c.globalAlpha=1
  const w=b.size*(1-f*.8);c.beginPath();c.moveTo(l*.6,0);c.lineTo(0,-w);c.lineTo(-l,0);c.lineTo(0,w);c.closePath()
  c.lineWidth=.045;c.strokeStyle=ink;c.stroke();c.fillStyle=b.color;c.fill()
 }else if(b.kind==='drop'){
  c.rotate(-Math.atan2(b.vy,b.vx));const r=b.size*(1-f*.6)
  blob(0,0,r*(1+Math.hypot(b.vx,b.vy)*4),r*.8);c.lineWidth=.035;c.strokeStyle='#0b4f9e';c.stroke();c.fillStyle=b.color;c.fill()
 }else if(b.kind==='ring'){
  const r=b.size*(.25+.95*(1-(1-f)**3));blob(0,0,r,b.edge?r*.2:r)
  c.lineWidth=.3*(1-f)*Math.min(1.4,b.size*.6);c.strokeStyle=b.color;c.stroke()
 }else if(b.kind==='star'){
  c.globalAlpha=1;c.rotate(b.rot);star(b.size*(f<.3?.7+f*1.6:1.18*(1-ease(.35,1,f)*.85)),b.color,b.rot)
 }else if(b.kind==='bolt'){
  c.rotate(-b.rot);c.beginPath();c.moveTo(.3,0);for(let i=1;i<=6;i++)c.lineTo(b.size*i/6,(i%2?1:-1)*.22*(1-f)*(i<6?1:0))
  c.lineWidth=.3*(1-f);c.strokeStyle=ink;c.stroke();c.lineWidth=.17*(1-f);c.strokeStyle=b.color;c.stroke()
 }else if(b.kind==='text'){
  const pop=f<.16?1.5-f*3.1:1;word(b.text!,0,0,b.size*pop,b.color)
 }else if(b.kind==='heart'||b.kind==='petal'){
  c.rotate(b.rot);if(b.kind==='heart')heart(b.size);else blob(0,0,b.size,b.size*.5)
  c.lineWidth=.05;c.strokeStyle=ink;c.stroke();c.fillStyle=b.color;c.fill()
 }else if(b.kind==='leaf'){
  c.globalAlpha=.85;c.rotate(b.rot);blob(0,0,b.size,b.size*.42);c.fillStyle=b.color;c.fill();c.lineWidth=.02;c.strokeStyle=ink;c.stroke()
 }else if(b.kind==='cookie')cookie(0,0,b.size,b.rot)
 else if(b.kind==='crumb'||b.kind==='shard'){
  c.globalAlpha=1;c.rotate(b.rot);const r=b.size*Math.min(1,b.life/b.max*3)
  c.beginPath();if(b.kind==='crumb')c.rect(-r,-r*.8,r*2,r*1.6);else{c.moveTo(-r,r*.7);c.quadraticCurveTo(0,-r*1.6,r*1.1,r*.4);c.lineTo(.1*r,r*.9)}c.closePath()
  c.lineJoin='round';c.lineWidth=.07;c.strokeStyle='#421e18';c.stroke();c.fillStyle=b.kind==='shard'?'#ffc766':b.color;c.fill()
 }else if(b.kind==='column'){
  // Water thrown straight up, collapsing from the top.
  const h=b.size*3.2*Math.sin(Math.min(1,f*1.25)*Math.PI)*(1-f*.2),w=b.size*.55*(1-f*.45)
  if(h<=0)return
  c.globalAlpha=.94
  const shape=(k:number)=>{c.beginPath();c.moveTo(-w*1.5*k,0);c.quadraticCurveTo(-w*.6*k,-h*.3,-w*.7*k,-h*.85*k);for(let i=0;i<3;i++){const l=-.7+i*.4667;c.bezierCurveTo((l-.12)*w*k,-h*k*(i===1?1.3:1.1),(l+.6)*w*k,-h*k*(i===1?1.3:1.1),(l+.4667)*w*k,-h*.85*k)};c.quadraticCurveTo(w*.6*k,-h*.3,w*1.5*k,0);c.closePath()}
  c.lineJoin='round';shape(1);c.lineWidth=.1;c.strokeStyle='#0b3f86';c.stroke();c.fillStyle='#22b7f5';c.fill();shape(.66);c.fillStyle='#c4f6ff';c.fill()
 }else if(b.kind==='beam'){
  // A fan of light firing in from where the fighter crossed the line.
  c.globalAlpha=1-ease(.45,1,f);c.rotate(-b.rot)
  const len=15*ease(0,.2,f),w=.62*(1-ease(.25,1,f)*.75)
  for(const [grow,col] of [[.16,ink],[0,b.color],[-.24,b.edge!],[-.42,'#ffffff']] as [number,string][]){
   c.fillStyle=col
   for(let i=-4;i<=4;i++){
    const a=i*.125,l=len*(1-Math.abs(i)*.13)*(i%2?.72:1)+grow*3,h=Math.max(.02,w+grow)
    c.save();c.rotate(a);c.beginPath();c.moveTo(-4,-h);c.lineTo(l*.35,-h*.9);c.lineTo(l,0);c.lineTo(l*.35,h*.9);c.lineTo(-4,h);c.closePath();c.fill();c.restore()
   }
  }
 }
}
// Swing trails: centre, radius, sweep in degrees (0 forward, 90 up), start and end tick, thickness, vertical squash.
type Arc={x:number,y:number,r:number,a:number,b:number,s:number,e:number,w:number,flat?:number}
const samArcs:Partial<Record<MoveId,Arc>>={
 jab1:{x:.1,y:1.1,r:1.05,a:-60,b:35,s:3,e:9,w:.28},jab2:{x:0,y:1.35,r:1.9,a:-48,b:26,s:2,e:10,w:.42},
 jab3:{x:0,y:1.3,r:2.25,a:-42,b:62,s:4,e:14,w:.7},heavy:{x:.1,y:1.25,r:2.7,a:-34,b:66,s:11,e:22,w:.95},
 low:{x:.1,y:.45,r:2.3,a:-160,b:30,s:4,e:14,w:.75,flat:.24},nair:{x:0,y:1.3,r:2.15,a:-70,b:28,s:3,e:13,w:.5},
 uair:{x:0,y:1.5,r:2.05,a:-15,b:235,s:4,e:16,w:.62}}
const ipArcs:Partial<Record<MoveId,Arc>>={
 jab1:{x:0,y:1.5,r:1.6,a:-40,b:16,s:3,e:9,w:.34},jab2:{x:0,y:1.45,r:2,a:85,b:-22,s:3,e:11,w:.55},
 jab3:{x:0,y:1.3,r:2.05,a:92,b:-34,s:5,e:15,w:.8},heavy:{x:.35,y:1.35,r:2.25,a:118,b:-34,s:13,e:24,w:.95},
 low:{x:0,y:.55,r:2.15,a:-150,b:30,s:5,e:15,w:.75,flat:.3},nair:{x:0,y:.8,r:1.85,a:200,b:-20,s:3,e:17,w:.5,flat:.6},
 uair:{x:0,y:1.4,r:1.95,a:-10,b:190,s:3,e:14,w:.7}}
function crescent(arc:Arc,t:number,col:{main:string,light:string,deep:string}){
 const f=(t-arc.s)/(arc.e-arc.s)
 if(f<0||f>1.35)return
 const head=arc.b>200?1-(1-Math.min(1,f*1.5))**2:ease(-.35,.3,f),tail=ease(.3,1.3,f),n=22
 const at=(u:number)=>mix(arc.a,arc.b,mix(tail,head,u))*Math.PI/180
 const layer=(k:number,color:string,grow=0)=>{
  c.beginPath()
  for(let i=0;i<=n;i++){const u=i/n,r=arc.r+grow;c.lineTo(arc.x+Math.cos(at(u))*r,-arc.y-Math.sin(at(u))*r*(arc.flat??1))}
  for(let i=n;i>=0;i--){const u=i/n,r=arc.r-arc.w*k*Math.sin(Math.PI*u**.62)*(1-.5*ease(.6,1.35,f))-grow*.6;c.lineTo(arc.x+Math.cos(at(u))*r,-arc.y-Math.sin(at(u))*r*(arc.flat??1))}
  c.closePath();c.fillStyle=color;c.fill()
 }
 c.globalAlpha=1-ease(1,1.35,f)
 layer(1.12,ink,.045);layer(1,col.deep);layer(.82,col.main);layer(.42,'#fffef2')
}
function attached(p:Fighter,t:number){
 const col=theme(p.ip)
 if(p.buff)for(let j=0;j<7;j++){
  const a=t*3.4+j*tau/7;if(Math.sin(a)<0)c.globalAlpha=.55;else c.globalAlpha=1
  cookie(Math.cos(a)*1.45,-1.45+.42*Math.sin(a),.13+.03*Math.sin(a),a)
 }
 c.globalAlpha=1
 if(!p.move)return
 const arc=(p.ip?ipArcs:samArcs)[p.move]
 if(arc){c.save();if(p.buff)c.scale(1.2,1.2);const big=1+p.charge/54*.22;c.scale(big,big);crescent(arc,p.t,col);c.restore()}
 if(p.move==='dash'&&p.t>=6&&p.t<26){
  const on=ease(6,9,p.t)*(1-ease(21,26,p.t))
  if(p.ip)wave(on,t)
  for(let j=0;j<9;j++){
   const f=(j/9+t*3.1)%1,y=-.35-j%5*.42;c.globalAlpha=(1-f)*on
   c.beginPath();c.moveTo(-.5-f*2.2,y);c.lineTo(-1.5-f*2.8,y-.045);c.lineTo(-1.5-f*2.8,y+.045);c.closePath();c.fillStyle=j%2?col.main:'#fff';c.fill()
  }
 }
 if(p.move==='dair'&&p.t>8&&p.t<27){
  c.globalAlpha=.95
  for(let j=0;j<6;j++){const x=(j-2.5)*.3,l=1.4+.7*Math.sin(j*5+t*40);c.beginPath();c.moveTo(x-.075,-1.5);c.lineTo(x,-1.9-l);c.lineTo(x+.075,-1.5);c.fillStyle=j%2?col.main:'#fff';c.fill()}
  c.beginPath();c.moveTo(-.85,-.6);c.quadraticCurveTo(0,.85,.85,-.6);c.quadraticCurveTo(0,.35,-.85,-.6);c.fillStyle=col.light;c.fill();c.lineWidth=.05;c.strokeStyle=col.deep;c.stroke()
 }
 if(p.move==='up'&&p.t>2&&p.t<17){
  const on=1-ease(10,17,p.t)
  for(let j=0;j<3;j++){
   const f=(p.t/15+j/3)%1;c.globalAlpha=on*(1-f*.6);c.beginPath();c.ellipse(0,-2.6+f*2.8,.55+f*.45,.17+f*.08,0,t*30+j,t*30+j+4.4)
   c.lineCap='round';c.lineWidth=.19;c.strokeStyle=ink;c.stroke();c.lineWidth=.12;c.strokeStyle=j%2?'#fff':col.main;c.stroke()
  }
 }
}
function wave(on:number,t:number){
 for(const side of [-1,1]){
  c.save();c.translate(0,-1.02);c.scale(on,side*on);c.globalAlpha=.93
  const w=.12*Math.sin(t*27)
  c.beginPath();c.moveTo(1.7,.1);c.bezierCurveTo(.9,1.1+w,-1.5,1.15,-2.7,.25+w);c.bezierCurveTo(-1.5,.75,-.1,.85+w,1.7,.1)
  c.lineWidth=.09;c.strokeStyle='#0b3f86';c.stroke();c.fillStyle='#19c3ff';c.fill()
  c.beginPath();c.moveTo(1.5,.18);c.bezierCurveTo(.8,.93+w,-1.2,1,-2.2,.38+w);c.bezierCurveTo(-1.2,.8,0,.78+w,1.5,.18);c.fillStyle='#d3f9ff';c.fill()
  c.restore()
 }
}
// The pull: a cone of ribbons, streaks and loose snacks spiralling into his mouth.
function vortex(p:Fighter,t:number){
 const e=84-p.inhale,on=ease(8,18,e)*ease(0,10,p.inhale),size=p.buff?1.2:1
 if(on<=0)return
 c.save();c.scale(size,size);c.translate(.75,-1.42)
 const g=c.createLinearGradient(0,0,5.2,0);g.addColorStop(0,'rgba(220,250,255,.75)');g.addColorStop(1,'rgba(90,215,255,0)')
 c.globalAlpha=on;c.fillStyle=g;c.beginPath();c.moveTo(0,-.2);c.quadraticCurveTo(2.4,-.6,5.2,-1.75);c.lineTo(5.2,1.35);c.quadraticCurveTo(2.4,.6,0,.2);c.fill()
 for(let j=0;j<7;j++){
  const f=(j/7+t*1.7)%1,x=5*(1-f)**1.15,h=.16+x*.29,a=t*15+j*2
  c.globalAlpha=on*Math.min(1,f*3);c.lineCap='round'
  c.beginPath();c.ellipse(x,-x*.03,h*.3,h,0,a,a+4);c.lineWidth=.13;c.strokeStyle=ink;c.stroke();c.lineWidth=.075;c.strokeStyle=j%2?'#fff':'#35d0ff';c.stroke()
 }
 for(let j=0;j<16;j++){
  const f=(j*.37+t*2.3)%1,x=5.6*(1-f)**1.2,y=Math.sin(j*4.1+f*7)*(.12+x*.27)
  c.globalAlpha=on*Math.min(1,f*4)
  if(j%4===0)cookie(x,y,.13+.05*(1-f),f*20)
  else{c.beginPath();c.moveTo(x,y);c.lineTo(x+.35+x*.16,y*1.2-.025);c.lineTo(x+.35+x*.16,y*1.2+.025);c.closePath();c.fillStyle='#fff';c.fill()}
 }
 c.restore()
}
// The rival as a cookie: chips, bite marks, his own hair and very worried eyes.
function cookieFighter(p:Fighter,t:number){
 const R=.8,left=p.cookie/420,panic=p.cookie<110||p.stun>0,air=!p.ground
 const hop=p.ground&&Math.abs(p.vx)>.6?Math.abs(Math.sin(p.x*2.1))*.13:0,jit=p.cookie<110?.05*Math.sin(t*60):0
 const squash=air?-.05:.03*Math.sin(t*7),roll=p.stun?t*17:Math.sin(p.x*2.1)*.32+jit
 c.save();c.translate(jit,-R-.24-hop);c.scale(1+squash,1-squash);c.lineJoin='round';c.lineCap='round'
 // Little legs, running when he runs.
 const stride=p.ground&&Math.abs(p.vx)>.6?Math.sin(p.x*6):0
 for(const s of [-1,1]){
  const fx=s*.27+s*stride*.2,fy=R+.2+(air?-.02:0)-Math.max(0,s*stride)*.14
  c.beginPath();c.moveTo(s*.25,R*.7);c.lineTo(fx,fy-.06);c.lineWidth=.22;c.strokeStyle=ink;c.stroke();c.lineWidth=.12;c.strokeStyle='#ffc99a';c.stroke()
  c.beginPath();c.ellipse(fx+.08,fy-.02,.22,.12,0,0,tau);c.lineWidth=.08;c.strokeStyle=ink;c.stroke();c.fillStyle=p.ip?'#ffc99a':'#fff';c.fill()
 }
 c.rotate(roll)
 const bites=[-.7,.55,2.5,-2.5,1.5]
 const outline=(r:number)=>{
  c.beginPath()
  for(let i=0;i<=72;i++){
   const a=i/72*tau;let k=r*(1+.018*Math.sin(a*9))
   for(let j=0;j<p.bites;j++){const d=Math.abs(Math.atan2(Math.sin(a-bites[j]),Math.cos(a-bites[j])))/.42;if(d<1)k-=r*(.36*Math.sqrt(1-d*d)+.045*Math.sin(d*11))}
   c.lineTo(Math.cos(a)*k,Math.sin(a)*k)
  }
  c.closePath()
 }
 outline(R);c.lineWidth=.13;c.strokeStyle='#421e18';c.stroke();c.fillStyle='#e8942f';c.fill()
 c.save();c.clip();blob(-.1,-.12,R*.88);c.fillStyle='#f7b551';c.fill();blob(-.2,-.25,R*.55);c.fillStyle='#ffca74';c.fill();c.restore()
 for(const [x,y,r] of [[-.52,.2,.1],[.5,.28,.11],[-.2,.56,.09],[.22,.6,.08],[.6,-.12,.08],[-.6,-.16,.08]]){blob(x,y,r);c.fillStyle='#54232a';c.fill();blob(x-.025,y-.03,r*.35);c.fillStyle='#8d4a3f';c.fill()}
 // Hair keeps him recognisable.
 const curls=p.ip?[[-.5,-.52,.24],[-.2,-.72,.28],[.14,-.74,.28],[.46,-.56,.24]]:[[-.62,-.42,.2],[-.46,-.66,.22],[-.2,-.82,.24],[.1,-.85,.24],[.38,-.72,.23],[.6,-.48,.2],[-.05,-.62,.2],[.28,-.56,.17],[-.34,-.5,.17]]
 for(const [x,y,r] of curls){blob(x,y,r+.055);c.fillStyle=ink;c.fill()}
 for(const [x,y,r] of curls){blob(x,y,r);c.fillStyle=p.ip?'#2a2530':'#d99a3c';c.fill();blob(x-.05,y-.06,r*.5);c.fillStyle=p.ip?'#4b4354':'#f3c56a';c.fill()}
 const blink=!panic&&t%2.6<.12
 for(const s of [-1,1]){
  if(blink){c.beginPath();c.moveTo(s*.24-.13,-.1);c.lineTo(s*.24+.13,-.1);c.lineWidth=.06;c.strokeStyle=ink;c.stroke();continue}
  blob(s*.24,-.1,.19,.23);c.fillStyle='#fff';c.fill();c.lineWidth=.055;c.strokeStyle=ink;c.stroke()
  blob(s*.24+(panic?.03*Math.sin(t*50):.05),-.08,panic?.055:.085);c.fillStyle=ink;c.fill()
  c.beginPath();c.moveTo(s*.4,-.36);c.lineTo(s*.13,-.44);c.lineWidth=.075;c.stroke()
 }
 blob(.02,.3,panic?.2:.15,panic?.2:.11);c.fillStyle='#5d1420';c.fill();c.lineWidth=.055;c.strokeStyle=ink;c.stroke();blob(.02,.38,.1,.06);c.fillStyle='#ff6f7d';c.fill()
 // Cracks spread as he works himself loose.
 c.lineWidth=.045;c.strokeStyle='#421e18'
 for(let j=0;j<Math.floor((1-left)*6);j++){const a=j*2.1+.5;c.beginPath();c.moveTo(Math.cos(a)*R*.97,Math.sin(a)*R*.97);c.lineTo(Math.cos(a+.16)*R*.74,Math.sin(a+.16)*R*.74);c.lineTo(Math.cos(a-.06)*R*.52,Math.sin(a-.06)*R*.52);c.stroke()}
 c.restore()
}
function speech(s:string,x:number,y:number,pop:number){
 c.save();c.translate(x,y);c.scale(pop,pop);c.beginPath();c.ellipse(0,0,1.32,.46,0,0,tau);c.moveTo(-.5,.3);c.lineTo(-.72,.85);c.lineTo(-.1,.38);c.closePath()
 c.lineWidth=.13;c.lineJoin='round';c.strokeStyle=ink;c.stroke();c.fillStyle='#fff';c.fill();c.font='italic 900 .36px "Arial Black",Arial';c.textAlign='center';c.fillStyle=ink;c.fillText(s,0,.13);c.restore()
}
function banner(isIp:boolean,e:number,t:number){
 // Comic panel slices across the screen, holds a beat, then wipes away.
 const enter=1-(1-ease(0,9,e))**2,leave=ease(cutIn-9,cutIn,e),im=intro[Number(isIp)]
 if(leave>=1)return
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=.55*enter*(1-leave);c.fillStyle='#0a0618';c.fillRect(0,0,1600,900);c.globalAlpha=1
 const shift=(isIp?1:-1)*(1-enter)*1800-(isIp?1:-1)*leave*1900,top=205,h=470,k=70
 c.save();c.translate(shift,0);c.beginPath();c.moveTo(-60,top+k);c.lineTo(1660,top-k);c.lineTo(1660,top+h-k);c.lineTo(-60,top+h+k);c.closePath()
 c.lineWidth=34;c.strokeStyle=ink;c.stroke();c.lineWidth=18;c.strokeStyle=isIp?'#29daff':'#ff4f8b';c.stroke()
 c.save();c.clip()
 const zoom=1.04+e*.0022,w=1700*zoom,ih=w*941/1672,focus=isIp?.3:.285
 if(im.complete&&im.naturalWidth)c.drawImage(im,(1600-w)/2+(isIp?-1:1)*e*.9,top+h/2-ih*focus,w,ih)
 c.globalAlpha=.55;c.fillStyle='#fff'
 for(let i=0;i<13;i++){const y=top-60+((i*83)%(h+120)),x=((i*397+t*4200*(isIp?-1:1))%2200+2200)%2200-300;c.beginPath();c.moveTo(x,y);c.lineTo(x+280,y-22);c.lineTo(x+280,y-15);c.closePath();c.fill()}
 c.restore()
 c.globalAlpha=1;c.translate(isIp?1130:1090,top+h+26);c.rotate(-.08);const slam=1+.9*(1-ease(7,13,e));c.scale(slam,slam);c.globalAlpha=ease(6,10,e)
 word(isIp?'COOKIE MONSTER':'HEARTBREAKER',0,0,isIp?98:104,isIp?'#fff3d6':'#ffe9f2')
 c.restore()
}
export function drawEffects(m:Match,t:number,project:(x:number,y:number)=>number[],zoom:number,e:number){
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,1600,900)
 const at=(x:number,y:number,dir=1)=>{const [l,k]=project(x,y);c.setTransform(80*zoom*dir,0,0,80*zoom,l*16,k*9);c.globalAlpha=1}
 for(const b of bits)if(b.kind==='leaf'){at(b.x,b.y);paint(b)}
 for(const [grow,dx,dy,k,color] of [[.05,0,0,1,'#6b5866'],[0,0,0,1,'#e4d5cd'],[0,-.1,-.13,.82,'#fffaf0']] as [number,number,number,number,string][])
  for(const b of bits)if(b.kind==='puff'){const r=cloud(b);at(b.x,b.y);blob(dx*r,dy*r,r*k+grow);c.fillStyle=color;c.fill()}
 for(const p of m.players){
  if(p.inhale){at(p.x,p.y,p.dir);vortex(p,t)}
  if(p.cookie&&!p.eaten&&p.stocks){at(p.x+(m.freeze&&p.stun?(m.freeze&2?.07:-.07):0),p.y,p.dir);if(p.guard)c.globalAlpha=.8;cookieFighter(p,t)}
 }
 for(const p of m.players)if(p.stocks&&!p.eaten&&!p.belly&&!(m.ultimate&&p===m.players[m.actor])){at(p.x,p.y,p.dir);attached(p,t)}
 for(const b of bits)if(b.kind!=='puff'&&b.kind!=='leaf'){at(b.x,b.y);paint(b)}
 if(m.ultimate){
  const a=m.players[m.actor],q=m.players[1-m.actor]
  if(a.ip&&e>=cutIn-6&&e<98){
   // Every cookie on the lake spirals into him, faster and faster.
   at(a.x,a.y,a.dir)
   for(let j=0;j<30;j++){
    const f=((e-cutIn+6)/52*(1.2+j%3*.4)+j/30)%1,ang=j*2.4+f*5.2,r=5.6*(1-f)**1.25
    c.globalAlpha=Math.min(1,f*5);cookie(.2+Math.cos(ang)*r,-1.72+Math.sin(ang)*r*.8,.34*(1-f*.62),ang*2)
   }
   c.globalAlpha=1
  }
  if(!a.ip&&e>=cutIn+12&&e<102){
   at(a.x,a.y)
   for(let j=0;j<11;j++){const f=(j*.39+e*.013)%1;c.save();c.translate(Math.sin(j*2.42)*2.3,-1.4-f*2.6);c.globalAlpha=1-f;heart(.2+.07*(j%3));c.lineWidth=.06;c.strokeStyle=ink;c.stroke();c.fillStyle='#ff4783';c.fill();c.restore()}
   c.globalAlpha=1
   if(e>68)speech('Nah, I’m good.',.95,-3.62,ease(68,74,e)*(1-ease(97,102,e)))
  }
  if(!a.ip&&e>104&&e<142){
   at(q.x,q.y)
   for(let j=0;j<5;j++){const f=((e+j*3.1)%11)/11;c.save();c.translate(Math.sin(j*9+e)*1.1,-1.1+Math.cos(j*5+e)*.8);c.globalAlpha=1-f;blob(0,0,.35+f*.5);c.fillStyle='#fffaf0';c.fill();c.lineWidth=.06;c.strokeStyle='#5b4a58';c.stroke();c.restore()}
  }
  banner(a.ip,e,t)
  if(a.ip&&e>=96&&e<104){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1-(e-96)/8;c.fillStyle='#fff';c.fillRect(0,0,1600,900)}
 }
 // A white pop on the frame a match-point hit lands.
 if(m.critical&&m.freeze>34){c.setTransform(1,0,0,1,0,0);c.globalAlpha=(m.freeze-34)/5;c.fillStyle='#fff';c.fillRect(0,0,1600,900)}
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1
}
