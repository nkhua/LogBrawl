import {Match,cutIn,matchTicks,outroTicks,type Input,type Setup} from './game'
import {kit} from './characters'
import {stages} from './stages'
import {headStyle,lookOf} from './looks'
import {createMenu,type Act} from './menu'
import type {Level} from './ai'
import {draw,project,react,resetView,thumbnail,artReady} from './view'
import {burstEffects,stepEffects,resetEffects} from './effects'
import {play,ui,beep,wake,toggleMute,isMuted} from './audio'

const el=(id:string)=>document.getElementById(id)!
const arena=el('arena'),modal=el('modal')
let solo=true,level:Level=1,setup:Setup={},match=new Match(),running=false,count=0,clock=0,started=false,openedAt=0
const held=new Set<string>(),taps=new Set<string>()
const nameOf=(p:{id:string})=>kit(p).name

// ---- Menus
let shown:Match|null=null
// An empty map to look at behind the map select screen.
const empty=(stage:string)=>{const m=new Match({stage});for(const p of m.players)p.stocks=0;return m}
let stills:Promise<Record<string,string>>|undefined
const menu=createMenu({
 start(c){solo=c.solo;level=c.level as Level;setup={fighters:c.fighters,stage:c.stage};start()},
 preview(id){shown=id?empty(id):null;arena.hidden=!shown;arena.classList.toggle('preview',!!shown);if(shown){resetView();resetEffects()}},
 controls:()=>panel('Controls',controls,'help'),
 sound(){toggleMute();showMute();return isMuted()},
 thumbs:()=>stills??=artReady.then(()=>Object.fromEntries(stages.map(s=>[s.id,thumbnail(empty(s.id))]))),
})
const controls=`<table><tr><th>Action</th><th>P1</th><th>P2</th><th>Pad</th></tr>
<tr><td>Move, jump ×2, drop</td><td>A D, W, S</td><td>← →, ↑, ↓</td><td>Stick, A</td></tr>
<tr><td>Attack</td><td>F</td><td>J</td><td>X</td></tr>
<tr><td>Dash, or recovery in the air</td><td>G</td><td>K</td><td>B</td></tr>
<tr><td>Dodge, or roll with a direction</td><td>R</td><td>I</td><td>RB</td></tr>
<tr><td>Ultimate, when the bar is full</td><td>H</td><td>L</td><td>Y</td></tr></table>
<ul><li><b>Tap attack ×3</b> combo</li><li><b>Side + hold attack</b> charged heavy</li><li><b>Down + attack</b> launcher</li>
<li><b>In the air:</b> plain, up or down + attack</li>
<li><b>IP, powered up:</b> ultimate again to eat your rival, once</li><li><b>Turned into a cookie?</b> Mash to break out</li></ul>
<p>Damage makes you fly further. Knock your rival out three times. M mutes.</p>`
type Mode='pause'|'help'|'end'
function panel(title:string,info:string,mode:Mode){
 running=false;modal.hidden=false;modal.className=mode;modal.style.backgroundImage='';openedAt=performance.now()
 modal.querySelector('h1')!.textContent=title;el('info').innerHTML=info
 el('resume').hidden=mode==='end';el('resume').textContent=mode==='help'?'Got it':'Resume'
 el('again').hidden=el('change').hidden=el('back').hidden=mode==='help'
 el(mode==='end'?'again':'resume').focus()
}
function pause(){if(running)panel('Paused',controls,'pause')}
function resume(){
 modal.hidden=true;running=!menu.screen;taps.clear()
 ;(document.activeElement as HTMLElement|null)?.blur()
 if(menu.screen==='home')el('controls').focus()
}
function leave(){modal.hidden=true;running=false}
function start(){
 match=new Match({...setup,seed:(Math.random()*1e9)|0});count=145;clock=0;shown=null
 arena.hidden=false;arena.classList.remove('preview');resetView();resetEffects()
 el('tags').innerHTML='<div class="tag">P1</div><div class="tag">'+(solo?'CPU':'P2')+'</div>'
 el('hud').innerHTML=match.players.map(p=>'<div class="plate"><u style="'+headStyle(p.id)+'"></u><u class="ouch" style="'+headStyle(p.id,true)+'"></u><b></b>'+nameOf(p)+'<small></small><i><em></em></i><span hidden></span></div>').join('')
 el('hint').innerHTML=started?'':'<b>P1</b> Move <kbd>A</kbd><kbd>D</kbd> Jump <kbd>W</kbd> Attack <kbd>F</kbd> Dash <kbd>G</kbd> Dodge <kbd>R</kbd> Ult <kbd>H</kbd>'
 started=true;held.clear()
 resume();ui('ok');advance(1)
}
el('pause').onclick=pause
el('mute').onclick=()=>{toggleMute();showMute();el('mute').blur()}
const showMute=()=>{menu.label(isMuted());el('mute').textContent='♪';el('mute').classList.toggle('off',isMuted())}
showMute()
el('resume').onclick=()=>{ui('ok');resume()}
el('back').onclick=()=>{ui('ok');leave();menu.home()}
el('change').onclick=()=>{ui('ok');leave();menu.fighters()}
el('again').onclick=start

