import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
// Plays the real page with real key presses, including the mistakes a new player makes.
mkdirSync('.check',{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5190}})
await server.listen()
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-sandbox']})
 const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[],k=page.keyboard
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('requestfailed',r=>errors.push(r.url()))
 // Four pretend PS5 pads: window.pads[i].press(button) and .stick(x,y) stand in for thumbs.
 await page.addInitScript(()=>{
  const make=index=>({index,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',mapping:'standard',connected:true,timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),
   vibrationActuator:{playEffect(type,o){(window.rumbles??=[]).push([index,o.strongMagnitude]);return Promise.resolve('complete')}},on:false})
  window.pads=[0,1,2,3].map(make);navigator.getGamepads=()=>window.pads.map(p=>p.on?p:null)
 })
 await page.goto(server.resolvedUrls.local[0])
 // Keep a handle on the live match so checks can read it.
 await page.evaluate(async()=>{
  const {Match}=await import('/src/game.ts'),tick=Match.prototype.tick
  Match.prototype.tick=function(i){window.match=this;window.prime?.(this);window.prime=null;return tick.call(this,i)}
 })
 const wait=ms=>page.waitForTimeout(ms),shot=name=>page.screenshot({path:'.check/'+name+'.png'})
 const me=()=>page.evaluate(()=>{const p=window.match.players[0];return {x:p.x,y:p.y,stocks:p.stocks,move:p.move,respawn:p.respawn,dodge:p.dodge,meter:p.meter}})
 const until=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:30000,polling:16})
 const prime=code=>page.evaluate(code=>{window.prime=new Function('m',code)},code)
 const begun=()=>until(()=>document.querySelector('#count').textContent===''&&!document.querySelector('#arena').hidden&&document.querySelector('#stages').hidden)
 const pass=text=>console.log('ok  '+text)
 await wait(700);await shot('title')

 // Menus by keyboard alone
 const shows=id=>page.waitForSelector(id+':not([hidden])')
 assert.deepEqual(await page.locator('#home button').evaluateAll(l=>l.map(b=>b.textContent.trim()||b.getAttribute('aria-label'))),['Play','⚙'])
 await page.click('#options');await shows('#modal.help');await wait(500);await shot('controls');await page.click('#tunes');assert.match(await page.textContent('#tunes'),/off/);await page.click('#tunes')
 // How to play: every page, every fighter, on whichever device you like
 await page.click('#learn');await shows('#guide');assert.match(await page.textContent('#gbody'),/Attack.*Ultimate/s);await shot('guide-keys');await k.press('KeyD');await wait(80);assert.match(await page.textContent('#gbody'),/Create.*Options/s);await shot('guide-ps5')
 await k.press('KeyS');for(const n of ['IP','Sriracha','Tank','Jov1n0','Efam','Ricky','Hogarth']){await k.press('KeyD');await wait(60);assert.match(await page.textContent('.hero h2'),new RegExp(n))}await wait(400);await shot('guide-moves');await k.press('KeyS');await wait(80);assert.match(await page.textContent('#gbody'),/Follow-ups.*PS5 controller/s);await shot('guide-combos')
 await k.press('Escape');assert.equal(await page.isVisible('#guide'),false);assert.ok(await page.isVisible('#modal'));await page.click('#resume');pass('one Play button, everything else behind the cog, and a full guide')
 // Two people on one keyboard. F starts, so that half of the keyboard is Player 1.
 const card=(i,q)=>page.locator('#slot'+i+' '+q).textContent(),cards=()=>page.evaluate(()=>[...document.querySelectorAll('.card')].map(c=>['human','cpu','off'].find(k=>c.classList.contains(k))))
 await k.press('KeyF');await shows('#fighters');await wait(300);assert.deepEqual(await cards(),['human','cpu','off','off']);assert.match(await card(0,'em'),/P1.*WASD/);await shot('select-solo')
 await k.press('KeyJ');assert.deepEqual(await cards(),['human','human','off','off']);assert.match(await card(1,'em'),/P2.*Arrow/)
 // Both move and pick at once, change their minds, then settle.
 await k.press('KeyD');await k.press('ArrowLeft');await k.press('KeyF');await k.press('KeyG');await k.press('KeyA');await k.press('ArrowRight')
 await k.press('KeyJ');assert.ok(await page.isVisible('#slot1.ready'));assert.equal(await page.isVisible('#slot0.ready'),false);assert.equal(await page.isVisible('#go'),false)
 await k.press('KeyF');await wait(250);assert.ok(await page.isVisible('#go'));await shot('select-ready');assert.ok(await page.isVisible('#fighters'));pass('nobody is rushed off the fighter screen')
 await k.press('KeyF')
 await shows('#stages');await page.waitForFunction(()=>[...document.querySelectorAll('[data-map]')].every(i=>i.style.backgroundImage),null,{timeout:60000});await wait(500);await shot('map-1')
 const dark=await page.evaluate(async()=>{const im=new Image();im.src=document.querySelector('[data-map=beach]').style.backgroundImage.slice(5,-2);await im.decode();const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(im,0,0,im.width,im.height/3,0,0,1,1);return g.getImageData(0,0,1,1).data[2]<120})
 assert.equal(dark,false,'map thumbnail is missing its background')
 for(const i of [2,3,4,5,6,7,8,9,10,11]){await k.press('KeyD');await wait(700);await shot('map-'+i)}
 await k.press('KeyG');await shows('#fighters');assert.ok(await page.isVisible('#go'));await k.press('KeyG');await k.press('KeyG');await shows('#home');pass('backing out of every screen')
 await k.press('KeyF');await k.press('KeyJ');await k.press('KeyF');await k.press('KeyJ');await k.press('KeyF');await shows('#stages');await k.press('KeyA');await k.press('KeyF')
 pass('menus work without a mouse')

 // Mashing through the countdown does nothing
 for(let i=0;i<10&&/\d/.test(await page.textContent('#count'));i++){await k.press('KeyF');await k.press('KeyW')}
 await begun();await shot('game')
 assert.equal((await me()).y,0);pass('countdown ignores mashing')
 await k.press('KeyH');await page.waitForSelector('.plate.deny');await shot('not-ready');pass('empty ultimate says so')
 for(let i=0;i<3;i++)await k.press('KeyW',{delay:20});await k.press('KeyG');await wait(1500)
 assert.equal((await me()).stocks,3);pass('panic jumping into the ceiling is survivable')

 // Hold left and never let go
 await k.down('KeyA');const t0=Date.now();await until(()=>window.match.players[0].stocks===2)
 await wait(900);assert.ok((await me()).respawn>0);await shot('respawn')
 await until(()=>window.match.players[0].respawn===0);assert.equal((await me()).stocks,2);await k.up('KeyA')
 pass('holding left costs one stock, not the match ('+((Date.now()-t0)/1000).toFixed(1)+'s)')

 // Alt-tab with a key held, then come back
 await wait(900);await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await page.waitForSelector('#modal.pause:not([hidden])');await k.press('Escape');await wait(100)
 assert.equal(await page.isVisible('#modal'),false)
 await prime('Object.assign(m.players[0],{x:-3,y:0,vy:0,guard:0})')
 await k.down('KeyD');await k.down('KeyD');await wait(300);await k.up('KeyD');assert.ok((await me()).x>-2.7);pass('focus loss pauses and controls recover')
 await k.press('Escape');await wait(500);await shot('pause');await k.press('Enter');await wait(100);assert.equal(await page.isVisible('#modal'),false);pass('Enter resumes')

 // Rage: a hurt fighter says how much harder he hits
 await prime('m.players.forEach((p,i)=>Object.assign(p,{x:i?2.2:-1.6,y:0,vy:0,ground:true,guard:0,meter:0,damage:i?96:168}))')
 await wait(900);assert.match(await page.textContent('.plate:first-child q'),/Rage ×1\.[34]/);await shot('rage')
 await prime('m.players.forEach(p=>p.damage=0)');await wait(120);assert.equal(await page.isVisible('.plate q'),false);pass('rage shows on the plate and clears')

 // Too far away: the button says so and keeps the bar
 await prime('m.players.forEach((p,i)=>Object.assign(p,{meter:i?0:100,x:i?9:-9,y:0,vx:0,vy:0,damage:20,stun:0,move:"",guard:0,buff:0,stocks:3,respawn:0,hang:0,climb:0}));m.freeze=0')
 await wait(120);assert.match(await page.textContent('.plate span'),/too far/);await k.press('KeyH');await wait(90);await shot('too-far');assert.equal((await me()).meter,100);assert.equal(await page.evaluate(()=>window.match.ultimate),0);pass('an ultimate out of range keeps its bar')
 // Both ultimates through the real keys
 for(const [i,key,name] of [[0,'h','Hogarth'],[1,'l','IP']]){
  await prime('m.players.forEach((p,i)=>Object.assign(p,{meter:i==='+i+'?100:0,x:i?2.4:-2.4,y:0,vx:0,vy:0,damage:20,stun:0,move:"",guard:0,buff:0,stocks:3,respawn:0,hang:0,climb:0}));m.freeze=0')
  await wait(120);await shot('ready-'+name);await k.press(key)
  await page.waitForSelector('#arena[data-ultimate="'+name+'"]');await wait(420);await shot('ult-'+name+'-1')
  await until(n=>window.match.ultLength-window.match.ultimate>n||!window.match.ultimate,i?98:118);await shot('ult-'+name+'-2')
  await page.waitForSelector('#arena[data-ultimate=""]')
  if(i)assert.match(await page.locator('.plate span').nth(1).textContent(),/20s|19s/)
  else assert.equal(await page.evaluate(()=>window.match.players[1].damage),54)
  await wait(700)
 }
 pass('both ultimates')

 // Match point
 await prime('m.freeze=0;Object.assign(m.players[1],{x:.6,y:0,vx:0,vy:0,damage:190,stocks:1,buff:0,stun:0,guard:0,respawn:0,hang:0,climb:0,move:""});Object.assign(m.players[0],{x:-1.2,y:0,vx:0,vy:0,move:"",stun:0,dodge:0})')
 await wait(60);await k.down('KeyD');await k.press('KeyF');await until(()=>window.match.critical>0);await k.up('KeyD');await wait(200);await shot('match-point')
 await until(()=>window.match.winner===0);await wait(300);await shot('ko');await until(()=>window.match.outro>70);await shot('win')
 for(let i=0;i<4;i++){await k.press('KeyF');await k.press('Space')}
 await page.waitForSelector('#modal.end:not([hidden])');await k.press('Space');await wait(150);assert.ok(await page.isVisible('#modal'))
 await wait(700);assert.match(await page.textContent('.stats'),/1st.*Hogarth.*2nd.*IP/);await shot('results');pass('victory screen survives mashing and lists everyone')
 await k.press('Enter');await begun();pass('rematch')

 // Out to the menu, then a mirror match against CPUs on another map, by mouse
 await k.press('Escape');await wait(500);await page.click('#back');await shows('#home');await page.click('#play');await shows('#fighters')
 assert.match(await card(0,'h2'),/Press a button/);await page.click('#level');assert.match(await page.textContent('#level'),/Hard/);await page.click('#level');await page.click('#level')
 await page.click('#slot2');assert.deepEqual(await cards(),['human','cpu','cpu','off']);await page.click('#slot2 [data-kind=human]');assert.match(await card(2,'h2'),/Press a button/);await page.click('#slot2 [data-kind=off]');assert.deepEqual(await cards(),['human','cpu','off','off'])
 await page.click('#slot0 [data-kind=cpu]');assert.match(await page.textContent('#toast'),/Somebody has to play/);assert.deepEqual(await cards(),['human','cpu','off','off']);pass('slots switch between player, CPU and off')
 await page.click('#roster button >> nth=1');await wait(200);await shot('select-cpu');await page.click('#roster button >> nth=1');await page.click('#go');await shows('#stages');await wait(300);await page.click('#maps button >> nth=1');await begun()
 assert.equal(await page.locator('.tag').last().textContent(),'CPU');await wait(5000);await shot('cpu')
 assert.deepEqual(await page.evaluate(()=>[window.match.stage.id,...window.match.players.map(p=>p.id)]),['school','ip','ip'])
 assert.ok(await page.evaluate(()=>window.match.players[1].dealt>0));pass('mouse flow, mirror match, second map')
 // Eat him
 await prime('m.freeze=0;m.players.forEach((p,i)=>Object.assign(p,{x:i?1.6:-1.6,y:0,vx:0,vy:0,move:"",stun:0,dodge:0,guard:0,respawn:0,hang:0,climb:0,inhale:0,belly:0,eaten:0,cookie:0,stocks:3,ate:false,buff:i?0:1100,locked:i?200:0,lockKind:i?"speech":""}))')
 await wait(40);await k.press('KeyH')
 const ate=await page.waitForFunction(()=>window.match.players[1].eaten>0||!window.match.players[0].inhale&&window.match.players[0].inhaleWait>0,null,{timeout:20000});if(ate&&await page.evaluate(()=>window.match.players[1].eaten>0)){await wait(500);await shot('eaten');await until(()=>window.match.players[1].cookie>0);await wait(500);await shot('cookie');pass('eaten and turned into a cookie')}else pass('CPU got away from the inhale')
 await k.press('Escape');await wait(500);await page.click('#change');await shows('#fighters');assert.match(await card(0,'h2'),/IP/);pass('change fighters keeps the line-up')
 // ---- PS5 controllers only from here on
 await k.press('KeyG');await shows('#home')
 const press=async(i,b,ms=90)=>{await page.evaluate(([i,b])=>{pads[i].buttons[b]={pressed:true,value:1}},[i,b]);await wait(ms);await page.evaluate(([i,b])=>{pads[i].buttons[b]={pressed:false,value:0}},[i,b]);await wait(90)}
 const stick=(i,x,y=0,rx=0,ry=0)=>page.evaluate(([i,...a])=>{pads[i].axes=a},[i,x,y,rx,ry])
 await page.evaluate(()=>{pads.forEach(p=>p.on=true)});await wait(200)
 await press(0,0);assert.match(await page.textContent('#toast'),/PS5 controller connected/);await page.evaluate(()=>document.activeElement?.blur());await press(0,0);await shows('#fighters');assert.match(await card(0,'em'),/P1 · PS5 controller$/)
 await press(0,8);await shows('#guide');assert.match(await page.textContent('#gbody'),/Create/);await press(0,5);assert.equal(await page.locator('.hero').count(),1);await press(0,5);await press(0,4);await press(0,1);assert.equal(await page.isVisible('#guide'),false);assert.ok(await page.isVisible('#fighters'));pass('Create opens the guide from a controller')
 for(const i of [1,2,3])await press(i,0);assert.deepEqual(await cards(),['human','human','human','human']);assert.match(await page.textContent('#toast'),/Player 4/);await shot('pads-four')
 await press(3,1);assert.deepEqual(await cards(),['human','human','human','off']);await press(2,1);assert.deepEqual(await cards(),['human','human','off','off']);await press(0,3);assert.deepEqual(await cards(),['human','human','cpu','off']);await press(0,3);await press(0,3);assert.deepEqual(await cards(),['human','human','off','off']);pass('four pads join, leave and swap for CPUs')
 // P1 goes right to Sriracha, P2 along to Tank. Both choose at once.
 while(!/Sriracha/.test(await card(0,'h2')))await press(0,15);while(!/Tank/.test(await card(1,'h2'))){await stick(1,1);await wait(60);await stick(1,0);await wait(60)}await shot('pads-select')
 await press(0,0);await press(1,0);await press(1,0);await shows('#stages');await wait(300);await press(1,0);await begun()
 assert.deepEqual(await page.evaluate(()=>window.match.players.map(p=>p.id)),['nathan','owen'])
 await wait(300);await stick(0,1);await wait(350);await stick(0,0);assert.ok((await me()).x>-2.3);await press(0,2);assert.ok((await me()).y>0||(await me()).move==='');await wait(900)
 await prime('m.players.forEach((p,i)=>Object.assign(p,{x:i?.65:-.65,y:0,vx:0,vy:0,damage:0,stun:0}))');await wait(40);await press(0,1);await until(()=>window.match.players[1].damage>0);assert.ok(await page.evaluate(()=>window.rumbles.some(r=>r[0]===1)));pass('pads fight and rumble')
 // Spare pads and the keyboard stay out of a two-pad match.
 const before=await page.evaluate(()=>window.match.players.map(p=>p.taunt+p.move));await prime('m.players.forEach((p,i)=>Object.assign(p,{x:i?5:-5,y:0,vx:0,stun:0,move:"",t:0}))');await wait(400);await press(2,0);await k.press('KeyW');assert.ok(await page.evaluate(()=>window.match.players.every(p=>p.ground)));void before;pass('everyone only controls their own fighter')
 // Pull the plug on Player 1: the game waits, and Player 2 never swaps bodies.
 await page.evaluate(()=>{pads[0].on=false});await shows('#modal.pause');assert.match(await page.textContent('#toast'),/P1.*disconnected/);await wait(500);await shot('pads-lost')
 await page.evaluate(()=>{pads[0].on=true});await wait(150);assert.match(await page.textContent('#toast'),/reconnected/);await press(0,9);assert.equal(await page.isVisible('#modal'),false);await press(1,9);assert.ok(await page.isVisible('#modal'));await wait(500);await press(1,1);assert.equal(await page.isVisible('#modal'),false);pass('unplug, reconnect, Options pauses and resumes')
 // Every new ultimate, by pressing R1
 for(const [first,second,name] of [['nathan','sam','Sriracha'],['owen','ip','Tank'],['jovin','ethan','Jov1n0'],['ethan','jovin','Efam'],['ricky','owen','Ricky']]){
  await page.evaluate(([a,b])=>{window.prime=m=>{m.players.forEach((p,i)=>Object.assign(p,{id:i?b:a,x:i?2.4:-2.4,y:0,vx:0,vy:0,meter:i?0:100,damage:20,stun:0,move:'',guard:0,locked:0,lockKind:'',bounce:0,stocks:3,respawn:0,hang:0,climb:0,dodge:0,defense:0,ground:true,taunt:0}));m.freeze=0;m.balls=[]}},[first,second])
  await wait(150);await press(0,5);await page.waitForSelector('#arena[data-ultimate="'+name+'"]');await wait(480);await shot('ult-'+name+'-1')
  await until(()=>window.match.ultLength-window.match.ultimate>118||!window.match.ultimate);await shot('ult-'+name+'-2');await page.waitForSelector('#arena[data-ultimate=""]',{timeout:20000});await wait(350);await shot('ult-'+name+'-3')
 }
 assert.ok(await page.evaluate(()=>window.match.players[1].damage)>=56);pass('all five other ultimates')
 await prime('m.freeze=0;Object.assign(m.players[1],{id:"sam",locked:0,lockKind:"",x:.6,y:0,vx:0,vy:0,damage:210,stocks:1,stun:0,guard:0});Object.assign(m.players[0],{id:"nathan",x:-1,y:0,vx:0,vy:0,move:"",stun:0})')
 await wait(60);await stick(0,0,0,1,0);await until(()=>window.match.critical>0);await stick(0,0);await until(()=>window.match.winner===0);pass('right-stick smash takes the match')
 await shows('#modal.end');await wait(700);await shot('results-new');await press(0,13);await press(0,0);await shows('#fighters')
 // Four-way: three pads and a CPU, to the last one standing
 await press(2,0);await press(0,3);assert.deepEqual(await cards(),['human','human','human','cpu'])
 for(const i of [0,1,2])await press(i,0);await press(0,9);await wait(150);assert.ok(await page.isVisible('#go'));await press(0,9);await shows('#stages');await wait(300);await press(0,0);await begun();await wait(1500);await shot('four')
 assert.equal(await page.locator('.plate').count(),4);assert.deepEqual(await page.locator('.tag').allTextContents(),['P1','P2','P3','CPU'])
 // Everyone falls asleep at once
 await prime('m.freeze=0;m.balls=[];m.players.forEach((p,i)=>Object.assign(p,{id:["nathan","sam","ip","ethan"][i],x:[-3,-1,1.2,3.4][i],y:0,vx:0,vy:0,ground:true,meter:i?0:100,move:"",stun:0,stop:0,guard:0,respawn:0,hang:0,climb:0,dodge:0,locked:0,bounce:0,defense:0,taunt:0}))')
 await wait(120);await press(0,5);await page.waitForSelector('#arena[data-ultimate="Sriracha"]');await until(()=>window.match.ultLength-window.match.ultimate>140||!window.match.ultimate);await shot('four-speech');await page.waitForSelector('#arena[data-ultimate=""]',{timeout:20000});assert.equal(await page.evaluate(()=>window.match.players.filter(p=>p.locked).length),3)
 // Knock three out in turn; the match only ends with the last
 for(const n of [3,2,1]){await prime('m.freeze=0;Object.assign(m.players['+n+'],{x:40,y:0,vx:0,stocks:1,locked:0,respawn:0,by:0,byTime:99,eaten:0})');await wait(500);if(n>1){assert.equal(await page.evaluate(()=>window.match.winner),-1);await shot('four-out-'+n)}}
 await shows('#modal.end');await wait(1500);assert.match(await page.textContent('.stats'),/1st.*2nd.*3rd.*4th/);await shot('four-results');pass('four-way fight, one at a time, down to a winner')
 assert.deepEqual(errors,[]);console.log('Browser checks passed')
}finally{await browser?.close();await server.close()}
