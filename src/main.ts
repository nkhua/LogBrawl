import {Match,rage,rageDamage,cutIn,matchTicks,outroTicks,speechTicks,bounceTicks,type Event,type Input,type Setup} from './game'
import {Controllers,glyph,rumble,type Button,type PadEvent} from './controllers'
import {kit} from './characters'
import {stages} from './stages'
import {headStyle,lookOf,paintFighter} from './looks'
import {createMenu,type Act} from './menu'
import type {Level} from './ai'
import {draw,project,react,resetView,thumbnail,artReady} from './view'
import {burstEffects,stepEffects,resetEffects} from './effects'
import {play,ui,beep,wake,toggleMute,isMuted,toggleMusic,isQuiet,asleep,song,duck,push,fanfare} from './audio'
import {menuSong} from './music'

const el=(id:string)=>document.getElementById(id)!
const arena=el('arena'),modal=el('modal')
let solo=true,level:Level=1,setup:Setup={},match=new Match(),running=false,count=0,clock=0,started=false,openedAt=0
const held=new Set<string>(),taps=new Set<string>()
const controllers=new Controllers()
const nameOf=(p:{id:string})=>kit(p).name

// ---- Menus
let shown:Match|null=null
// An empty map to look at behind the map select screen.
const empty=(stage:string)=>{const m=new Match({stage});for(const p of m.players)p.stocks=0;return m}
let stills:Promise<Record<string,string>>|undefined
const menu=createMenu({
 pad:i=>({kind:controllers.kind(i),name:controllers.name(i)}),
 start(c){solo=c.solo;level=c.level as Level;setup={fighters:c.fighters,stage:c.stage};start()},
 preview(id){shown=id?empty(id):null;arena.hidden=!shown;arena.classList.toggle('preview',!!shown);if(shown){resetView();resetEffects()}},
 controls:()=>panel('Controls',controls,'help'),
 music:toggleMusic,
 sound(){toggleMute();showMute();return isMuted()},
 thumbs:()=>stills??=artReady.then(()=>Object.fromEntries(stages.map(s=>[s.id,thumbnail(empty(s.id))]))),
})
const controls=`<table><tr><th>Action</th><th>P1</th><th>P2</th><th>PS5</th><th>Xbox</th></tr>
<tr><td>Move, drop</td><td>A D, S</td><td>← →, ↓</td><td colspan="2">Left stick or d-pad</td></tr>
<tr><td>Jump ×2</td><td>W</td><td>↑</td><td>✕</td><td>A</td></tr>
<tr><td>Attack, hold to charge</td><td>F</td><td>J</td><td>□</td><td>X</td></tr>
<tr><td>Dash, or recovery in the air</td><td>G</td><td>K</td><td>○</td><td>B</td></tr>
<tr><td>Dodge, or roll with a direction</td><td>R</td><td>I</td><td>R1 R2 L2</td><td>RB RT LT</td></tr>
<tr><td>Ultimate, when the bar is full</td><td>H</td><td>L</td><td>△</td><td>Y</td></tr>
<tr><td>Taunt</td><td>T</td><td>O</td><td>L1</td><td>LB</td></tr></table>
<ul><li><b>Attack ×3</b> combo</li><li><b>Side, down, up + attack</b> different moves</li>
<li><b>Right stick</b> attacks that way, hold to charge</li><li><b>Nathan: down + dash</b> firewall</li>
<li><b>IP, powered up:</b> ultimate again to eat your rival</li><li><b>M</b> mutes, <b>N</b> stops the music</li><li><b>Asleep, stunned or a cookie?</b> Mash!</li></ul>
<p><b>PS5 pad by Bluetooth:</b> hold Create, then also PS until the light bar blinks. Pair it in your computer’s Bluetooth settings, then press any button here.</p>`
type Mode='pause'|'help'|'end'
function panel(title:string,info:string,mode:Mode){
 running=false;modal.hidden=false;modal.className=mode;modal.style.backgroundImage='';el('winner').hidden=true;openedAt=performance.now()
 modal.querySelector('h1')!.textContent=title;el('info').innerHTML=info
 el('resume').hidden=mode==='end';el('resume').textContent=mode==='help'?'Got it':'Resume'
 el('again').hidden=el('change').hidden=el('back').hidden=mode==='help'
 el(mode==='end'?'again':'resume').focus()
}
function pause(){if(running){panel('Paused',controls,'pause');duck(true)}}
function resume(){
 modal.hidden=true;running=!menu.screen;taps.clear();duck(false)
 ;(document.activeElement as HTMLElement|null)?.blur()
 if(menu.screen==='home')el('controls').focus()
}
function leave(){modal.hidden=true;running=false;duck(false);song(menuSong)}
function start(){
 match=new Match({...setup,seed:(Math.random()*1e9)|0});count=145;clock=0;shown=null
 arena.hidden=false;arena.classList.remove('preview');resetView();resetEffects()
 el('tags').innerHTML='<div class="tag">P1</div><div class="tag">'+(solo?'CPU':'P2')+'</div>'
 el('hud').innerHTML=match.players.map(p=>'<div class="plate"><u style="'+headStyle(p.id)+'"></u><u class="ouch" style="'+headStyle(p.id,true)+'"></u><b></b><q hidden></q>'+nameOf(p)+'<small></small><i><em></em></i><span hidden></span></div>').join('')
 const k=controllers.kind(0)
 el('hint').innerHTML=started?'':k?'<b>P1</b> <kbd>'+glyph(k,'south')+'</kbd> Jump <kbd>'+glyph(k,'west')+'</kbd> Attack <kbd>'+glyph(k,'east')+'</kbd> Dash <kbd>'+(k==='ps'?'R1':'RB')+'</kbd> Dodge <kbd>'+glyph(k,'north')+'</kbd> Ult':'<b>P1</b> Move <kbd>A</kbd><kbd>D</kbd> Jump <kbd>W</kbd> Attack <kbd>F</kbd> Dash <kbd>G</kbd> Dodge <kbd>R</kbd> Ult <kbd>H</kbd>'
 started=true;held.clear();song(null);song(match.stage.music);duck(false)
 resume();ui('ok');advance()
}
el('pause').onclick=pause
el('mute').onclick=()=>{toggleMute();showMute();el('mute').blur()}
const showMute=()=>{menu.label(isMuted());el('mute').textContent='♪';el('mute').classList.toggle('off',isMuted())}
showMute();menu.tunes(isQuiet());song(menuSong)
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
 if(e.code==='KeyN'){menu.tunes(toggleMusic());return}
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
const keys=[['KeyA','KeyD','KeyS','KeyW','KeyF','KeyG','KeyH','KeyR','KeyT'],['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyJ','KeyK','KeyL','KeyI','KeyO']]
const livePads=()=>Array.from(navigator.getGamepads?.()??[])
const padOf=(i:number)=>{const s=controllers.seats[i];return s?.connected?livePads()[s.index]:null}
// Keyboard and controller both work at any time for the same player.
function read(i:number):Input{
 const [left,right,down,jump,hit,special,ult,dodge,taunt]=keys[i],pad=controllers.input(i)
 return {x:Number(held.has(right))-Number(held.has(left))||pad.x,down:held.has(down)||pad.down,up:held.has(jump)||pad.up,hold:held.has(hit)||pad.hold,
  jump:taps.has(jump)||pad.jump,hit:taps.has(hit)||pad.hit,special:taps.has(special)||pad.special,
  ult:taps.has(ult)||pad.ult,dodge:taps.has(dodge)||pad.dodge,taunt:taps.has(taunt)||pad.taunt}
}
let toastTimer=0
function toast(text:string){
 el('toast').textContent=text;el('toast').hidden=false
 clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{el('toast').hidden=true},2600)
}
function announce(events:PadEvent[]){
 for(const e of events){
  const who='Player '+(e.seat+1)
  if(e.kind==='join')toast(e.name+' joined as '+who)
  if(e.kind==='back')toast(who+': '+e.name+' reconnected')
  if(e.kind==='full')toast('Both seats are taken. Log Brawl is one on one.')
  if(e.kind==='lost'){if(e.seat===0||!solo)pause();toast(who+': '+e.name+' disconnected')}
  if(e.kind==='join'&&asleep())setTimeout(()=>{if(asleep())toast('Click or press a key once to turn the sound on')},2700)
  if(e.kind==='join'||e.kind==='back'){ui('ok');rumble(padOf(e.seat),.4,.6,140)}
 }
 if(events.length)menu.refresh()
}
function padMenu(){
 for(const i of [0,1]){
  if(!controllers.kind(i))continue
  const [dx,dy]=controllers.nav(i),hit=(...b:Button[])=>controllers.pressed(i,...b)
  if(hit('share')&&menu.screen==='fighters'&&modal.hidden){controllers.swap();toast('Controllers swapped');menu.refresh();return}
  const act:Act|''=dx<0?'left':dx>0?'right':dy<0?'up':dy>0?'down':hit('south')?'ok':hit('start')?modal.hidden?'ok':'back':hit('east')?'back':hit('north')?'alt':''
  if(act){if(modal.hidden)menu.act(act,i);else panelAct(act)}
 }
}
// Shake whoever got hit, and more gently whoever landed it.
function feel(events:Event[]){
 for(const e of events){
  const me=padOf(e.who),them=padOf(1-e.who)
  if(e.kind==='hit'){const k=e.power!/30;rumble(me,.2+k,.3+k*.6,90+k*260);rumble(them,.05+k*.3,.25+k*.4,60+k*60)}
  else if(e.kind==='ko'){rumble(me,1,1,480);rumble(them,.3,.7,220)}
  else if(e.kind==='ult')rumble(me,.4,1,420)
  else if(['burst','overload','slap','gulp'].includes(e.kind)){rumble(me,.9,.8,260);rumble(them,.5,.5,200)}
  else if(e.kind==='trample'||e.kind==='boing'||e.kind==='shield')rumble(me,.35,.5,70)
  else if(e.kind==='charged')rumble(me,0,.6,60)
 }
}

