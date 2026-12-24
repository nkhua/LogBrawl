import {cutIn,rage,reach as ultReach,snapAt,chugTicks,type Match,type Ball,type Fighter,type Event} from './game'
import type {MoveId} from './moves'
import {ease,mix,sleepStage} from './motion'
import {kit,wet,eats} from './characters'
import {atlases,lookOf,seats,looks,picture,stamp,fit} from './looks'

// Hand-drawn style impact art on a 2D canvas above the WebGL stage.
const canvas=document.createElement('canvas')
canvas.width=1600;canvas.height=900
document.querySelector('#fx')!.appendChild(canvas)
let c=canvas.getContext('2d')!
// Borrow this pen set for another canvas, as the victory screen does.
export function onto(other:CanvasRenderingContext2D,paint:()=>void){const mine=c;c=other;try{paint()}finally{c=mine}}
const tau=2*Math.PI,ink='#1b1024'
for(const id in looks)if(looks[id].intro)picture(looks[id].intro!)
for(const key in atlases)picture(atlases[key].file)
let ground=-8,floors:Match['floors']=[],dust:[string,string]=['#fff','#888'],lake=false
const rnd=(a:number,b:number)=>a+Math.random()*(b-a)

type Bit={kind:string,x:number,y:number,vx:number,vy:number,g:number,drag:number,life:number,max:number,size:number,color:string,rot:number,spin:number,text?:string,edge?:string}
let bits:Bit[]=[]
function add(kind:string,x:number,y:number,o:Partial<Bit>={}){
 if(bits.length>700)bits.shift()
 const max=o.max??24
 bits.push({kind,x,y,vx:0,vy:0,g:0,drag:.94,life:max,size:.2,color:'#fff',rot:0,spin:0,...o,max})
}
const theme=(p:{id:string})=>lookOf(p).theme
const sea=looks.ip.theme
function puffs(x:number,y:number,n:number,spread:number,size:number,up=.6){
 for(let i=0;i<n*1.6;i++){
  const s=rnd(-1,1)
  add('puff',x+s*spread*.35,y+rnd(.02,.2),{vx:s*spread*rnd(.03,.075),vy:rnd(.004,.04)*up,drag:.88,size:size*rnd(.45,1.2)*(1.1-Math.abs(s)*.45),max:Math.round(rnd(12,26))})
 }
}
function spray(x:number,y:number,n:number,power:number,color=sea,angle=Math.PI/2,wide=1){
 for(let i=0;i<n;i++){
  const a=angle+rnd(-wide,wide),v=rnd(.3,1)*power
  add('drop',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.011,drag:.985,size:rnd(.06,.15),max:Math.round(rnd(22,46)),color:Math.random()<.4?'#fff':Math.random()<.5?color.light:color.main})
 }
}
function crumbs(x:number,y:number,n:number,power:number){
 for(let i=0;i<n;i++){const a=rnd(0,tau),v=rnd(.3,1)*power;add('crumb',x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v+.05,g:.012,drag:.98,size:rnd(.05,.13),rot:rnd(0,6),spin:rnd(-.3,.3),color:Math.random()<.25?'#54232a':Math.random()<.5?'#f3a63d':'#ffc766',max:Math.round(rnd(20,44))})}
}
// Whatever is far below answers when someone hits it: a lake leaps up, the ground throws dirt and dust.
function impact(x:number,n:number,power:number,size:number,max:number){
 if(lake){spray(x,ground,n,power,sea,Math.PI/2,.55);add('column',x,ground,{size,max});return}
 add('column',x,ground,{size:size*.8,max,color:dust[0],edge:dust[1]});puffs(x,ground,Math.round(5+size*4),2+size*1.6,.3+size*.14)
 for(let i=0;i<n;i++){const a=Math.PI/2+rnd(-.8,.8),v=rnd(.3,1)*power;add('chip',x,ground,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.012,drag:.985,size:rnd(.05,.13),color:dust[i%2],edge:'#2a1b2e',max:Math.round(rnd(22,46))})}
}
export function resetEffects(){bits=[]}
export function burstEffects(events:Event[],match:Match){
 ground=match.stage.ground;floors=match.floors;dust=match.stage.dust;lake=!!match.stage.water
 const blast=match.stage.blast
 for(const e of events){
  const p=match.players[e.who],q=match.players[e.other??p.foe]
  if(e.kind==='hit'){
   const k=e.power!,big=Math.min(1.7,.5+k*.04),t=theme(q),a=e.angle!
   add('star',e.x,e.y,{size:big,color:e.lethal?'#ff3b30':t.main,rot:rnd(0,1),max:k>15?11:8})
   add('ring',e.x,e.y,{size:big*1.1,color:'#fff',max:k>15?18:12})
   if(k>15)add('ring',e.x,e.y,{size:big*1.9,color:t.main,max:24})
   for(let i=0;i<8+k*.6;i++){
    const d=a+rnd(-.75,.75)*(i%3?1:4),v=rnd(.12,.34)*big
    add('spark',e.x,e.y,{vx:Math.cos(d)*v,vy:Math.sin(d)*v,drag:.88,size:rnd(.05,.1)*big,color:i%3?t.main:'#fff',max:Math.round(rnd(11,22))})
   }
   if(wet(q))spray(e.x,e.y,Math.round(4+k*.5),.24*big,t,a,1)
   if(e.dmg)add('text',e.x+rnd(-.2,.2),e.y+1,{text:String(e.dmg),vy:.055,drag:.93,size:Math.min(1.05,.42+e.dmg!*.03),color:e.dmg!>=14?'#ffdf3a':'#fff',max:38})
   bits=bits.filter(b=>b.kind!=='text'||b.edge!=='combo')
   if(q.combo>=2)add('text',e.x,e.y+1.7,{text:q.combo+' HITS',vy:.03,size:.5,color:t.main,max:40,edge:'combo'})
   if(e.move==='ult'&&kit(q).ult==='crowd')for(let i=0;i<34;i++){const d=rnd(0,tau),v=rnd(.08,.36);add(i%3?'heart':'petal',e.x,e.y,{vx:Math.cos(d)*v,vy:Math.sin(d)*v+.04,g:.005,drag:.95,size:rnd(.14,.34),spin:rnd(-.2,.2),rot:rnd(-.5,.5),color:i%3?'#ff4f8b':'#e32345',max:Math.round(rnd(30,60))})}
   if(e.lethal)for(let i=0;i<4;i++)add('bolt',e.x,e.y,{rot:a+i*tau/4+.5,size:rnd(3,5),color:'#fff',max:16})
  }
  if(e.kind==='trample'){
   add('star',e.x+rnd(-.4,.4),e.y,{size:.95,color:'#ff5c9e',rot:rnd(0,1),max:8})
   for(let i=0;i<7;i++)add(i%2?'heart':'petal',e.x,e.y,{vx:rnd(-.16,.16),vy:rnd(.04,.2),g:.007,size:rnd(.13,.25),spin:rnd(-.2,.2),rot:rnd(0,6),color:i%2?'#ff4f8b':'#e32345',max:40})
   add('text',e.x+rnd(-.7,.7),e.y+.9,{text:String(e.dmg),vy:.06,size:.5,color:'#ffd7e6',max:26})
   puffs(e.x,p.y,4,1.6,.3)
  }
  if(e.kind==='shield'){add('ring',e.x,e.y+1.2,{size:1.7,color:'#7fe9ff',max:14});for(let i=0;i<12;i++){const a=rnd(0,tau);add('chip',e.x+Math.cos(a)*1.1,e.y+1.25+Math.sin(a)*1.4,{vx:Math.cos(a)*.13,vy:Math.sin(a)*.13,size:rnd(.08,.16),color:i%2?'#48e6ff':'#e2fbff',max:20})}}
  if(e.kind==='firewall')add('ring',e.x,e.y+1.2,{size:1.9,color:'#48e6ff',max:16})
  if(e.kind==='throw'){
   if(e.move==='bass'){add('ring',e.x,e.y+.05,{size:2.4,color:'#ffd84a',max:18,edge:'flat'});puffs(e.x,e.y,8,2.8,.3)}
   else if(e.move==='wave'){spray(e.x+p.dir,e.y+.3,14,.24,sea,p.dir>0?1:2.1,.7);add('column',e.x+p.dir*.9,e.y,{size:.7,max:16})}
   else if(e.move==='sauce')for(let i=0;i<4;i++)add('drop',e.x+p.dir*.95,e.y+1.7,{vx:p.dir*rnd(.08,.26),vy:rnd(-.02,.1),g:.01,size:rnd(.05,.1),color:i%2?'#ff5a32':'#d81f1a',max:18})
   else puffs(e.x-p.dir*.4,e.y,3,.9,.2)
  }
  if(e.kind==='splat'){
   for(let i=0;i<(e.power?26:16);i++){const a=Math.PI/2+rnd(-1.3,1.3),v=rnd(.08,.3);add('drop',e.x,e.y+.1,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.012,drag:.985,size:rnd(.06,.16),color:i%3?'#8a4a26':i%2?'#c98a5c':'#fff3dc',max:Math.round(rnd(20,40))})}
   add('star',e.x,e.y+.2,{size:e.power?1.1:.75,color:'#a8602f',max:9});if(e.power)add('text',e.x,e.y+1.5,{text:'SPLAT!',vy:.03,size:.7,color:'#ffdcb0',max:32})
  }
  if(e.kind==='clank'){puffs(e.x,e.y,5,1.6,.3);add('ring',e.x,e.y+.05,{size:1.2,color:'#fff',max:14,edge:'flat'});if(e.power)add('text',e.x,e.y+1,{text:'CLANK',vy:.03,size:.5,color:'#d5dae6',max:24})}
  if(e.kind==='catch')add('ring',p.x,p.y+1.6,{size:.9,color:'#fff',max:12})
  if(e.kind==='gulped'){add('text',p.x,p.y+3.2,{text:'GAINS -'+e.dmg+'%',vy:.035,size:.6,color:'#b6ff9e',max:46});add('ring',p.x,p.y+1.3,{size:2,color:'#b6ff9e',max:20});for(let i=0;i<12;i++)add('spark',p.x+rnd(-.8,.8),p.y+rnd(.2,2),{vy:rnd(.04,.1),size:.08,color:'#d8ffc8',max:26})}
  if(e.kind==='snap'){
   for(let i=0;i<4;i++)add('ring',e.x,e.y+1.3,{size:2+i*1.7,color:i%2?'#ffd84a':'#ff3b1e',max:18+i*7})
   add('star',e.x,e.y+1.4,{size:2.3,color:'#ff3b1e',max:12});add('text',e.x,e.y+4,{text:'SNAP!',vy:.012,size:1.3,color:'#ffe16a',max:42});puffs(e.x,e.y,14,4,.55)
   for(let i=0;i<30;i++){const a=rnd(0,tau),v=rnd(.1,.42);add(i%2?'ember':'spark',e.x,e.y+1.3,{vx:Math.cos(a)*v,vy:Math.sin(a)*v+.03,drag:.93,size:rnd(.1,.2),color:i%3?'#ff5a1e':'#ffd84a',max:Math.round(rnd(22,46))})}
  }
  if(e.kind==='pummel'){
   const a=e.dir!>0?rnd(-.5,.5):Math.PI+rnd(-.5,.5);add('star',e.x+rnd(-.3,.3),e.y,{size:1.15,color:e.power!%2?'#ff3b1e':'#ff9a1e',rot:rnd(0,1),max:9});add('ring',e.x,e.y,{size:1.5,color:'#fff',max:12})
   for(let i=0;i<9;i++){const d=a+rnd(-.7,.7),v=rnd(.14,.4);add('spark',e.x,e.y,{vx:Math.cos(d)*v,vy:Math.sin(d)*v,drag:.88,size:rnd(.06,.12),color:i%3?'#ff6a2a':'#fff',max:18})}
   if(e.who===match.target||e.power!%2===e.who%2)add('text',e.x+rnd(-.8,.8),e.y+1.1,{text:['POW','WHAM','AND','ANOTHER','BAM','ONE','THWACK','DONE'][e.power!],vy:.05,size:.62,color:'#ffe9a0',max:24})
  }
  if(e.kind==='quake'){for(let i=0;i<3;i++)add('ring',e.x,e.y+.06,{size:3+i*2,color:i%2?'#fff':'#ff6a2a',max:20+i*7,edge:'flat'});puffs(e.x,e.y,16,6,.55);for(let i=0;i<14;i++)add('spark',e.x+rnd(-1,1),e.y+.1,{vx:rnd(-.5,.5),vy:rnd(.06,.3),g:.012,size:.12,color:i%2?'#ff5a1e':'#ffd84a',max:26})}
  if(e.kind==='sleep'){for(let i=0;i<3;i++)add('ring',e.x,e.y+.6,{size:1.2+i*.8,color:i%2?'#fff':'#bfa8ff',max:20+i*8,edge:'flat'});puffs(e.x,e.y,8,2.4,.3)}
  if(e.kind==='stir'||e.kind==='boing')puffs(e.x,e.y,e.kind==='stir'?2:6,e.kind==='stir'?.6:2,e.kind==='stir'?.16:.34)
  if(e.kind==='boing'){add('ring',e.x,e.y+.5,{size:1.8,color:'#8dffe4',max:14});if(Math.random()<.45)add('text',e.x,e.y+2.9,{text:'BOING!',vy:.04,size:.6,color:'#8dffe4',max:26})}
  if(e.kind==='overload'){add('star',e.x,e.y+1.2,{size:1.9,color:'#2ee0ba',max:11});add('ring',e.x,e.y+1.2,{size:4,color:'#fff',max:24});puffs(e.x,e.y,10,3.6,.46);add('text',e.x,e.y+3.6,{text:'OVERLOAD!',vy:.02,size:.85,color:'#ffe16a',max:44})}
  if(e.kind==='slap'){const s=p.ground?1:-1;add('star',e.x+(match.ultimate?.55*p.dir*s:0),e.y+2,{size:1.35,color:'#ff7fba',max:11});add('text',e.x+.3,e.y+3.3,{text:'SLAP!',vy:.02,size:.95,color:'#ffb3da',max:34})}
  if(e.kind==='ditched')for(let i=0;i<9;i++)add('heart',e.x+p.dir*.8,e.y+2,{vx:rnd(-.1,.1),vy:rnd(.02,.12),g:.007,size:rnd(.12,.24),rot:rnd(-.6,.6),spin:rnd(-.1,.1),color:'#7d86a8',max:40})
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
  if(e.kind==='spat'){add('star',e.x,e.y+1,{size:1.3,color:'#35d0ff',max:11});spray(e.x,e.y+1,18,.26);add('text',e.x,e.y+3.2,{text:'PTOO!',vy:.03,size:.8,color:'#8df0ff',max:38})}
  if(e.kind==='out')add('text',0,4.1,{text:kit(p).name.toUpperCase()+' IS OUT!',vy:.012,size:.95,color:seats[p.slot].main,max:80})
  if(e.kind==='crumble'){add('star',e.x,e.y+.8,{size:1.4,color:'#ffb63d',max:11});add('ring',e.x,e.y+.8,{size:2.6,color:'#fff',max:18});crumbs(e.x,e.y+.8,34,.34);for(let i=0;i<7;i++){const a=i*tau/7;add('shard',e.x,e.y+.8,{vx:Math.cos(a)*.16,vy:Math.sin(a)*.16+.07,g:.011,drag:.985,size:rnd(.28,.42),rot:rnd(0,6),spin:rnd(-.2,.2),max:50})}}
  if(e.kind==='jump'){puffs(e.x,e.y,5,1.3,.25);add('ring',e.x,e.y+.05,{size:.8,color:'#fff',max:12,edge:'flat'})}
  if(e.kind==='double'){add('ring',e.x,e.y,{size:1.05,color:theme(p).light,max:16,edge:'flat'});spray(e.x,e.y,6,.12,theme(p),-Math.PI/2,1.1)}
  if(e.kind==='land')puffs(e.x,e.y,e.power!>13?8:5,e.power!>13?2.2:1.4,e.power!>13?.36:.25)
  if(e.kind==='step'&&(p.buff||Math.abs(p.vx)>4)){puffs(e.x-e.dir!*.4,e.y,p.buff?4:2,p.buff?1:.5,p.buff?.28:.17);if(p.buff)spray(e.x,e.y+.1,5,.16)}
  if(e.kind==='dodge')puffs(e.x,e.y+(p.ground?0:.8),4,1.1,.22)
  if(e.kind==='grab')for(let i=0;i<5;i++)add('spark',Math.sign(e.x)*match.edge,-.1,{vx:rnd(-.12,.12),vy:rnd(0,.14),size:.07,color:'#fff',max:14})
  if(e.kind==='rage'){add('ring',e.x,e.y+1.3,{size:2.5,color:'#ff3b30',max:22});add('text',e.x,e.y+3.3,{text:'RAGE!',vy:.025,size:.95,color:'#ff5a3c',max:46});for(let i=0;i<14;i++){const a=i*tau/14;add('spark',e.x,e.y+1.3,{vx:Math.cos(a)*.26,vy:Math.sin(a)*.26,drag:.9,size:.1,color:i%2?'#ffb03a':'#ff3b30',max:20})}}
  if(e.kind==='bounce'){puffs(e.x,e.y,9,2.8,.42);add('ring',e.x,e.y+.05,{size:1.7,color:'#fff',max:16,edge:'flat'})}
  if(e.kind==='grabbed'){add('star',e.x+e.dir!*.6,e.y+1.4,{size:.9,color:theme(p).main,max:9});puffs(e.x,e.y,6,1.8,.3);add('text',e.x+e.dir!*.6,e.y+1.9,{text:String(e.dmg),vy:.055,size:.5,color:'#fff',max:30})}
  if(e.kind==='rep'){add('ring',e.x,e.y+.05,{size:1.7,color:'#fff',max:14,edge:'flat'});add('text',e.x-e.dir!*1.5,e.y+2.3,{text:'1 REP!',vy:.03,size:.75,color:'#ffe16a',max:34});for(const s of [-1,1])for(let i=0;i<3;i++)add('drop',e.x+s*.5,e.y+2.1,{vx:s*rnd(.03,.12),vy:rnd(.04,.12),g:.01,size:rnd(.05,.09),color:'#9fe8ff',max:22})}
  if(e.kind==='pumped'){add('star',e.x,e.y,{size:1.7,color:'#a8602f',max:12});add('ring',e.x,e.y,{size:2.6,color:'#ffe0bd',max:20});add('text',e.x,e.y+1.8,{text:'FULL OF MILK!',vy:.025,size:.62,color:'#ffdcb0',max:40});for(let i=0;i<18;i++){const a=rnd(0,tau),v=rnd(.1,.3);add('drop',e.x,e.y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v+.05,g:.012,size:rnd(.07,.15),color:i%3?'#8a4a26':'#fff3dc',max:30})}}
  if(e.kind==='rise'&&kit(p).geyser){add('ring',e.x,e.y,{size:1.7,color:'#c98a5c',max:16,edge:'flat'});for(let i=0;i<22;i++){const a=Math.PI/2+rnd(-1.4,1.4),v=rnd(.08,.28);add('drop',e.x,e.y+.1,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.012,size:rnd(.07,.16),color:i%3?'#8a4a26':'#fff3dc',max:30})}}
  else if(e.kind==='rise'){
   if(wet(p)){spray(e.x,e.y,26,.34,sea,Math.PI/2,.5);add('column',e.x,e.y,{size:1,max:22})}
   else{add('ring',e.x,e.y,{size:1.5,color:'#ffd84a',max:16,edge:'flat'});puffs(e.x,e.y,6,1.8,.3)}
  }
  if(e.kind==='release'){puffs(e.x-e.dir!*.3,e.y,5,1.3,.3);if(wet(p))spray(e.x+e.dir!*.6,e.y+1.3,8+e.power!*.3,.3,sea,e.dir!>0?.3:Math.PI-.3,.7)}
  if(e.kind==='charged'){add('ring',e.x,e.y+1.2,{size:1.9,color:'#fff39a',max:14});add('star',e.x+e.dir!*-.4,e.y+1.6,{size:.6,color:'#fff39a',max:8})}
  if(e.kind==='slam'&&!wet(p)){add('ring',e.x,e.y+.05,{size:2.6,color:theme(p).light,max:20,edge:'flat'});puffs(e.x,e.y,13,3.4,.42);for(let i=0;i<10;i++)add('spark',e.x,e.y+.1,{vx:rnd(-.3,.3),vy:rnd(.05,.24),g:.01,size:.09,color:theme(p).main,max:22})}
  else if(e.kind==='slam'){spray(e.x,e.y+.1,34,.36,sea,Math.PI/2,1.25);add('ring',e.x,e.y+.05,{size:2.6,color:'#8deaff',max:20,edge:'flat'});puffs(e.x,e.y,8,3,.36)}
  if(e.kind==='deny'&&e.move==='reach'){const area=ultReach[kit(p).ult]!;add('reach',p.x,p.y+1.2,{size:area.x,text:[area.y,area.ahead?p.dir:0].join(),color:seats[p.slot].main,max:44})}
  if(e.kind==='link')add('ring',p.x+p.dir*.3,p.y+1.3,{size:.9,color:theme(p).light,max:10,edge:'flat'})
  if(e.kind==='crash'||e.kind==='splash'){impact(e.x,24,.27,.8,20);add('ring',e.x,ground,{size:1.8,color:'#fff',max:26,edge:'flat'})}
  if(e.kind==='ult')for(let i=0;i<18;i++){const a=i*tau/18;add('spark',e.x+Math.cos(a)*3,e.y+1.3+Math.sin(a)*3,{vx:-Math.cos(a)*.2,vy:-Math.sin(a)*.2,drag:.95,size:.09,color:eats(p)?'#4fe3ff':'#ff7fb0',max:16})}
  if(e.kind==='burst'){
   for(let i=0;i<3;i++)add('ring',e.x,e.y+1.2,{size:3+i*2.2,color:i%2?'#fff':'#35dcff',max:20+i*9})
   spray(e.x,e.y+1,60,.42,sea,Math.PI/2,Math.PI);add('star',e.x,e.y+1.3,{size:2.1,color:'#2fd2ff',max:10})
   for(let i=0;i<16;i++){const a=rnd(0,tau);add('cookie',e.x,e.y+1.3,{vx:Math.cos(a)*rnd(.12,.3),vy:Math.sin(a)*rnd(.12,.3)+.05,g:.007,size:rnd(.16,.32),spin:rnd(-.25,.25),drag:.985,max:60})}
   for(const s of [-1,1])for(let i=0;i<3;i++)add('column',e.x+s*(1.4+i*1.3),e.y,{size:1.25-i*.25,max:22+i*7})
   puffs(e.x,e.y,11,4,.5)
  }
  if(e.kind==='ko'){
   const low=e.y<=blast.bottom+.1,high=e.y>=blast.top-.1,a=low?Math.PI/2:high?-Math.PI/2:e.x>0?Math.PI:0
   add('beam',e.x,low?ground:e.y,{rot:a,size:1,color:theme(p).main,edge:theme(p).light,max:46})
   if(low)impact(e.x,dust?46:70,.5,2.6,44)
   for(let i=0;i<26;i++){const d=a+rnd(-.6,.6);add('spark',e.x,low?ground:e.y,{vx:Math.cos(d)*rnd(.2,.65),vy:Math.sin(d)*rnd(.2,.65),drag:.95,size:rnd(.08,.18),color:i%2?'#fff':theme(p).main,max:Math.round(rnd(22,42))})}
  }
 }
}
export function stepEffects(match:Match){
 for(const b of bits){b.x+=b.vx;b.y+=b.vy;b.vx*=b.drag;b.vy=b.vy*b.drag-b.g;b.rot+=b.spin;b.life--}
 bits=bits.filter(b=>b.life>0)
 if(match.freeze)return
 for(const p of match.players){
  if(p.stun&&p.tumble)add('puff',p.x-p.vx*.055+rnd(-.2,.2),p.y+1.2-p.vy*.055+rnd(-.25,.25),{size:rnd(.16,.44),vx:rnd(-.012,.012),vy:rnd(-.004,.014),max:Math.round(rnd(14,30))})
  if(p.move==='dash'&&p.t>6&&p.t<22&&wet(p))spray(p.x-p.dir*.9,p.y+.5,2,.2,sea,p.dir>0?2.5:.65,.6)
  if(p.move==='dash'&&p.t>6&&p.t<22&&!wet(p)&&p.ground&&p.t%3===0)puffs(p.x-p.dir*.7,p.y,2,.6,.24)
  if(p.pumped&&match.time%7===0)add('drop',p.x+rnd(-.6,.6),p.y+rnd(.2,1.8),{vy:.04,g:-.001,size:rnd(.05,.09),color:match.time%2?'#c98a5c':'#fff3dc',max:26})
  if(p.move==='up'&&p.t>3&&p.t<14&&!kit(p).geyser)wet(p)?spray(p.x,p.y,2,.12,sea,-Math.PI/2,.6):add('spark',p.x+rnd(-.5,.5),p.y+rnd(0,1),{vy:-.14,size:.08,color:'#ffd84a',max:16})
  if(p.charge&&p.charge<54&&p.charge%3===0){const a=rnd(0,tau);add('spark',p.x+Math.cos(a)*1.9,p.y+1.2+Math.sin(a)*1.9,{vx:-Math.cos(a)*.15,vy:-Math.sin(a)*.15,drag:.97,size:.07,color:theme(p).light,max:12})}
  if(p.buff&&match.time%9===0)add('drop',p.x+rnd(-.7,.7),p.y+rnd(.2,2),{vy:.05,g:-.001,size:.08,color:'#8df0ff',max:26})
 }
 // Rage: steam first, then embers, thicker as the percent climbs.
 for(const p of match.players){const r=rage(p);if(!r||!p.stocks||p.respawn||p.eaten)continue
  if(match.time%Math.round(14-9*r)===0)add('ember',p.x+(Math.random()<.5?-1:1)*rnd(.45,.95),p.y+rnd(.1,1.7),{vx:rnd(-.008,.008)-p.vx*.0015,vy:rnd(.03,.06),drag:.99,g:-.0006,size:rnd(.07,.11)+.06*r,color:r>.55?(Math.random()<.5?'#ff3b30':'#ff9a2e'):'#ffd0b0',max:Math.round(rnd(22,38))})
 }
 // Sam always has something playing.
 for(const p of match.players)if(p.id==='sam'&&(p.taunt?match.time%9===0:p.ground&&!p.move&&!p.stun&&!p.locked&&!p.respawn&&Math.abs(p.vx)<.2&&match.time%58===0))
  add('note',p.x-p.dir*.45,p.y+2.5,{vx:-p.dir*rnd(.004,.02),vy:rnd(.018,.03),drag:.995,size:rnd(.3,.42),rot:rnd(-.25,.25),color:Math.random()<.5?'#fff':'#ffd84a',max:70})
 for(const p of match.players)if(p.bounce)add('puff',p.x-p.vx*.05+rnd(-.3,.3),p.y+1-p.vy*.05+rnd(-.3,.3),{size:rnd(.12,.38),vx:rnd(-.01,.01),max:Math.round(rnd(12,26))})
 // Anyone in the lake bobs in a ring of ripples.
 if(lake)for(const p of match.players)if(p.stocks&&!p.respawn&&p.y<ground&&p.y>ground-3.4){if(match.time%14===0)add('ring',p.x,ground+.02,{size:1.3,color:'#fff',max:26,edge:'flat'});if(match.time%7===0)add('drop',p.x+rnd(-.5,.5),p.y+rnd(.4,2.2),{vy:.045,g:-.0012,size:rnd(.05,.1),color:'#dff8ff',max:26})}
 // Leaves blowing past.
 if(match.stage.drift.length&&match.time%64===0)add('leaf',rnd(-16,16),11,{vx:rnd(-.03,.03),vy:-.03,drag:1,size:.14,spin:.04,rot:rnd(0,6),color:match.stage.drift[Math.random()<.5?0:1],max:420})
}
export function blob(x:number,y:number,r:number,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,tau)}
export function cookie(x:number,y:number,r:number,rot=0){
 c.save();c.translate(x,y);c.rotate(rot)
 blob(0,0,r);c.fillStyle='#421e18';c.fill();blob(0,0,r*.86);c.fillStyle='#f3a63d';c.fill()
 blob(-r*.12,-r*.14,r*.6);c.fillStyle='#ffc766';c.fill();c.fillStyle='#54232a'
 for(let j=0;j<5;j++){blob(Math.cos(j*2.5+.4)*r*.5,Math.sin(j*2.5+.4)*r*.48,r*.15);c.fill()}
 c.restore()
}
export function star(r:number,color:string,seed:number,points=11){
 const shape=(k:number)=>{c.beginPath();for(let j=0;j<points*2;j++){const a=j*Math.PI/points,l=r*k*(j%2?.46:1+.34*Math.sin(j*37+seed*50));c.lineTo(l*Math.cos(a),l*Math.sin(a))}c.closePath()}
 c.lineJoin='round'
 shape(1);c.lineWidth=.13;c.strokeStyle=ink;c.stroke();c.fillStyle=color;c.fill()
 shape(.62);c.fillStyle='#fffbe0';c.fill()
}
export function word(s:string,x:number,y:number,size:number,color:string){
 c.font='italic 900 '+size+'px "Arial Black",Arial,sans-serif';c.textAlign='center';c.lineJoin='round'
 c.lineWidth=size*.26;c.strokeStyle=ink;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
export function heart(r:number){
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
  blob(0,0,r*(1+Math.hypot(b.vx,b.vy)*4),r*.8);c.lineWidth=.035;c.strokeStyle=['#8a4a26','#c98a5c','#fff3dc'].includes(b.color)?'#3a1c10':'#0b4f9e';c.stroke();c.fillStyle=b.color;c.fill()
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
 }else if(b.kind==='note'){
  c.rotate(b.rot+.18*Math.sin(b.life*.12));word(b.size>.36?'♫':'♪',0,0,b.size*1.5,b.color)
 }else if(b.kind==='ember'){
  // A little flame, licking upward.
  c.globalAlpha=Math.min(1,b.life/b.max*2);const r=b.size*(1-f*.55),lick=Math.sin(b.life*.5)*r*.5
  const flame=(k:number)=>{c.beginPath();c.moveTo(lick*k,-r*2.1*k);c.quadraticCurveTo(r*1.1*k,-r*.3*k,r*.75*k,r*.45*k);c.quadraticCurveTo(0,r*1.3*k,-r*.75*k,r*.45*k);c.quadraticCurveTo(-r*1.1*k,-r*.3*k,lick*k,-r*2.1*k);c.closePath()}
  c.lineJoin='round';flame(1);c.lineWidth=.05;c.strokeStyle=ink;c.stroke();c.fillStyle=b.color;c.fill();flame(.5);c.fillStyle='#fff0a8';c.fill()
 }else if(b.kind==='chip'){
  c.rotate(b.life*.2);c.fillStyle=b.color;c.fillRect(-b.size,-b.size*.6,b.size*2,b.size*1.2);c.lineWidth=.03;c.strokeStyle=b.edge??'#0b3f86';c.strokeRect(-b.size,-b.size*.6,b.size*2,b.size*1.2)
 }else if(b.kind==='cookie')cookie(0,0,b.size,b.rot)
 else if(b.kind==='crumb'||b.kind==='shard'){
  c.globalAlpha=1;c.rotate(b.rot);const r=b.size*Math.min(1,b.life/b.max*3)
  c.beginPath();if(b.kind==='crumb')c.rect(-r,-r*.8,r*2,r*1.6);else{c.moveTo(-r,r*.7);c.quadraticCurveTo(0,-r*1.6,r*1.1,r*.4);c.lineTo(.1*r,r*.9)}c.closePath()
  c.lineJoin='round';c.lineWidth=.07;c.strokeStyle='#421e18';c.stroke();c.fillStyle=b.kind==='shard'?'#ffc766':b.color;c.fill()
 }else if(b.kind==='reach'){
  // size is how far it goes. text is how high, and which way if it only goes one way.
  const [high,way]=b.text!.split(',').map(Number),x0=way>0?-.4:-b.size,x1=way<0?.4:b.size;c.globalAlpha=fade*.2;c.fillStyle=b.color;c.beginPath();c.roundRect(x0,-high,x1-x0,high*2,.5);c.fill()
  c.globalAlpha=fade;c.setLineDash([.4,.28]);c.lineDashOffset=-f*3;c.lineWidth=.17;c.strokeStyle=ink;c.stroke();c.lineWidth=.09;c.strokeStyle=b.color;c.stroke();c.setLineDash([])
 }else if(b.kind==='column'){
  // Water thrown straight up, collapsing from the top.
  const h=b.size*3.2*Math.sin(Math.min(1,f*1.25)*Math.PI)*(1-f*.2),w=b.size*.55*(1-f*.45)
  if(h<=0)return
  c.globalAlpha=.94
  const shape=(k:number)=>{c.beginPath();c.moveTo(-w*1.5*k,0);c.quadraticCurveTo(-w*.6*k,-h*.3,-w*.7*k,-h*.85*k);for(let i=0;i<3;i++){const l=-.7+i*.4667;c.bezierCurveTo((l-.12)*w*k,-h*k*(i===1?1.3:1.1),(l+.6)*w*k,-h*k*(i===1?1.3:1.1),(l+.4667)*w*k,-h*.85*k)};c.quadraticCurveTo(w*.6*k,-h*.3,w*1.5*k,0);c.closePath()}
  c.lineJoin='round';shape(1);c.lineWidth=.1;c.strokeStyle=b.edge?ink:'#0b3f86';c.stroke();c.fillStyle=b.edge??'#22b7f5';c.fill();shape(.66);c.fillStyle=b.edge?b.color:'#c4f6ff';c.fill()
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
// Keyed by character id, like the clips in motion.ts.
const reach=(from:Partial<Record<MoveId,Arc>>,k:number)=>Object.fromEntries(Object.entries(from).map(([id,a])=>[id,{...a,r:a!.r*k}])) as Partial<Record<MoveId,Arc>>
// Straight punches and shoves push a wave ahead of them; tackles skim the ground.
const push=(id:'jab'|'big',y:number,x:number,k=1):Arc=>id==='jab'?{x:x-.75*k,y,r:1.05*k,a:-52,b:52,s:2,e:10,w:.34*k}:{x:x-1*k,y,r:1.6*k,a:-62,b:62,s:13,e:24,w:.8*k}
const skim=(r:number,s:number,e:number,w:number):Arc=>({x:0,y:.95,r,a:-165,b:24,s,e,w,flat:.3})
const arcs:Record<string,Partial<Record<MoveId,Arc>>>={sam:samArcs,ip:ipArcs,
 nathan:{...reach(ipArcs,1.04),jab1:push('jab',1.8,1.5,.8),jab2:push('jab',1.8,1.8)},
 owen:{...reach(ipArcs,1.08),jab1:push('jab',1.7,1.6),jab2:push('jab',1.7,1.8,1.15),jab3:{...push('big',1.65,1.9,.85),s:6,e:16},heavy:push('big',1.65,2.1,1.15)},
 jovin:{...reach(ipArcs,1.02),jab1:push('jab',1.2,1.2,.8),jab2:skim(1.9,2,10,.45),jab3:skim(2.1,4,14,.6),heavy:skim(2.7,11,22,.9)},
 ricky:{...reach(ipArcs,1.04),jab1:push('jab',1.65,1.5,.85),jab2:push('jab',1.65,1.7),heavy:push('big',1.6,1.95,1.05)},
 ethan:{...reach(ipArcs,1.2),jab1:push('jab',1.6,1.8,.85)}}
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
 const col=theme(p)
 if(p.buff)for(let j=0;j<7;j++){
  const a=t*3.4+j*tau/7;if(Math.sin(a)<0)c.globalAlpha=.55;else c.globalAlpha=1
  cookie(Math.cos(a)*1.45,-1.45+.42*Math.sin(a),.13+.03*Math.sin(a),a)
 }
 c.globalAlpha=1
 if(p.chug){
  const f=chugTicks-p.chug,on=ease(0,8,f)*ease(0,5,p.chug),tall=lookOf(p).tall
  c.save();c.translate(.62,-tall*.8);c.scale(on,on);c.rotate(-1.9-.12*Math.sin(f*.62));milk(1.15,1-.85*f/chugTicks);c.restore()
  for(let j=0;j<3;j++){const g=(f*.05+j/3)%1;c.globalAlpha=on*(1-g);blob(.4+.1*j,-tall*.7+g*.8,.05,.09);c.fillStyle='#8a4a26';c.fill()}
  c.globalAlpha=1
 }
 if(p.slow&&p.ground){const k=Math.min(1,p.slow/25);c.globalAlpha=k;for(const [x,h] of [[-.42,.5],[-.12,.32],[.2,.55],[.48,.36]]){c.beginPath();c.moveTo(x-.12,-1.15);c.quadraticCurveTo(x-.1,-1.15+h,x,-1.1+h);c.quadraticCurveTo(x+.1,-1.15+h,x+.12,-1.15);c.closePath();c.lineWidth=.06;c.strokeStyle=ink;c.stroke();c.fillStyle='#8a4a26';c.fill()}c.globalAlpha=1}
 // Topped up: the next hit is a big one.
 if(p.pumped){const k=Math.min(1,p.pumped/40)*(p.pumped<120&&p.pumped%16<8?.4:1);c.save();c.globalAlpha=k;c.translate(-.05,-lookOf(p).tall-.62-.06*Math.sin(t*5));c.rotate(.16*Math.sin(t*5));milk(.62);c.restore();c.globalAlpha=1}
 if(!p.move||p.lift)return
 // The jug, up behind his head until it goes.
 if(p.move==='throw'&&p.id==='owen'&&p.t<13){const wound=p.charge/54;c.save();c.translate(-1.12-.1*wound,-lookOf(p).tall*.86+.03*Math.sin(t*70)*wound);c.rotate(-.5-.25*wound);milk(1.2+.12*wound);c.restore()}
 if(p.move==='up'&&kit(p).geyser){
  if(p.t>2&&p.t<23){const on=ease(2,5,p.t)*(1-ease(18,23,p.t));c.globalAlpha=1;const under=Math.max(ground,...floors.filter(([x,r,y])=>Math.abs(p.x-x)<=r&&p.y>=y-.3).map(f=>f[2]));if(p.y-under>.5)jet(.85,Math.max(.95,Math.min(3.3,p.y-under)),t,on);c.save();c.translate(0,.42);c.rotate(Math.PI+.08*Math.sin(t*30));milk(1.15,1-.6*p.t/20);c.restore()}
  return
 }
 // The bottle he squirts from.
 if(p.move==='throw'&&p.id==='nathan'&&p.t>3&&p.t<27){c.save();c.translate(1.02,-1.72);c.rotate(1.35);c.lineJoin='round';c.beginPath();c.roundRect(-.16,-.1,.32,.56,.08);c.lineWidth=.1;c.strokeStyle=ink;c.stroke();c.fillStyle='#e8281e';c.fill();c.fillStyle='#fff3dc';c.fillRect(-.16,.1,.32,.2);c.beginPath();c.moveTo(-.09,-.12);c.lineTo(.09,-.12);c.lineTo(.03,-.36);c.lineTo(-.03,-.36);c.closePath();c.lineWidth=.08;c.stroke();c.fillStyle='#3fae5a';c.fill();c.restore()}
 const arc=(arcs[p.id]??samArcs)[p.move]
 if(arc){c.save();if(p.buff)c.scale(1.2,1.2);const big=1+p.charge/54*.22;c.scale(big,big);crescent(arc,p.t,col);c.restore()}
 if(p.move==='dash'&&p.t>=6&&p.t<26){
  const on=ease(6,9,p.t)*(1-ease(21,26,p.t))
  if(wet(p))wave(on,t)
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
  const f=(j/7+t*1.7)%1,x=5*(1-f)**1.15,h=.14+x*.27,a=t*15+j*2
  c.globalAlpha=on*Math.min(1,f*3);c.lineCap='round'
  c.beginPath();c.ellipse(x,-x*.03,h*.34,h,0,a,a+5.3);c.lineWidth=.13;c.strokeStyle=ink;c.stroke();c.lineWidth=.075;c.strokeStyle=j%2?'#fff':'#35d0ff';c.stroke()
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
export function cookieFighter(p:Fighter,t:number){
 const look=lookOf(p).cookie,R=.8,left=p.cookie/420,panic=p.cookie<110||p.stun>0,air=!p.ground
 const hop=p.ground&&Math.abs(p.vx)>.6?Math.abs(Math.sin(p.x*2.1))*.13:0,jit=p.cookie<110?.05*Math.sin(t*60):0
 const squash=air?-.05:.03*Math.sin(t*7),roll=p.stun?t*17:Math.sin(p.x*2.1)*.32+jit
 c.save();c.translate(jit,-R-.24-hop);c.scale(1+squash,1-squash);c.lineJoin='round';c.lineCap='round'
 // Little legs, running when he runs.
 const stride=p.ground&&Math.abs(p.vx)>.6?Math.sin(p.x*6):0
 for(const s of [-1,1]){
  const fx=s*.27+s*stride*.2,fy=R+.2+(air?-.02:0)-Math.max(0,s*stride)*.14
  c.beginPath();c.moveTo(s*.25,R*.7);c.lineTo(fx,fy-.06);c.lineWidth=.22;c.strokeStyle=ink;c.stroke();c.lineWidth=.12;c.strokeStyle='#ffc99a';c.stroke()
  c.beginPath();c.ellipse(fx+.08,fy-.02,.22,.12,0,0,tau);c.lineWidth=.08;c.strokeStyle=ink;c.stroke();c.fillStyle=look.shoe;c.fill()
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
 const curls=look.curls
 if(look.bowl){
  // Straight fringe, nothing below it.
  c.beginPath();c.moveTo(-.74,-.4);c.bezierCurveTo(-.78,-1.12,.78,-1.12,.74,-.4);for(let i=1;i<=6;i++)c.lineTo(.74-i*.2467,-.4+(i%2?.05:0));c.closePath()
  c.lineJoin='round';c.lineWidth=.11;c.strokeStyle=ink;c.stroke();c.fillStyle=look.hair;c.fill()
  c.lineWidth=.045;c.strokeStyle=look.shine;for(const x of [-.42,-.14,.16,.44]){c.beginPath();c.moveTo(x*.6,-.84);c.quadraticCurveTo(x*1.1,-.72,x*1.2,-.54);c.stroke()}
 }
 for(const [x,y,r] of curls){blob(x,y,r+.055);c.fillStyle=ink;c.fill()}
 for(const [x,y,r] of curls){blob(x,y,r);c.fillStyle=look.hair;c.fill();blob(x-.05,y-.06,r*.5);c.fillStyle=look.shine;c.fill()}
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
export function speech(s:string,x:number,y:number,pop:number,side=1){
 if(pop<=0)return
 c.save();c.translate(x,y);c.scale(pop,pop);c.font='italic 900 .34px "Arial Black",Arial';c.textAlign='center'
 const w=Math.max(.7,c.measureText(s).width/2+.34)
 c.beginPath();c.ellipse(0,0,w,.46,0,0,tau);c.moveTo(-side*(w*.45),.3);c.lineTo(-side*(w*.45+.24),.88);c.lineTo(-side*(w*.45-.36),.4);c.closePath()
 c.lineWidth=.13;c.lineJoin='round';c.strokeStyle=ink;c.stroke();c.fillStyle='#fff';c.fill();c.fillStyle=ink;c.fillText(s,0,.12);c.restore()
}
const pops=(u:number,from:number,to:number)=>ease(from,from+.035,u)*(1-ease(to-.03,to,u))
const taunts:Record<string,string>={sam:'♪ Can’t hear you ♪',ip:'Nom nom nom',nathan:'Next slide, please.',owen:'LIGHT WEIGHT!',jovin:'You got this, bro!',ethan:'No running!',ricky:'One more rep.'}
// Z's drifting off a sleeper, or stars circling someone who just got slapped.
function dazed(p:Fighter,t:number,nap:number){
 const tall=lookOf(p).tall,top=-tall*(nap<0?1:[1,.72,.5,.82][nap])-.2
 if(nap>=0){
  if(nap===3){word('!',p.dir*.5,top,.6,'#ffeb9e');return}
  for(let j=0;j<4;j++){const f=(t*.55+j/4)%1;c.globalAlpha=Math.sin(f*Math.PI);word('Z',p.dir*(.5+f*.9)+.14*Math.sin(f*9),top-f*1.35,.28+f*.42,j%2?'#d9ccff':'#fff')}
  c.globalAlpha=1;return
 }
 for(let j=0;j<5;j++){const a=t*5+j*tau/5;c.save();c.translate(Math.cos(a)*.75,top-.05+Math.sin(a)*.2);c.rotate(a);star(.2,'#ffd84a',j,5);c.restore()}
}
export function football(b:{x:number,y:number,vx:number,spin:number}){
 c.rotate(-.12*Math.sign(b.vx));const wob=.9+.1*Math.sin(b.spin*3)
 c.globalAlpha=.55;for(const [y,l] of [[-.1,1.5],[.04,2],[.15,1.2]]){c.beginPath();c.moveTo(-Math.sign(b.vx)*.2,y);c.lineTo(-Math.sign(b.vx)*(.2+l),y+.02);c.lineTo(-Math.sign(b.vx)*.2,y+.06);c.fillStyle='#fff';c.fill()}
 c.globalAlpha=1;c.beginPath();c.moveTo(-.4,0);c.quadraticCurveTo(0,-.38*wob,.4,0);c.quadraticCurveTo(0,.38*wob,-.4,0);c.lineJoin='round';c.lineWidth=.11;c.strokeStyle=ink;c.stroke();c.fillStyle='#a4521f';c.fill()
 c.beginPath();c.moveTo(-.3,-.05);c.quadraticCurveTo(0,-.24,.3,-.05);c.lineWidth=.05;c.strokeStyle='#d98a4a';c.stroke()
 const y=.1*Math.sin(b.spin);c.lineWidth=.045;c.strokeStyle='#fff';c.beginPath();c.moveTo(-.14,y);c.lineTo(.14,y);for(let j=-1;j<=1;j++){c.moveTo(j*.09,y-.06);c.lineTo(j*.09,y+.06)}c.stroke()
}
// One of Ricky's, side on. The left one is purple.
export function croc(r:number,left:boolean){
 const [deep,main,light]=left?['#4c2193','#8a4adc','#c39bff']:['#1c1c26','#454758','#8a8ea6']
 c.lineJoin='round';c.beginPath();c.moveTo(-r,r*.42);c.quadraticCurveTo(-r*1.12,-r*.1,-r*.92,-r*.36);c.quadraticCurveTo(-r*.6,-r*.52,-r*.3,-r*.4);c.quadraticCurveTo(r*.1,-r*.72,r*.55,-r*.42);c.quadraticCurveTo(r*1.12,-r*.1,r,r*.42);c.closePath()
 c.lineWidth=r*.24;c.strokeStyle=ink;c.stroke();c.fillStyle=main;c.fill();c.fillStyle=deep;c.fillRect(-r*.98,r*.2,r*1.96,r*.2)
 for(const [x,y] of [[.1,-.36],[.36,-.36],[.6,-.2],[.24,-.12],[.5,-.02]]){blob(x*r,y*r,r*.075);c.fillStyle=ink;c.fill()}
 c.beginPath();c.moveTo(-r*.2,-r*.2);c.quadraticCurveTo(-r*.6,-r*.02,-r*1.02,-r*.06);c.lineCap='round';c.lineWidth=r*.3;c.strokeStyle=ink;c.stroke();c.lineWidth=r*.15;c.strokeStyle=light;c.stroke()
}
// Tank's jug: clear plastic with a handle, so you can see the chocolate milk in it. Drawn about its own middle, about one unit tall.
export function milk(k=1,full=1){
 c.save();c.scale(k,k);c.lineJoin='round';c.lineCap='round'
 const jug=()=>{c.beginPath();c.moveTo(-.33,.44);c.quadraticCurveTo(-.38,.5,-.3,.5);c.lineTo(.3,.5);c.quadraticCurveTo(.38,.5,.36,.42);c.lineTo(.36,-.02);c.quadraticCurveTo(.35,-.28,.13,-.36);c.lineTo(.13,-.44);c.lineTo(-.13,-.44);c.lineTo(-.13,-.36);c.quadraticCurveTo(-.36,-.28,-.36,-.02);c.closePath()}
 jug();c.lineWidth=.14;c.strokeStyle=ink;c.stroke();c.fillStyle='#f3e3d3';c.fill()
 c.save();jug();c.clip();c.fillStyle='#7a4122';c.fillRect(-.5,.5-.78*full,1,.8);c.fillStyle='#5b2d15';c.fillRect(.2,-.4,.2,1);c.fillStyle='#a8683c';c.fillRect(-.5,.5-.78*full,1,.05)
 // The label: cow print and one word.
 c.fillStyle='#fffaf0';c.fillRect(-.5,.03,1,.32);c.fillStyle='#2b1a14';for(const [x,y,a,b] of [[-.3,.07,.1,.05],[.28,.32,.11,.05],[.02,.03,.08,.03],[-.12,.36,.09,.03]])  {c.beginPath();c.ellipse(x,y,a,b,.3,0,tau);c.fill()}
 c.restore()
 c.font='900 .235px "Arial Black",Arial,sans-serif';c.textAlign='center';c.fillStyle='#6a3418';c.fillText('CHOC',0,.275,.62)
 // Handle, cut out of the top corner.
 c.beginPath();c.moveTo(.13,-.2);c.quadraticCurveTo(.27,-.17,.26,-.02);c.lineTo(.13,-.02);c.closePath();c.lineWidth=.085;c.strokeStyle=ink;c.stroke();c.fillStyle='#cfe3f2';c.fill()
 c.globalAlpha*=.75;c.beginPath();c.moveTo(-.26,-.12);c.lineTo(-.27,0);c.lineWidth=.06;c.strokeStyle='#fff';c.stroke();c.globalAlpha/=.75
 c.beginPath();c.roundRect(-.17,-.58,.34,.17,.05);c.lineWidth=.1;c.strokeStyle=ink;c.stroke();c.fillStyle='#ffd23c';c.fill();c.restore()
}
// The stream he rides, from the neck of an upturned jug down to y.
function jet(from:number,to:number,t:number,on:number){
 const n=10,edge=(k:number,side:number,i:number)=>side*(.17+.34*(i/n)**1.5)*k+.05*Math.sin(t*40+i*1.7+side)
 for(const [k,col] of [[1.32,ink],[1,'#7a4122'],[.62,'#a8683c'],[.26,'#e0b48c']] as [number,string][]){c.beginPath();for(let i=0;i<=n;i++)c.lineTo(edge(k*on,-1,i),mix(from,to,i/n));for(let i=n;i>=0;i--)c.lineTo(edge(k*on,1,i),mix(from,to,i/n));c.closePath();c.fillStyle=col;c.fill()}
 for(let j=0;j<7;j++){const f=(j/7+t*3)%1,s=j%2?1:-1;blob(s*(.3+f*.5),to-.1-Math.sin(f*Math.PI)*.45,.1*(1-f*.5));c.fillStyle=ink;c.fill();blob(s*(.3+f*.5),to-.1-Math.sin(f*Math.PI)*.45,.065*(1-f*.5));c.fillStyle='#c98a5c';c.fill()}
}
function lines3(way:number,cols:[string,string]){c.globalAlpha=.55;for(const [y,l] of [[-.16,1],[.02,1.4],[.18,.8]]){c.beginPath();c.moveTo(-way*.3,y);c.lineTo(-way*(.3+l),y+.03);c.lineTo(-way*.3,y+.07);c.fillStyle=y>0?cols[0]:cols[1];c.fill()}c.globalAlpha=1}
// Whatever is in the air. Drawn about its own middle, y down.
function shotArt(b:Ball,t:number){
 const way=Math.sign(b.vx)||1;c.lineJoin='round';c.lineCap='round'
 if(b.kind==='football'){football(b);return}
 if(b.kind==='bass'){
  const f=b.age/12;for(let j=0;j<3;j++){const r=2.5*ease(0,1,f*1.25-j*.13);if(r<=0)continue;blob(0,0,r,r*.86);c.globalAlpha=1-f*.8;c.lineWidth=.3-.06*j;c.strokeStyle=ink;c.stroke();c.lineWidth=.17-.03*j;c.strokeStyle=['#ffc21f','#fff6c4','#ff7a1a'][j];c.stroke()}
  c.globalAlpha=1;for(let j=0;j<8;j++){const a=j*tau/8+.3,r=1.1+f*1.7;c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.86);word(j%2?'♪':'♫',0,.15,.5*(1-f*.4),j%2?'#fff':'#ffd84a');c.restore()}
 }else if(b.kind==='wave'){
  c.scale(way,1);const h=1.1+.08*Math.sin(t*22),end=Math.min(1,b.life/9)*Math.min(1,.5+b.age*.1);c.scale(end,end)
  c.beginPath();c.moveTo(-1.5,.78);c.bezierCurveTo(-.9,.7,-.55,-h*.5,.15,-h);c.bezierCurveTo(.8,-h*1.05,1.02,-.35,.62,-.18);c.bezierCurveTo(.72,-.5,.32,-.62,.2,-.3);c.bezierCurveTo(.1,.1,.5,.7,1,.78);c.closePath()
  c.lineWidth=.15;c.strokeStyle='#0b3f86';c.stroke();c.fillStyle='#19a8f0';c.fill();c.beginPath();c.moveTo(-1,.7);c.bezierCurveTo(-.6,.5,-.3,-h*.4,.15,-h*.78);c.bezierCurveTo(.02,-.2,.1,.4,.45,.7);c.closePath();c.fillStyle='#7fe3ff';c.fill()
  for(let j=0;j<6;j++){const a=t*9+j*1.7;blob(.2+.5*Math.cos(a)*(j%2?1:.6),-h*.82+.24*Math.sin(a),.11+.04*(j%3));c.fillStyle='#fff';c.fill()}
 }else if(b.kind==='sauce'){
  c.rotate(-Math.atan2(b.vy,b.vx));blob(0,0,.34,.17);c.lineWidth=.1;c.strokeStyle=ink;c.stroke();c.fillStyle='#e8281e';c.fill();blob(-.34,.02,.15,.09);c.fillStyle='#ff5a32';c.fill();blob(.08,-.05,.12,.045);c.fillStyle='#ffc0a0';c.fill()
 }else if(b.kind==='milk'){
  lines3(way,['#c98d5a','#fff']);c.rotate(b.spin*.3*way);milk(1.3+.3*((b.power??1)-1))
  c.beginPath();c.moveTo(-.14,-.74);c.quadraticCurveTo(-.5,-1.12,-.78,-.86);c.quadraticCurveTo(-.45,-.86,.02,-.7);c.closePath();c.lineWidth=.08;c.strokeStyle=ink;c.stroke();c.fillStyle='#9a5a34';c.fill()
 }else if(b.kind==='ring'){
  lines3(way,['#ffd9c2','#fff']);const w=.62,h=.3+.07*Math.sin(b.spin)
  blob(0,0,w,h);c.lineWidth=.4;c.strokeStyle=ink;c.stroke();c.lineWidth=.25;c.strokeStyle='#ff5a3c';c.stroke();for(let j=0;j<4;j++){c.beginPath();c.ellipse(0,0,w,h,0,b.spin+j*tau/4,b.spin+j*tau/4+.55);c.lineCap='butt';c.lineWidth=.25;c.strokeStyle='#fff';c.stroke()}
 }else if(b.kind==='dumbbell'){
  lines3(way,['#c9ccd8','#fff']);c.rotate(b.spin*.34*way);c.lineWidth=.24;c.strokeStyle=ink;c.beginPath();c.moveTo(-.3,0);c.lineTo(.3,0);c.stroke();c.lineWidth=.12;c.strokeStyle='#d5dae6';c.stroke()
  for(const s of [-1,1])for(const [x,h] of [[.34,.36],[.54,.27]]){c.beginPath();c.roundRect(s*x-.1,-h,.2,h*2,.05);c.lineWidth=.1;c.strokeStyle=ink;c.stroke();c.fillStyle=x<.4?'#4a4d60':'#6f7388';c.fill();c.fillStyle='#ffffff55';c.fillRect(s*x-.06,-h+.05,.05,h*1.2)}
 }else if(b.kind==='puddle'){
  c.globalAlpha=Math.min(1,b.life/30);const k=Math.min(1,.35+b.age*0+(210-b.life)*.09);c.scale(k,1);c.beginPath();c.moveTo(-1.25,.02);c.bezierCurveTo(-1.1,-.2,-.6,-.1,-.4,-.17);c.bezierCurveTo(0,-.27,.4,-.1,.7,-.16);c.bezierCurveTo(1.1,-.22,1.3,-.02,1.2,.04);c.bezierCurveTo(.8,.16,-.9,.16,-1.25,.02);c.closePath()
  c.lineWidth=.1;c.strokeStyle=ink;c.stroke();c.fillStyle='#8a4a26';c.fill();blob(-.35,-.05,.36,.045);c.fillStyle='#c98a5c';c.fill();blob(.5,-.04,.2,.03);c.fill()
 }
}
// One shot on its own, for the move list.
export function preview(on:CanvasRenderingContext2D,kind:Ball['kind']){onto(on,()=>shotArt({owner:0,kind,x:0,y:0,vx:kind==='bass'?0:10,vy:kind==='sauce'?1:0,life:40,age:kind==='bass'?7:12,spin:kind==='milk'?.5:kind==='dumbbell'?1:.4,hit:0,bounced:false},.3))}
function firewall(p:Fighter,t:number){
 const on=ease(48,42,p.defense)*ease(0,6,p.defense),pulse=1+.03*Math.sin(t*22);c.save();c.translate(0,-1.25);c.scale(1.35*on*pulse,1.7*on*pulse)
 const hex=()=>{c.beginPath();for(let i=0;i<6;i++)c.lineTo(Math.cos(i*tau/6+tau/12),Math.sin(i*tau/6+tau/12));c.closePath()}
 hex();c.fillStyle='#19b8ff3d';c.fill();c.save();c.clip();c.lineWidth=.022;c.strokeStyle='#8df0ffb0'
 // Code rains down the inside of the shield.
 for(let i=0;i<11;i++)for(let j=0;j<7;j++){const y=((j/7+t*(.5+i%3*.25)+i*.37)%1)*2.2-1.1;c.fillStyle=(i+j)%3?'#8df0ffa0':'#ffffffd0';c.fillRect(-.95+i*.19,y,.07+.05*((i*j)%3),.05)}
 c.restore();hex();c.lineWidth=.13;c.strokeStyle=ink;c.stroke();c.lineWidth=.075;c.strokeStyle='#48e6ff';c.stroke();c.restore()
}
// Jokes and props drawn over the scene ultimates. u runs 0 to 1 after the cut-in.
function banter(m:Match,u:number,at:(x:number,y:number,dir?:number)=>void){
 const a=m.players[m.actor],q=m.players[m.target],ult=kit(a).ult,tall=lookOf(a).tall
 at(a.x,a.y)
 if(ult==='speech'){
  // Sound waves of pure boredom roll across the log.
  at(a.x,a.y,a.dir);for(let j=0;j<6;j++){const f=(u*3.2+j/6)%1;c.globalAlpha=(1-f)*.7*ease(.1,.2,u);c.beginPath();c.arc(.9,-2,.5+f*7,-.42,.42);c.lineWidth=.16*(1-f)+.03;c.strokeStyle=j%2?'#fff':'#ffd98a';c.stroke()}
  if(u>.8)for(let j=0;j<9;j++){const f=(u-.8)/.2,x=Math.sin(j*2.7)*(1+f*2.4);c.save();c.globalAlpha=1;c.translate(x,-3.2-Math.sin(f*Math.PI)*(1+j%3*.5)+f*f*2);c.rotate(j+f*5);c.fillStyle='#fff';c.fillRect(-.2,-.26,.4,.52);c.lineWidth=.04;c.strokeStyle=ink;c.strokeRect(-.2,-.26,.4,.52);c.restore()}
  c.globalAlpha=1;at(a.x,a.y)
  const lines=['Dear fellow graduates…','I have 47 more slides.','In conclusion… part one.'],n=u<.34?0:u<.68?1:2,from=[.03,.34,.68][n]
  speech(lines[n],a.dir*1.5,-tall-1.35,pops(u,from,[.34,.68,.98][n]),a.dir)
  for(const n of m.targets){const o=m.players[n],nap=sleepStage(o,u);at(o.x,o.y);if(nap>=0)dazed(o,u*7,nap)}
 }
 if(ult==='bounce'&&u<.76){
  const reps=u/.76*4,n=Math.floor(reps),hit=1+.35*(1-ease(0,.35,reps%1))
  word('REP '+(n+1),0,-4.1,.72*hit,['#fff','#fff3a0','#ffd23c','#ff8a3c'][Math.min(3,n)])
  if(n>1)for(const s of [-1,1])for(let j=0;j<3;j++){const f=(u*9+j/3)%1;c.globalAlpha=1-f;c.beginPath();c.ellipse(s*(1.3+f*.7),-1.1-f*.9,.1,.17,s*.5,0,tau);c.fillStyle='#9fe8ff';c.fill();c.lineWidth=.04;c.strokeStyle=ink;c.stroke()}
  c.globalAlpha=1
 }
 if(ult==='friend'){
  speech('You’re such a good friend!',a.dir*1.7,-tall-1.3,pops(u,.13,.42),-a.dir)
  if(u>.5)word('. . .',0,-tall-.35,.55*pops(u,.5,.8),'#fff')
  if(u>.48){for(let j=0;j<16;j++){const f=(j*.37+u*7)%1;c.globalAlpha=.75;c.fillStyle='#8fd0ff';c.fillRect(-1.2+(j*.618%1)*2.4,-4.2+f*4.1,.035,.24)}
   c.globalAlpha=1;for(const [x,y,r] of [[-.75,-4.5,.42],[-.2,-4.75,.55],[.45,-4.6,.5],[.95,-4.42,.36]]){blob(x,y,r+.07);c.fillStyle=ink;c.fill()}for(const [x,y,r] of [[-.75,-4.5,.42],[-.2,-4.75,.55],[.45,-4.6,.5],[.95,-4.42,.36]]){blob(x,y,r);c.fillStyle='#75809e';c.fill()}}
  at(q.x,q.y);if(u>.6&&u<.92)for(let j=0;j<4;j++){const f=(u*6+j/4)%1;c.save();c.translate(Math.sin(j*3)*.6,-2.8-f*1.1);c.globalAlpha=1-f;heart(.17);c.lineWidth=.05;c.strokeStyle=ink;c.stroke();c.fillStyle='#ff5c9e';c.fill();c.restore()}
 }
 if(ult==='rage'){
  const e=cutIn+u*(m.ultLength-cutIn),k=ease(cutIn,snapAt,e)
  if(e<snapAt){
   speech('Say that again.',a.dir*1.6,-tall-.9,pops(u,.02,.2),a.dir)
   // Steam out of both ears, and a vein that has had enough.
   for(const s of [-1,1])for(let j=0;j<4;j++){const f=(u*11+j/4)%1;c.globalAlpha=(1-f)*k;blob(s*(.55+f*1.1),-tall*.78-f*.55,.12+f*.26);c.fillStyle='#fff';c.fill();c.lineWidth=.05;c.strokeStyle='#5b4a58';c.stroke()}
   c.globalAlpha=k;c.save();c.translate(a.dir*.55,-tall*.98);const q=.85+.25*Math.abs(Math.sin(e*.9));c.scale(q,q);c.lineCap='round';for(const [w,col] of [[.17,ink],[.09,'#ff2a1a']] as [number,string][]){c.lineWidth=w;c.strokeStyle=col;for(let j=0;j<4;j++){c.save();c.rotate(j*tau/4);c.beginPath();c.moveTo(.08,-.3);c.quadraticCurveTo(.1,-.1,.3,-.08);c.stroke();c.restore()}}c.restore()
  }
  c.globalAlpha=1
 }
 if(ult==='bed'){
  if(u<.26){const f=ease(0,.24,u);c.save();c.translate(0,-3.95);c.fillStyle=ink;c.fillRect(-1.15,-.5,2.3,.86);c.fillStyle='#2a1140';c.fillRect(-1.05,-.4,2.1,.66);word('0'+Math.floor(f*7)+':'+String(Math.floor(f*420)%60).padStart(2,'0'),0,.2,.62,'#ff6bd0');c.restore()}
  speech('So… what’s your body count?',.75,-4,pops(u,.27,.42),-1)
 }
 c.globalAlpha=1
}
function banner(p:Fighter,e:number,t:number){
 const look=lookOf(p),way=look.introFlip,tone=eats(p)?'#29daff':kit(p).ult==='crowd'?'#ff4f8b':look.theme.main
 // Comic panel slices across the screen, holds a beat, then wipes away.
 const enter=1-(1-ease(0,9,e))**2,leave=ease(cutIn-9,cutIn,e),im=look.intro?picture(look.intro):null
 if(leave>=1)return
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=.55*enter*(1-leave);c.fillStyle='#0a0618';c.fillRect(0,0,1600,900);c.globalAlpha=1
 const shift=way*(1-enter)*1800-way*leave*1900,top=205,h=470,k=70
 c.save();c.translate(shift,0);c.beginPath();c.moveTo(-60,top+k);c.lineTo(1660,top-k);c.lineTo(1660,top+h-k);c.lineTo(-60,top+h+k);c.closePath()
 c.lineWidth=34;c.strokeStyle=ink;c.stroke();c.lineWidth=18;c.strokeStyle=tone;c.stroke()
 c.save();c.clip()
 const zoom=1.04+e*.0022,w=1700*zoom,ih=w*941/1672,focus=look.introY
 if(im){if(im.complete&&im.naturalWidth)c.drawImage(im,(1600-w)/2+-way*e*.9,top+h/2-ih*focus,w,ih)}
 else{
  // No painted panel for this one, so build it: his colours, a halftone fade and a huge close-up.
  const g=c.createLinearGradient(0,top,1600,top+h);g.addColorStop(0,look.theme.deep);g.addColorStop(.55,look.theme.main);g.addColorStop(1,look.theme.light);c.fillStyle=g;c.fillRect(-80,top-80,1760,h+160)
  c.fillStyle='#ffffff40';for(let i=0;i<26;i++){const a=i*tau/26+t*.12;c.beginPath();c.moveTo(620,top+h*.55);c.lineTo(620+Math.cos(a)*1900,top+h*.55+Math.sin(a)*1900);c.lineTo(620+Math.cos(a+.11)*1900,top+h*.55+Math.sin(a+.11)*1900);c.fill()}
  c.fillStyle=look.theme.deep+'66';for(let y=0;y<9;y++)for(let x=0;x<34;x++){const r=17*(1-x/34);c.beginPath();c.arc(1640-x*30+(y%2)*15,top-10+y*62,r*.8*(1-x/34),0,tau);c.fill()}
  const {sheet,f}=look.cutin,k=fit(sheet,f,1020+e*2.2)
  c.save();c.translate(560-way*e*1.6,top+1000+e*1.4);
  c.shadowColor='#1b1024';c.shadowOffsetX=-16;c.shadowOffsetY=12;stamp(c,sheet,f,0,0,k);c.restore()
 }
 c.globalAlpha=.55;c.fillStyle='#fff'
 for(let i=0;i<13;i++){const y=top-60+((i*83)%(h+120)),x=((i*397+t*4200*-way)%2200+2200)%2200-300;c.beginPath();c.moveTo(x,y);c.lineTo(x+280,y-22);c.lineTo(x+280,y-15);c.closePath();c.fill()}
 c.restore()
 c.globalAlpha=1;c.translate(1110,top+h+26);c.rotate(-.08);const slam=1+.9*(1-ease(7,13,e));c.scale(slam,slam);c.globalAlpha=ease(6,10,e)
 const title=kit(p).ultName.toUpperCase()
 c.font='italic 900 100px "Arial Black",Arial,sans-serif';word(title,0,0,Math.min(100,100*880/c.measureText(title).width),'#fff6e4')
 c.restore()
}
function crosshair(color:string,t:number){
 const r=.92+.07*Math.sin(t*9);c.rotate(t*1.3);c.globalAlpha=.95
 for(const [w,col] of [[.2,ink],[.1,color]] as [number,string][]){c.lineWidth=w;c.strokeStyle=col;c.lineCap='round'
  for(let j=0;j<4;j++){c.beginPath();c.arc(0,0,r,j*tau/4+.3,j*tau/4+1.27);c.stroke();c.beginPath();c.moveTo(Math.cos(j*tau/4)*r*.78,Math.sin(j*tau/4)*r*.78);c.lineTo(Math.cos(j*tau/4)*r*1.2,Math.sin(j*tau/4)*r*1.2);c.stroke()}}
}
export function drawEffects(m:Match,t:number,project:(x:number,y:number)=>number[],zoom:number,e:number){
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,1600,900)
 const at=(x:number,y:number,dir=1)=>{const [l,k]=project(x,y);c.setTransform(80*zoom*dir,0,0,80*zoom,l*16,k*9);c.globalAlpha=1}
 for(const b of bits)if(b.kind==='leaf'){at(b.x,b.y);paint(b)}
 for(const [grow,dx,dy,k,color] of [[.05,0,0,1,'#6b5866'],[0,0,0,1,'#e4d5cd'],[0,-.1,-.13,.82,'#fffaf0']] as [number,number,number,number,string][])
  for(const b of bits)if(b.kind==='puff'){const r=cloud(b);at(b.x,b.y);blob(dx*r,dy*r,r*k+grow);c.fillStyle=color;c.fill()}
 for(const p of m.players){
  if(p.inhale){at(p.x,p.y,p.dir);vortex(p,t)}
  if(p.defense){at(p.x,p.y);firewall(p,t)}
  if(p.locked&&p.stocks){at(p.x,p.y);dazed(p,t,sleepStage(p))}
  if(p.taunt&&!m.ultimate){at(p.x,p.y);speech(taunts[p.id]??'!',p.dir*.9,-lookOf(p).tall-.95,ease(58,52,p.taunt)*ease(0,6,p.taunt),p.dir)}
  if(p.cookie&&!p.eaten&&p.stocks){at(p.x+(m.freeze&&p.stun?(m.freeze&2?.07:-.07):0),p.y,p.dir);if(p.guard)c.globalAlpha=.8;cookieFighter(p,t)}
 }
 for(const p of m.players)if(p.stocks&&!p.eaten&&!p.belly&&!(m.ultimate&&p===m.players[m.actor])){at(p.x,p.y,p.dir);attached(p,t)}
 for(const b of m.balls){at(b.x,b.y);shotArt(b,t)}
 if(!m.ultimate&&!m.critical&&m.winner<0)for(const p of m.alive)if(p.meter>=100&&ultReach[kit(p).ult]){
  // A full meter puts a target over everyone it would catch right now.
  for(const q of m.inReach(p)[1]){at(q.x+(p.n-1.5)*.16,q.y+1.35);crosshair(seats[p.slot].main,t)}
 }
 for(const b of bits)if(b.kind!=='puff'&&b.kind!=='leaf'){at(b.x,b.y);paint(b)}
 if(m.ultimate){
  const a=m.players[m.actor]
  if(eats(a)&&e>=cutIn-6&&e<98){
   // Every cookie in Burlington spirals into him, faster and faster.
   at(a.x,a.y,a.dir)
   for(let j=0;j<30;j++){
    const f=((e-cutIn+6)/52*(1.2+j%3*.4)+j/30)%1,ang=j*2.4+f*5.2,r=5.6*(1-f)**1.25
    c.globalAlpha=Math.min(1,f*5);cookie(.2+Math.cos(ang)*r,-1.72+Math.sin(ang)*r*.8,.34*(1-f*.62),ang*2)
   }
   c.globalAlpha=1
  }
  if(kit(a).ult==='crowd'&&e>=cutIn+12&&e<102){
   at(a.x,a.y)
   for(let j=0;j<11;j++){const f=(j*.39+e*.013)%1;c.save();c.translate(Math.sin(j*2.42)*2.3,-1.4-f*2.6);c.globalAlpha=1-f;heart(.2+.07*(j%3));c.lineWidth=.06;c.strokeStyle=ink;c.stroke();c.fillStyle='#ff4783';c.fill();c.restore()}
   c.globalAlpha=1
   if(e>68)speech('Nah, I’m good.',.95,-3.75,ease(68,74,e)*(1-ease(97,102,e)))
  }
  if(kit(a).ult==='crowd'&&e>104&&e<142){
   for(const n of m.targets){at(m.players[n].x,m.players[n].y)
   for(let j=0;j<5;j++){const f=((e+j*3.1)%11)/11;c.save();c.translate(Math.sin(j*9+e)*1.1,-1.1+Math.cos(j*5+e)*.8);c.globalAlpha=1-f;blob(0,0,.35+f*.5);c.fillStyle='#fffaf0';c.fill();c.lineWidth=.06;c.strokeStyle='#5b4a58';c.stroke();c.restore()}}
  }
  if(e>=cutIn)banter(m,(e-cutIn)/(m.ultLength-cutIn),at)
  banner(a,e,t)
  if(eats(a)&&e>=96&&e<104){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1-(e-96)/8;c.fillStyle='#fff';c.fillRect(0,0,1600,900)}
 }
 // A white pop on the frame a match-point hit lands.
 if(m.critical&&m.freeze>34){c.setTransform(1,0,0,1,0,0);c.globalAlpha=(m.freeze-34)/5;c.fillStyle='#fff';c.fillRect(0,0,1600,900)}
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1
}