// Keyboard and gamepad speak the same few menu actions.
const menuKeys:Record<string,[Act,number]>={KeyA:['left',0],KeyD:['right',0],KeyW:['up',0],KeyS:['down',0],KeyF:['ok',0],KeyG:['back',0],KeyR:['alt',0],
 ArrowLeft:['left',1],ArrowRight:['right',1],ArrowUp:['up',1],ArrowDown:['down',1],KeyJ:['ok',1],KeyK:['back',1],KeyI:['alt',1]}
// Someone still mashing when a panel opens shouldn't pick an option by accident.
const settled=()=>performance.now()-openedAt>450
function panelAct(act:Act){
 const all=[...el('choices').querySelectorAll<HTMLButtonElement>('button')].filter(b=>!b.hidden),now=all.indexOf(document.activeElement as HTMLButtonElement)
 if(act==='ok'){if(settled())(all[now]??all[0]).click()}
 else if(act==='back'){if(modal.className!=='end'&&!modal.classList.contains('end'))resume()}
 else if(act!=='alt'){all[now<0?0:(now+(act==='left'||act==='up'?-1:1)+all.length)%all.length].focus();ui('move')}
}
function menuKey(e:KeyboardEvent){
 const c=e.code
 if(c==='Enter'||c==='Space'){e.preventDefault();if(modal.hidden)menu.act('ok',menu.nextUnlocked());else panelAct('ok');return}
 if(c==='Backspace'){menu.act('back',0);return}
 const hit=menuKeys[c];if(!hit)return
 e.preventDefault()
 // Attack keys are being mashed when a match ends, so panels only listen to Enter and Space.
 if(modal.hidden)menu.act(...hit);else if(hit[0]!=='ok'&&hit[0]!=='back')panelAct(hit[0])
}
const moveKeys=['KeyA','KeyD','KeyS','KeyW','KeyF','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ']
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 wake()
 // Auto-repeat only restores a key that was still down when focus came back.
 if(e.repeat){if(running){if(moveKeys.includes(e.code))held.add(e.code);e.preventDefault()}return}
 if(e.code==='KeyM'){toggleMute();showMute();return}
 if(e.code==='Escape'){
  if(running)pause()
  else if(!modal.hidden){if(!modal.classList.contains('end'))resume()}
  else menu.act('back',0)
  return
 }
 held.add(e.code)
 if(!running){menuKey(e);return}
 e.preventDefault();taps.add(e.code)
}
window.onkeyup=e=>{held.delete(e.code);if(e.code==='Space'&&!running)e.preventDefault()}
window.onblur=()=>{pause();held.clear();taps.clear()}
window.addEventListener('pointerdown',wake)

