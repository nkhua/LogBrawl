import type {Input} from './game'

// Game controllers through the browser Gamepad API. Wired and Bluetooth pads look the same here.
// Buttons are named by position, so south is ✕ on PlayStation and A on Xbox.
export type Button='south'|'east'|'west'|'north'|'l1'|'r1'|'l2'|'r2'|'share'|'start'|'up'|'down'|'left'|'right'
export type Kind='ps'|'xbox'|'other'
export type PadLike={
 index:number,id:string,mapping:string,connected:boolean
 axes:readonly number[],buttons:readonly {pressed:boolean,value:number}[]
}
// Two ways to hold it. Smash puts attack on the right face button, specials on the bottom one and jumps on the other two.
// Classic is the game's first layout.
export type Role='jump'|'attack'|'special'|'ult'|'dodge'|'taunt'
export type Layout='smash'|'classic'
export const layouts:Record<Layout,Record<Role,Button[]>>={
 smash:{attack:['east'],special:['south'],jump:['north','west'],dodge:['r2','l2'],ult:['r1'],taunt:['l1']},
 classic:{attack:['west'],special:['east'],jump:['south'],dodge:['r1','r2','l2'],ult:['north'],taunt:['l1']}}
let chosen:Layout='smash'
try{if(localStorage.getItem('logbrawl-pad')==='classic')chosen='classic'}catch{/* private mode, or no browser at all */}
export const layout=()=>chosen
export function setLayout(to:Layout){chosen=to;try{localStorage.setItem('logbrawl-pad',to)}catch{/* private mode */}}
const standard:Button[]=['south','east','west','north','l1','r1','l2','r2','share','start']
// Order Sony pads report in browsers that don't remap them, such as Firefox before version 152.
const sonyRaw:Button[]=['west','south','east','north','l1','r1','l2','r2','share','start']
const arrows:Button[]=['up','down','left','right']

export function kindOf(id:string):Kind{
 if(/054c|dualsense|dualshock|playstation|ps[345]/i.test(id))return 'ps'
 return /045e|xbox|xinput/i.test(id)?'xbox':'other'
}
export function padName(id:string){
 if(/0ce6|0df2|dualsense|ps5/i.test(id))return 'PS5 controller'
 if(/05c4|09cc|dualshock/i.test(id))return 'PS4 controller'
 return kindOf(id)==='ps'?'PlayStation controller':kindOf(id)==='xbox'?'Xbox controller':'Controller'
}
const glyphs:Record<Kind,Record<'south'|'east'|'west'|'north'|'start'|'share',string>>={
 ps:{south:'✕',east:'○',west:'□',north:'△',start:'Options',share:'Create'},
 xbox:{south:'A',east:'B',west:'X',north:'Y',start:'Menu',share:'View'},
 other:{south:'A',east:'B',west:'X',north:'Y',start:'Start',share:'Select'}
}
export const glyph=(kind:Kind,button:keyof typeof glyphs.ps)=>glyphs[kind][button]
const shoulders:Record<Kind,Partial<Record<Button,string>>>={ps:{l1:'L1',r1:'R1',l2:'L2',r2:'R2'},xbox:{l1:'LB',r1:'RB',l2:'LT',r2:'RT'},other:{l1:'LB',r1:'RB',l2:'LT',r2:'RT'}}
export const label=(kind:Kind,b:Button)=>shoulders[kind][b]??glyph(kind,b as 'south')
// What to press for something, on the pad in hand.
export const roleGlyph=(kind:Kind,role:Role)=>label(kind,layouts[chosen][role][0])

export function buttonsOf(pad:PadLike){
 const on=new Set<Button>(),down=(i:number)=>!!pad.buttons[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>.35)
 const raw=pad.mapping!=='standard'&&kindOf(pad.id)==='ps'
 ;(raw?sonyRaw:standard).forEach((name,i)=>{if(down(i))on.add(name)})
 if(!raw)arrows.forEach((name,i)=>{if(down(12+i))on.add(name)})
 else{
  // The d-pad arrives either as four extra buttons at the end or as one hat axis.
  if(pad.buttons.length>=18)arrows.forEach((name,i)=>{if(down(pad.buttons.length-4+i))on.add(name)})
  const hat=pad.axes[9]
  if(hat!==undefined&&hat>=-1.05&&hat<=1.05){
   const turn=Math.round((hat+1)*3.5) // 0 is up, then clockwise in eighths
   if([7,0,1].includes(turn))on.add('up')
   if([1,2,3].includes(turn))on.add('right')
   if([3,4,5].includes(turn))on.add('down')
   if([5,6,7].includes(turn))on.add('left')
  }
 }
 return on
}
export type Seat={index:number,id:string,kind:Kind,connected:boolean,on:Set<Button>,was:Set<Button>,x:number,y:number,tilt:number,repeat:number,cx:number,cy:number,flick:number}
export type PadEvent={kind:'join'|'lost'|'back'|'full',seat:number,name:string}
const threshold=(value:number,was:boolean,on:number,off:number)=>value>(was?off:on)

