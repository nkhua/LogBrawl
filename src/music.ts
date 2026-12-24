// Original music, played live by a small sequencer. Sixteen steps to a bar.
// Notes are semitones above the key's root. Banjo strings are simulated by Karplus-Strong plucking.
export type Song={bpm:number,key:number,lead:OscillatorType,feel:'menu'|'drive'|'night'}
type Note=[number,number,number] // step, length, pitch
type Chord=[number,'M'|'m']      // root, quality
type Part={chords:Chord[],lead:Note[][],drums:'full'|'build'|'light',harmony?:boolean}

const verse:Note[][]=[
 [[0,3,12],[3,3,15],[6,2,17],[8,3,19],[11,1,17],[12,2,15],[14,2,12]],
 [[0,3,20],[3,3,19],[6,2,15],[8,6,12],[14,2,15]],
 [[0,3,19],[3,3,22],[6,2,19],[8,3,15],[11,1,17],[12,4,19]],
 [[0,6,17],[6,2,14],[8,4,10],[12,2,12],[14,2,14]],
 [[0,3,12],[3,3,15],[6,2,17],[8,3,19],[11,1,17],[12,2,15],[14,2,12]],
 [[0,3,20],[3,3,24],[6,2,20],[8,6,19],[14,2,15]],
 [[0,3,17],[3,3,20],[6,2,24],[8,4,22],[12,4,20]],
 [[0,4,19],[4,4,23],[8,8,26]],
]
const chorus:Note[][]=[
 [[0,6,15],[6,6,20],[12,4,19]],[[0,6,17],[6,6,22],[12,4,26]],[[0,12,24],[12,4,22]],[[0,4,19],[4,4,15],[8,8,19]],
 [[0,6,15],[6,6,20],[12,4,24]],[[0,6,22],[6,6,26],[12,4,22]],[[0,8,27],[8,4,26],[12,4,22]],[[0,4,23],[4,4,26],[8,8,23]],
]
const minor:Chord[]=[[0,'m'],[8,'M'],[3,'M'],[10,'M'],[0,'m'],[8,'M'],[5,'m'],[7,'M']]
const battle:Part[]=[
 {chords:minor.slice(0,4),lead:[[],[],[],[]],drums:'build'},
 {chords:minor,lead:verse,drums:'full'},
 {chords:minor,lead:verse,drums:'full',harmony:true},
 {chords:[[8,'M'],[10,'M'],[0,'m'],[0,'m'],[8,'M'],[10,'M'],[3,'M'],[7,'M']],lead:chorus,drums:'full',harmony:true},
]
const major:Chord[]=[[0,'M'],[7,'M'],[9,'m'],[5,'M'],[0,'M'],[7,'M'],[5,'M'],[7,'M']]
const tune:Note[][]=[
 [[0,4,12],[4,2,16],[6,2,19],[8,6,16],[14,2,14]],[[0,4,14],[4,2,12],[6,2,11],[8,8,14]],
 [[0,4,16],[4,2,19],[6,2,21],[8,6,19],[14,2,16]],[[0,4,21],[4,4,17],[8,8,12]],
 [[0,4,12],[4,2,16],[6,2,19],[8,6,16],[14,2,14]],[[0,4,14],[4,4,19],[8,8,23]],
 [[0,4,24],[4,2,21],[6,2,17],[8,4,21],[12,4,19]],[[0,4,11],[4,4,14],[8,8,19]],
]
const lobby:Part[]=[
 {chords:major,lead:[[],[],[],[],[],[],[],[]],drums:'light'},
 {chords:major,lead:tune,drums:'light'},
 {chords:major,lead:tune,drums:'light',harmony:true},
]
const roll=[0,2,3,1,2,3,0,3,1,3,2,0,3,2,1,3]
const hz=(n:number)=>261.63*2**(n/12)

