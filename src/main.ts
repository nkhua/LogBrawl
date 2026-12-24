import {Match,roster,fighterIds,bounceTicks,cookieTicks,type FighterId,type Input} from './game'
import {draw,project} from './view'
import {sleepStage} from './motion'
const el=(id:string)=>document.getElementById(id)!
const home=el('home'),arena=el('arena'),modal=el('modal')
const selected:[FighterId,FighterId]=['sam','ip']
let selectPlayer=0,solo=true,match=new Match(),running=false,count=0
const held=new Set<string>(),taps=new Set<string>()
const nameOf=(id:FighterId)=>roster[id].name
const portrait=(id:FighterId)=>'background-image:url(/'+id+'-frames.png)'
function victoryPortrait(id:FighterId){
 const poses:Record<FighterId,[string,number,number]> = {
  sam:['ultimate-frames',3,6],ip:['ultimate-frames',3,8],
  nathan:['ult-tech-gym',3,2],owen:['ult-tech-gym',3,8],
  jovin:['ult-friends',3,0],ethan:['ethan-frames',4,15]
 }
 const [file,columns,frame]=poses[id]
 const x=(frame%columns)/(columns-1)*100,y=Math.floor(frame/columns)/(columns-1)*100
 return 'background-image:url(/'+file+'.png);background-size:'+columns*100+'% '+columns*100+'%;background-position:'+x+'% '+y+'%'
}
el('roster').innerHTML=fighterIds.map(id=>{
 const info=roster[id]
 return '<button class="pick" id="'+id+'" style="--fighter:'+info.color+'" aria-label="Choose '+info.name+'">'+
  '<span class="card-art" style="'+portrait(id)+'"></span><span class="card-name">'+info.name+
  '</span><small>'+info.title+'</small><span class="card-mark"></span></button>'
}).join('')
function refreshRoster(){
 for(const [i,id] of selected.entries()){
  const seat=el(i?'pick-p2':'pick-p1')
  seat.setAttribute('aria-pressed',String(selectPlayer===i))
  seat.querySelector('span')!.textContent=nameOf(id)
  seat.querySelector('em')!.textContent=roster[id].ultimate
 }
 for(const id of fighterIds){
  const card=el(id)
  const badge=selected.map((value,index)=>value===id?'P'+(index+1):'').filter(Boolean).join(' + ')
  card.classList.toggle('active',selected[selectPlayer]===id)
  card.classList.toggle('chosen',!!badge)
  card.querySelector('.card-mark')!.textContent=badge
  card.setAttribute('aria-pressed',String(selected[selectPlayer]===id))
 }
}
for(const id of fighterIds)el(id).onclick=()=>{
 selected[selectPlayer]=id
 refreshRoster()
}
el('pick-p1').onclick=()=>{selectPlayer=0;refreshRoster()}
el('pick-p2').onclick=()=>{selectPlayer=1;refreshRoster()}
refreshRoster()
const controls=`<table><tr><th>Action</th><th>P1</th><th>P2</th><th>Pad</th></tr>
<tr><td>Move</td><td>A / D</td><td>← / →</td><td>Stick</td></tr>
<tr><td>Jump ×2</td><td>W</td><td>↑</td><td>A</td></tr>
<tr><td>Drop</td><td>S</td><td>↓</td><td>Down</td></tr>
<tr><td>Attack</td><td>F</td><td>J</td><td>X</td></tr>
<tr><td>Heavy attack</td><td>S + F</td><td>↓ + J</td><td>Down + X</td></tr>
<tr><td>Dash / Air recovery</td><td>G</td><td>K</td><td>B</td></tr>
<tr><td>Firewall (Nathan)</td><td>S + G</td><td>↓ + K</td><td>Down + B</td></tr>
<tr><td>Ultimate</td><td>H</td><td>L</td><td>Y</td></tr>
<tr><td>Taunt</td><td>T</td><td>O</td><td>LB</td></tr></table>
<p>Select each fighter independently. Knock your rival off the stage three times. Hits charge your ultimate and increase launch distance.</p>
<p>Automatic ledge grabs. Move to climb or down to release. Esc pauses.</p>`
function panel(title:string,info:string,mode:'pause'|'help'|'end'){
 running=false;modal.hidden=false
 modal.querySelector('h1')!.textContent=title;el('info').innerHTML=info
 el('resume').hidden=mode==='end';el('resume').textContent=mode==='help'?'Got it':'Resume'
 el('again').hidden=el('back').hidden=mode==='help'
}
function pause(){if(running)panel('Paused',controls,'pause')}
function resume(){modal.hidden=true;running=home.hidden;held.clear();taps.clear()}
el('pause').onclick=pause
el('resume').onclick=resume
el('back').onclick=()=>{modal.hidden=arena.hidden=true;home.hidden=false;running=false}
document.querySelector<HTMLButtonElement>('.help')!.onclick=()=>panel('Controls',controls,'help')
function start(cpu:boolean){
 solo=cpu;match=new Match(selected[0],selected[1]);count=145;arena.hidden=false;home.hidden=true
 el('tags').innerHTML='<div class="tag">P1</div><div class="tag">'+(solo?'CPU':'P2')+'</div>'
 el('hud').innerHTML=match.players.map(p=>'<div class="plate"><b></b>'+nameOf(p.id)+'<small></small><i><em></em></i><span></span></div>').join('')
 resume();render()
}
el('solo').onclick=()=>start(true)
el('local').onclick=()=>start(false)
el('again').onclick=()=>start(solo)
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Escape'){
  if(running)pause()
  else if(!modal.hidden&&(match.winner<0||!home.hidden))resume()
 }
 if(!running)return
 e.preventDefault();held.add(e.code);taps.add(e.code)
}
window.onkeyup=e=>held.delete(e.code)
window.onblur=()=>{pause();held.clear();taps.clear()}
const last=[new Set<number>(),new Set<number>()]
function read(i:number):Input{
 const pad=Array.from(navigator.getGamepads?.()??[]).filter(Boolean)[i]
 const [left,right,down,jump,hit,special,ult,taunt]=i?['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL','KeyO']:['KeyA','KeyD','KeyS','KeyW','KeyF','KeyG','KeyH','KeyT']
 const buttons=new Set<number>()
 pad?.buttons.forEach((b,j)=>{if(b.pressed)buttons.add(j)})
 const pressed=(j:number)=>buttons.has(j)&&!last[i].has(j)
 const axis=pad?.axes[0]||0
 const input={x:Number(held.has(right)||axis>.4||buttons.has(15))-Number(held.has(left)||axis<-.4||buttons.has(14)),
 down:held.has(down)||(pad?.axes[1]||0)>.5||buttons.has(13),jump:taps.has(jump)||pressed(0),
 hit:taps.has(hit)||pressed(2),special:taps.has(special)||pressed(1),ult:taps.has(ult)||pressed(3),
 taunt:taps.has(taunt)||pressed(4)}
 if(pressed(9))pause()
 last[i]=buttons
 return input
}
function tick(){
 if(count>0){count--;taps.clear();return}
 const a=read(0),b=solo?match.cpu():read(1)
 if(running)match.tick([a,b])
 taps.clear()
 if(match.winner>=0){
  const winner=match.winner===2?undefined:match.players[match.winner]
  const title=winner?nameOf(winner.id)+' wins!':'Draw'
  const art=winner?'<div class="victory-art" style="'+victoryPortrait(winner.id)+'"></div>':''
  panel(title,art+match.players.map(p=>nameOf(p.id)+' · '+p.stocks+' stocks').join(' &nbsp; / &nbsp; '),'end')
 }
}
function render(){
 draw(match,(18000-match.time-count)/60)
 const actor=match.players[match.actor]
 arena.dataset.ultimate=match.ultimate?nameOf(actor.id):''
 el('ult-banner').hidden=!match.ultimate
 el('ult-banner').textContent=roster[actor.id].ultimate
 const t=Math.ceil(match.time/60)
 el('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 el('count').textContent=count?count<30?'Brawl!':String(Math.ceil((count-29)/40)):''
 for(const [i,p] of match.players.entries()){
  const plate=el('hud').children[i]
  plate.querySelector('b')!.textContent=p.damage+'%'
  plate.querySelector('small')!.textContent='●'.repeat(p.stocks)
  const meter=p.buff?p.buff/cookieTicks*100:p.bounce?p.bounce/bounceTicks*100:p.meter
  plate.querySelector('em')!.style.width=meter+'%'
  const label=plate.querySelector('span')!
  const seconds=(ticks:number)=>Math.ceil(ticks/60)+'s'
  label.textContent=p.locked?(p.lockKind==='speech'?'ASLEEP ':'STUNNED ')+seconds(p.locked):
   p.buff?'🍪 '+seconds(p.buff):p.bounce?'BOUNCING '+seconds(p.bounce):p.defense?'FIREWALL':
   p.meter>=100?'ULT '+(i?solo?'READY':'[L]':'[H]'):''
  label.hidden=!label.textContent
  const tag=el('tags').children[i] as HTMLElement
  const speechProgress=actor.id==='nathan'&&i!==match.actor?match.ultimateProgress:-1
  tag.hidden=(!!match.ultimate&&i===match.actor)||!!p.locked||sleepStage(p,speechProgress)!==undefined
  const height=p.bounce?3.35:roster[p.id].height*(p.buff?1.2:1)+.23
  const [left,top]=project(p.x,p.y+height)
  tag.setAttribute('style','left:'+Math.max(4,Math.min(96,left))+'%;top:'+Math.max(8,top)+'%')
 }
}
let prev=performance.now(),dt=0
function frame(now:number){
 dt+=Math.min(100,now-prev);prev=now
 let changed=false
 while(dt>=1000/60){if(running){tick();changed=true}dt-=1000/60}
 if(changed)render()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
