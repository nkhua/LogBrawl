import {roster,character} from './characters'
import {stages} from './stages'
import {headStyle,lookOf,paintFighter} from './looks'
import {ui} from './audio'
import {glyph,type Kind} from './controllers'

// Title, fighter select and map select. Lists come straight from roster and stages.
export type Act='left'|'right'|'up'|'down'|'ok'|'back'|'alt'
export type Choice={solo:boolean,level:number,fighters:[string,string],stage:string}
type Screen='home'|'fighters'|'stages'|''
const el=(id:string)=>document.getElementById(id)!
const levels=['Easy','Normal','Hard']
const random='random'

export function createMenu(on:{pad(i:number):{kind?:Kind,name:string},start(c:Choice):void,preview(stage:string|null):void,controls():void,sound():boolean,music():boolean,thumbs():Promise<Record<string,string>>}){
 let screen:Screen='home',timer=0
 const choice:Choice={solo:true,level:1,fighters:['sam','ip'],stage:stages[0].id}
 const cells=[...roster.map(c=>c.id),random],maps=[...stages.map(s=>s.id),random]
 const at=[0,Math.min(1,roster.length-1)],locked=[false,false]
 let map=0

 // Built once: adding to roster or stages adds a card here.
 el('roster').innerHTML=cells.map(id=>id===random
  ?'<button data-i="'+(cells.length-1)+'"><i class="dice">?</i><b>Random</b></button>'
  :'<button data-i="'+cells.indexOf(id)+'"><i style="'+headStyle(id)+'"></i><b>'+character(id).name+'</b></button>').join('')
 el('maps').innerHTML=maps.map((id,i)=>{
  const s=stages.find(s=>s.id===id)
  return '<button data-i="'+i+'"><i'+(s?' data-map="'+s.id+'"':' class="dice"')+'>'+(s?'':'?')+'</i><b>'+(s?s.name:'Random')+'</b></button>'
 }).join('')
 const mapColumns=maps.length<=4?maps.length:Math.ceil(maps.length/2)
 const columns=cells.length<=4?cells.length:cells.length<=8?4:5
 el('roster').style.setProperty('--n',String(columns))
 el('maps').style.setProperty('--n',String(mapColumns))

 function show(next:Screen){
  screen=next;clearTimeout(timer)
  for(const id of ['home','fighters','stages'])el(id).hidden=id!==next
  if(next==='home')el('solo').focus();else(document.activeElement as HTMLElement|null)?.blur()
  if(next==='stages'){
   void on.thumbs().then(t=>{for(const i of el('maps').querySelectorAll<HTMLElement>('[data-map]'))i.style.backgroundImage='url('+t[i.dataset.map!]+')';if(screen==='stages')on.preview(maps[map]===random?null:maps[map])})
   drawMaps()
  }else on.preview(null)
  if(next==='fighters')drawFighters()
  drawHome()
 }
 const any=()=>on.pad(0).kind??on.pad(1).kind
 const key=(k:Kind,b:'south'|'east'|'north'|'share')=>'<kbd>'+glyph(k,b)+'</kbd>'
 function drawHome(){
  const names=[0,1].map(i=>on.pad(i).name&&'<b class="'+(i?'blue':'')+'">P'+(i+1)+'</b> '+on.pad(i).name).filter(Boolean)
  el('padline').innerHTML=names.length?names.join(' &nbsp; ')+(names.length<2?' &nbsp; Second player: press any button on another pad':''):'Controller? Connect it by Bluetooth or USB, then press any button.'
  const k=any();el('mapkeys').innerHTML=k?'Move'+key(k,'south')+'fight'+key(k,'east')+'back':'<kbd>A</kbd><kbd>D</kbd> move <kbd>F</kbd> fight <kbd>G</kbd> back'
 }
 // Whose turn it is: with one human, P1 picks for the CPU after themselves.
 const active=()=>locked[0]?1:0
 function drawFighters(){
  for(const b of el('roster').children){
   const i=Number((b as HTMLElement).dataset.i),one=at[0]===i,two=at[1]===i&&(!choice.solo||locked[0])
   b.classList.toggle('one',one);b.classList.toggle('two',two)
  }
  for(const i of [0,1]){
   const side=el('side'+i),id=cells[at[i]],waiting=choice.solo&&i===1&&!locked[0],c=id===random?null:character(id)
   side.classList.toggle('ready',locked[i]);side.classList.toggle('waiting',waiting)
   const pad=on.pad(i).name
   side.querySelector('em')!.textContent=(i?choice.solo?'CPU':'Player 2':'Player 1')+(pad&&!(i&&choice.solo)?' · '+pad:'')
   side.querySelector('h2')!.textContent=c?c.name:'Random'
   side.querySelector('p')!.textContent=c?c.title:'Anyone could turn up'
   const canvas=side.querySelector('canvas')!
   if(c)paintFighter(canvas,c.id,locked[i]);else canvas.getContext('2d')!.clearRect(0,0,canvas.width,canvas.height)
   side.classList.toggle('mystery',!c)
   side.style.setProperty('--tone',c?lookOf({id:c.id}).panel:'#7a6cff')
   side.querySelector('dl')!.innerHTML=c?Object.entries(c.bars).map(([k,v])=>'<dt>'+k+'</dt><dd><s style="width:'+v*20+'%"></s></dd>').join('')+'<dt>ultimate</dt><dd class="text">'+c.ultName+'</dd>':''
  }
  el('level').hidden=!choice.solo;el('level').textContent='CPU level: '+levels[choice.level]
  el('ask').textContent=choice.solo?locked[0]?'Choose your opponent':'Choose your fighter':'Choose your fighters'
  const k0=on.pad(0).kind,k1=on.pad(1).kind,k=any()
  const hint=(i:number,kind:Kind|undefined)=>'<b class="'+(i?'blue':'')+'">P'+(i+1)+'</b> '+(kind?key(kind,'south')+'pick'+key(kind,'east')+'undo':i?'<kbd>←</kbd><kbd>→</kbd> <kbd>J</kbd> pick <kbd>K</kbd> undo':'<kbd>A</kbd><kbd>D</kbd> <kbd>F</kbd> pick <kbd>G</kbd> undo')
  el('keys').innerHTML=k?choice.solo?key(k,'south')+'pick'+key(k,'east')+'back'+key(k,'north')+'CPU level':hint(0,k0)+' &nbsp; '+hint(1,k1)+(k0&&k1?' &nbsp; '+key(k,'share')+'swap pads':''):choice.solo?'<kbd>A</kbd><kbd>D</kbd> move <kbd>F</kbd> pick <kbd>G</kbd> back <kbd>R</kbd> CPU level'
   :'<b>P1</b> <kbd>A</kbd><kbd>D</kbd> <kbd>F</kbd> pick <kbd>G</kbd> undo &nbsp; <b class="blue">P2</b> <kbd>←</kbd><kbd>→</kbd> <kbd>J</kbd> pick <kbd>K</kbd> undo'
 }
 function drawMaps(){
  for(const b of el('maps').children)b.classList.toggle('on',Number((b as HTMLElement).dataset.i)===map)
  const s=stages.find(s=>s.id===maps[map])
  el('mapname').textContent=s?s.name:'Random';el('mapinfo').textContent=s?s.blurb:'Could be anywhere.'
  el('stages').classList.toggle('mystery',!s);on.preview(s?s.id:null)
 }
 const roll=(list:string[])=>Math.floor(Math.random()*(list.length-1))
 function lock(i:number){
  if(locked[i])return
  if(cells[at[i]]===random)at[i]=roll(cells)
  locked[i]=true;choice.fighters[i]=cells[at[i]];ui('ok');drawFighters()
  if(locked[0]&&locked[1])timer=window.setTimeout(()=>show('stages'),650)
 }
 function back(i:number){
  clearTimeout(timer);ui('move')
  // Undo the most recent pick this player controls, then leave.
  const slot=choice.solo?locked[1]?1:locked[0]?0:-1:locked[i]?i:-1
  if(slot<0){show('home');return}
  locked[slot]=false;drawFighters()
 }
 function go(){
  if(maps[map]===random){map=roll(maps);drawMaps()}
  choice.stage=maps[map];ui('ok');screen=''
  for(const id of ['home','fighters','stages'])el(id).hidden=true
  on.start({...choice,fighters:[...choice.fighters]})
 }
 function step(list:string[],from:number,act:Act,columns:number){
  const by=act==='left'?-1:act==='right'?1:act==='up'?-columns:act==='down'?columns:0,to=from+by
  if(Math.abs(by)===1)return (to+list.length)%list.length
  return to>=0&&to<list.length?to:from
 }
 function open(solo:boolean){choice.solo=solo;locked[0]=locked[1]=false;ui('ok');show('fighters')}
 function level(){choice.level=(choice.level+1)%3;ui('move');drawFighters()}
 el('solo').onclick=()=>open(true)
 el('local').onclick=()=>open(false)
 el('controls').onclick=()=>{ui('ok');on.controls()}
 const label=(muted:boolean)=>{el('sound').textContent='Sound: '+(muted?'off':'on')}

 const tunes=(quiet:boolean)=>{el('tunes').textContent='Music: '+(quiet?'off':'on')}
 el('tunes').onclick=()=>{tunes(on.music());ui('ok')}
 el('sound').onclick=()=>{label(on.sound());ui('ok')}
 el('level').onclick=e=>{level();(e.currentTarget as HTMLElement).blur()}
 for(const b of document.querySelectorAll<HTMLElement>('.back'))b.onclick=()=>act('back',locked[1]?1:0)
 for(const b of el('roster').children as Iterable<HTMLElement>&HTMLCollection){
  const i=Number((b as HTMLElement).dataset.i)
  ;(b as HTMLElement).onclick=()=>{const s=active();if(locked[s])return;at[s]=i;lock(s);(b as HTMLElement).blur()}
  ;(b as HTMLElement).onpointerenter=e=>{if(e.pointerType!=='mouse')return;const s=active();if(!locked[s]&&at[s]!==i){at[s]=i;ui('move');drawFighters()}}
 }
 for(const b of el('maps').children){
  const i=Number((b as HTMLElement).dataset.i)
  ;(b as HTMLElement).onclick=()=>{map=i;drawMaps();go()}
  ;(b as HTMLElement).onpointerenter=e=>{if((e as PointerEvent).pointerType==='mouse'&&map!==i){map=i;ui('move');drawMaps()}}
 }
 function act(a:Act,who:number){
  if(screen==='home'){
   const all=[...el('actions').querySelectorAll<HTMLButtonElement>('button')],now=all.indexOf(document.activeElement as HTMLButtonElement)
   if(a==='ok')(all[now]??all[0]).click()
   else if(a!=='back'&&a!=='alt'){const by=a==='up'||a==='left'?-1:1;all[now<0?0:(now+by+all.length)%all.length].focus();ui('move')}
  }else if(screen==='fighters'){
   const s=choice.solo?active():who
   if(a==='ok')lock(s)
   else if(a==='back')back(who)
   else if(a==='alt'){if(choice.solo)level()}
   else if(!locked[s]){at[s]=step(cells,at[s],a,columns);ui('move');drawFighters()}
  }else if(screen==='stages'){
   if(a==='ok')go()
   else if(a==='back'){locked[0]=locked[1]=false;ui('move');show('fighters')}
   else if(a!=='alt'){map=step(maps,map,a,mapColumns);ui('move');drawMaps()}
  }
 }
 show('home')
 return {act,label,tunes,refresh(){drawHome();if(screen==='fighters')drawFighters()},get screen(){return screen},home:()=>show('home'),fighters(){locked[0]=locked[1]=false;show('fighters')},
  twoHumans:()=>!choice.solo,nextUnlocked:()=>locked[0]?1:0}
}