export function createMusic(ctx:BaseAudioContext,dest:AudioNode,noise:AudioBuffer){
 const bus=ctx.createGain(),tone=ctx.createBiquadFilter(),echo=ctx.createDelay(1),wet=ctx.createGain(),back=ctx.createGain()
 tone.type='lowpass';tone.frequency.value=16000;bus.gain.value=0
 bus.connect(tone).connect(dest);echo.connect(back).connect(echo);echo.connect(wet).connect(bus);back.gain.value=.28;wet.gain.value=.22
 const strings=new Map<number,AudioBuffer>()
 // The simulated string can only be a whole number of samples long, so playback speed corrects the tuning.
 const stringSize=(n:number)=>Math.max(2,Math.round(ctx.sampleRate/hz(n)-.5))
 function string(n:number){
  let b=strings.get(n)
  if(b)return b
  const rate=ctx.sampleRate,len=Math.floor(rate*.75),size=stringSize(n),line=new Float32Array(size)
  b=ctx.createBuffer(1,len,rate);const out=b.getChannelData(0)
  // A sharp pick near the bridge, with a drum-head thump under it.
  let seed=n*7919+13;for(let i=0;i<size;i++){seed=(seed*16807)%2147483647;line[i]=(seed/1073741823-1)*(i<size*.14?1:.55)}
  let prev=0
  for(let i=0;i<len;i++){const j=i%size,v=line[j];line[j]=(v+line[(j+1)%size])*.4975;prev+=.62*(v-prev);out[i]=prev*Math.min(1,i/30)*Math.exp(-i/rate*4.2)}
  strings.set(n,b);return b
 }
 function env(t:number,vol:number,attack:number,len:number){const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len);g.connect(bus);return g}
 function banjo(n:number,t:number,vol:number){const s=ctx.createBufferSource(),g=env(t,vol,.001,.62);s.buffer=string(n);s.playbackRate.value=hz(n)*(stringSize(n)+.5)/ctx.sampleRate;s.connect(g);s.start(t);s.stop(t+.65)}
 function osc(type:OscillatorType,f:number,t:number,len:number,g:AudioNode,detune=0){const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=detune;o.connect(g);o.start(t);o.stop(t+len+.03);return o}
 function bass(n:number,t:number,len:number,vol:number,soft:boolean){
  const g=env(t,vol,.006,len),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(soft?500:1100,t);f.frequency.exponentialRampToValueAtTime(soft?220:260,t+len);f.connect(g)
  osc(soft?'triangle':'sawtooth',hz(n),t,len,f);osc('sine',hz(n),t,len,g)
 }
 function lead(type:OscillatorType,n:number,t:number,len:number,vol:number,whistle:boolean){
  const g=env(t,vol,whistle?.05:.012,len*.98+.06),f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=whistle?5000:2600;f.connect(g);g.connect(echo)
  const o=osc(whistle?'sine':type,hz(n),t,len+.06,f),v=ctx.createOscillator(),d=ctx.createGain()
  if(whistle){o.frequency.setValueAtTime(hz(n)*.955,t);o.frequency.exponentialRampToValueAtTime(hz(n),t+.06)}
  else osc(type,hz(n),t,len+.06,f,9)
  v.frequency.value=5.6;d.gain.setValueAtTime(0,t);d.gain.linearRampToValueAtTime(hz(n)*.007,t+Math.min(.25,len));v.connect(d).connect(o.frequency);v.start(t);v.stop(t+len+.09)
 }
 function kick(t:number,vol:number){const g=env(t,vol,.002,.24),o=osc('sine',150,t,.24,g);o.frequency.exponentialRampToValueAtTime(44,t+.11)}
 function brush(t:number,vol:number,len:number,freq:number,type:BiquadFilterType){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=env(t,vol,.001,len);s.buffer=noise;s.loop=true;f.type=type;f.frequency.value=freq;s.connect(f).connect(g);s.start(t,(t*7.3)%.8);s.stop(t+len+.02)}
 function snare(t:number,vol:number){brush(t,vol,.16,1900,'bandpass');const g=env(t,vol*.6,.001,.1);osc('triangle',190,t,.1,g)}

 // Everything that starts on one sixteenth note.
 function step(song:Song,parts:Part[],n:number,t:number,heat:number){
  const bars=parts.reduce((k,p)=>k+p.chords.length,0)
  let bar=Math.floor(n/16)%bars,at=0;while(bar>=parts[at].chords.length)bar-=parts[at++].chords.length
  const part=parts[at],s=n%16,len=15/song.bpm,[root,quality]=part.chords[bar],k=song.key,menu=song.feel==='menu',night=song.feel==='night'
  const time=t+(menu&&s%2?len*.24:0),third=quality==='m'?3:4,low=root>6?root-12:root
  const tones=[low+k,low+7+k,low+12+k,low+12+third+k]
  // Banjo carries the harmony all the way through.
  if(!menu||s%2===0||s%8===3)banjo(tones[roll[s]]+(!menu&&s>=8&&roll[s]===3?12-third:0),time,(s%4===0?.34:.23)*(menu?1:.86))
  if(menu){
   if(s===0||s===8)bass(low+(s?7:0)+k-24,time,len*5,.34,true)
   if(s===0||s===10)kick(time,.3)
   if(s===4||s===12){brush(time,.17,.11,1500,'bandpass');brush(time+.014,.12,.09,1700,'bandpass')}
   if(s%4===2)brush(time,.045,.05,8000,'highpass')
  }else{
   const full=part.drums==='full'
   if(night?s%4===0||s===14:s%2===0)bass(low+k-24+(s===14?7:s===6&&!night?12:0),time,len*(night?3.2:1.7),full?.36:.26,night)
   if(s===0||(night?s===10:s===8||s===6&&heat>0)||!night&&s===4&&!full)kick(time,full?.62:.46)
   if(full?(night?s===8:s===4||s===12):bar===part.chords.length-1&&s>=8)snare(time,full?.34:.14+.025*(s-8))
   if(s%2===0||heat>0)brush(time,s%4===2?.085:.05,s%4===2?.09:.035,8500,'highpass')
   if(full&&s===0&&bar===0)brush(time,.2,1.1,5200,'highpass')
  }
  for(const [on,hold,pitch] of part.lead[bar])if(on===s){
   lead(song.lead,pitch+k,time,len*hold*.94,menu?.15:night?.17:.1,menu)
   // A second voice a chord tone below.
   if(part.harmony){const set=[0,third,7].map(x=>root+x),under=[...Array(4)].flatMap((_,o)=>set.map(x=>x+o*12-12)).filter(x=>x<pitch-2).sort((a,b)=>b-a)[0];if(under!==undefined)lead(song.lead,under+k,time,len*hold*.9,menu?.065:.05,menu)}
  }
  return len
 }
 let song:Song|null=null,parts=battle,n=0,next=0,timer=0,heat=0,level=.62,on=true
 const live=()=>ctx as AudioContext
 function pump(){
  if(!song||live().state!=='running')return
  if(next<ctx.currentTime-.3)next=ctx.currentTime+.05
  while(next<ctx.currentTime+.32)next+=step(song,parts,n++,next,heat)
 }
 function fade(to:number,time:number){bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setTargetAtTime(on?to:0,ctx.currentTime,time)}
 return {
  step,parts:(s:Song)=>s.feel==='menu'?lobby:battle,bus,
  play(to:Song|null){
   if(to===song||to&&song&&to.bpm===song.bpm&&to.key===song.key&&to.feel===song.feel)return
   song=to;heat=0;tone.frequency.setTargetAtTime(16000,ctx.currentTime,.05)
   if(!to){fade(0,.25);clearInterval(timer);timer=0;return}
   parts=to.feel==='menu'?lobby:battle;n=0;next=ctx.currentTime+.12
   echo.delayTime.value=Math.min(.9,45/to.bpm);fade(level,.08)
   if(!timer)timer=window.setInterval(pump,70);pump()
  },
  // Muffle the band while an ultimate or a freeze-frame has the floor.
  duck(under:boolean){tone.frequency.setTargetAtTime(under?420:16000,ctx.currentTime,under?.05:.16);fade(under?level*.6:level,.08)},
  push(h:number){heat=h},
  enable(value:boolean){on=value;fade(song?level:0,.05)},
 }
}
export const menuSong:Song={bpm:104,key:-5,lead:'sine',feel:'menu'}
