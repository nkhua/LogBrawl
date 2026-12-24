import {Match,reach,rage,rageDamage,cutIn,matchTicks,outroTicks,speechTicks,bounceTicks,type Event,type Input,type Setup} from './game'
import {Controllers,roleGlyph,rumble,type Button,type PadEvent,type Role} from './controllers'
import {kit} from './characters'
import {stages} from './stages'
import {headStyle,lookOf,seats} from './looks'
import {createMenu,type Act,type Device,type Entry} from './menu'
import type {Level} from './ai'
import {draw,project,react,resetView,thumbnail,artReady} from './view'
import {burstEffects,stepEffects,resetEffects} from './effects'
import {play,ui,beep,wake,toggleMute,isMuted,toggleMusic,isQuiet,asleep,song,duck,push,fanfare} from './audio'
import {menuSong} from './music'
import {guide} from './guide'
import {cheer,drawVictory,standing} from './victory'

const el=(id:string)=>document.getElementById(id)!
const arena=el('arena'),modal=el('modal')
let level:Level=1,cast:Entry[]=[],setup:Setup={},match=new Match(),running=false,count=0,clock=0,started=false,openedAt=0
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
 start(c){level=c.level as Level;cast=c.cast;setup={fighters:cast.map(e=>e.id),slots:cast.map(e=>e.slot),stage:c.stage};start()},
 toast:text=>toast(text),
 preview(id){shown=id?empty(id):null;arena.hidden=!shown;arena.classList.toggle('preview',!!shown);if(shown){resetView();resetEffects()}},
 options:()=>panel('Settings','','help'),
 thumbs:()=>stills??=artReady.then(()=>Object.fromEntries(stages.map(s=>[s.id,thumbnail(empty(s.id))]))),
})
type Mode='pause'|'help'|'end'
function panel(title:string,info:string,mode:Mode){
 running=false;modal.hidden=false;modal.className=mode;el('winner').hidden=true;openedAt=performance.now()
 modal.querySelector('h1')!.textContent=title;el('info').innerHTML=info
 el('resume').hidden=mode==='end';el('resume').textContent=mode==='help'?'Done':'Resume'
 el('again').hidden=el('change').hidden=el('back').hidden=mode==='help';el('toggles').hidden=el('learn').hidden=mode==='end'
 el(mode==='end'?'again':'resume').focus()
}
function pause(){if(running){panel('Paused','','pause');duck(true)}}
// The guide opens on whatever the reader is holding, and on the fighter they are playing.
function learn(d?:Device){
 const i=d?cast.findIndex(e=>e.device===d):cast.findIndex(e=>e.device),kinds=controllers.seats.map((_,n)=>controllers.kind(n))
 const kind=d?controllers.kind(seatOf(d))??'keys':kinds.find(k=>k)??'keys'
 ui('ok');guide.show(kind,menu.screen==='home'?undefined:cast[i]?.id,()=>{if(!modal.hidden)el('learn').focus()})
}
function resume(){
 modal.hidden=true;running=!menu.screen;taps.clear();duck(false)
 ;(document.activeElement as HTMLElement|null)?.blur()
 if(menu.screen==='home')el('play').focus()
}
function leave(){modal.hidden=true;running=false;duck(false);song(menuSong)}
function start(){
 match=new Match({...setup,seed:(Math.random()*1e9)|0});count=145;clock=0;shown=null
 arena.hidden=false;arena.classList.remove('preview');resetView();resetEffects()
 el('tags').innerHTML=match.players.map((p,i)=>'<div class="tag" style="'+paint(p.slot)+'">'+tagOf(i)+'</div>').join('')
 el('hud').dataset.n=String(match.players.length)
 el('hud').innerHTML=match.players.map(p=>'<div class="plate" style="'+paint(p.slot)+'"><u style="'+headStyle(p.id)+'"></u><u class="ouch" style="'+headStyle(p.id,true)+'"></u><b></b><q hidden></q><h4 style="font-size:'+Math.min(1,4.7/nameOf(p).length).toFixed(2)+'em">'+nameOf(p)+'</h4><small></small><i><em></em></i><span hidden></span></div>').join('')
 const first=cast.findIndex(e=>e.device),k=kindFor(first)
 const say=(list:[string,Role][],cap:(r:Role)=>string)=>list.map(([w,r])=>'<kbd>'+cap(r)+'</kbd> '+w).join(' ')
 const all:[string,Role][]=[['Jump','jump'],['Attack','attack'],['Special','special'],['Dodge','dodge'],['Ult','ult']],right=cast[first]?.device==='k1'
 const caps:Record<string,string>=right?{jump:'↑',attack:'J',special:'K',dodge:'I',ult:'L'}:{jump:'W',attack:'F',special:'G',dodge:'R',ult:'H'}
 el('hint').innerHTML=started||first<0?'':'<b>'+tagOf(first)+'</b> '+(k?say(all,r=>roleGlyph(k,r)):(right?'<kbd>←</kbd><kbd>→</kbd> Move ':'<kbd>A</kbd><kbd>D</kbd> Move ')+say(all,r=>caps[r]))
 started=true;held.clear();song(null);song(match.stage.music);duck(false)
 resume();ui('ok');advance()
}
el('pause').onclick=pause
el('mute').onclick=()=>{toggleMute();showMute();el('mute').blur()}
const showMute=()=>{el('sound').textContent='Sound: '+(isMuted()?'off':'on');el('tunes').textContent='Music: '+(isQuiet()?'off':'on');el('mute').textContent='♪';el('mute').classList.toggle('off',isMuted())}
el('sound').onclick=()=>{toggleMute();showMute();ui('ok')}
el('tunes').onclick=()=>{toggleMusic();showMute();ui('ok')}
showMute();song(menuSong)
el('resume').onclick=()=>{ui('ok');resume()}
el('back').onclick=()=>{ui('ok');leave();menu.home()}
el('change').onclick=()=>{ui('ok');leave();menu.fighters()}
el('again').onclick=start
el('learn').onclick=()=>learn(reader)

