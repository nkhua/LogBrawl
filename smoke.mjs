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
 const begun=()=>until(()=>document.querySelector('#count').textContent==='')
 const pass=text=>console.log('ok  '+text)
 await wait(700);await shot('title')

 // Menus by keyboard alone
 await k.press('ArrowDown');await k.press('ArrowRight');assert.match(await page.textContent('#level'),/Hard/)
 await k.press('ArrowRight');await k.press('ArrowRight');assert.match(await page.textContent('#level'),/Normal/)
 await k.press('ArrowDown');await k.press('ArrowDown');await k.press('Enter')
 await page.waitForSelector('#modal.help:not([hidden])');await wait(500);await shot('controls');await k.press('Enter')
 await k.press('ArrowDown');await k.press('ArrowDown');assert.equal(await page.evaluate(()=>document.activeElement.id),'local')
 await k.press('Enter');pass('menus work without a mouse')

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

 // Both ultimates through the real keys
 for(const [i,key,name] of [[0,'h','Sam'],[1,'l','IP']]){
  await prime('m.players.forEach((p,i)=>Object.assign(p,{meter:i==='+i+'?100:0,x:i?2.4:-2.4,y:0,vx:0,vy:0,damage:20,stun:0,move:"",guard:0,buff:0,stocks:3,respawn:0,hang:0,climb:0}));m.freeze=0')
  await wait(120);await shot('ready-'+name);await k.press(key)
  await page.waitForSelector('#arena[data-ultimate="'+name+'"]');await wait(420);await shot('ult-'+name+'-1')
  await until(n=>window.match.ultLength-window.match.ultimate>n||!window.match.ultimate,i?98:116);await shot('ult-'+name+'-2')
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

 // A full match against the CPU, started from the menu
 await k.press('Escape');await wait(500);await k.press('ArrowDown');await k.press('ArrowDown');await k.press('Enter');await k.press('Enter');await begun()
 assert.equal(await page.locator('.tag').last().textContent(),'CPU');await wait(6000);await shot('cpu')
 assert.ok(await page.evaluate(()=>window.match.players[1].dealt>0));pass('CPU fights back')
 assert.deepEqual(errors,[]);console.log('Browser checks passed')
}finally{await browser?.close();await server.close()}