// ---- Input
const keys=[['KeyA','KeyD','KeyS','KeyW','KeyF','KeyG','KeyH','KeyR'],['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL','KeyI']]
const last=[new Set<number>(),new Set<number>()]
const pads=()=>Array.from(navigator.getGamepads?.()??[]).filter(Boolean) as Gamepad[]
function buttonsOf(pad?:Gamepad){
 const on=new Set<number>()
 pad?.buttons.forEach((b,j)=>{if(b.pressed)on.add(j)})
 if(pad){if(pad.axes[0]>.4)on.add(15);if(pad.axes[0]<-.4)on.add(14);if(pad.axes[1]>.55)on.add(13);if(pad.axes[1]<-.55)on.add(12)}
 return on
}
function read(i:number):Input{
 const [left,right,down,jump,hit,special,ult,dodge]=keys[i],on=buttonsOf(pads()[i]),was=last[i]
 const fresh=(...js:number[])=>js.some(j=>on.has(j)&&!was.has(j))
 last[i]=on
 if(fresh(9))pause()
 return {x:Number(held.has(right)||on.has(15))-Number(held.has(left)||on.has(14)),
  down:held.has(down)||on.has(13),up:held.has(jump)||on.has(12)||on.has(0),hold:held.has(hit)||on.has(2),
  jump:taps.has(jump)||fresh(0),hit:taps.has(hit)||fresh(2),special:taps.has(special)||fresh(1),
  ult:taps.has(ult)||fresh(3),dodge:taps.has(dodge)||fresh(4,5,6,7)}
}
function padMenu(){
 pads().slice(0,2).forEach((pad,i)=>{
  const on=buttonsOf(pad),hit=(j:number)=>on.has(j)&&!last[i].has(j)
  const act:Act|''=hit(14)?'left':hit(15)?'right':hit(12)?'up':hit(13)?'down':hit(0)?'ok':hit(9)?modal.hidden?'ok':'back':hit(1)?'back':hit(3)?'alt':''
  last[i]=on
  if(act){wake();if(modal.hidden)menu.act(act,i);else panelAct(act)}
 })
}

