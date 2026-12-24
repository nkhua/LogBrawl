import {fighter,type Match,type Fighter} from './game'
import {kit} from './characters'
import {fit,lookOf,picture,seats,stamp} from './looks'
import {blob,cookie,cookieFighter,croc,football,heart,onto,speech,star,word} from './effects'

// The results screen: a scene staged by whoever won, starring the people they actually beat, on the map they beat them on.
// Drawn at 1600 x 900. The score card covers the right-hand third.
const tau=2*Math.PI,ink='#1b1024',floor=842
// What the winner says to the runner-up.
const lines:Record<string,Record<string,string>>={
 sam:{sam:'Only room for one of us.',ip:'Swim away, man.',nathan:'Didn’t hear a word of that speech.',owen:'Nice squat. Stay down there.',jovin:'Good catch. Of my shoe.',ethan:'No running? I walked.',ricky:'Heavy bag? I barely noticed.'},
 ip:{sam:'Crunchy outside, soft inside.',ip:'I always wanted seconds.',nathan:'What a smart cookie.',owen:'So much protein.',jovin:'Ate the football too.',ethan:'Lifeguard’s off duty.',ricky:'Finally, a cheat meal.'},
 nathan:{sam:'AirPods out. This is on the exam.',ip:'Please swim to slide 48.',nathan:'I peer reviewed myself.',owen:'Brains over glutes. See figure 3.',jovin:'I had that throw modelled.',ethan:'Seven hours in bed, still tired?',ricky:'Correlation: gym time, floor time.'},
 owen:{sam:'Hands out of your pockets. Arm day.',ip:'Swimming’s cardio. This is leg day.',nathan:'Do you even lift that laptop?',owen:'New personal best: me.',jovin:'Light weight, baby!',ethan:'You need a spotter, not a whistle.',ricky:'You skipped legs. It showed.'},
 jovin:{sam:'We can still be friends, right?',ip:'Save me a cookie?',nathan:'Great speech! What was it about?',owen:'Thanks for the spot, big guy!',jovin:'We’d be such good friends.',ethan:'We should hang out more!',ricky:'Spot me next time, best friend?'},
 ethan:{sam:'Walk, don’t brawl.',ip:'Pool’s closed.',nathan:'No laptops in the deep end.',owen:'No cannonballs. Read the sign.',jovin:'No diving for the ball.',ethan:'Who hired the other guy?',ricky:'No crocs on the pool deck.'},
 ricky:{sam:'Hands out of the pockets. We’re lifting.',ip:'Swim to the sauna, big man.',nathan:'Put that in your slides.',owen:'Same milk, better form.',jovin:'Friends don’t let friends skip push day.',ethan:'Yes, I run in Crocs.',ricky:'I only compete with myself.'},
}
export const quote=(winner:string,loser:string)=>lines[winner]?.[loser]??'Good game!'
export const standing=(m:Match)=>[...m.players].sort((a,b)=>a.place-b.place)

