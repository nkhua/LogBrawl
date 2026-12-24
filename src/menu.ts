import {roster,character} from './characters'
import {stages} from './stages'
import {headStyle,lookOf,paintFighter,seats} from './looks'
import {ui} from './audio'
import {glyph,type Kind} from './controllers'

// Title, fighter select and map select. Lists come straight from roster and stages.
export type Act='left'|'right'|'up'|'down'|'ok'|'back'|'alt'|'level'|'start'
// Everything that can hold a seat: two halves of the keyboard and four pads. The mouse and Enter act for whoever leads.
export type Device='k0'|'k1'|'p0'|'p1'|'p2'|'p3'|'mouse'
export type Entry={id:string,slot:number,device:Device|''} // no device means CPU
export type Choice={level:number,stage:string,cast:Entry[]}
type Screen='home'|'fighters'|'stages'|''
type Slot={kind:'human'|'cpu'|'off',device:Device|'',at:number,locked:boolean,spare:boolean} // spare: a CPU nobody asked for, first to go when a friend joins
const el=(id:string)=>document.getElementById(id)!
const levels=['Easy','Normal','Hard']
const random='random'

export function createMenu(on:{pad(seat:number):{kind?:Kind,name:string},start(c:Choice):void,preview(stage:string|null):void,options():void,toast(text:string):void,thumbs():Promise<Record<string,string>>}){
 let screen:Screen='home',level=1,map=0
 const cells=[...roster.map(c=>c.id),random],maps=[...stages.map(s=>s.id),random],dice=cells.length-1
 const empty=():Slot=>({kind:'off',device:'',at:dice,locked:false,spare:false})
 const slots:Slot[]=seats.map(empty)

 // Built once: adding to roster or stages adds a card here.
 el('roster').innerHTML=cells.map((id,i)=>'<button data-i="'+i+'">'+(id===random?'<i class="dice">?</i><b>Random</b>':'<i style="'+headStyle(id)+'"></i><b>'+character(id).name+'</b>')+'<u></u></button>').join('')
 el('slots').innerHTML=seats.map((s,i)=>'<div class="card" id="slot'+i+'" style="--c:'+s.main+';--d:'+s.deep+'"><canvas width="420" height="420"></canvas><em></em><div class="who"><h2></h2><p></p><dl></dl></div><strong>Ready!</strong><nav>'
  +(['human','cpu','off'] as const).map(k=>'<button data-kind="'+k+'">'+{human:'Player',cpu:'CPU',off:'Off'}[k]+'</button>').join('')+'</nav></div>').join('')
 el('maps').innerHTML=maps.map((id,i)=>{
  const s=stages.find(s=>s.id===id)
  return '<button data-i="'+i+'"><i'+(s?' data-map="'+s.id+'"':' class="dice"')+'>'+(s?'':'?')+'</i><b'+(s&&s.name.length>18?' style="font-size:.74em;line-height:1.6"':'')+'>'+(s?s.name:'Random')+'</b></button>'
 }).join('')
 const mapColumns=maps.length<=4?maps.length:Math.ceil(maps.length/2),columns=cells.length<=9?cells.length:Math.ceil(cells.length/2)
 el('roster').style.setProperty('--n',String(columns))
 el('maps').style.setProperty('--n',String(mapColumns))

 // ---- Who is playing
 const humans=()=>slots.filter(s=>s.kind==='human'),active=()=>slots.filter(s=>s.kind!=='off')
 const ready=()=>active().length>1&&active().every(s=>s.locked)
 const lead=()=>slots.findIndex(s=>s.kind==='human')
 const waiting=()=>slots.findIndex(s=>s.kind==='cpu'&&!s.locked)
 const seatOf=(d:Device)=>slots.findIndex(s=>s.kind==='human'&&s.device===d)
 const padNumber=(d:string)=>d[0]==='p'?Number(d[1]):-1
 const nameOf=(d:Device|'')=>d==='k0'?'WASD keys':d==='k1'?'Arrow keys':d?on.pad(padNumber(d)).name||'Pad unplugged':''
 const kindOf=(d:Device|'')=>d&&padNumber(d)>=0?on.pad(padNumber(d)).kind:undefined
 // A match needs two. If someone leaves, a CPU keeps the seat warm.
 function fill(){if(active().length<2){const s=slots.find(s=>s.kind==='off')!;Object.assign(s,empty(),{kind:'cpu',spare:true})}}
 function fresh(i:number){for(let n=0;n<dice;n++){const at=(i+n)%dice;if(!slots.some((s,j)=>j!==i&&s.kind==='human'&&s.at===at))return at}return 0}
 function sit(i:number,device:Device|''){Object.assign(slots[i],{kind:'human',device,locked:false,spare:false,at:fresh(i)})}
 function join(device:Device){
  const at=[(s:Slot)=>s.kind==='human'&&!s.device,(s:Slot)=>s.spare,(s:Slot)=>s.kind==='off',(s:Slot)=>s.kind==='cpu'].map(f=>slots.findIndex(f)).find(i=>i>=0)??-1
  if(at<0){on.toast('All four spots are taken');ui('deny');return}
  sit(at,device);ui('ok');on.toast(nameOf(device)+': you are Player '+(at+1));draw()
 }
 function leave(i:number){Object.assign(slots[i],empty());fill();draw()}
 function set(i:number,kind:Slot['kind']){
  if(slots[i].kind===kind)return
  if(slots[i].kind==='human'&&humans().length===1){on.toast('Somebody has to play');ui('deny');return}
  if(kind==='human'){
   sit(i,'');const free=(['k0','k1'] as Device[]).find(d=>seatOf(d)<0)
   on.toast('Player '+(i+1)+': press any button on a controller'+(free?', or '+(free==='k0'?'F':'J')+' on the keyboard':''))
  }else{Object.assign(slots[i],empty(),{kind});fill()}
  ui('ok');draw()
 }
 // One button for everything: adds CPUs until the match is full, then clears them out again.
 function addCpu(){
  const s=slots.find(s=>s.kind==='off')
  if(s)Object.assign(s,empty(),{kind:'cpu'})
  else for(const c of slots)if(c.kind==='cpu')Object.assign(c,empty())
  fill();ui('ok');draw()
 }
 function cycleLevel(){level=(level+1)%levels.length;ui('move');draw()}
 function lock(i:number){
  const s=slots[i];if(s.locked)return
  if(cells[s.at]===random)s.at=Math.floor(Math.random()*dice)
  s.locked=true;ui('ok');draw()
 }

 // ---- Screens
 function show(next:Screen){
  screen=next
  for(const id of ['home','fighters','stages'])el(id).hidden=id!==next
  if(next==='home')el('play').focus();else(document.activeElement as HTMLElement|null)?.blur()
  if(next==='stages'){
   void on.thumbs().then(t=>{for(const i of el('maps').querySelectorAll<HTMLElement>('[data-map]'))i.style.backgroundImage='url('+t[i.dataset.map!]+')';if(screen==='stages')on.preview(maps[map]===random?null:maps[map])})
   drawMaps()
  }else on.preview(null)
  if(next==='fighters')draw()
 }
 const key=(k:Kind,b:'south'|'east'|'north'|'west'|'start'|'share')=>'<kbd>'+glyph(k,b)+'</kbd>'
 // Hints speak the language of whatever the leader is holding.
 const leader=()=>kindOf(slots[lead()]?.device??'')
 const painted:string[]=[]
 function draw(){
  const chips=slots.map((s,i)=>s.kind==='human'&&(s.device||s.locked)||s.kind==='cpu'&&(s.locked||i===waiting()&&slots[lead()]?.locked)?s.at:-1)
  for(const b of el('roster').children as HTMLCollectionOf<HTMLElement>){
   const here=chips.flatMap((at,i)=>at===Number(b.dataset.i)?[i]:[])
   b.classList.toggle('on',here.length>0)
   b.style.boxShadow=here.map((i,n)=>'0 0 0 '+(n+1)*.34+'cqw '+seats[i].main).join()
   b.querySelector('u')!.innerHTML=here.map(i=>'<s style="background:'+seats[i].main+'">'+(slots[i].kind==='cpu'?'CPU':'P'+(i+1))+'</s>').join('')
  }
  slots.forEach((s,i)=>{
   const card=el('slot'+i),c=s.kind==='off'||cells[s.at]===random?null:character(cells[s.at]),open=s.kind==='human'&&!s.device
   card.className='card '+s.kind+(s.locked?' ready':'')+(open?' open':'')+(s.kind==='cpu'&&!s.locked&&i===waiting()&&slots[lead()]?.locked?' picking':'')+(s.kind!=='off'&&!c?' mystery':'')
   card.querySelector('em')!.textContent=s.kind==='off'?'':s.kind==='cpu'?'CPU · '+levels[level]:'P'+(i+1)+(s.device?' · '+nameOf(s.device):'')
   card.querySelector('h2')!.textContent=s.kind==='off'?'Empty':open?'Press a button':c?c.name:'Random'
   card.querySelector('p')!.innerHTML=s.kind==='off'?'Press any button to join':open?'Pad or keyboard':c?c.trait+'<br><small>Ultimate: '+c.ultName+'</small>':'Anyone could turn up'
   card.querySelector('dl')!.innerHTML=c&&!open?Object.entries(c.bars).map(([k,v])=>'<dt>'+k+'</dt><dd><s style="width:'+v*20+'%"></s></dd>').join(''):''
   const canvas=card.querySelector('canvas')!,want=c&&!open?c.id+s.locked:''
   if(painted[i]!==want){painted[i]=want;if(c&&!open)paintFighter(canvas,c.id,s.locked);else{canvas.dataset.show='';canvas.getContext('2d')!.clearRect(0,0,canvas.width,canvas.height)}}
   card.style.setProperty('--tone',c&&!open?lookOf({id:c.id}).panel:seats[i].deep)
   for(const b of card.querySelectorAll<HTMLElement>('nav button'))b.classList.toggle('on',b.dataset.kind===s.kind)
  })
  const k=leader(),done=ready(),mine=slots[lead()]
  el('level').hidden=!slots.some(s=>s.kind==='cpu');el('level').textContent='CPU level: '+levels[level]
  el('ask').textContent=done?'Ready to brawl':mine?.locked&&waiting()>=0?'Pick for CPU '+(waiting()+1):humans().length>1?'Choose your fighters':'Choose your fighter'
  el('go').hidden=!done;el('go').innerHTML='Ready! '+(k?key(k,'south'):'<kbd>F</kbd>')+' Pick a map'
  el('keys').innerHTML=(k?key(k,'south')+'pick'+key(k,'east')+'back'+key(k,'north')+'add CPU'+key(k,'west')+'CPU level'+key(k,'share')+'controls':mine?.device==='k1'?'<kbd>←</kbd><kbd>→</kbd> move <kbd>J</kbd> pick <kbd>K</kbd> back <kbd>I</kbd> add CPU <kbd>O</kbd> CPU level <kbd>C</kbd> controls':'<kbd>A</kbd><kbd>D</kbd> move <kbd>F</kbd> pick <kbd>G</kbd> back <kbd>R</kbd> add CPU <kbd>T</kbd> CPU level <kbd>C</kbd> controls')
   +(slots.some(s=>s.kind!=='human')?' <i>Friends join by pressing any button on a controller'+(seatOf('k1')<0?', or J':seatOf('k0')<0?', or F':'')+'</i>':'')
 }
 function drawMaps(){
  for(const b of el('maps').children)b.classList.toggle('on',Number((b as HTMLElement).dataset.i)===map)
  const s=stages.find(s=>s.id===maps[map]),k=leader()
  el('mapname').textContent=s?s.name:'Random';el('mapinfo').textContent=s?s.blurb:'Could be anywhere.'
  el('mapkeys').innerHTML=k?'Move'+key(k,'south')+'fight'+key(k,'east')+'back':'<kbd>A</kbd><kbd>D</kbd> move <kbd>F</kbd> fight <kbd>G</kbd> back'
  el('stages').classList.toggle('mystery',!s);on.preview(s?s.id:null)
 }
 function go(){
  if(maps[map]===random){map=Math.floor(Math.random()*(maps.length-1));drawMaps()}
  ui('ok');screen=''
  for(const id of ['home','fighters','stages'])el(id).hidden=true
  on.start({level,stage:maps[map],cast:slots.flatMap((s,slot)=>s.kind==='off'?[]:[{id:cells[s.at],slot,device:s.kind==='human'?s.device:''}])})
 }
 // Whoever starts the game takes the first seat. A mouse click leaves it open for the first button pressed.
 function play(device:Device){
  slots.forEach(s=>Object.assign(s,empty()));sit(0,device==='mouse'?'':device);fill();ui('ok');show('fighters')
 }
 function step(list:string[],from:number,act:Act,columns:number){
  const by=act==='left'?-1:act==='right'?1:act==='up'?-columns:act==='down'?columns:0,to=from+by
  if(Math.abs(by)===1)return (to+list.length)%list.length
  return to>=0&&to<list.length?to:from
 }

 function choose(a:Act,device:Device){
  if(a==='alt'){addCpu();return}
  if(a==='level'){cycleLevel();return}
  let i=device==='mouse'?lead():seatOf(device)
  if(i<0){
   const open=slots.findIndex(s=>s.kind==='human'&&!s.device)
   if(open>=0&&a!=='back'){sit(open,device);i=open;if(a==='ok'||a==='start'){ui('ok');draw();return}}
   else if(a==='ok'||a==='start'){join(device);return}
   // A lone player can use either side of the keyboard to look around.
   else if(device[0]==='k'&&humans().length===1||a==='back')i=lead()
   else return
  }
  const s=slots[i]
  if(device==='mouse'&&!s.device&&a!=='back')s.device=seatOf('k0')<0?'k0':'k1'
  const mine=!s.locked?i:i===lead()?waiting():-1
  if(a==='start'){
   if(ready()){ui('ok');show('stages');return}
   // Skip ahead: any CPUs still undecided pick for themselves.
   if(humans().every(h=>h.locked))slots.forEach((c,n)=>{if(c.kind==='cpu')lock(n)});else lock(i)
  }else if(a==='ok'){
   if(mine>=0)lock(mine);else if(ready()){ui('ok');show('stages')}
  }else if(a==='back'){
   ui('move')
   // Undo the most recent pick this player controls, then step out.
   const picked=i===lead()?slots.map((c,n)=>c.kind==='cpu'&&c.locked?n:-1).filter(n=>n>=0).pop()??-1:-1
   if(picked>=0)slots[picked].locked=false
   else if(s.locked)s.locked=false
   else if(i!==lead()){leave(i);on.toast('Player '+(i+1)+' left');return}
   else{show('home');return}
   draw()
  }else if(mine>=0){slots[mine].at=step(cells,slots[mine].at,a,columns);ui('move');draw()}
 }
 function act(a:Act,device:Device){
  if(screen==='home'){
   const all=[...el('home').querySelectorAll<HTMLButtonElement>('button')],now=all.indexOf(document.activeElement as HTMLButtonElement)
   if(a==='ok'||a==='start'){if(now>0)all[now].click();else play(device)}
   else if(a!=='back'&&a!=='alt'&&a!=='level'){all[now<0?0:(now+1)%all.length].focus();ui('move')}
  }else if(screen==='fighters')choose(a,device)
  else if(screen==='stages'){
   if(a==='ok'||a==='start')go()
   else if(a==='back'){ui('move');show('fighters')}
   else if(a!=='alt'&&a!=='level'){map=step(maps,map,a,mapColumns);ui('move');drawMaps()}
  }
 }

 // ---- Mouse
 el('play').onclick=()=>play('mouse')
 el('options').onclick=()=>{ui('ok');on.options()}
 el('go').onclick=()=>{ui('ok');show('stages')}
 el('level').onclick=e=>{cycleLevel();(e.currentTarget as HTMLElement).blur()}
 for(const b of document.querySelectorAll<HTMLElement>('.back'))b.onclick=()=>act('back','mouse')
 for(const b of el('roster').children as HTMLCollectionOf<HTMLElement>){
  const i=Number(b.dataset.i),point=()=>{const l=lead(),s=slots[l];if(!s)return null;return s.locked?slots[waiting()]??null:s}
  b.onclick=()=>{const s=point();b.blur();if(!s)return;if(s.kind==='human'&&!s.device)s.device=seatOf('k0')<0?'k0':'k1';s.at=i;lock(slots.indexOf(s))}
  b.onpointerenter=e=>{if(e.pointerType!=='mouse')return;const s=point();if(s&&s.at!==i&&(s.device||s.kind==='cpu')){s.at=i;ui('move');draw()}}
 }
 slots.forEach((s,i)=>{
  const card=el('slot'+i)
  for(const b of card.querySelectorAll<HTMLElement>('nav button'))b.onclick=e=>{e.stopPropagation();b.blur();set(i,b.dataset.kind as Slot['kind'])}
  // Click a card to pick it again, or an empty one to add a CPU.
  card.onclick=()=>{if(s.kind==='off')set(i,'cpu');else if(s.locked&&(s.kind==='cpu'||i===lead())){s.locked=false;ui('move');draw()}}
 })
 for(const b of el('maps').children as HTMLCollectionOf<HTMLElement>){
  const i=Number(b.dataset.i)
  b.onclick=()=>{map=i;drawMaps();go()}
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&map!==i){map=i;ui('move');drawMaps()}}
 }
 show('home')
 return {act,join,get screen(){return screen},home:()=>show('home'),
  // Back to the fighter screen with the same line-up, ready to change.
  fighters(){for(const s of slots)s.locked=false;show('fighters')},
  refresh(){if(screen==='fighters')draw();else if(screen==='stages')drawMaps()},
  drop(device:Device){const i=seatOf(device);if(screen==='fighters'&&i>=0){if(humans().length>1)leave(i);else{slots[i].device='';slots[i].locked=false;draw()}}}}
}