// ---- Match loop
function finish(){
 const w=match.players[match.winner],row=(label:string,get:(p:typeof match.players[0])=>string|number)=>'<tr><td>'+get(match.players[0])+'</td><th>'+label+'</th><td>'+get(match.players[1])+'</td></tr>'
 panel(w?nameOf(w)+' wins!':'Draw','<table class="stats"><tr><td>'+nameOf(match.players[0])+'</td><th></th><td>'+nameOf(match.players[1])+'</td></tr>'
  +row('Stocks left',p=>p.stocks)+row('KOs',p=>p.kos)+row('Damage dealt',p=>p.dealt+'%')+'</table>','end')
 modal.style.backgroundImage=w?'url(./'+lookOf(w).poster+'.webp)':''
}
function tick(){
 clock+=1/60
 if(count>0){
  count--
  if(count===140||count===100||count===60)beep(false)
  if(count===28)beep(true)
  // Anything pressed before "Brawl!" is ignored, but held directions carry over.
  taps.clear()
 }else{
  const a=read(0),b=solo?match.cpu(level):read(1)
  if(!running)return
  match.tick([a,b]);taps.clear()
  react(match.events,match);burstEffects(match.events,match);play(match.events,match)
  for(const e of match.events){
   if(e.kind==='deny')jolt(e.who,'deny')
   if(e.kind==='hit'||e.kind==='trample')jolt(e.who,'hurt')
   if(e.kind==='chew')jolt(1-e.who,'hurt')
  }
 }
 stepEffects(match)
}
const jolts=[0,0]
function jolt(i:number,kind:string){
 const plate=el('hud').children[i];if(!plate)return
 plate.classList.remove('deny','hurt');void (plate as HTMLElement).offsetWidth;plate.classList.add(kind)
 jolts[i]=kind==='hurt'?28:46
}
function advance(ticks:number){
 for(let i=0;i<ticks&&running;i++){tick();draw(match,clock,true,i===ticks-1||!running)}
 hud()
 if(match.winner>=0&&match.outro>=outroTicks&&running)finish()
}
const heat=(d:number)=>{const stops=[[255,255,255],[255,226,64],[255,140,26],[255,62,48],[226,18,60]],f=Math.min(3.999,d/45),i=Math.floor(f);return 'rgb('+stops[i].map((v,n)=>Math.round(v+(stops[i+1][n]-v)*(f-i))).join()+')'}
function set(node:Element,text:string){if(node.textContent!==text)node.textContent=text}
function hud(){
 arena.dataset.ultimate=match.ultimate?nameOf(match.players[match.actor]):''
 arena.classList.toggle('cinema',!!match.ultimate&&match.ultLength-match.ultimate<cutIn||!!match.critical||match.winner>=0)
 arena.classList.toggle('ulting',!!match.ultimate)
 const t=Math.ceil(match.time/60)
 set(el('clock'),Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
 el('clock').classList.toggle('late',match.time<1800)
 const over=match.winner>=0&&match.outro>6
 set(el('count'),count?count<30?'Brawl!':String(Math.ceil((count-29)/40)):over?match.time>0?'Game!':'Time!':'')
 el('count').className=over?'over':count&&count<30?'go':''
 el('hint').hidden=matchTicks-match.time>420
 for(const [i,p] of match.players.entries()){
  const plate=el('hud').children[i],label=plate.querySelector('span')!
  const b=plate.querySelector('b')!;set(b,p.damage+'%');b.style.color=heat(p.damage)
  if(jolts[i]&&!--jolts[i])plate.classList.remove('deny','hurt')
  const heads='<s></s>'.repeat(p.stocks),small=plate.querySelector('small')!
  if(small.innerHTML!==heads)small.innerHTML=heads
  plate.querySelector('em')!.style.width=(p.cookie?p.cookie/4.2:p.buff?p.buff/12:p.meter)+'%'
  plate.classList.toggle('full',p.meter>=100||!!p.buff)
  const text=p.cookie?'Mash to break free!':p.eaten?'Eaten!':p.buff?'🍪 '+Math.ceil(p.buff/60)+'s'+(p.ate?'':' · '+(i?solo?'hungry':'[L] eat':'[H] eat')):p.meter>=100?'Ultimate '+(i?solo?'ready':'[L]':'[H]'):plate.classList.contains('deny')?'Not ready':''
  set(label,text);label.hidden=!text
  const tag=el('tags').children[i] as HTMLElement
  tag.hidden=!!p.eaten||!!match.ultimate||!!match.critical||match.winner>=0||!p.stocks
  const [left,top]=project(p.x,p.y+(p.cookie?2.35:p.hang?1.95:(lookOf(p).tall+.27)*(p.buff?1.2:1)))
  const out=left<3||left>97||top<6||top>100
  tag.classList.toggle('out',out)
  tag.style.left=Math.max(4,Math.min(96,left))+'%';tag.style.top=Math.max(9,Math.min(80,top))+'%'
 }
}
let prev=performance.now(),dt=0
function frame(now:number){
 // The last hit of a match plays out in slow motion.
 const slow=match.winner>=0&&match.outro<26?.4:1
 dt+=Math.min(100,now-prev)*slow;prev=now
 let ticks=0
 while(dt>=1000/60){ticks++;dt-=1000/60}
 if(running){if(ticks)advance(ticks)}
 else{
  padMenu()
  if(shown&&ticks&&modal.hidden){for(let i=0;i<ticks;i++){clock+=1/60;shown.time--;shown.floors=shown.layout()}draw(shown,clock,true)}
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