export class Controllers{
 // One seat per pad, up to the four a browser can see. A pad keeps its seat even if another one drops out.
 seats:(Seat|null)[]=[null,null,null,null]
 private idle=new Map<number,Set<Button>>()
 // Read every pad once per tick.
 poll(list:readonly (PadLike|null)[]):PadEvent[]{
  const events:PadEvent[]=[],pads=list.filter((p):p is PadLike=>!!p&&p.connected)
  this.seats.forEach((seat,i)=>{
   if(!seat)return
   const pad=pads.find(p=>p.index===seat.index&&p.id===seat.id)
   if(!pad){
    if(seat.connected){seat.connected=false;seat.on=new Set();seat.was=new Set();seat.x=seat.y=seat.tilt=seat.cx=seat.cy=seat.flick=0;events.push({kind:'lost',seat:i,name:padName(seat.id)})}
    return
   }
   if(!seat.connected){seat.connected=true;seat.on=buttonsOf(pad);events.push({kind:'back',seat:i,name:padName(seat.id)})}
   seat.was=seat.on;seat.on=buttonsOf(pad);this.stick(seat,pad)
  })
  for(const pad of pads){
   if(this.seats.some(s=>s?.connected&&s.index===pad.index))continue
   const on=buttonsOf(pad),before=this.idle.get(pad.index)
   this.idle.set(pad.index,on)
   // Sit down on a fresh press, so a pad lying on a stuck button never claims a seat.
   if(!before||![...on].some(b=>!before.has(b)))continue
   let i=this.seats.findIndex(s=>s&&!s.connected&&s.id===pad.id)
   if(i<0)i=this.seats.findIndex(s=>!s)
   if(i<0)i=this.seats.findIndex(s=>s&&!s.connected)
   if(i<0){events.push({kind:'full',seat:-1,name:padName(pad.id)});continue}
   const back=!!this.seats[i]
   // The press that joins doesn't also press something.
   this.seats[i]={index:pad.index,id:pad.id,kind:kindOf(pad.id),connected:true,on,was:on,x:0,y:0,tilt:0,repeat:0,cx:0,cy:0,flick:0}
   this.idle.delete(pad.index)
   events.push({kind:back?'back':'join',seat:i,name:padName(pad.id)})
  }
  for(const index of this.idle.keys())if(!pads.some(p=>p.index===index))this.idle.delete(index)
  return events
 }
 private stick(seat:Seat,pad:PadLike){
  const ax=pad.axes[0]??0,ay=pad.axes[1]??0,sx=Math.abs(ax),sy=Math.abs(ay)
  // Separate on and off points stop a worn stick flickering. Down needs a deliberate push,
  // so running with the stick slightly low doesn't drop you through a log.
  seat.x=threshold(sx,seat.x!==0,.34,.24)?Math.sign(ax):0
  seat.y=threshold(sy,seat.y!==0,.58,.45)&&sy>sx*.8?Math.sign(ay):0
  seat.tilt=sx
  // Right stick: a flick attacks in that direction, and holding it out charges.
  const rx=pad.axes[2]??0,ry=pad.axes[3]??0,out=Math.hypot(rx,ry)>(seat.cx||seat.cy?.45:.62)&&pad.mapping==='standard'
  const wide=Math.abs(rx)>=Math.abs(ry),nx=out&&wide?Math.sign(rx):0,ny=out&&!wide?Math.sign(ry):0
  if(seat.flick)seat.flick--
  if((nx||ny)&&!seat.cx&&!seat.cy)seat.flick=9
  seat.cx=nx;seat.cy=ny
 }
 held(i:number,b:Button){return !!this.seats[i]?.on.has(b)}
 pressed(i:number,...names:Button[]){const s=this.seats[i];return !!s&&names.some(b=>s.on.has(b)&&!s.was.has(b))}
 kind(i:number){const s=this.seats[i];return s?.connected?s.kind:undefined}
 name(i:number){const s=this.seats[i];return s?.connected?padName(s.id):''}
 // What a fighter does this tick.
 input(i:number):Input{
  const s=this.seats[i];if(!s)return {x:0}
  const on=layouts[chosen],pad=Number(this.held(i,'right'))-Number(this.held(i,'left')),flicked=s.flick===9,aim=s.flick>0
  // A light tilt walks, a full push runs.
  return {x:aim?s.cx:pad||s.x*(s.tilt<.62?.55:1),up:this.held(i,'up')||s.y<0||aim&&s.cy<0,down:this.held(i,'down')||s.y>0||aim&&s.cy>0,
   hold:on.attack.some(b=>this.held(i,b))||!!s.cx,holdSpecial:on.special.some(b=>this.held(i,b)),jump:this.pressed(i,...on.jump),hit:this.pressed(i,...on.attack)||flicked,special:this.pressed(i,...on.special),
   ult:this.pressed(i,...on.ult),dodge:this.pressed(i,...on.dodge),taunt:this.pressed(i,...on.taunt)}
 }
 // Menu direction from the d-pad or stick, repeating while held.
 nav(i:number):[number,number]{
  const s=this.seats[i];if(!s)return [0,0]
  const x=Number(s.on.has('right'))-Number(s.on.has('left'))||s.x,y=Number(s.on.has('down'))-Number(s.on.has('up'))||s.y
  if(!x&&!y){s.repeat=0;return [0,0]}
  const n=s.repeat++
  return n===0||n>=24&&(n-24)%8===0?[x,y]:[0,0]
 }
}
// Basic rumble where the browser offers it. Unsupported pads and connections stay quiet.
export function rumble(pad:Gamepad|null|undefined,strong:number,weak:number,duration:number){
 const motor=pad?.vibrationActuator as {playEffect?:(type:string,o:object)=>Promise<unknown>}|undefined
 try{void motor?.playEffect?.('dual-rumble',{startDelay:0,duration,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)})?.catch(()=>{})}catch{/* not supported */}
}
