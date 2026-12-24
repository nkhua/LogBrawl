import {roster,character} from './characters'
import {fighter,reach} from './game'
import {poseFor} from './motion'
import {atlases,fit,headStyle,lookOf,paintFighter,picture,stamp,unitOf} from './looks'
import {ui} from './audio'
import type {Kind} from './controllers'
import type {MoveId} from './moves'

// How to play: a labelled picture of whatever you are holding, a move list for every fighter, and how combos work.
// Opens over any screen. Everything about moves is read from the game's own data, so it can't go out of date.
type Pad='ps'|'xbox'|'keys'
type Act='left'|'right'|'up'|'down'|'ok'|'back'|'alt'|'level'|'start'|'prev'|'next'
const el=(id:string)=>document.getElementById(id)!
const tabs=['Controls','Moves','Combos'],pads:Pad[]=['ps','xbox','keys'],padNames={ps:'PS5',xbox:'Xbox',keys:'Keyboard'}
type Name='jump'|'attack'|'dash'|'ult'|'dodge'|'taunt'
const label:Record<Pad,Record<Name,string>>={
 ps:{jump:'✕',attack:'□',dash:'○',ult:'△',dodge:'R1',taunt:'L1'},xbox:{jump:'A',attack:'X',dash:'B',ult:'Y',dodge:'RB',taunt:'LB'},keys:{jump:'W',attack:'F',dash:'G',ult:'H',dodge:'R',taunt:'T'}}
const tint:Record<Pad,Record<Name,string>>={
 ps:{jump:'#8db4ff',attack:'#ff9fdc',dash:'#ff7a7a',ult:'#5fe3ae',dodge:'#fff',taunt:'#fff'},
 xbox:{jump:'#7be06a',attack:'#6db3ff',dash:'#ff7a7a',ult:'#ffd64a',dodge:'#fff',taunt:'#fff'},
 keys:{jump:'#8db4ff',attack:'#ff9fdc',dash:'#ff9a6a',ult:'#ffd64a',dodge:'#8ff0d0',taunt:'#d9c4ff'}}
let pad:Pad='ps',tab=0,who=0,after:(()=>void)|undefined

// ---- Buttons as they look on the thing you are holding. '>' '^' 'v' are directions, 'air' means off the ground.
function chip(b:string){
 if(b==='air')return '<i class="air">air</i>'
 const way=({'>':pad==='keys'?'D':'→','^':pad==='keys'?'W':'↑','v':pad==='keys'?'S':'↓'} as Record<string,string>)[b]
 if(way)return '<kbd class="way">'+way+'</kbd>'
 const n=b.replace('…','') as Name;return '<kbd style="background:'+tint[pad][n]+'"'+(pad==='keys'?'':' class="round"')+'>'+label[pad][n]+'</kbd>'+(b.endsWith('…')?'<i class="air">hold</i>':'')
}
const chips=(list:string)=>'<span class="chips">'+list.split(' ').map(s=>s.split('+').map(chip).join('')).join('<s>›</s>')+'</span>'

