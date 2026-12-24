import type {Event,Match} from './game'
import {createMusic,type Song} from './music'
import {wet,eats,kit} from './characters'
// All sound is synthesised, so there are no audio files to load.
let ctx:AudioContext|undefined,out:GainNode,noise:AudioBuffer
let muted=false,quiet=false,band:ReturnType<typeof createMusic>|undefined,wanted:Song|null=null
try{muted=localStorage.getItem('logbrawl-muted')==='1';quiet=localStorage.getItem('logbrawl-music')==='off'}catch{/* private mode */}
export const isMuted=()=>muted,isQuiet=()=>quiet
export const asleep=()=>!ctx||ctx.state!=='running'
export function toggleMusic(){
 quiet=!quiet
 try{localStorage.setItem('logbrawl-music',quiet?'off':'on')}catch{/* private mode */}
 band?.enable(!muted&&!quiet)
 return quiet
}
export function song(next:Song|null){wanted=next;band?.play(next)}
export const duck=(on:boolean)=>band?.duck(on)
export const push=(heat:number)=>band?.push(heat)
// Three quick chords for the winner.
export function fanfare(){[[392,494,587],[440,554,659],[494,622,740,988]].forEach((c,i)=>c.forEach(n=>{tone(n,n,i===2?1.1:.17,.13,'square',.1+i*.17);tone(n/2,n/2,i===2?1.1:.17,.1,'sawtooth',.1+i*.17)}))}
export function toggleMute(){
 muted=!muted
 try{localStorage.setItem('logbrawl-muted',muted?'1':'0')}catch{/* private mode */}
 if(ctx)out.gain.setTargetAtTime(muted?0:.5,ctx.currentTime,.02)
 band?.enable(!muted&&!quiet)
 return muted
}
export function build(context:BaseAudioContext){
 const limit=context.createDynamicsCompressor()
 limit.threshold.value=-14;limit.ratio.value=8;limit.connect(context.destination)
 const gain=context.createGain();gain.gain.value=muted?0:.5;gain.connect(limit)
 const buffer=context.createBuffer(1,context.sampleRate,context.sampleRate),data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 return {gain,buffer,limit}
}
// Browsers only allow sound after a key press or click.
export function wake(){
 if(ctx){if(ctx.state==='suspended')void ctx.resume();return}
 if(typeof AudioContext==='undefined')return
 ctx=new AudioContext();const made=build(ctx);out=made.gain;noise=made.buffer
 band=createMusic(ctx,made.limit,noise);band.enable(!muted&&!quiet);band.play(wanted)
}
function tone(from:number,to:number,len:number,vol:number,type:OscillatorType='sine',delay=0){
 if(!ctx||muted)return
 const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
 o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(out);o.start(t);o.stop(t+len+.02)
}
function hiss(from:number,to:number,len:number,vol:number,q=1,type:BiquadFilterType='bandpass',delay=0){
 if(!ctx||muted)return
 const t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
 s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q
 f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.03,len*.2));g.gain.exponentialRampToValueAtTime(.0001,t+len)
 s.connect(f).connect(g).connect(out);s.start(t,Math.random()*.5);s.stop(t+len+.02)
}
const splash=(k=1)=>{hiss(2600,420,.5*k,.55*k,.7);hiss(700,160,.65*k,.5*k,.6,'lowpass')}
export const ui=(kind:'move'|'ok'|'deny')=>{
 if(kind==='move')tone(520,620,.06,.16,'triangle')
 else if(kind==='ok'){tone(520,540,.08,.22,'triangle');tone(780,800,.14,.22,'triangle',.07)}
 else{tone(190,150,.1,.2,'square');tone(150,120,.12,.2,'square',.09)}
}
export const beep=(last:boolean)=>last?(tone(880,890,.5,.34,'sawtooth'),tone(1320,1330,.5,.2,'triangle'),hiss(4000,900,.4,.2)):tone(440,445,.16,.3,'triangle')
export function play(events:Event[],match:Match){
 for(const e of events){
  const p=match.players[e.who],k=Math.min(1,(e.power??8)/26)
  switch(e.kind){
   case 'swing':{
    const heavy=e.move==='heavy'||e.move==='dash'||e.move==='dair'
    hiss(heavy?500:900,heavy?1700:2600,heavy?.2:.11,heavy?.24:.16,1.4)
    break}
   case 'release':hiss(420,3000,.2,.42,1.1);break
   case 'hit':
    // Body thump, crack, then a ring that grows with launch power.
    tone(210-70*k,46,.14+.22*k,.6+.35*k);hiss(3200-1700*k,480,.07+.12*k,.5+.3*k,.7)
    if(k>.5)tone(95,34,.42,.7*k,'triangle')
    if(e.lethal){tone(1500,240,.5,.26,'sawtooth');hiss(6000,500,.6,.42,.6)}
    break
   case 'trample':tone(180,60,.12,.6);hiss(1800,500,.08,.45);break
   case 'jump':tone(250,520,.13,.16,'triangle');break
   case 'double':tone(330,760,.15,.18,'triangle');hiss(1200,2600,.12,.1);break
   case 'land':tone(130,60,.08,.1+.2*k);break
   case 'step':hiss(500,240,.045,.09,.8,'lowpass');break
   case 'dodge':hiss(700,3200,.2,.26,2);break
   case 'grab':tone(300,190,.09,.24,'square');break
   case 'bounce':tone(150,45,.22,.55);break
   case 'grabbed':hiss(900,300,.12,.5);tone(150,80,.14,.5);break
   case 'rep':tone(120,300,.2,.5);hiss(400,1500,.18,.3);break
   case 'pumped':tone(80,300,.3,.8,'sawtooth');[392,494,659].forEach((n,i)=>tone(n,n*1.01,.16,.2,'square',i*.04));break
   case 'rise':kit(p).geyser?(hiss(300,1600,.5,.7,.8),tone(120,340,.4,.3)):wet(p)?splash(.6):tone(300,1050,.25,.2,'sawtooth');break
   case 'slam':splash(.9);tone(120,38,.3,.6);break
   case 'splash':splash(.9);break
   case 'crash':tone(110,34,.35,.7);hiss(900,140,.4,.6,.6,'lowpass');hiss(3200,700,.12,.3);break
   case 'rage':tone(90,210,.5,.45,'sawtooth');tone(135,320,.5,.25,'square',.05);hiss(400,2600,.45,.35,1.2);break
   case 'shield':tone(1300,700,.16,.3,'square');hiss(5200,2600,.14,.3,3);break
   case 'firewall':[520,780,1040].forEach((n,i)=>tone(n,n,.09,.2,'square',i*.05));break
   case 'throw':
    if(e.move==='bass'){tone(78,38,.5,1,'sine');tone(156,60,.3,.4,'square');hiss(200,90,.4,.5,.7,'lowpass')}
    else if(e.move==='wave')splash(.7)
    else if(e.move==='sauce')hiss(2600,900,.09,.4,2)
    else hiss(600,2800,.18,.34,1.5)
    break
   case 'splat':hiss(1500,260,.24,e.power?.8:.5,.8);tone(200,70,.16,.4);break
   case 'clank':for(const n of [523,1240,1870])tone(n,n*.97,.28,.16,'square');tone(120,50,.18,.6);break
   case 'catch':hiss(1600,700,.06,.3);tone(500,640,.07,.16,'triangle');break
   case 'chug':for(let i=0;i<7;i++){tone(210+i*14,120,.07,.3,'sine',.12+i*.13);hiss(700,300,.05,.14,1,'lowpass',.12+i*.13)}break
   case 'gulped':[392,494,587].forEach((n,i)=>tone(n,n*1.01,.2,.18,'triangle',i*.07));break
   case 'snap':tone(60,240,.5,1,'sawtooth');hiss(300,6000,.6,.8,.8);tone(900,120,.5,.4,'square',.08);break
   case 'pummel':if(e.who!==match.target)break;tone(190-e.power!*6,50,.13,.8);hiss(2600,500,.09,.7,.8);break
   case 'quake':tone(90,24,.8,1);hiss(1200,120,.7,.8,.6,'lowpass');break
   case 'sleep':tone(420,120,.8,.3);tone(300,90,1,.2,'triangle',.1);break
   case 'stunned':[900,1200,1000,1350].forEach((n,i)=>tone(n,n*.98,.12,.14,'triangle',i*.09));break
   case 'stir':hiss(700,300,.05,.12);break
   case 'boing':tone(130,420,.2,.42);tone(420,190,.14,.26,'sine',.17);break
   case 'overload':tone(60,190,.5,.9);hiss(900,3800,.4,.4);break
   case 'ditched':tone(330,311,.3,.24,'triangle');tone(277,220,.7,.24,'triangle',.3);break
   case 'slap':hiss(4200,900,.12,1,.8);tone(700,160,.09,.5,'square');break
   case 'taunt':
    if(p.id==='ethan'){tone(2300,2380,.12,.2,'square');tone(2300,2420,.34,.2,'square',.17)}
    else if(p.id==='sam')[0,1,2,3,4,5].forEach(i=>{tone([330,392,440,392,523,440][i],[330,392,440,392,523,440][i],.1,.13,'square',i*.13);hiss(7000,6000,.03,.14,1,'highpass',i*.13)})
    else{tone(300,460,.12,.2,'triangle');tone(460,620,.16,.2,'triangle',.12)}
    break
   case 'inhale':hiss(260,2400,1.35,.6,1.6);hiss(900,4200,1.3,.2,3);tone(90,210,1.3,.16,'sawtooth');break
   case 'gulp':tone(420,85,.22,.7);tone(160,60,.2,.5,'triangle',.12);break
   case 'chew':for(let i=0;i<3;i++)hiss(2400,600,.06,.6,1,'bandpass',i*.055);tone(150,80,.1,.4);break
   case 'spat':tone(110,520,.18,.5);hiss(700,2600,.16,.4);break
   case 'out':[392,330,262].forEach((n,i)=>tone(n,n*.98,.22,.24,'sawtooth',i*.13));break
   case 'cookie':tone(120,74,.42,.4,'sawtooth');tone(127,70,.45,.35,'square',.02);tone(300,900,.14,.3,'triangle');break
   case 'bite':hiss(3000,500,.13,.7,1);tone(520,780,.14,.2,'triangle',.08);break
   case 'wiggle':hiss(1500,900,.04,.22);break
   case 'crumble':hiss(3600,300,.35,.8,.7);tone(240,70,.2,.5);tone(400,1000,.2,.2,'triangle',.05);break
   case 'charged':tone(900,1700,.2,.2,'triangle');break
   case 'deny':ui('deny');break
   case 'ult':
    hiss(300,5200,.7,.42,1.2);[262,330,392,523].forEach((n,i)=>tone(n,n*1.01,.3,.2,'sawtooth',i*.06));tone(70,48,.75,.6)
    break
   case 'ultgo':
    if(kit(p).ult==='speech')for(let i=0;i<22;i++)tone(150+60*Math.sin(i*2.3),140+50*Math.sin(i*1.7),.11,.16,'sawtooth',.1+i*.125)
    else if(kit(p).ult==='bounce')for(let i=0;i<4;i++){tone(90,60,.3,.5,'triangle',.1+i*.54);hiss(400,1200,.2,.2,1,'bandpass',.3+i*.54)}
    else if(kit(p).ult==='rage'){tone(55,190,1,.6,'sawtooth');hiss(2400,5200,.9,.24,2);for(let i=0;i<6;i++)tone(70,45,.1,.6,'sine',i*.15)}
    else if(eats(p))for(let i=0;i<9;i++)hiss(1900,700,.05,.42,1.5,'bandpass',i*.155)
    else [659,784,988].forEach((n,i)=>tone(n,n*1.03,.2,.13,'triangle',.05+i*.1))
    break
   case 'burst':splash(1.2);tone(85,28,.8,.9);[196,294,392,587].forEach(n=>tone(n,n*1.5,.7,.13,'sawtooth'));break
   case 'ko':tone(130,24,1,.95);hiss(4200,130,1,.75,.5);tone(820,90,.7,.22,'sawtooth');break
  }
 }
}
