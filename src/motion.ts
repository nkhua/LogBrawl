import type {Fighter} from './game'

export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export function ease(a:number,b:number,t:number){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}

// The four sleep cels are drowsy, slumping, fully asleep, and waking.
// A rival begins nodding off during Nathan's speech and wakes just before
// the lock releases, without shortening the actual gameplay stun.
export type SleepStage = 0 | 1 | 2 | 3
export function sleepStage(p:Fighter,speechProgress=-1):SleepStage|undefined{
 if(!p.stocks)return undefined
 if(speechProgress>=.25){
  if(speechProgress<.43)return 0
  if(speechProgress<.67)return 1
  return 2
 }
 if(p.locked>0&&p.lockKind==='speech')return p.locked<=18?3:2
 return undefined
}

// Each sheet uses the same pose order, with the first active attack
// frame matching the hit window in Match.tick.
export function frameFor(p:Fighter){
 if(p.locked)return 14
 if(p.hang)return 15
 if(p.stun)return 14
 if(p.defense)return 1
 if(p.attack){
  if(p.move==='up')return 15
  if(p.move==='dash'){
   if(p.attack>28)return 8
   if(p.attack<5)return 1
   return p.id==='ip'?12+Math.floor(p.attack/5)%2:p.attack>24?12:13
  }
  if(p.move==='heavy'){
   if(p.attack>22)return 8
   if(p.attack>17)return 9
   if(p.attack>=8)return 10
   return p.attack>=4?11:1
  }
  if(p.attack>18)return 8
  if(p.attack>16)return 9
  // Jovin's release cel contains the football. Once it has left his
  // hand the follow-through cel keeps the flying projectile visible once.
  if(p.id==='jovin'&&p.move==='hit'&&p.connected&&p.attack<16)return p.attack>=4?11:1
  if(p.attack>=8)return 10
  return p.attack>=4?11:1
 }
 if(!p.ground)return p.vy>0?2:3
 if(p.landing>6)return 1
 if(p.run>0)return 4+Math.floor(p.stride*2/Math.PI)%4
 return 0
}