// ---- The controller
const shapes:Record<string,string>={ult:'M0-12L12 9H-12Z',dash:'M11 0A11 11 0 1 1 -11 0A11 11 0 1 1 11 0',jump:'M-9-9L9 9M9-9L-9 9',attack:'M-10-10H10V10H-10Z'}
function controller(){
 const x=pad==='xbox',t=tint[pad],l=label[pad],stick=x?[590,235]:[690,340],cross=x?[690,340]:[590,235]
 const face:[Name,number,number][]=[['ult',1010,187],['dash',1058,235],['jump',1010,283],['attack',962,235]]
 const knob=(cx:number,cy:number)=>`<circle cx="${cx}" cy="${cy}" r="50" fill="#120f22"/><circle cx="${cx}" cy="${cy}" r="37" fill="url(#top)" stroke="#120f22" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="24" fill="#4c4668"/>`
 const wire=(d:string,c='#fff')=>`<path d="${d}" fill="none" stroke="#120f22" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`
 const say=(x:number,y:number,side:'start'|'end'|'middle',key:string,head:string,more='',c='#fff')=>`<text x="${x}" y="${y}" text-anchor="${side}" class="h"><tspan fill="${c==='#fff'?'#ffd23c':c}">${key}</tspan><tspan dx="12">${head}</tspan></text>`+(more?`<text x="${x}" y="${y+28}" text-anchor="${side}" class="m">${more}</text>`:'')
 return `<svg viewBox="0 -14 1640 620" id="device"><defs><linearGradient id="shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x?'#5a5672':'#ffffff'}"/><stop offset="1" stop-color="${x?'#2b2840':'#c9c4dc'}"/></linearGradient><linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d769c"/><stop offset="1" stop-color="#3a3554"/></linearGradient></defs>
 <g stroke="#120f22" stroke-width="8" fill="url(#top)">${[520,950].map(a=>`<rect x="${a+12}" y="78" width="106" height="52" rx="16"/><rect x="${a}" y="106" width="130" height="50" rx="16"/>`).join('')}</g>
 <path d="M560 150C620 118 980 118 1040 150C1110 175 1170 380 1180 470C1186 545 1108 560 1068 500C1040 455 1010 412 960 407L640 407C590 412 560 455 532 500C492 560 414 545 420 470C430 380 490 175 560 150Z" fill="url(#shell)" stroke="#120f22" stroke-width="10"/>
 <g transform="translate(800 235)"><circle r="44" fill="#f0b45c" stroke="#542a18" stroke-width="8"/><circle r="28" fill="none" stroke="#a9632c" stroke-width="6"/><circle r="12" fill="none" stroke="#a9632c" stroke-width="6"/></g>
 <rect x="644" y="168" width="20" height="36" rx="10" fill="#4c4668" stroke="#120f22" stroke-width="5"/><rect x="936" y="168" width="20" height="36" rx="10" fill="#4c4668" stroke="#120f22" stroke-width="5"/>
 <path d="M${cross[0]-17} ${cross[1]-50}h34v33h33v34h-33v33h-34v-33h-33v-34h33z" fill="url(#top)" stroke="#120f22" stroke-width="7" stroke-linejoin="round"/>${knob(stick[0],stick[1])}${knob(910,340)}
 ${wire('M548 104H400')}${wire('M520 140H462L430 196H400')}${wire(x?'M540 235H474L430 300H400':'M553 235H474L430 300H400')}${wire(x?'M653 344L570 420H400':'M641 350L570 420H400')}
 ${wire('M1052 104H1200')}${wire('M1034 187H1168L1186 186H1200',t.ult)}${wire('M1082 235H1150L1176 268H1200',t.dash)}${wire('M1030 299L1078 350H1200',t.jump)}${wire('M964 260V384L1012 432H1200',t.attack)}${wire('M930 386L1000 514H1200')}
 ${wire('M654 168V72')}${wire('M946 168V72')}
 ${face.map(([n,cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="25" fill="#211d33" stroke="#120f22" stroke-width="6"/>${x?`<text x="${cx}" y="${cy+11}" text-anchor="middle" class="f" style="fill:${t[n]}">${l[n]}</text>`:`<path d="${shapes[n]}" transform="translate(${cx} ${cy})" fill="none" stroke="${t[n]}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`}`).join('')}
 <g class="b"><text x="585" y="99" text-anchor="middle">${x?'LT':'L2'}</text><text x="585" y="137" text-anchor="middle">${l.taunt}</text><text x="1015" y="99" text-anchor="middle">${x?'RT':'R2'}</text><text x="1015" y="137" text-anchor="middle">${l.dodge}</text></g>
 ${say(385,100,'end',x?'LT':'L2','Dodge','Same as '+l.dodge)}${say(385,192,'end',l.taunt,'Taunt','Rude, but free')}
 ${x?say(385,296,'end','Left stick','Move','Down drops through platforms')+say(385,416,'end','D-pad','Move','Same as the stick'):say(385,296,'end','D-pad','Move','Same as the stick')+say(385,416,'end','Left stick','Move','Down drops through platforms')}
 ${say(1215,100,'start',l.dodge+' '+(x?'RT':'R2'),'Dodge','Add a direction to roll')}${say(1215,182,'start',l.ult,'Ultimate','When your bar is full',t.ult)}${say(1215,264,'start',l.dash,'Dash','In the air: your recovery',t.dash)}
 ${say(1215,346,'start',l.jump,'Jump','Again in the air for another',t.jump)}${say(1215,428,'start',l.attack,'Attack','Aim it with the stick, hold to charge',t.attack)}${say(1215,510,'start','Right stick','Quick smash','Flick to attack that way')}
 ${say(654,28,'middle',x?'View':'Create','','Open this page')}${say(946,28,'middle',x?'Menu':'Options','','Pause')}</svg>`
}
function keyboard(){
 const t=tint.keys,cap=(x:number,y:number,k:string,does:string,c='#fff')=>`<g transform="translate(${x} ${y})"><rect y="8" width="100" height="100" rx="16" fill="#120f22"/><rect width="100" height="100" rx="16" fill="${c}" stroke="#120f22" stroke-width="7"/><text x="50" y="52" text-anchor="middle" class="k">${k}</text><text x="50" y="82" text-anchor="middle" class="d">${does}</text></g>`
 const w='#e9e4f7'
 return `<svg viewBox="0 0 1600 590" id="device">
 <text x="60" y="64" class="h"><tspan fill="#ff6b7a">Left hand side</tspan></text><text x="850" y="64" class="h"><tspan fill="#5ccaff">Right hand side</tspan></text>
 ${cap(142,96,'W','Jump',t.jump)}${cap(362,96,'R','Dodge',t.dodge)}${cap(472,96,'T','Taunt',t.taunt)}${cap(60,210,'A','Left',w)}${cap(170,210,'S','Down',w)}${cap(280,210,'D','Right',w)}${cap(390,210,'F','Attack',t.attack)}${cap(500,210,'G','Dash',t.dash)}${cap(610,210,'H','Ultimate',t.ult)}
 ${cap(932,96,'I','Dodge',t.dodge)}${cap(1042,96,'O','Taunt',t.taunt)}${cap(850,210,'J','Attack',t.attack)}${cap(960,210,'K','Dash',t.dash)}${cap(1070,210,'L','Ultimate',t.ult)}${cap(1330,96,'↑','Jump',t.jump)}${cap(1220,210,'←','Left',w)}${cap(1330,210,'↓','Down',w)}${cap(1440,210,'→','Right',w)}
 ${cap(60,396,'Esc','Pause',w)}${cap(170,396,'C','Help',w)}${cap(280,396,'M','Sound',w)}${cap(390,396,'N','Music',w)}
 <text x="560" y="424" class="h">Add a direction</text><text x="560" y="456" class="m">Direction + Attack gives a different move. Direction + Dodge rolls.</text>
 <text x="560" y="506" class="h">On your own?</text><text x="560" y="538" class="m">Both sides work, so use whichever feels better. Two people can share one keyboard.</text></svg>`
}

// ---- Moves
const cards:[MoveId,string,string][]=[['jab1','attack attack attack','Quick string'],['heavy','>+attack…','Knocks people out'],['low','v+attack','Pops them up'],['dash','dash','Starts combos'],
 ['nair','air+attack','Safe and quick'],['uair','air+^+attack','Juggles above you'],['dair','air+v+attack','Spikes them down'],['up','air+dash','Gets you back']]
const extra:Record<string,[string,string]>={nathan:['v+dash','Firewall. Blocks everything and sends footballs back.'],jovin:['attack','From a distance he throws a football instead.'],
 ip:['ult','While he is huge, press it again to swallow someone.'],owen:['>+attack…','Light hits can’t stop the wind-up.']}
function moves(){
 const c=roster[who],area=reach[c.ult],set=c.moves
 return '<div id="who">'+roster.map((r,i)=>'<button data-i="'+i+'"'+(i===who?' class="on"':'')+'><i style="'+headStyle(r.id)+'"></i><b>'+r.name+'</b></button>').join('')+'</div><div class="sheet" style="--tone:'+lookOf(c).panel+'"><div class="hero"><canvas width="520" height="640"></canvas><h2>'+c.name+'</h2><p>'+c.trait+'</p><dl>'
  +Object.entries(c.bars).map(([k,v])=>'<dt>'+k+'</dt><dd><s style="width:'+v*20+'%"></s></dd>').join('')+'</dl>'
  +(extra[c.id]?'<p class="extra">'+chips(extra[c.id][0])+extra[c.id][1]+'</p>':'')+'</div><div class="moves">'
  +cards.map(([id,press,note])=>{
   const m=set[id as 'jab1'],string=id==='jab1',dmg=string?set.jab1.hits[0].dmg+set.jab2.hits[0].dmg+set.jab3.hits[0].dmg:m.hits[0].dmg
   return '<div class="move"><canvas width="250" height="190" data-move="'+(string?'jab3':id)+'"></canvas><h3>'+(string?m.name+', '+set.jab2.name.toLowerCase()+', '+set.jab3.name.toLowerCase():m.name)+'</h3><p>'+note+' · '+dmg+'%</p>'+chips(press)+'</div>'
  }).join('')+'<div class="move ult"><canvas width="330" height="190" data-move="ult"></canvas><div><h3>'+c.ultName+'</h3><p>'+c.ultInfo+'</p><p><em>'+(area?'Reaches '+Math.round(area.x/2.7)+' body lengths '+(area.ahead?'in front':'on both sides'):'Works anywhere')+'</em></p>'+chips('ult')+'</div></div></div></div>'
}
// Draw a fighter mid-move, exactly as the game poses him when it connects.
function pose(canvas:HTMLCanvasElement,id:string,move:string){
 const c=canvas.getContext('2d')!,w=canvas.width,h=canvas.height,look=lookOf({id}),im=picture(atlases[move==='ult'?look.cutin.sheet:id].file)
 const go=()=>{
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);c.imageSmoothingQuality='high'
  if(move==='ult'){const {sheet,f}=look.cutin;stamp(c,sheet,f,w/2,h*1.75,h*1.68*fit(sheet,f,1));return}
  const p=Object.assign(fighter(id,0),{dir:1,ground:!['nair','uair','dair','up'].includes(move)}),m=character(id).moves[move as 'jab1'],k=h/(move==='up'?4:3.15)
  Object.assign(p,{move,t:m.hits[0].from});const q=poseFor(p),swim=(q.f===12||q.f===13)&&look.swim,unit=(swim?swim.unit:unitOf(id))*k,pivot=q.pivot*k
  c.translate(w*.42+q.dx*k*.5,h*.98-(swim?swim.lift*k:0)-(p.ground?0:h*.05));c.translate(0,-pivot);c.rotate(q.rot);c.scale(q.sx,q.sy);c.translate(0,pivot)
  c.shadowColor='#1b102466';c.shadowOffsetX=5;c.shadowOffsetY=5;stamp(c,id,q.f,0,0,unit);c.shadowColor='transparent'
 }
 if(im.complete&&im.naturalWidth)go();else im.addEventListener('load',go,{once:true})
}

// ---- Combos and tips
const strings:[string,string,string][]=[['attack attack v+attack jump air+attack','The one to learn','Two jabs, pop them up, jump after them, hit again.'],
 ['dash jump air+attack','Off a dash','A dash that lands lifts them. Go up too.'],
 ['v+attack jump air+^+attack air+dash','Straight up','Keep them over your head, finish with your recovery.'],
 ['attack attack >+attack','The finisher','Past 90%, end the string with a side attack.']]
function tips(){
 const card=(big:string,head:string,text:string)=>'<div class="tip"><strong>'+big+'</strong><div><h3>'+head+'</h3><p>'+text+'</p></div></div>'
 return '<div class="two"><div><h2>Follow-ups</h2><p class="rule">When a hit <b>lands</b>, press the next move straight away and it cuts in early. A miss gives you nothing. Each move works once per string, and hits get weaker after the third.</p>'
  +strings.map(([press,head,text])=>'<div class="string">'+chips(press)+'<h3>'+head+'</h3><p>'+text+'</p></div>').join('')+'</div><div class="tips">'
  +card('<span style="color:#ff8c1a">120%</span>','Percent','The higher yours is, the further you fly. Knock people off the screen to take a life.')
  +card('<span style="color:#ff5a4a">×1.4</span>','Rage','Past 35% you start hitting harder too, up to 40% more.')
  +card(chips('jump air+dash'),'Getting back','Jump first, then dash upward. Hold toward the ledge to grab it.')
  +card(chips('ult'),'Ultimates','Targets appear over everyone in range. Nobody marked? Get closer: it won’t waste your bar.')
  +card('Mash!','Asleep, stunned or a cookie?','Hammer any button to break out sooner.')
  +card('<span style="color:#8db4ff">Create + PS</span>','Pairing a PS5 controller','Hold both until the light bar blinks, then pick it in your computer’s Bluetooth settings.')
  +'</div></div>'
}

// ---- Opening, closing and moving around
function draw(){
 el('gtabs').innerHTML=tabs.map((t,i)=>'<button data-i="'+i+'"'+(i===tab?' class="on"':'')+'>'+t+'</button>').join('')
 el('gpads').innerHTML=pads.map((p,i)=>'<button data-i="'+i+'"'+(p===pad?' class="on"':'')+'>'+padNames[p]+'</button>').join('')
 el('gbody').className=['controls','moveset','tricks'][tab];el('gbody').innerHTML=tab===0?pad==='keys'?keyboard():controller():tab===1?moves():tips()
 const l=label[pad];el('gkeys').innerHTML=pad==='keys'?'<kbd>W</kbd><kbd>S</kbd> page <kbd>A</kbd><kbd>D</kbd> '+(tab===1?'fighter':'controller')+' <kbd>G</kbd> back':'<kbd>'+l.taunt+'</kbd><kbd>'+l.dodge+'</kbd> page <kbd>←</kbd><kbd>→</kbd> '+(tab===1?'fighter':'controller')+' <kbd>'+l.dash+'</kbd> back'
 for(const b of el('gtabs').querySelectorAll('button'))b.onclick=()=>{tab=Number(b.dataset.i);ui('move');draw()}
 for(const b of el('gpads').querySelectorAll('button'))b.onclick=()=>{pad=pads[Number(b.dataset.i)];ui('move');draw()}
 if(tab===1){
  for(const b of el('gbody').querySelectorAll<HTMLElement>('#who button'))b.onclick=()=>{who=Number(b.dataset.i);ui('move');draw()}
  paintFighter(el('gbody').querySelector('.hero canvas')!,roster[who].id,true)
  for(const c of el('gbody').querySelectorAll<HTMLCanvasElement>('[data-move]'))pose(c,roster[who].id,c.dataset.move!)
 }
}
export const guide={
 get open(){return !el('guide').hidden},
 show(kind:Kind|'keys'|undefined,id?:string,then?:()=>void){
  pad=kind==='xbox'||kind==='other'?'xbox':kind==='ps'?'ps':'keys';if(id)who=Math.max(0,roster.findIndex(c=>c.id===id));tab=0;after=then
  el('guide').hidden=false;(document.activeElement as HTMLElement|null)?.blur();draw()
 },
 close(){if(this.open){el('guide').hidden=true;ui('move');after?.()}},
 act(a:Act){
  if(a==='back'||a==='start'){this.close();return}
  const turn=a==='prev'||a==='up'?-1:a==='next'||a==='down'?1:0,side=a==='left'?-1:a==='right'?1:0
  if(turn)tab=(tab+turn+tabs.length)%tabs.length
  else if(side&&tab===1)who=(who+side+roster.length)%roster.length
  else if(side)pad=pads[(pads.indexOf(pad)+side+pads.length)%pads.length]
  else return
  ui('move');draw()
 },
}
el('gback').onclick=()=>guide.close()