// ---- Match loop
function finish(){
 fanfare()
 const w=match.players[match.winner],row=(label:string,get:(p:typeof match.players[0])=>string|number)=>'<tr><td>'+get(match.players[0])+'</td><th>'+label+'</th><td>'+get(match.players[1])+'</td></tr>'
 panel(w?nameOf(w)+' wins!':'Draw','<table class="stats"><tr><td>'+nameOf(match.players[0])+'</td><th></th><td>'+nameOf(match.players[1])+'</td></tr>'
  +row('Stocks left',p=>p.stocks)+row('KOs',p=>p.kos)+row('Damage dealt',p=>p.dealt+'%')+'</table>','end')
 const look=w&&lookOf(w)
 modal.style.backgroundImage=look?.poster?'url(./'+look.poster+'.webp)':''
 modal.style.setProperty('--tone',look?.theme.main??'#7a6cff');modal.style.setProperty('--deep',look?.theme.deep??'#241d3d')
 el('winner').hidden=!w||!!look?.poster;if(w)paintFighter(el('winner') as HTMLCanvasElement,w.id,true)
 modal.classList.toggle('staged',!look?.poster)
}
function tick(){
 clock+=1/60
 if(controllers.pressed(0,'start')||controllers.pressed(1,'start')){pause();return}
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
  react(match.events,match);burstEffects(match.events,match);play(match.events,match);feel(match.events)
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
function advance(paint=true){
 tick();draw(match,clock,true,paint||!running)
 if(paint||!running)hud()
 if(match.winner>=0&&match.outro>=outroTicks&&running)finish()
}
const heat=(d:number)=>{const stops=[[255,255,255],[255,226,64],[255,140,26],[255,62,48],[226,18,60]],f=Math.min(3.999,d/45),i=Math.floor(f);return 'rgb('+stops[i].map((v,n)=>Math.round(v+(stops[i+1][n]-v)*(f-i))).join()+')'}
function set(node:Element,text:string){if(node.textContent!==text)node.textContent=text}
let hushed=false
function hud(){
 const hush=!!match.ultimate||!!match.critical
 if(hush!==hushed){hushed=hush;duck(hush)}
 push(match.players.some(p=>p.stocks===1)?1:0)
 if(match.winner>=0)song(null)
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
  // How much harder he hits right now.
  const angry=rage(p),fury=plate.querySelector('q') as HTMLElement;fury.hidden=angry<.05||!p.stocks;set(fury,'Rage ×'+(1+rageDamage*angry).toFixed(1))
  plate.classList.toggle('raging',angry>.55&&p.stocks>0)
  if(jolts[i]&&!--jolts[i])plate.classList.remove('deny','hurt')
  const heads='<s></s>'.repeat(p.stocks),small=plate.querySelector('small')!
  if(small.innerHTML!==heads)small.innerHTML=heads
  plate.querySelector('em')!.style.width=(p.cookie?p.cookie/4.2:p.locked?Math.min(100,p.locked/speechTicks*100):p.bounce?p.bounce/bounceTicks*100:p.buff?p.buff/12:p.meter)+'%'
  plate.classList.toggle('full',p.meter>=100||!!p.buff||!!p.bounce)
  const key=controllers.kind(i)?glyph(controllers.kind(i)!,'north'):i?'L':'H'
  const text=p.locked?(p.lockKind==='speech'?'Asleep':'Stunned')+' '+Math.ceil(p.locked/60)+'s · mash!':p.bounce?'Bouncing '+Math.ceil(p.bounce/60)+'s':p.defense?'Firewall':p.cookie?'Mash to break free!':p.eaten?'Eaten!':p.buff?'🍪 '+Math.ceil(p.buff/60)+'s'+(p.ate?'':' · '+(i&&solo?'hungry':'['+key+'] eat')):p.meter>=100?'Ultimate '+(i&&solo?'ready':'['+key+']'):plate.classList.contains('deny')?'Not ready':''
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
 while(dt>=1000/60){
  dt-=1000/60;ticks++
  const events=controllers.poll(livePads());if(events.length){wake();announce(events)}
  if(running)advance(dt<1000/60);else padMenu()
 }
 if(!running&&shown&&ticks&&modal.hidden){for(let i=0;i<ticks;i++){clock+=1/60;shown.time--;shown.floors=shown.layout()}draw(shown,clock,true)}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
