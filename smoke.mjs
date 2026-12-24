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
 // Two pretend PS5 pads: window.pads[i].press(button) and .stick(x,y) stand in for thumbs.
 await page.addInitScript(()=>{
  const make=index=>({index,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',mapping:'standard',connected:true,timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0})),
   vibrationActuator:{playEffect(type,o){(window.rumbles??=[]).push([index,o.strongMagnitude]);return Promise.resolve('complete')}},on:false})
  window.pads=[make(0),make(1),make(2)];navigator.getGamepads=()=>window.pads.map(p=>p.on?p:null)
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
 await k.press('ArrowDown');await k.press('ArrowDown');await k.press('Enter')
 await shows('#modal.help');await wait(500);await shot('controls');await k.press('Enter')
 await k.press('ArrowUp');assert.equal(await page.evaluate(()=>document.activeElement.id),'local');await k.press('Enter')
 await shows('#fighters');await wait(400);await shot('select-2p')
 // Both players move and pick at once, change their minds, then settle.
 await k.press('KeyD');await k.press('ArrowLeft');await k.press('KeyF');await k.press('KeyG');await k.press('KeyA');await k.press('ArrowRight')
 await k.press('KeyJ');assert.ok(await page.isVisible('#side1.ready'));assert.equal(await page.isVisible('#side0.ready'),false)
 await k.press('KeyF');await wait(250);await shot('select-ready')
 await shows('#stages');await page.waitForFunction(()=>[...document.querySelectorAll('[data-map]')].every(i=>i.style.backgroundImage),null,{timeout:60000});await wait(500);await shot('map-1')
 const dark=await page.evaluate(async()=>{const im=new Image();im.src=document.querySelector('[data-map=falls]').style.backgroundImage.slice(5,-2);await im.decode();const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.drawImage(im,0,0,im.width,im.height/3,0,0,1,1);return g.getImageData(0,0,1,1).data[2]<120})
 assert.equal(dark,false,'map thumbnail is missing its background')
 await k.press('KeyD');await wait(700);await shot('map-2');await k.press('KeyD');await wait(700);await shot('map-3');for(const i of [4,5,6]){await k.press('KeyD');await wait(700);await shot('map-'+i)}
 await k.press('KeyG');await shows('#fighters');await k.press('KeyG');await shows('#home');pass('backing out of every screen')
 await k.press('ArrowDown');await k.press('Enter');await k.press('KeyF');await k.press('KeyJ');await shows('#stages');await k.press('KeyA');await k.press('KeyF')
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

 // Both ultimates through the real keys
 for(const [i,key,name] of [[0,'h','Sam'],[1,'l','IP']]){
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
 await until(()=>window.match.winner===0);await wait(300);await shot('ko');await wait(1700);await shot('win')
 for(let i=0;i<4;i++){await k.press('KeyF');await k.press('Space')}
 await page.waitForSelector('#modal.end:not([hidden])');await k.press('Space');await wait(150);assert.ok(await page.isVisible('#modal'))
 await wait(700);await shot('results');pass('victory screen survives mashing')
 await k.press('Enter');await begun();pass('rematch')

 // Out to the menu, then a mirror match against the CPU on another map, by mouse
 await k.press('Escape');await wait(500);await page.click('#back');await shows('#home');await page.click('#solo');await shows('#fighters')
 assert.ok(await page.isVisible('#side1.waiting'));await page.click('#level');assert.match(await page.textContent('#level'),/Hard/);await page.click('#level');await page.click('#level')
 await page.click('#roster button >> nth=1');await wait(200);await shot('select-cpu');await page.click('#roster button >> nth=1');await shows('#stages');await wait(300);await page.click('#maps button >> nth=1');await begun()
 assert.equal(await page.locator('.tag').last().textContent(),'CPU');await wait(5000);await shot('cpu')
 assert.deepEqual(await page.evaluate(()=>[window.match.stage.id,...window.match.players.map(p=>p.id)]),['school','ip','ip'])
 assert.ok(await page.evaluate(()=>window.match.players[1].dealt>0));pass('mouse flow, mirror match, second map')
 // Eat him
 await prime('m.freeze=0;m.players.forEach((p,i)=>Object.assign(p,{x:i?1.6:-1.6,y:0,vx:0,vy:0,move:"",stun:0,dodge:0,guard:0,respawn:0,hang:0,climb:0,inhale:0,belly:0,eaten:0,cookie:0,stocks:3,ate:false,buff:i?0:1100}))')
 await wait(40);await k.press('KeyH')
 const ate=await page.waitForFunction(()=>window.match.players[1].eaten>0||!window.match.players[0].inhale&&window.match.players[0].inhaleWait>0,null,{timeout:20000});if(ate&&await page.evaluate(()=>window.match.players[1].eaten>0)){await wait(500);await shot('eaten');await until(()=>window.match.players[1].cookie>0);await wait(500);await shot('cookie');pass('eaten and turned into a cookie')}else pass('CPU got away from the inhale')
 await k.press('Escape');await wait(500);await page.click('#change');await shows('#fighters');pass('change fighters from pause')
 // ---- PS5 controllers only from here on
 await k.press('KeyG');await shows('#home')
 const press=async(i,b,ms=90)=>{await page.evaluate(([i,b])=>{pads[i].buttons[b]={pressed:true,value:1}},[i,b]);await wait(ms);await page.evaluate(([i,b])=>{pads[i].buttons[b]={pressed:false,value:0}},[i,b]);await wait(90)}
 const stick=(i,x,y=0,rx=0,ry=0)=>page.evaluate(([i,...a])=>{pads[i].axes=a},[i,x,y,rx,ry])
 await page.evaluate(()=>{pads[0].on=pads[1].on=pads[2].on=true});await wait(200)
 assert.match(await page.textContent('#padline'),/press any button/);await press(0,0);assert.match(await page.textContent('#toast'),/PS5 pad joined as Player 1/)
 await press(1,5);await wait(100);assert.match(await page.textContent('#padline'),/P1.*P2/);await shot('pads-home')
 await press(2,0);assert.match(await page.textContent('#toast'),/Both seats/)
 await page.evaluate(()=>document.activeElement?.blur());await press(0,13);await press(0,13);await press(1,0);await shows('#fighters');pass('pads join and drive the main menu')
 // P1 goes right twice to Nathan, P2 down and across to whoever is there. Both choose at once.
 await press(0,14);await press(0,15);await press(0,15);await stick(1,1);await wait(120);await stick(1,0);await wait(80);await press(1,15);await shot('pads-select')
 const names=await page.evaluate(()=>[0,1].map(i=>document.querySelector('#side'+i+' h2').textContent));assert.equal(names[0],'Nathan');assert.equal(names[1],'Owen')
 await press(0,0);await press(1,0);await shows('#stages');await wait(300);await press(1,0);await begun()
 assert.deepEqual(await page.evaluate(()=>window.match.players.map(p=>p.id)),['nathan','owen'])
 await wait(300);await stick(0,1);await wait(350);await stick(0,0);assert.ok((await me()).x>-2.3);await press(0,0);assert.ok((await me()).y>0||(await me()).move==='');await wait(900)
 await prime('m.players.forEach((p,i)=>Object.assign(p,{x:i?.65:-.65,y:0,vx:0,vy:0,damage:0,stun:0}))');await wait(40);await press(0,2);await until(()=>window.match.players[1].damage>0);assert.ok(await page.evaluate(()=>window.rumbles.some(r=>r[0]===1)));pass('pads fight and rumble')
 // Pull the plug on Player 1: the game waits, and Player 2 never swaps bodies.
 await page.evaluate(()=>{pads[0].on=false});await shows('#modal.pause');assert.match(await page.textContent('#toast'),/Player 1.*disconnected/);await wait(500);await shot('pads-lost')
 await page.evaluate(()=>{pads[0].on=true});await wait(150);assert.match(await page.textContent('#toast'),/reconnected/);await press(0,9);assert.equal(await page.isVisible('#modal'),false);await press(1,9);assert.ok(await page.isVisible('#modal'));await wait(500);await press(1,1);assert.equal(await page.isVisible('#modal'),false);pass('unplug, reconnect, Options pauses and resumes')
 // Every new ultimate, by pressing triangle
 for(const [first,second,name] of [['nathan','sam','Nathan'],['owen','ip','Owen'],['jovin','ethan','Jovin'],['ethan','jovin','Ethan']]){
  await page.evaluate(([a,b])=>{window.prime=m=>{m.players.forEach((p,i)=>Object.assign(p,{id:i?b:a,x:i?2.4:-2.4,y:0,vx:0,vy:0,meter:i?0:100,damage:20,stun:0,move:'',guard:0,locked:0,lockKind:'',bounce:0,stocks:3,respawn:0,hang:0,climb:0,dodge:0,defense:0,ground:true,taunt:0}));m.freeze=0;m.balls=[]}},[first,second])
  await wait(150);await press(0,3);await page.waitForSelector('#arena[data-ultimate="'+name+'"]');await wait(480);await shot('ult-'+name+'-1')
  await until(()=>window.match.ultLength-window.match.ultimate>118||!window.match.ultimate);await shot('ult-'+name+'-2');await page.waitForSelector('#arena[data-ultimate=""]',{timeout:20000});await wait(350);await shot('ult-'+name+'-3')
 }
 assert.equal(await page.evaluate(()=>window.match.players[1].lockKind),'slap');pass('all four new ultimates')
 await prime('m.freeze=0;Object.assign(m.players[1],{id:"sam",locked:0,lockKind:"",x:.6,y:0,vx:0,vy:0,damage:210,stocks:1,stun:0,guard:0});Object.assign(m.players[0],{id:"nathan",x:-1,y:0,vx:0,vy:0,move:"",stun:0})')
 await wait(60);await stick(0,0,0,1,0);await until(()=>window.match.critical>0);await stick(0,0);await until(()=>window.match.winner===0);pass('right-stick smash takes the match')
 await shows('#modal.end');await wait(700);await shot('results-new');await press(0,15);await press(0,0);await shows('#fighters')
 assert.deepEqual(errors,[]);console.log('Browser checks passed')
}finally{await browser?.close();await server.close()}