type C=CanvasRenderingContext2D
type Scene={c:C,t:number,w:Fighter,rest:Fighter[],m:Match}
const at=(c:C,x:number,y:number,k=1,ky=k)=>{c.setTransform(k,0,0,ky,x,y);c.globalAlpha=1}
// Where the beaten stand: one on the right, then further out, then behind the winner on the left.
const places=[[[870,1.08]],[[755,1],[962,.9]],[[755,1],[962,.9],[92,.9]]]
const spot=(s:Scene,i:number)=>places[s.rest.length-1]?.[i]??[900,1]
function shade(c:C,x:number,w:number){at(c,x,floor+4);c.globalAlpha=.32;blob(0,0,w,w*.13);c.fillStyle=ink;c.fill();c.globalAlpha=1}
// Drowsy, slumped, flat out or rubbing their eyes: the four cels everyone has.
function beaten(s:Scene,p:Fighter,pose:number,x:number,y:number,k:number,dir=-1){
 const [sheet,first]=lookOf(p).sleep,u=fit(sheet,first,300*k*lookOf(p).tall/2.85)
 at(s.c,x,y,dir,1+.018*Math.sin(s.t*2.6+x));stamp(s.c,sheet,first+pose,0,0,u)
}
function label(s:Scene,p:Fighter,x:number,y:number){
 const c=s.c,n=['','1st','2nd','3rd','4th'][p.place]??'';at(c,x,y)
 c.font='italic 900 34px "Arial Black",Arial,sans-serif';const w=c.measureText(n).width/2+16
 c.beginPath();c.roundRect(-w,-26,w*2,42,9);c.lineWidth=7;c.strokeStyle=ink;c.stroke();c.fillStyle=seats[p.slot].main;c.fill();word(n,0,8,30,'#fff')
}
function hero(s:Scene,sheet:string,f:number,x:number,h:number,bounce=0,frame=f){
 const {c,t,w}=s,beat=Math.abs(Math.sin(t*4.4)),big=h*lookOf(w).tall/2.85
 shade(c,x,190-40*bounce*beat);at(c,x,floor-bounce*60*beat,1.02-.03*beat,.98+.03*beat)
 c.shadowColor='#1b102488';c.shadowOffsetX=14;c.shadowOffsetY=12;stamp(c,sheet,f,0,0,fit(sheet,frame,big));c.shadowColor='transparent'
}
function falling(s:Scene,n:number,speed:number,paint:(j:number)=>void){
 for(let j=0;j<n;j++){const f=(j*.618+s.t*speed*(.7+j%5*.12))%1;at(s.c,(j*263+90*Math.sin(s.t*.9+j))%1180,-40+f*980);s.c.rotate(s.t*(j%2?1:-1)+j);paint(j)}
}
function box(c:C,x:number,y:number,w:number,h:number,r:number,fill:string,line=8){c.beginPath();c.roundRect(x,y,w,h,r);c.lineWidth=line*2;c.lineJoin='round';c.strokeStyle=ink;c.stroke();c.fillStyle=fill;c.fill()}

