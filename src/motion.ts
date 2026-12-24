import type {Move,MoveId} from './moves.ts'
import {kit} from './characters.ts'
import type {Fighter} from './game.ts'

export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export function ease(a:number,b:number,t:number){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
// How an illustrated frame is bent on this tick. rot is radians, positive leans forward.
// smear stretches whatever reaches out in front, at height smearY.
export type Pose={f:number,rot:number,sx:number,sy:number,bend:number,smear:number,dx:number,dy:number,pivot:number,smearY:number,bulge?:[number,number,number,number]}
const base:Pose={f:0,rot:0,sx:1,sy:1,bend:0,smear:0,dx:0,dy:0,pivot:0,smearY:1.6}

// Keys: tick, frame, rot, sx, sy, bend, smear, dx, dy. The frame holds until the next key
// while everything else eases, so anticipation, contact and follow-through stay readable.
type Key=[number,number,number,number,number,number,number,number,number]
type Clip={keys:Key[],pivot?:number,smearY?:number}
type Clips=Record<MoveId,Clip>
const turn=2*Math.PI
const sam:Clips={
 jab1:{smearY:1.1,keys:[[0,9,-.12,.92,1.06,-.12,0,-.08,0],[3,9,-.05,.95,1.03,0,0,0,0],[4,9,.13,1.1,.95,.16,.35,.14,0],[8,9,.05,1,1,.05,.05,.05,0],[16,0,0,1,1,0,0,0,0]]},
 jab2:{keys:[[0,9,-.1,.92,1.05,-.1,0,0,0],[4,10,-.02,1.12,.97,.05,.6,.16,0],[8,10,.02,1,1,0,.06,.06,0],[13,11,0,1,1,0,0,0,0],[19,0,0,1,1,0,0,0,0]]},
 jab3:{keys:[[0,8,-.14,.9,1.08,-.2,0,-.12,0],[5,9,-.22,.92,1.08,-.2,0,-.1,0],[6,10,-.04,1.16,.97,.08,.9,.26,0],[9,10,-.02,1.08,.98,.05,.35,.2,0],[17,11,.02,1,1,0,0,.05,0],[24,0,-.04,1,1,0,0,0,0],[30,0,0,1,1,0,0,0,0]]},
 heavy:{keys:[[0,8,0,1,1,0,0,0,0],[6,8,-.2,1.06,.86,-.3,0,-.22,0],[10,8,-.26,1.08,.84,-.36,0,-.26,0],[12,9,-.16,.88,1.12,-.1,0,0,.05],[13,10,-.08,1.24,.95,.1,1.3,.42,0],[17,10,-.05,1.1,.98,.06,.5,.34,0],[25,10,.04,1,1,.02,.05,.15,0],[31,11,0,1,1,0,0,.05,0],[40,0,0,1,1,0,0,0,0]]},
 low:{smearY:1.7,keys:[[0,1,0,1.06,.9,0,0,0,0],[5,1,-.1,1.12,.8,-.1,0,-.1,0],[6,10,.62,1.1,.82,.1,.75,.1,-.02],[11,10,.5,1.02,.88,.05,.25,.08,0],[17,1,.05,1.05,.92,0,0,0,0],[27,0,0,1,1,0,0,0,0]]},
 nair:{pivot:1.3,keys:[[0,2,-.1,.95,1.05,0,0,0,0],[4,9,-.25,.92,1.06,-.1,0,0,0],[5,10,.1,1.16,.96,.08,.75,.1,0],[13,10,.06,1.04,.98,.06,.15,.05,0],[20,3,.06,1,1,0,0,0,0],[27,3,0,1,1,0,0,0,0]]},
 uair:{pivot:1.35,keys:[[0,1,.25,1.05,.88,0,0,0,0],[4,9,.1,1,1,0,0,0,0],[5,10,-.5,1.1,.98,0,.5,0,.05],[13,10,-turn*.62,1.08,1,0,.35,0,.1],[18,1,-turn*.93,1,.95,0,0,0,.05],[25,3,-turn,1,1,0,0,0,0]]},
 dair:{pivot:1.2,keys:[[0,2,0,.95,1.05,0,0,0,.05],[5,1,0,1.12,.78,0,0,0,.3],[8,1,0,1.14,.74,0,0,0,.34],[9,3,0,.8,1.3,0,0,0,-.05],[20,3,0,.86,1.2,0,0,0,0],[27,1,0,1.18,.78,0,0,0,0],[32,0,0,1,1,0,0,0,0]]},
 dash:{keys:[[0,8,-.1,1,.95,-.1,0,0,0],[5,8,-.3,1.06,.86,-.3,0,-.2,0],[7,12,.12,1.2,.9,.15,.2,.1,0],[12,13,.12,1.2,.9,.1,.25,.1,0],[22,13,.08,1.1,.95,.05,.1,.1,0],[27,1,-.14,1.04,.94,-.15,0,0,0],[36,0,0,1,1,0,0,0,0]]},
 throw:{pivot:0,keys:[[0,1,.04,1.08,.88,.06,0,0,0],[8,1,.1,1.14,.8,.1,0,0,0],[10,0,-.1,.9,1.12,-.12,0,0,.04],[16,0,-.04,1.03,.98,-.05,0,0,0],[23,0,.02,1,1,0,0,0,0],[30,0,0,1,1,0,0,0,0]]},
 up:{pivot:1.3,keys:[[0,1,0,1.18,.72,0,0,0,0],[3,15,0,.72,1.38,0,0,0,.1],[9,15,0,.82,1.2,0,0,0,.05],[16,15,0,1,1,0,0,0,0],[22,3,0,1,1,0,0,0,0],[28,3,0,1,1,0,0,0,0]]},
}
const ip:Clips={
 jab1:{smearY:1.65,keys:[[0,8,-.1,.95,1.04,-.1,0,-.06,0],[4,9,.1,1.1,.95,.16,.45,.14,0],[8,9,.03,1,1,.04,.05,.05,0],[14,8,0,1,1,0,0,0,0],[18,0,0,1,1,0,0,0,0]]},
 jab2:{smearY:1.65,keys:[[0,8,-.16,.93,1.05,-.16,0,-.08,0],[5,10,.02,1.12,.97,.12,.6,.18,0],[9,10,.04,1.02,1,.06,.1,.1,0],[15,11,0,1,1,0,0,0,0],[21,0,0,1,1,0,0,0,0]]},
 jab3:{smearY:1,keys:[[0,8,-.2,.92,1.08,-.24,0,-.12,0],[6,8,-.26,.9,1.1,-.3,0,-.14,0],[7,10,.16,1.16,.92,.22,.7,.25,0],[9,11,.12,1.16,.92,.14,.6,.25,0],[16,11,.04,1.04,.97,.04,.1,.12,0],[25,0,0,1,1,0,0,0,0],[33,0,0,1,1,0,0,0,0]]},
 heavy:{smearY:1.65,keys:[[0,8,0,1,1,0,0,0,0],[7,8,-.24,1.08,.88,-.32,0,-.26,0],[12,8,-.3,1.1,.86,-.38,0,-.3,0],[14,8,-.1,.9,1.12,0,0,.05,.05],[15,10,.02,1.24,.95,.2,1.2,.46,0],[19,10,.02,1.1,.98,.1,.5,.38,0],[25,11,.12,1.06,.96,.08,.1,.2,0],[35,11,0,1,1,0,0,.05,0],[44,0,0,1,1,0,0,0,0]]},
 low:{smearY:.55,keys:[[0,1,0,1.06,.9,0,0,0,0],[6,1,-.14,1.12,.8,-.12,0,-.12,0],[7,11,.14,1.18,.86,.08,.85,.2,0],[11,11,.05,1.08,.94,.04,.3,.16,0],[17,11,-.06,1,1.02,-.05,0,.06,0],[23,0,0,1,1,0,0,0,0],[29,0,0,1,1,0,0,0,0]]},
 nair:{pivot:.4,smearY:.5,keys:[[0,2,.1,.95,1.05,0,0,0,0],[4,1,.3,1.05,.9,0,0,0,0],[5,12,-.18,1.12,1.02,0,.2,0,.1],[11,13,.05,1.14,.94,0,.15,0,.05],[18,12,.14,1.04,1,0,0,0,0],[23,3,0,1,1,0,0,0,0],[29,3,0,1,1,0,0,0,0]]},
 uair:{pivot:1.2,keys:[[0,1,0,1.12,.8,0,0,0,0],[4,1,0,1.16,.76,0,0,0,0],[5,15,.16,.8,1.3,0,0,0,.18],[12,15,-.14,.9,1.12,0,0,0,.1],[18,2,0,1,1,0,0,0,0],[25,3,0,1,1,0,0,0,0]]},
 dair:{pivot:1,keys:[[0,2,0,1,1,0,0,0,.05],[6,1,-.5,1.05,.92,0,0,0,.25],[10,1,0,1,.95,0,0,0,.1],[26,1,turn*2,1,.95,0,0,0,0],[27,1,turn*2,1.24,.7,0,0,0,0],[36,0,turn*2,1,1,0,0,0,0]]},
 dash:{pivot:.4,smearY:.5,keys:[[0,8,-.1,1,.95,-.1,0,0,0],[5,1,-.2,1.1,.84,-.2,0,-.2,0],[7,12,.02,1.14,.95,0,.2,.1,0],[11,13,-.05,1.08,1.02,0,.1,.1,.04],[15,12,.03,1.14,.95,0,.2,.1,0],[19,13,-.05,1.08,1.02,0,.1,.1,.04],[24,1,-.1,1.06,.92,-.1,0,0,0],[36,0,0,1,1,0,0,0,0]]},
 throw:{smearY:.6,keys:[[0,8,-.12,1,.98,-.16,0,-.06,0],[6,15,-.14,.92,1.1,-.12,0,-.05,.06],[9,15,-.16,.9,1.12,-.14,0,-.06,.08],[11,11,.2,1.16,.84,.18,.5,.18,0],[18,11,.08,1.04,.97,.06,.1,.12,0],[34,0,0,1,1,0,0,0,0]]},
 up:{pivot:1.2,keys:[[0,1,0,1.2,.7,0,0,0,0],[3,15,.1,.74,1.36,0,0,0,.1],[9,15,-.08,.84,1.18,0,0,0,.05],[16,15,0,1,1,0,0,0,0],[22,3,0,1,1,0,0,0,0],[28,3,0,1,1,0,0,0,0]]},
}
// Keyed by character id. A new fighter needs one clip per move.
// Everyone else shares one brawler base and swaps in what makes them different.
// Overarm: rears back, then the whole body goes with it.
const lob=(at:number,len:number):Clip=>({smearY:1.8,keys:[[0,8,-.05,1.02,.97,-.08,0,-.05,0],[at-6,9,-.22,.96,1.05,-.22,0,-.12,0],[at-1,9,-.28,.94,1.07,-.28,0,-.15,0],[at,10,.12,1.1,.96,.15,.35,.16,0],[at+3,11,.14,1.07,.96,.13,.2,.15,0],[at+11,11,.03,1,1,.02,0,.05,0],[len,0,0,1,1,0,0,0,0]]})
const base16:Clips={...ip,throw:lob(13,36),
 low:{smearY:.6,keys:[[0,1,0,1.06,.9,0,0,0,0],[5,1,-.1,1.12,.8,-.1,0,-.12,0],[6,13,.06,1.16,.86,.06,.5,.12,0],[11,13,.02,1.05,.92,.03,.15,.1,0],[17,1,0,1.05,.92,0,0,0,0],[27,0,0,1,1,0,0,0,0]]},
 nair:{pivot:1.3,smearY:1.7,keys:[[0,2,-.1,.95,1.05,0,0,0,0],[4,9,-.2,.92,1.06,-.1,0,0,0],[5,10,.14,1.14,.96,.08,.7,.1,0],[13,10,.08,1.04,.98,.05,.15,.05,0],[20,3,.05,1,1,0,0,0,0],[30,3,0,1,1,0,0,0,0]]},
 dair:sam.dair,dash:sam.dash}
const slam:Clip={pivot:1.1,keys:[[0,2,0,.95,1.05,0,0,0,.05],[5,1,-.2,1.16,.78,0,0,0,.35],[9,1,-.1,1.2,.74,0,0,0,.38],[10,1,0,.94,1.14,0,0,0,0],[26,1,0,1,1.06,0,0,0,0],[27,1,0,1.3,.66,0,0,0,0],[38,0,0,1,1,0,0,0,0]]}
const clips:Record<string,Clips>={sam,ip,
 nathan:{...base16,throw:{smearY:1.75,keys:[[0,8,-.05,1,1,-.06,0,-.04,0],[6,10,-.08,.98,1.02,-.08,0,-.1,0],[7,10,.03,1.05,.98,.04,.12,.05,0],[11,10,-.02,1,1,0,0,-.02,0],[15,10,.03,1.05,.98,.04,.12,.05,0],[20,10,0,1,1,0,0,0,0],[33,0,0,1,1,0,0,0,0]]},jab1:{...ip.jab1,smearY:1.8},jab2:{...ip.jab2,smearY:1.8},jab3:{...ip.jab3,smearY:1.8},heavy:{...ip.heavy,smearY:1.8}},
 owen:{...base16,dair:slam,
  up:{pivot:1.2,keys:[[0,1,0,1.2,.7,0,0,0,0],[3,15,0,.84,1.2,0,0,0,.08],[8,15,.05,.95,1.05,0,0,0,.04],[14,15,-.05,.95,1.05,0,0,0,.04],[20,15,0,1,1,0,0,0,0],[25,3,0,1,1,0,0,0,0],[34,3,0,1,1,0,0,0,0]]},
  jab1:{smearY:1.75,keys:[[0,8,-.1,.95,1.04,-.1,0,-.08,0],[4,10,.04,1.06,.97,.08,.2,.1,0],[9,11,.02,1,1,0,0,.05,0],[19,0,0,1,1,0,0,0,0]]},
  nair:{pivot:1.2,keys:[[0,1,0,1.1,.86,0,0,0,0],[5,3,.1,1.16,.96,0,0,0,.05],[17,3,-.08,1.1,.98,0,0,0,0],[23,3,0,1,1,0,0,0,0],[30,3,0,1,1,0,0,0,0]]}},
 jovin:{...base16,
  jab1:{pivot:0,smearY:1.1,keys:[[0,1,-.05,1.05,.92,0,0,0,0],[3,1,-.08,1.06,.9,0,0,-.05,0],[4,2,.1,1.08,.98,.1,.2,.14,.02],[9,2,.03,1,1,0,0,.06,0],[14,0,0,1,1,0,0,0,0]]},
  jab2:{smearY:1,keys:[[0,12,-.12,.94,1.04,-.1,0,-.05,0],[4,13,.04,1.14,.95,.05,.5,.16,0],[9,13,0,1.02,1,0,.08,.08,0],[14,12,0,1,1,0,0,0,0],[19,0,0,1,1,0,0,0,0]]},
  jab3:{smearY:1,keys:[[0,8,-.2,.95,1,-.2,0,-.14,0],[5,8,-.26,1.06,.88,-.24,0,-.16,0],[6,13,.1,1.2,.92,.1,.7,.3,0],[11,13,.04,1.06,.98,.03,.15,.2,0],[19,12,0,1,1,0,0,.05,0],[30,0,0,1,1,0,0,0,0]]},
  heavy:{smearY:1,keys:[[0,8,0,1,1,0,0,0,0],[6,8,-.2,1.08,.86,-.28,0,-.24,0],[10,8,-.26,1.12,.82,-.34,0,-.28,0],[12,12,-.05,.92,1.08,0,0,0,.04],[13,13,.06,1.3,.9,.08,1.1,.5,0],[18,13,.03,1.12,.96,.04,.4,.4,0],[27,12,0,1,1,0,0,.15,0],[39,0,0,1,1,0,0,0,0]]},
  nair:{pivot:1.1,smearY:1,keys:[[0,2,0,.95,1.05,0,0,0,0],[4,2,-.16,.94,1.06,0,0,0,0],[5,13,-.12,1.14,.98,0,.3,.05,.1],[13,13,.08,1.05,1,0,.1,0,.05],[20,3,0,1,1,0,0,0,0],[28,3,0,1,1,0,0,0,0]]},
  throw:{smearY:1.9,keys:[[0,8,-.05,1.02,.97,-.08,0,-.05,0],[4,9,-.2,.96,1.05,-.2,0,-.12,0],[7,9,-.26,.95,1.06,-.26,0,-.14,0],[8,10,.1,1.08,.97,.14,.3,.14,0],[10,11,.12,1.06,.97,.12,.2,.14,0],[17,11,.03,1,1,.02,0,.05,0],[26,0,0,1,1,0,0,0,0]]}},
 ricky:{...base16,jab1:{...ip.jab1,smearY:1.65},heavy:{...ip.heavy,smearY:1.65}},
 ethan:{...base16,throw:lob(10,31),dair:slam,jab1:{smearY:1.6,keys:[[0,8,-.08,.96,1.03,-.08,0,-.06,0],[4,10,0,1.02,1,.04,.05,.02,0],[9,9,0,1,1,0,0,0,0],[17,0,0,1,1,0,0,0,0]]},jab2:{...ip.jab2,smearY:1.7},heavy:{...ip.heavy,smearY:1.7}},
}
function play(clip:Clip,t:number):Pose{
 const k=clip.keys
 let i=0
 while(i<k.length-1&&t>=k[i+1][0])i++
 const a=k[i],b=k[Math.min(i+1,k.length-1)]
 const u=a===b?0:(t-a[0])/(b[0]-a[0]),e=1-(1-u)*(1-u)
 const at=(n:number)=>mix(a[n],b[n],e)
 return {f:a[1],rot:at(2),sx:at(3),sy:at(4),bend:at(5),smear:at(6),dx:at(7),dy:at(8),pivot:clip.pivot??0,smearY:clip.smearY??1.6}
}
export function poseFor(p:Fighter,clock=0):Pose{
 const s=Math.sin
 if(p.hang)return {...base,f:15,rot:.05*s(clock*3),pivot:2.6}
 if(p.climb)return p.climb>4?{...base,f:15,sy:1.08,sx:.94}:{...base,f:1,sy:.85,sx:1.1}
 if(p.stun){
  if(p.tumble)return {...base,f:14,pivot:1.2,rot:-p.stun*.24}
  return {...base,f:14,pivot:1,rot:-.32*ease(0,10,p.stun),bend:-.12*ease(0,8,p.stun)}
 }
 // Flat on his back over Tank's head, kicking.
 if(p.carried)return {...base,f:14,pivot:1.2,rot:-.95+.09*s(clock*21)}
 if(p.lift){
  const t=44-p.lift,up=ease(0,10,t),rep=t>16&&t<32?s((t-16)/16*Math.PI):0,shake=s(clock*60)*(1-rep)*.006
  return {...base,f:t<4?1:15,rot:shake+.16*ease(38,44,t),sx:1.02+.12*rep,sy:.92+.08*up-.2*rep}
 }
 if(p.chug){
  // Head back, one hand on the jug, bobbing with every swallow.
  const t=62-p.chug,back=ease(0,9,t)*ease(0,7,p.chug),gulp=s(t*.62)
  return {...base,f:11,rot:-.13*back,bend:-.16*back,sy:1+.02*gulp*back,sx:1-.015*gulp*back}
 }
 if(p.inhale){
  // Rears back, then plants himself and pulls with the whole head.
  const t=84-p.inhale,wind=ease(0,7,t)*(1-ease(8,12,t)),on=ease(9,14,t)*ease(0,8,p.inhale),shake=s(clock*70)*on
  return {...base,f:t<9?8:11,rot:-.16*wind+.03*on+.012*shake,sx:1+.05*on,sy:1-.04*on+.012*shake,bend:-.2*wind,dx:.02*shake,bulge:[t<9?.35:.62,t<9?1.9:1.62,.62,.34*on+.03*shake]}
 }
 if(p.locked)return {...base,f:14,pivot:0,rot:.07*s(clock*9),sy:1+.02*s(clock*18)}
 if(p.defense)return {...base,f:1,sx:1.04,sy:.96+.01*s(clock*30)}
 if(p.taunt){const k=Math.abs(s(p.taunt*.22));return {...base,sx:1.03-.05*k,sy:.97+.05*k,rot:.03*s(p.taunt*.22)}}
 if(p.dodge){
  const u=1-p.dodge/24
  if(!p.dodgeX)return {...base,f:p.ground?1:3,sx:1-.35*s(u*Math.PI),sy:1+.06*s(u*Math.PI)}
  return {...base,f:1,pivot:.95,rot:turn*ease(0,.85,u)*Math.sign(p.dodgeX)*p.dir,sx:.94,sy:.94}
 }
 if(p.move){
  const m=kit(p).moves[p.move] as Move,pose=play(clips[p.id][p.move]??sam.jab1,p.t)
  if(p.charge&&p.t===m.charge){
   // Tremble harder as the charge builds.
   const c=p.charge/54
   pose.dx+=.035*c*s(clock*95);pose.sy-=.06*c;pose.sx+=.06*c;pose.bend-=.1*c
  }
  return pose
 }
 if(p.respawn)return {...base,sy:1+.014*s(clock*4)}
 if(!p.ground){
  const up=p.vy>0,v=Math.min(1,Math.abs(p.vy)/14)
  return {...base,f:up?2:3,pivot:1.2,sx:1-(up?.1:.05)*v,sy:1+(up?.13:.07)*v,rot:(up?.07:-.03)*Math.sign(p.vx*p.dir)*Math.min(1,Math.abs(p.vx)/6)}
 }
 if(p.teeter)return {...base,f:3,rot:.16+.1*s(clock*22),dy:.02}
 if(p.landing>5&&p.run<.6)return {...base,f:1,sx:1.1,sy:.86}
 if(p.run>0){
  const phase=p.stride*2/Math.PI
  // Two hops per stride, with a lean that grows as the run builds.
  return {...base,f:4+Math.floor(phase)%4,rot:.07*p.run,bend:.08*p.run,dy:.07*Math.abs(s(phase*Math.PI/2)),sy:1+.035*s(phase*Math.PI),sx:1-.025*s(phase*Math.PI)}
 }
 const breath=s(clock*(kit(p).stride*1.3))
 return {...base,sy:1+.013*breath,sx:1-.007*breath,bend:.012*s(clock*1.7)}
}
export const frameFor=(p:Fighter)=>poseFor(p).f

// Sleep cels: nodding off, slumping, asleep, waking. A rival starts drifting during the speech itself.
export function sleepStage(p:Fighter,speech=-1){
 if(!p.stocks)return -1
 if(p.locked&&p.lockKind==='speech')return p.locked<=20?3:2
 return speech<.3?-1:speech<.52?0:speech<.76?1:2
}