// Keyboard and gamepad speak the same few menu actions.
const menuKeys:Record<string,[Act,Device]>={KeyA:['left','k0'],KeyD:['right','k0'],KeyW:['up','k0'],KeyS:['down','k0'],KeyF:['ok','k0'],KeyG:['back','k0'],KeyR:['alt','k0'],KeyT:['level','k0'],
 ArrowLeft:['left','k1'],ArrowRight:['right','k1'],ArrowUp:['up','k1'],ArrowDown:['down','k1'],KeyJ:['ok','k1'],KeyK:['back','k1'],KeyI:['alt','k1'],KeyO:['level','k1']}
// Someone still mashing when a panel opens shouldn't pick an option by accident.
const settled=()=>performance.now()-openedAt>450
// Whoever last pressed something in a panel.
let reader:Device|undefined
function panelAct(act:Act){
 const all=[...modal.querySelectorAll<HTMLButtonElement>('button')].filter(b=>b.offsetParent),now=all.indexOf(document.activeElement as HTMLButtonElement)
 if(act==='ok'){if(settled())(all[now]??all[0]).click()}
 else if(act==='back'){if(modal.className!=='end'&&!modal.classList.contains('end'))resume()}
 else if(act==='start'){if(modal.classList.contains('end')){if(settled())el('again').click()}else resume()}
 else if(act!=='alt'&&act!=='level'){all[now<0?0:(now+(act==='left'||act==='up'?-1:1)+all.length)%all.length].focus();ui('move')}
}
function menuKey(e:KeyboardEvent){
 const c=e.code
 if(guide.open){e.preventDefault();const g=c==='Backspace'||c==='KeyC'?'back':c==='Enter'||c==='Space'?'ok':menuKeys[c]?.[0];if(g)guide.act(g);return}
 if(c==='KeyC'&&!modal.classList.contains('end')){learn('k0');return}
 reader=undefined
 if(c==='Enter'||c==='Space'){e.preventDefault();if(modal.hidden)menu.act('ok','mouse');else panelAct('ok');return}
 if(c==='Backspace'){menu.act('back','mouse');return}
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
 if(e.code==='KeyN'){toggleMusic();showMute();return}
 if(e.code==='Escape'){
  if(guide.open)guide.close()
  else if(running)pause()
  else if(!modal.hidden){if(!modal.classList.contains('end'))resume()}
  else menu.act('back','mouse')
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
// Some pages that embed the game forbid gamepads, and asking there throws.
let padsBlocked=false
const livePads=()=>{try{return padsBlocked?[]:Array.from(navigator.getGamepads?.()??[])}catch{padsBlocked=true;return []}}
const everything:Device[]=['k0','k1','p0','p1','p2','p3'],seatOf=(d:string)=>d[0]==='p'?Number(d[1]):-1
// A lone player can use any keys and any pad, whichever they grab. With company, everyone sticks to their own.
const devicesOf=(i:number):Device[]=>!cast[i]?.device?[]:cast.filter(e=>e.device).length===1?everything:[cast[i].device as Device]
const padOf=(i:number)=>{for(const d of [cast[i]?.device??'',...devicesOf(i)]){const s=controllers.seats[seatOf(d)];if(s?.connected)return livePads()[s.index]}return null}
const kindFor=(i:number)=>controllers.kind(seatOf(cast[i]?.device??''))
const tagOf=(i:number)=>cast[i]?.device?'P'+(cast[i].slot+1):'CPU'
const paint=(slot:number)=>'--c:'+seats[slot].main+';--d:'+seats[slot].deep
function readOne(d:Device):Input{
 const s=seatOf(d);if(s>=0)return controllers.input(s)
 const [left,right,down,jump,hit,special,ult,dodge,taunt]=keys[d==='k0'?0:1]
 return {x:Number(held.has(right))-Number(held.has(left)),down:held.has(down),up:held.has(jump),hold:held.has(hit),holdSpecial:held.has(special),jump:taps.has(jump),hit:taps.has(hit),special:taps.has(special),ult:taps.has(ult),dodge:taps.has(dodge),taunt:taps.has(taunt)}
}
function read(i:number):Input{
 const all=devicesOf(i).map(readOne),any=(k:'up'|'down'|'hold'|'holdSpecial'|'jump'|'hit'|'special'|'ult'|'dodge'|'taunt')=>all.some(o=>o[k])
 return {x:all.find(o=>o.x)?.x??0,up:any('up'),down:any('down'),hold:any('hold'),holdSpecial:any('holdSpecial'),jump:any('jump'),hit:any('hit'),special:any('special'),ult:any('ult'),dodge:any('dodge'),taunt:any('taunt')}
}
let toastTimer=0
function toast(text:string){
 el('toast').textContent=text;el('toast').hidden=false
 clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{el('toast').hidden=true},2600)
}
const playing=(d:string)=>!menu.screen&&match.winner<0&&cast.some(e=>e.device===d)
function announce(events:PadEvent[]){
 for(const e of events){
  const d='p'+e.seat as Device,i=cast.findIndex(c=>c.device===d),who=playing(d)?tagOf(i)+': ':''
  if(e.kind==='join'){
   // The first press on the fighter screen takes a seat there. Anywhere else it just says hello.
   if(menu.screen==='fighters'&&modal.hidden&&!guide.open)menu.join(d);else toast(e.name+' connected')
   if(asleep())setTimeout(()=>{if(asleep())toast('Click or press a key once to turn the sound on')},2700)
  }
  if(e.kind==='back')toast(who+e.name+' reconnected')
  if(e.kind==='full')toast('Four controllers is the limit')
  if(e.kind==='lost'){if(playing(d))pause();menu.drop(d);toast(who+e.name+' disconnected')}
  if(e.kind==='join'||e.kind==='back'){ui('ok');rumble(livePads()[controllers.seats[e.seat]?.index??-1],.4,.6,140)}
 }
 if(events.length)menu.refresh()
}
function padMenu(){
 for(let i=0;i<controllers.seats.length;i++){
  if(!controllers.kind(i))continue
  const [dx,dy]=controllers.nav(i),hit=(...b:Button[])=>controllers.pressed(i,...b)
  if(guide.open){const g=dx<0?'left':dx>0?'right':dy<0?'up':dy>0?'down':hit('l1','l2')?'prev':hit('r1','r2')?'next':hit('east','start','share')?'back':hit('north')?'alt':'';if(g)guide.act(g);continue}
  if(hit('share')&&(modal.hidden||!modal.classList.contains('end'))){learn('p'+i as Device);continue}
  const act:Act|''=dx<0?'left':dx>0?'right':dy<0?'up':dy>0?'down':hit('south')?'ok':hit('start')?'start':hit('east')?'back':hit('north')?'alt':hit('west')?'level':''
  if(act){reader='p'+i as Device;if(modal.hidden)menu.act(act,reader);else panelAct(act)}
 }
}
// Shake whoever got hit, and more gently whoever landed it.
function feel(events:Event[]){
 for(const e of events){
  const me=padOf(e.who),them=e.other===undefined?null:padOf(e.other)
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
 const ranks=['','1st','2nd','3rd','4th']
 panel(cheer(match),'<table class="stats"><tr><th></th><th></th><th>KOs</th><th>Dealt</th></tr>'+standing(match).map(p=>'<tr class="'+(p.n===match.winner?'won':'')+'"><td>'+ranks[p.place]+'</td><td><u style="'+headStyle(p.id,p.n!==match.winner)+'"></u><b style="'+paint(p.slot)+'">'+tagOf(p.n)+'</b> '+nameOf(p)+'</td><td>'+p.kos+'</td><td>'+p.dealt+'%</td></tr>').join('')+'</table>','end')
 const w=match.players[match.winner];modal.style.setProperty('--tone',w?lookOf(w).theme.main:'#7a6cff')
 party=0;el('winner').hidden=false;drawVictory(el('winner') as HTMLCanvasElement,match,0)
}
let party=0
function tick(){
 clock+=1/60
 if(controllers.seats.some((_,i)=>controllers.pressed(i,'start'))){pause();return}
 if(count>0){
  count--
  if(count===140||count===100||count===60)beep(false)
  if(count===28)beep(true)
  // Anything pressed before "Brawl!" is ignored, but held directions carry over.
  taps.clear()
 }else{
  match.tick(match.players.map((_,i)=>cast[i]?.device?read(i):match.cpu(level,i)));taps.clear()
  react(match.events,match);burstEffects(match.events,match);play(match.events,match);feel(match.events)
  for(const e of match.events){
   if(e.kind==='deny')jolt(e.who,'deny')
   if(e.kind==='hit'||e.kind==='trample')jolt(e.who,'hurt')
   if(e.kind==='chew'&&e.other!==undefined)jolt(e.other,'hurt')
  }
 }
 stepEffects(match)
}
const jolts=[0,0,0,0]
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
 push(match.alive.length===2&&match.alive.some(p=>p.stocks===1)?1:0)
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
  const plate=el('hud').children[i],label=plate.querySelector('span')!,human=!!cast[i]?.device
  plate.classList.toggle('out',!p.stocks)
  const b=plate.querySelector('b')!;set(b,p.damage+'%');b.style.color=heat(p.damage)
  // How much harder he hits right now.
  const angry=rage(p),fury=plate.querySelector('q') as HTMLElement;fury.hidden=angry<.05||!p.stocks;set(fury,'Rage ×'+(1+rageDamage*angry).toFixed(1))
  plate.classList.toggle('raging',angry>.55&&p.stocks>0)
  if(jolts[i]&&!--jolts[i])plate.classList.remove('deny','hurt')
  const heads='<s></s>'.repeat(p.stocks),small=plate.querySelector('small')!
  if(small.innerHTML!==heads)small.innerHTML=heads
  plate.querySelector('em')!.style.width=(p.cookie?p.cookie/4.2:p.locked?Math.min(100,p.locked/speechTicks*100):p.bounce?p.bounce/bounceTicks*100:p.buff?p.buff/12:p.meter)+'%'
  plate.classList.toggle('full',p.meter>=100||!!p.buff||!!p.bounce)
  const key=kindFor(i)?roleGlyph(kindFor(i)!,'ult'):cast[i]?.device==='k1'?'L':'H'
  const text=p.locked?(p.lockKind==='speech'?'Asleep':'Stunned')+' '+Math.ceil(p.locked/60)+'s · mash!':p.bounce?'Bouncing '+Math.ceil(p.bounce/60)+'s':p.defense?'Firewall':p.cookie?'Mash to break free!':p.eaten?'Eaten!':p.buff?'🍪 '+Math.ceil(p.buff/60)+'s'+(p.ate?'':' · '+(human?'['+key+'] eat':'hungry')):p.meter>=100?reach[kit(p).ult]&&!match.inReach(p)[1].length?'Ultimate · too far':'Ultimate '+(human?'['+key+']':'ready'):plate.classList.contains('deny')?'Not ready':''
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
 if(!running&&shown&&ticks&&modal.hidden){for(let i=0;i<ticks;i++){clock+=1/60;shown.time--}draw(shown,clock,true)}
 // The winner's scene keeps moving behind the score card.
 if(ticks&&!modal.hidden&&modal.classList.contains('end')){party+=ticks/60;drawVictory(el('winner') as HTMLCanvasElement,match,party)}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