const scenes:Record<string,{back(s:Scene):void,front(s:Scene):void}>={
 // Admirers queue up for Sam. Everyone he beat gets a broken heart.
 sam:{
  back(s){
   const {c,t}=s;falling(s,34,.09,j=>{if(j%3){c.scale(26+j%4*7,26+j%4*7);heart(.5);c.fillStyle=j%2?'#ff4f8b':'#ff9cc4';c.fill();c.lineWidth=.07;c.strokeStyle=ink;c.stroke()}else{blob(0,0,17,8);c.fillStyle='#e32345';c.fill()}})
   ;[[95,3,.94],[250,5,1],[600,4,1]].forEach(([x,f,k],i)=>{if(s.rest.length>2&&!i)return;const hop=12*Math.abs(Math.sin(t*7+i*2));shade(c,x,80);at(c,x,floor-6-hop,x>430?-1:1,1);stamp(c,'crowd',f,0,0,fit('crowd',f,330*k))})
  },
  front(s){
   hero(s,'crowd',6,430,640)
   s.rest.forEach((p,i)=>{const [x,k]=spot(s,i);shade(s.c,x,100*k);beaten(s,p,i?1:3,x,floor,k)
    const crack=6+4*Math.sin(s.t*5+i);for(const side of [-1,1]){at(s.c,x+side*crack,floor-355*k,1);s.c.rotate(side*.14);s.c.beginPath();s.c.rect(side<0?-60:0,-60,60,120);s.c.save();s.c.clip();s.c.scale(46,46);heart(1);s.c.fillStyle='#ff4783';s.c.fill();s.c.lineWidth=.2;s.c.strokeStyle=ink;s.c.stroke();s.c.restore()}
   })
  }},
 // IP keeps his rivals as snacks, each with their own hair and at least one bite missing.
 ip:{
  back(s){
   const {c,t}=s;c.lineCap='round'
   for(let j=0;j<9;j++){at(c,430,470);c.rotate(t*(.5+j*.07)+j);c.beginPath();c.ellipse(0,0,250+j*62,190+j*46,0,0,2.2+j%3*.5);c.lineWidth=26-j*1.6;c.strokeStyle=j%2?'#c9f7ff66':'#19c3ff77';c.stroke()}
   for(let j=0;j<13;j++){const a=t*.5+j*tau/13,r=410+60*Math.sin(j*2.3);at(c,430+Math.cos(a)*r,440+Math.sin(a)*r*.72);cookie(0,0,26+j%4*11,a*3)}
  },
  front(s){
   hero(s,'crowd',Math.floor(s.t/3.2)%2?7:8,430,640,.5,8)
   s.rest.forEach((p,i)=>{const [x,k]=spot(s,i),snack=Object.assign(fighter(p.id,1,p.n),{cookie:p.place===s.rest.length+1?100:380,bites:Math.min(5,1+i+p.falls%2),x:0,y:0})
    shade(s.c,x,95*k);at(s.c,x,floor-10*Math.abs(Math.sin(s.t*6+i)),-128*k,128*k);cookieFighter(snack,s.t)})
   for(let j=0;j<16;j++){at(s.c,250+j*53%860,floor+14+j%4*9);cookie(0,0,5+j%3*2,j)}
  }},
 // Nathan presents the results. His audience did not make it to the end.
 nathan:{
  back(s){
   const {c,t}=s,all=[s.w,...s.rest],top=Math.max(1,...all.map(p=>p.dealt))
   at(c,0,0);box(c,330,205,670,375,14,'#f7f9ff',9);c.fillStyle='#24357a';c.fillRect(330,205,670,66);word('FIG. 1: WHO GOT COOKED',680,251,34,'#fff')
   all.forEach((p,i)=>{
    // Bars climb to the damage everyone really dealt.
    const x=520+470*(i+.5)/all.length,h=(26+170*p.dealt/top)*Math.min(1,t*.9);at(c,0,0);box(c,x-36,560-h,72,h,6,seats[p.slot].main,5);c.font='900 27px Arial';c.textAlign='center';c.fillStyle='#24357a';c.fillText(p.dealt+'%',x,548-h)
   })
   const y=250+18*Math.sin(t*2.2);at(c,150,y,1);stamp(c,'props',3,0,0,fit('props',3,130));at(c,0,0);c.globalAlpha=.16+.04*Math.sin(t*30);c.beginPath();c.moveTo(160,y-30);c.lineTo(330,210);c.lineTo(330,575);c.closePath();c.fillStyle='#cfe0ff';c.fill()
  },
  front(s){
   const {c,t}=s;hero(s,'speech',3,330,590)
   for(let j=0;j<9;j++){const f=(t*.16+j/9)%1;at(c,120+j*83,860-900*Math.sin(f*Math.PI)*.75);c.globalAlpha=Math.min(1,f*6,(1-f)*6);c.rotate(j+t*1.6);c.fillStyle='#fff';c.fillRect(-19,-25,38,50);c.lineWidth=5;c.strokeStyle=ink;c.strokeRect(-19,-25,38,50);c.fillStyle='#9fb2ef';for(let l=0;l<3;l++)c.fillRect(-11,-14+l*11,22,4)}
   s.rest.forEach((p,i)=>{const [x,k]=spot(s,i);shade(c,x,115*k);beaten(s,p,i?1:2,x,floor,k)
    for(let j=0;j<3;j++){const f=(t*.45+j/3+i*.2)%1;at(c,x+30+f*60,floor-(i?250:150)*k-f*130);c.globalAlpha=Math.sin(f*Math.PI);word('Z',0,0,26+f*34,'#fff')}})
  }},
 // Owen is on his next set. The people he beat are the floor.
 owen:{
  back(s){
   const {c,t}=s,down=Math.max(0,Math.sin(t*2.4))
   at(c,0,0);c.globalAlpha=.9;box(c,-20,floor-6,1660,90,0,'#2b3342',6);for(let j=0;j<21;j++){c.fillStyle='#ffffff14';c.fillRect(j*80,floor,40,80)}
   at(c,430,floor);stamp(c,'tech',7,0,0,fit('tech',7,700))
   for(const x of [80,760])for(let j=0;j<3;j++){at(c,x,floor-34-j*56);blob(0,0,74-j*13,28);c.fillStyle='#4a5468';c.fill();c.lineWidth=9;c.strokeStyle=ink;c.stroke();blob(0,-6,22,8);c.fillStyle='#8d9ab3';c.fill()}
   at(c,840,235,1+.12*(1-down));c.rotate(-.08);word('REP '+(1+Math.floor(t*2.4/tau)+[...s.rest].reduce((n,p)=>n+p.falls,0)),0,0,92,'#ffe16a')
  },
  front(s){
   const {c,t}=s,down=Math.sin(t*2.4)>.35;shade(c,430,230);at(c,430,floor,1,1-.02*Math.sin(t*2.4));stamp(c,'tech',down?4:3,0,0,fit('tech',3,590))
   for(let j=0;j<6;j++){const f=(t*.9+j/6)%1;at(c,430+(j%2?1:-1)*(110+f*90),floor-470-f*70);c.globalAlpha=1-f;blob(0,0,8,13);c.fillStyle='#9fe8ff';c.fill();c.lineWidth=4;c.strokeStyle=ink;c.stroke()}
   s.rest.forEach((p,i)=>{
    // Pressed flat, wobbling a little with every rep.
    const [x,k]=spot(s,i),w=.05*Math.sin(t*9)*Number(down);shade(c,x,120*k);at(c,x,floor+6,-1.02*k,(.44+w)*k);stamp(c,p.id,14,0,0,fit(p.id,0,330*lookOf(p).tall/2.85))
    for(let j=0;j<4;j++){const a=t*4+j*tau/4;at(c,x+Math.cos(a)*85,floor-165*k+Math.sin(a)*18,60);star(.3,'#ffd84a',j,5)}})
  }},
 // Touchdown. And still, somehow, a really good friend.
 jovin:{
  back(s){
   const {c,t}=s;at(c,0,0);c.fillStyle='#3f9a45';c.fillRect(0,floor-70,1600,140);for(let j=0;j<10;j++){c.fillStyle=j%2?'#4fb055':'#3f9a45';c.fillRect(j*160,floor-70,160,140);c.fillStyle='#ffffffcc';c.fillRect(j*160-4,floor-70,8,140)}
   c.lineCap='round';for(const [w,col] of [[40,ink],[24,'#ffce2e']] as [number,string][]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(430,floor-60);c.lineTo(430,440);c.moveTo(140,440);c.lineTo(720,440);c.moveTo(140,440);c.lineTo(140,60);c.moveTo(720,440);c.lineTo(720,60);c.stroke()}
   falling(s,46,.13,j=>{c.fillStyle=['#ffd93b','#2f8f3c','#fff','#ff5c9e'][j%4];c.fillRect(-9,-5,18,10)})
   const f=t*.42%1;at(c,60+f*820,560-Math.sin(f*Math.PI)*430,72);football({x:0,y:0,vx:1,spin:t*22})
  },
  front(s){
   const {c,t}=s;hero(s,'friends',0,400,610,.35)
   const x=s.rest.length>1?620:650;shade(c,x,85);at(c,x,floor,-1,1);stamp(c,'friends',2,0,0,fit('friends',2,420))
   at(c,x+12,floor-478,62);speech('Aww, good job buddy!',0,0,1,1)
   s.rest.forEach((p,i)=>{const [px,k]=spot(s,i);shade(c,px,100*k);beaten(s,p,[0,1,3][i]??0,px,floor,k)
    for(let j=0;j<2;j++){const g=(t*.8+j/2+i*.3)%1;at(c,px-34*k+j*68*k,floor-(i===1?205:265)*k+g*70);c.globalAlpha=1-g;blob(0,0,7,11);c.fillStyle='#8fd0ff';c.fill();c.lineWidth=4;c.strokeStyle=ink;c.stroke()}})
  }},
 // Ethan fished everyone out. They are staying in the shallow end.
 ethan:{
  back(s){
   const {c,t}=s;at(c,0,0);c.lineJoin='round'
   for(const [w,col] of [[34,ink],[18,'#f6f1fb']] as [number,string][]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(130,floor);c.lineTo(205,330);c.moveTo(395,floor);c.lineTo(320,330);for(const y of [470,590,710]){const d=(y-330)*.146;c.moveTo(205-d,y);c.lineTo(320+d,y)}c.stroke()}
   box(c,165,250,195,120,12,'#e8323a',8);word('LIFEGUARD',262,322,28,'#fff')
   for(let j=0;j<5;j++){at(c,0,0);c.beginPath();c.moveTo(0,900);for(let x=0;x<=1600;x+=40)c.lineTo(x,700+j*42+13*Math.sin(x*.012+t*(1.4+j*.2)+j*2));c.lineTo(1600,900);c.closePath();c.fillStyle=['#8fe3ff55','#5fcdf5aa','#35b6ea','#1d9adb','#1583c6'][j];c.fill()}
  },
  front(s){
   const {c,t}=s;at(c,440,floor-8);c.beginPath();c.ellipse(0,14,235,40,0,0,tau);c.lineWidth=16;c.strokeStyle=ink;c.stroke();c.fillStyle='#f2d38b';c.fill()
   hero(s,'ethan',15,440,640,.5)
   s.rest.forEach((p,i)=>{
    const [x,k]=spot(s,i),y=floor-10+13*Math.sin(t*2+i*1.7),tilt=.07*Math.sin(t*1.6+i),ring=(from:number,to:number)=>{for(const [w,col] of [[58,ink],[42,'#ff6b4a']] as [number,string][]){c.beginPath();c.ellipse(0,0,112*k,34*k,0,from,to);c.lineWidth=w*k;c.lineCap='butt';c.strokeStyle=col;c.stroke()}for(let j=0;j<8;j+=2){const a=j*tau/8+.2;if(a>=from&&a<to){c.beginPath();c.ellipse(0,0,112*k,34*k,0,a,a+.42);c.lineWidth=42*k;c.strokeStyle='#fff';c.stroke()}}}
    at(c,x,y);c.rotate(tilt);ring(Math.PI,tau);beaten(s,p,i%2?3:1,x,y+42*k,k*.95);at(c,x,y);c.rotate(tilt);ring(0,Math.PI)
   })
   at(c,0,0);c.beginPath();c.moveTo(0,900);for(let x=0;x<=1600;x+=40)c.lineTo(x,872+9*Math.sin(x*.016-t*2));c.lineTo(1600,900);c.closePath();c.fillStyle='#bff0ff';c.fill()
  }},
 // Ricky is still warming up. It rains Crocs, one of each.
 ricky:{
  back(s){
   const {c,t}=s;at(c,0,0);box(c,-20,floor-6,1660,90,0,'#2a2430',6);for(let j=0;j<21;j++){c.fillStyle=j%2?'#ffffff12':'#ff523626';c.fillRect(j*80,floor,78,80)}
   // Dumbbell rack along the mirror, lightest to heaviest.
   box(c,20,300,1010,250,10,'#ffd9c22e',7);c.fillStyle='#ffffff26';for(const x of [120,470,800]){c.beginPath();c.moveTo(x,550);c.lineTo(x+110,300);c.lineTo(x+170,300);c.lineTo(x+60,550);c.fill()}
   box(c,40,640,960,18,6,'#6f7388',7);for(const x of [70,520,965])box(c,x-10,650,20,floor-650,3,'#4a4d60',6)
   for(let j=0;j<9;j++){const x=100+j*106,r=17+j*2.6;at(c,x,640-r);c.lineCap='round';for(const [w,col] of [[18,ink],[9,'#d5dae6']] as [number,string][]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(-26,0);c.lineTo(26,0);c.stroke()}for(const d of [-1,1]){c.beginPath();c.roundRect(d*30-9,-r,18,r*2,4);c.lineWidth=8;c.strokeStyle=ink;c.stroke();c.fillStyle='#4a4d60';c.fill()}}
   // The heavy bag has not stopped swinging.
   const a=.2*Math.sin(t*2.1);at(c,790,-10);c.rotate(a);for(let j=0;j<6;j++){c.beginPath();c.ellipse(0,20+j*26,7,14,0,0,tau);c.lineWidth=6;c.strokeStyle='#c9ccd8';c.stroke()}box(c,-62,176,124,300,26,'#c42a22',9);c.fillStyle='#7c1218';c.fillRect(28,190,34,272);word('OW',-4,340,46,'#ffd9c2')
   falling(s,18,.085,j=>croc(30+j%3*8,j%2===0))
  },
  front(s){
   const {c,t}=s;hero(s,'gains',0,400,640,.4)
   for(let j=0;j<5;j++){const f=(t*.7+j/5)%1;at(c,400+(j%2?1:-1)*(120+f*70),floor-560-f*60);c.globalAlpha=1-f;blob(0,0,12+f*22);c.fillStyle='#fff';c.fill();c.lineWidth=5;c.strokeStyle='#5b4a58';c.stroke()}
   s.rest.forEach((p,i)=>{const [x,k]=spot(s,i);shade(c,x,112*k);beaten(s,p,i%2?2:1,x,floor,k)
    // Somebody get them some ice.
    const high=floor-(i%2?150:262)*k;at(c,x-10*k,high-6*Math.abs(Math.sin(t*3+i)),k);c.rotate(-.18);c.beginPath();c.moveTo(-34,16);c.quadraticCurveTo(-42,-20,-8,-24);c.lineTo(-6,-38);c.lineTo(10,-38);c.lineTo(10,-24);c.quadraticCurveTo(44,-18,34,16);c.quadraticCurveTo(0,28,-34,16);c.closePath();c.lineJoin='round';c.lineWidth=11;c.strokeStyle=ink;c.stroke();c.fillStyle='#8fd8f4';c.fill();blob(-12,-4,9,7);c.fillStyle='#e8faff';c.fill();blob(12,2,10,7);c.fill()})
  }},
}
export function drawVictory(canvas:HTMLCanvasElement,m:Match,t:number){
 const c=canvas.getContext('2d')!,w=m.players[m.winner],rest=standing(m).filter(p=>p!==w)
 onto(c,()=>{
  at(c,0,0);c.clearRect(0,0,1600,900);c.imageSmoothingQuality='high'
  // The map they fought on, washed in the winner's colours.
  const theme=w?lookOf(w).theme:{main:'#8f7bff',light:'#e6e0ff',deep:'#2b1f6e'},im=picture('map-'+m.stage.id);if(im.complete&&im.naturalWidth)c.drawImage(im,-60,-34,1720,968)
  const g=c.createLinearGradient(0,0,500,900);g.addColorStop(0,theme.main);g.addColorStop(1,theme.deep);c.globalAlpha=.74;c.fillStyle=g;c.fillRect(0,0,1600,900)
  at(c,430,520);c.globalAlpha=.2;c.fillStyle='#fff';for(let i=0;i<18;i++){const a=i*tau/18+t*.1;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*1500,Math.sin(a)*1500);c.lineTo(Math.cos(a+.16)*1500,Math.sin(a+.16)*1500);c.fill()}
  at(c,0,0);const f=c.createLinearGradient(0,floor-90,0,900);f.addColorStop(0,theme.deep+'00');f.addColorStop(1,theme.deep);c.fillStyle=f;c.fillRect(0,floor-90,1600,200)
  if(!w){rest.forEach((p,i)=>{const x=1000*(i+.7)/rest.length;shade(c,x,130);beaten({c,t,w:p,rest,m},p,1+i%3,x,floor,1.3)});return}
  const s:Scene={c,t,w,rest,m},scene=scenes[w.id]
  if(scene){scene.back(s);scene.front(s)}
  else{const win=lookOf(w).win;hero(s,win.sheet,win.f,430,640,win.bounce);rest.forEach((p,i)=>{const [x,k]=spot(s,i);shade(c,x,100*k);beaten(s,p,1,x,floor,k)})}
  rest.forEach((p,i)=>label(s,p,spot(s,i)[0],floor+36))
  // Said to the runner-up, once the scene has settled.
  const pop=Math.min(1,Math.max(0,(t-.5)*5)),text=quote(w.id,rest[0].id)
  at(c,440,88,96);speech(text,0,0,pop,w.id==='nathan'?1:-1)
 })
}
export const cheer=(m:Match)=>{const w=m.players[m.winner];return w?kit(w).name+(m.players.some(p=>p!==w&&p.id===w.id)?' (P'+(w.slot+1)+')':'')+' wins!':'Draw'}
