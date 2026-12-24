import {Match,type Input} from './game'
import {draw,project} from './view'
const el=(id:string)=>document.getElementById(id)!
const home=el('home'),arena=el('arena'),modal=el('modal')
const nameOf=(ip:boolean)=>ip?'IP':'Sam'
for(const file of ['lake'])new Image().src='/'+file+'.png'
let ip=false,solo=true,match=new Match(),running=false,count=0
const held=new Set<string>(),taps=new Set<string>()
function pick(value:boolean){
 ip=value
 for(const id of ['sam','ip']){
  const first=ip===(id==='ip')
  el(id).classList.toggle('active',first)
  el(id).querySelector('small')!.textContent=first?'★ Player 1':'Pick as P1'
 }
}
pick(false)
el('sam').onclick=()=>pick(false)
el('ip').onclick=()=>pick(true)
const controls=`<table><tr><th>Action</th><th>P1</th><th>P2</th><th>Pad</th></tr>
<tr><td>Move</td><td>A / D</td><td>← / →</td><td>Stick</td></tr>
<tr><td>Jump ×2</td><td>W</td><td>↑</td><td>A</td></tr>
<tr><td>Drop</td><td>S</td><td>↓</td><td>Down</td></tr>
<tr><td>Attack</td><td>F</td><td>J</td><td>X</td></tr>
<tr><td>Dash / Air recovery</td><td>G</td><td>K</td><td>B</td></tr>
<tr><td>Ultimate</td><td>H</td><td>L</td><td>Y</td></tr></table>
<p>Pick a fighter for P1. Knock your rival off the stage three times. Hits charge your ultimate and increase launch distance.</p>
<p>Falling near an edge grabs it automatically. Move to climb or press down to release. Esc pauses.</p>`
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
 solo=cpu;match=new Match(ip);count=145;arena.hidden=false;home.hidden=true
 el('tags').innerHTML='<div class="tag">P1</div><div class="tag">'+(solo?'CPU':'P2')+'</div>'
 el('hud').innerHTML=match.players.map(p=>'<div class="plate"><b></b>'+nameOf(p.ip)+'<small></small><i><em></em></i><span></span></div>').join('')
 resume();render()
}
el('solo').onclick=()=>start(true)
el('local').onclick=()=>start(false)
el('again').onclick=()=>start(solo)
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Escape'){
  if(running)pause()
  else if(!modal.hidden&&match.winner<0)resume()
  else if(!modal.hidden&&!home.hidden)resume()
 }
 if(!running)return
 e.preventDefault();held.add(e.code);taps.add(e.code)
}
window.onkeyup=e=>held.delete(e.code)
window.onblur=()=>{pause();held.clear();taps.clear()}
const last=[new Set<number>(),new Set<number>()]
function read(i:number):Input{
 const pad=Array.from(navigator.getGamepads?.()??[]).filter(Boolean)[i]
 const [left,right,down,jump,hit,special,ult]=i?['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL']:['KeyA','KeyD','KeyS','KeyW','KeyF','KeyG','KeyH']
 const buttons=new Set<number>()
 pad?.buttons.forEach((b,j)=>{if(b.pressed)buttons.add(j)})
 const pressed=(j:number)=>buttons.has(j)&&!last[i].has(j)
 const axis=pad?.axes[0]||0
 const input={x:Number(held.has(right)||axis>.4||buttons.has(15))-Number(held.has(left)||axis<-.4||buttons.has(14)),
 down:held.has(down)||(pad?.axes[1]||0)>.5||buttons.has(13),jump:taps.has(jump)||pressed(0),
 hit:taps.has(hit)||pressed(2),special:taps.has(special)||pressed(1),ult:taps.has(ult)||pressed(3)}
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
  const title=match.winner===2?'Draw':nameOf(match.players[match.winner].ip)+' wins!'
  panel(title,match.players.map(p=>nameOf(p.ip)+' · '+p.stocks+' stocks').join(' &nbsp; / &nbsp; '),'end')
 }
}
function render(){
 draw(match,(18000-match.time-count)/60)
 arena.dataset.ultimate=match.ultimate?nameOf(match.players[match.actor].ip):''
 const t=Math.ceil(match.time/60)
 el('clock').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 el('count').textContent=count?count<30?'Brawl!':String(Math.ceil((count-29)/40)):''

 for(const [i,p] of match.players.entries()){
  const plate=el('hud').children[i]
  plate.querySelector('b')!.textContent=p.damage+'%'
  plate.querySelector('small')!.textContent='●'.repeat(p.stocks)
  plate.querySelector('em')!.style.width=(p.buff?p.buff/12:p.meter)+'%'
  const label=plate.querySelector('span')!
  label.textContent=p.buff?'🍪 '+Math.ceil(p.buff/60)+'s':p.meter>=100?'ULT '+(i?solo?'READY':'[L]':'[H]'):''
  label.hidden=!label.textContent
  const tag=el('tags').children[i] as HTMLElement
  tag.hidden=!!match.ultimate&&i===match.actor
  const [left,top]=project(p.x,p.y+(p.ip&&!p.buff?2.65:3.09))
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
