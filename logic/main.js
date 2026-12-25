import {switchBank,relayPanel,live,transfer,balanced,fuelPanel,wave,terminalPanel,lookup,transmissions,endings} from './echo.js';
import {camera,walk,render,target,activate} from './scene.js';
const $=id=>document.getElementById(id);
const world=$('world'), panel=$('panel'), overlay=$('overlay');
const keys=new Set();
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let mode='intro', elapsed=0, notice='', until=0, dragging=false, moved=0;
let prefs={};
try {prefs=JSON.parse(localStorage.getItem('orpheus.settings.v1'))||{}} catch {}
world.style.filter='brightness('+(prefs.light??100)+'%)';
$('aim').hidden=prefs.aim===false;
const state={
  log:false, drawer:false, power:false, radio:false, chart:false, air:false,
  vault:false, beacon:false, tank:false, terminal:false, cargo:null, pin:false, tiles:false, signal:false, pc:false,
  frequency:120, offset:12, board:[1,3,6,4,0,2,7,5,8]
};
const tasks=[
 ['log','Open Crew log'],
 ['drawer','Recover the fuse • 02'],
 ['power','Restore power • 03'],
 ['radio','Tune the radio • 04'],
 ['chart','Inspect the star map • 05'],
 ['air','Vent the air line • 06'],
 ['vault','Retrieve the launch key • 07'],
 ['beacon','Transmit SOS • 08'],
 ['tank','Prime the fuel pump • 09'],
 ['tiles','Rebuild the grid • Flight computer'],
 ['signal','Align the signal • Flight computer'],
 ['terminal','Trace the voice • Flight computer'],
 ['cargo','Choose your payload • Flight computer'],
 ['pc','Plot the route • Flight computer'],
 ['pin','Authorize launch • Launch PIN'],
 ['escape','Board the pod • opposite the computer']
];
function chapter(){
  return !state.power?'I   /   BLACKOUT':!state.tank?'II   /   SECOND SIGNAL':!state.pc?'III   /   THE PASSENGER':'IV   /   DEPARTURE';
}
function objective(){return tasks.find(([key])=>!state[key])[1]}
const ready=()=>tasks.slice(0,-1).every(([key])=>state[key]);
const names={log:'Crew log',drawer:'Tool drawer',power:'Breaker',radio:'Radio',chart:'Star map',air:'Air valve',vault:'Safe',beacon:'SOS beacon',tank:'Fuel pump',pc:'Flight computer',pod:'Escape pod'};
let audio;
function ping(hz=560){
  if(!window.AudioContext)return;
  audio??=new AudioContext();
  audio.resume();
  const tone=audio.createOscillator(),gain=audio.createGain();
  tone.frequency.value=hz;
  gain.gain.value=(prefs.volume??40)/650;
  gain.gain.linearRampToValueAtTime(0,audio.currentTime+.22);
  tone.connect(gain).connect(audio.destination);
  tone.start();tone.stop(audio.currentTime+.23);
}
// A short musical signature returns when the second signal is decoded.
function motif(notes){
  if(!audio)return;
  notes.forEach((hz,index)=>{
    const tone=audio.createOscillator(),gain=audio.createGain();
    const at=audio.currentTime+index*.17;
    tone.frequency.value=hz;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime((prefs.volume??40)/1150,at+.05);
    gain.gain.exponentialRampToValueAtTime(.0001,at+1.25);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);tone.stop(at+1.27);
  });
}
function say(msg){
  notice=msg;until=performance.now()+2400;
  if($('feedback'))$('feedback').textContent=msg;
}
function solve(id){
  state[id]=true;
  activate(id);
  if(['radio','terminal','beacon'].includes(id))motif([294,440,554,494]);
  else ping(820);
}
function button(action,text,style=''){
  return '<button class="'+style+'" data-action="'+action+'">'+text+'</button>';
}
const close=button('back','Back to cabin');
function screen(id,title,html){
  mode=id;
  overlay.dataset.mode=id;
  overlay.scrollTop=0;
  keys.clear();dragging=false;
  if(document.pointerLockElement)document.exitPointerLock();
  $('hud').hidden=true;
  overlay.hidden=false;
  overlay.classList.toggle('cover',id==='intro'||id==='win');
  panel.innerHTML='<small>ORP–07　 /　 '+(id==='intro'?'ORPHEUS　 /　 THE ECHO PROTOCOL':id==='win'?'MISSION REPORT':chapter())+'</small>'+title+html+'<div role="status" id="feedback"></div>';
}
function dialog(id,title,html){
  screen(id,'<h2>'+title+'</h2>',html+'<div>'+(id==='briefing'?button('back','Enter deck 07 →','primary'):seated?button('desktop','← Desktop'):close)+'</div>');
}
function play(){
  seated=false;mode='play';overlay.hidden=true;$('hud').hidden=false;
  panel.innerHTML='';notice='';until=0;
  try {world.requestPointerLock()?.catch(()=>say('Drag to look • E to use'))} catch {say('Drag to look • E to use')}
}
function pause(){
  dialog('pause','Paused','<p>'+objective()+'</p><p>WASD to move. Look with the mouse or drag. Use E or click within reach. I opens your log. P pauses.</p>'+button('restart','Restart mission'));
}
function journal(){
  return [
    state.log&&'Log • Double-click TOOLS. Hold Shift and click POWER. Radio 126 MHz.',
    state.drawer&&(state.power?'Fuse installed':'Fuse collected'),
    state.radio&&'Radio • 47',
    state.chart&&'Map • 26. Route = star → moon → sun.',
    state.air&&'Air • Safe code = radio then map.',
    state.vault&&'Launch key • 8',
    state.beacon&&'SOS sent • 3',
    state.tank&&'Fuel primed • 5',
    state.tiles&&'Grid restored',
    state.signal&&'Signal aligned',
    state.terminal&&'Echo • Emergency cabin assistant',
    state.cargo&&('Payload • '+(state.cargo==='carry'?'Echo':'Flight recorder')),
    state.pc&&'Navigation online',
    state.pin&&'Pod 01 • Unlocked'
  ].filter(Boolean).join('<br>')||'No entries yet.';
}
function codeForm(label){
  return '<form><label>'+label+'<input autocomplete="off" inputmode="numeric" maxlength="4" required></label><small id="count">0 / 4</small><br><button class="primary">Verify</button></form>';
}
function interact(id){
  if(id==='pc')return desktop();
  if(id==='pod'){
    if(!ready())return say('Locked • Finish the flight computer apps');
    return dialog('pod','Pod 01 ready','<p>Clearance accepted. Your payload is aboard.</p>'+button('launch','Launch pod →','primary'));
  }
  say('Use the flight computer under the window.');
}
// The same dependency list controls desktop badges and access to each window.
const apps=[
  ['log','Crew log',[],'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3'],
  ['drawer','Tools',['log'],'M3 8h18v12H3z M8 8V4h8v4 M3 13h18 M10 13v2h4v-2'],
  ['power','Power',['drawer'],'M14 2 4 14h7l-1 8 10-12h-7z'],
  ['radio','Radio',['power'],'M12 12v9 M8 21h8 M9 7a4 4 0 0 0 0 6 M15 7a4 4 0 0 1 0 6 M6 4a8 8 0 0 0 0 12 M18 4a8 8 0 0 1 0 12'],
  ['chart','Star map',['power'],'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z'],
  ['air','Airlock',['power'],'M3 8h9a3 3 0 1 0-3-3 M3 12h15a3 3 0 1 0-3-3 M4 16h9a3 3 0 1 1-3 3'],
  ['vault','Safe',['radio','chart','air'],'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3'],
  ['beacon','Beacon',['vault'],'M3 12h4l3-9 4 18 3-9h4'],
  ['tank','Fuel',['beacon'],'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2z M9 15q0 3 3 3'],
  ['tiles','Grid',['tank'],'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['signal','Uplink',['tiles'],'M4 20v-3 M9 20v-8 M14 20V8 M19 20V4'],
  ['terminal','Terminal',['signal'],'M3 5l7 7-7 7 M12 19h9'],
  ['cargo','Memory',['terminal'],'M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3'],
  ['pc','Navigation',['cargo'],'M12 2 3 21l9-5 9 5z'],
  ['pin','Launch PIN',['pc'],'M4 8h16 M4 16h16 M10 3 7 21 M17 3l-3 18']
];
let seated=false;
const appName=id=>apps.find(app=>app[0]===id)[1];
const missing=app=>app[2].filter(key=>!state[key]);
function desktop(){
  seated=true;
  const icons=apps.map((app,i)=>{
    const [id,title,,path]=app;
    const locked=missing(app);
    const status=state[id]?'Done':locked.length?'Locked':'Open';
    return `<button class="app ${status}" data-action="app-${id}">
      <small>${String(i+1).padStart(2,'0')}　${status}</small>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>
      <span>${title}</span></button>`;
  }).join('');
  screen('desktop','<header class="os"><strong>Orpheus <em>Flight Control</em></strong><span>DECK 07　•　'+time()+'</span></header>',
    '<div class="next">'+(ready()?'Pod 01 unlocked. Leave the computer and turn around.':'Next　/　'+objective())+'</div>'+
    '<div class="apps">'+icons+'</div><footer>'+button('notes','Mission notes')+button('back','Leave computer →','primary')+'</footer>');
}
function openApp(id){
  const app=apps.find(item=>item[0]===id);
  if(!app)return;
  const waiting=missing(app);
  if(waiting.length)return say('First complete '+waiting.map(appName).join(' + ')+'.');
  if(state[id]&&id!=='log')return dialog('review',appName(id),'System online.<p>'+journal()+'</p>');
  if(id==='pin')return dialog('pin','Launch clearance','<p>Enter the key digit, SOS digit, fuel digit and LAST digit of the radio message.</p><p>'+journal()+'</p>'+codeForm('Launch PIN'));
  if(['tiles','signal','terminal','cargo','pc'].includes(id))return computer();
  if(id==='log'){
    if(!state.log)solve(id);
    return dialog(id,'The empty ship','<blockquote>CAPTAIN VALE　 /　 02:11<br>“Rin, I sealed the bridge behind you. Everyone else is off the ship. Take Pod 01. Bring the flight recorder. We need proof the power bus failed.”</blockquote><p>Open Tools on this desktop and double-click the latch. In Power, light the relays and Shift-click Insert fuse. In Radio, tune to 126 MHz.</p><b>Saved to Mission notes</b>');
  }
  switch(id){
    case 'drawer':return dialog(id,'Tools','<p>The latch sticks. Check the crew log for the release technique.</p>'+button('latch','▣　Latch'));
    case 'power':return dialog(id,'Main breaker',relayPanel());
    case 'radio':return dialog(id,'Receiver','<div id="wave">'+wave(state.frequency)+'</div><p>Scroll over the dial or use + / −. Check the log for the frequency.</p>'+button('minus','−')+'<b id="dial">'+state.frequency+' MHz</b> '+button('plus','+')+'<br>'+button('tune','Decode','primary'));
    case 'chart':return dialog(id,'Star map','<p>Hold your pointer over the damaged sector for two seconds.</p>'+button('scan','✦　Unknown sector'));
    case 'air':return dialog(id,'Pressure lock','<p>Use a secondary click (right-click or two-finger click) on the valve to vent.</p>'+button('vent','◉　Valve'));
    case 'vault':
      if(!state.chart||!state.radio)return say('Collect both radio and map data');
      return dialog(id,'Key safe','<p>'+journal()+'</p>'+codeForm('Safe code'));
    case 'beacon':return dialog(id,'Rescue beacon','<p>Send SOS in Morse. S is three dots. O is three dashes.</p><b id="morse"></b><br>'+button('dot','•')+button('dash','—')+button('reset','Clear'));
    case 'tank':return dialog(id,'Trim the tanks',fuelPanel());
  }
}
function complete(id,msg){
  solve(id);
  const log=transmissions[id];
  const story=log?'<blockquote><small>'+log[0]+'</small><br>'+log[1]+'</blockquote>':'';
  dialog('done',names[id],story+'<p>'+msg+'</p><b>'+objective()+'</b>');
}
let route='';
function computer(){
  if(!state.tank)return;
  if(!state.tiles){
    const tiles=state.board.map((n,i)=>n?button('tile'+i,'<span>'+n+'</span>'):'<button disabled></button>').join('');
    return dialog('grid','10 / Power grid','<p>Slide adjacent tiles into the gap. Arrange 1–8 in reading order, gap last.</p><div class="tiles">'+tiles+'</div>'+button('shuffle','Reset grid'));
  }
  if(!state.signal){
    dialog('signal','11 / Uplink','<p>Drag the amber slider into the green band and lock the signal.</p><div id="track"><button id="handle">↔</button></div>'+button('lock','Lock signal','primary'));
    const handle=$('handle');
    handle.style.left=state.offset+'%';
    handle.addEventListener('pointerdown',e=>handle.setPointerCapture(e.pointerId));
    handle.addEventListener('pointermove',e=>{
      if(!handle.hasPointerCapture(e.pointerId))return;
      const rect=$('track').getBoundingClientRect();
      state.offset=Math.min(96,Math.max(4,100*(e.clientX-rect.left)/rect.width));
      handle.style.left=state.offset+'%';
    });
    return;
  }
  if(!state.terminal){
    dialog('terminal','12 / Ghost signal',terminalPanel());
    $('command').focus();
    return;
  }
  if(!state.cargo){
    dialog('cargo','One memory slot','<blockquote>“I watched over the sleepers for six years. I thought I would get to see the sun.”</blockquote><p>The pod can carry Echo or the flight recorder that proves what caused the accident. You have one slot. This choice is final.</p>'+button('carry','Take Echo','primary')+button('record','Save the recorder'));
    return;
  }
  if(!state.pc){
    route='';
    return dialog('route','14 / Navigation','<p>Repeat the route from the map. Review Mission notes on the desktop if needed.</p>'+button('star','✦ Star')+button('sun','☀ Sun')+button('moon','☾ Moon'));
  }
  desktop();
}
function tune(delta){
  state.frequency=Math.max(110,Math.min(140,state.frequency+delta));
  $('wave').innerHTML=wave(state.frequency);
  $('dial').textContent=state.frequency+' MHz';
}
// Capture before the inner control, then delegate clicks as they bubble up.
overlay.addEventListener('click',e=>{
  if(e.target.closest('button')){
    console.debug('capture',e.currentTarget.id,e.target.tagName);
    ping(360);
  }
},true);
overlay.addEventListener('click',e=>{
  if(!seated&&e.target===e.currentTarget&&!['intro','win','launch'].includes(mode))play();
});
panel.addEventListener('click',e=>{
  e.stopPropagation();
  const action=e.target.closest('button')?.dataset.action;
  if(!action)return;
  console.debug('bubble',e.currentTarget.id,action);
  if(action==='start'){
    motif([294,440,554,494]);
    return dialog('briefing','02:12 / Wake cycle','<p>Rin, you have one flight out. Recover the black box and launch Pod 01.</p><blockquote>CREW SCAN　 /　 1 HUMAN<br>VOICE CHANNELS　 /　 2 ACTIVE</blockquote><p>Walk straight to the flight computer under the window. Press E and move the cursor to open Crew log. All puzzles, including launch clearance, are on this desktop.</p>');
  }
  if(action==='back')return play();
  if(action==='launch'&&mode==='pod'&&ready())return launchPod();
  if(!seated)return action==='restart'?location.reload():undefined;
  if(action==='desktop')return desktop();
  if(action==='notes')return dialog('notes','Mission notes','<p>'+journal()+'</p><b>'+objective()+'</b>');
  if(mode==='desktop'&&action.startsWith('app-'))return openApp(action.slice(4));

  if(mode==='power'&&action.startsWith('relay')){
    switchBank(action==='relayReset'?-1:Number(action.slice(5)));
    return openApp('power');
  }
  if(mode==='tank'&&action.startsWith('tank')){
    transfer(action==='tankReset'?-1:Number(action.slice(4)));
    return openApp('tank');
  }
  if(mode==='cargo'&&['carry','record'].includes(action)){
    state.cargo=action;
    ping(730);
    return desktop();
  }
  if(action==='breaker'&&!live())return say('All four relays must be on.');
  if(action==='breaker')return e.shiftKey?complete('power','Power restored.'):say('Safety override required');
  if(action==='plus'||action==='minus')tune(action==='plus'?1:-1);
  if(action==='tune')return state.frequency===126?complete('radio','Decoded message • 47'):say('Static. Try another frequency.');
  if(action==='reset')$('morse').textContent='';
  if(action==='dot'||action==='dash'){
    ping(action==='dot'?640:320);
    const m=$('morse');
    m.textContent+=action==='dot'?'.':'-';
    if(m.textContent==='...---...')complete('beacon','Signal received • 3');
    else if(m.textContent.length===9){m.textContent='';say('Signal rejected. Repeat SOS.')}
  }
  if(action==='shuffle'){state.board=[1,3,6,4,0,2,7,5,8];computer()}
  if(action.startsWith('tile')){
    const b=state.board,i=Number(action.slice(4)),j=b.indexOf(0);
    if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))!==1)return say('Choose an adjacent tile');
    [b[i],b[j]]=[b[j],b[i]];
    if(b.join('')==='123456780'){solve('tiles');return desktop()}
    computer();
  }
  if(action==='lock'){
    if(Math.abs(state.offset-75)>4)return say('Signal outside the band');
    solve('signal');desktop();
  }
  if(['star','moon','sun'].includes(action)){
    route+=action;
    if(!'starmoonsun'.startsWith(route)){route='';return say('Incorrect route. Start again.')}
    say(route==='star'?'Star ✓':'Star → Moon ✓');
    if(route==='starmoonsun'){solve('pc');desktop()}
  }
});
panel.addEventListener('dblclick',e=>{
  if(e.target.dataset.action==='latch')complete('drawer','You recovered the spare fuse.');
});
panel.addEventListener('contextmenu',e=>{
  if(e.target.dataset.action==='vent'){
    e.preventDefault();complete('air','Pressure stable. Safe code = radio then map.');
  }
});
panel.addEventListener('wheel',e=>{
  if(e.target.id==='dial'){e.preventDefault();tune(-Math.sign(e.deltaY))}
},{passive:false});
let timer;
function hold(e,id,msg){
  const node=e.target;
  clearTimeout(timer);
  say('Hold steady…');
  timer=setTimeout(()=>{if(node.isConnected&&mode===id)complete(id,msg)},2000);
}
panel.addEventListener('pointerover',e=>{
  if(e.target.dataset.action==='scan')hold(e,'chart','Map sector 26 • Route = star → moon → sun.');
});
panel.addEventListener('pointerdown',e=>{
  if(e.target.dataset.action==='pump'&&balanced()&&e.button===0)hold(e,'tank','Fuel primed • 5');
});
for(const type of ['pointerout','pointerup','pointercancel']){
  panel.addEventListener(type,e=>{
    if(e.target.dataset.action==='pump'||(type==='pointerout'&&e.target.dataset.action==='scan')){
      clearTimeout(timer);say('Hold for two seconds');
    }
  });
}
panel.addEventListener('input',e=>{
  if(mode==='terminal'){say('');return}
  e.target.value=e.target.value.replace(/\D/g,'');
  $('count').textContent=e.target.value.length+' / 4';
});
panel.addEventListener('submit',e=>{
  e.preventDefault();
  const value=e.target.querySelector('input').value;
  if(mode==='terminal'){
    const node=lookup(value);
    if(!node)return say('Use getElementById with a capital E, B and I. Put echo in quotes, without #.');
    node.hidden=false;
    e.target.hidden=true;
    solve('terminal');

    say('Link restored. getElementById found the hidden element.');
    return;
  }
  if(mode==='vault'&&value==='4726')return complete('vault','Launch key recovered • 8');
  if(mode==='pin'&&state.pc&&value==='8357'){
    solve('pin');
    return desktop();
  }
  say('Invalid code. Check your notes.');
});
function launchPod(){
    mode='launch';overlay.hidden=true;ping(110);
    motif(state.cargo==='carry'?[294,440,554,494,660,880]:[294,440,554,494,370,294]);
    const [first,second,ending]=endings[state.cargo];
    setTimeout(()=>screen('win','<h1>'+first+'<br><span>'+second+'</span></h1>','<p>'+ending+'</p><p>POD 01　 /　 ESCAPED IN '+time()+'</p>'+button('restart','Play again','primary')),3400);
}
function look(x,y){
  const rate=(prefs.speed??10)*.00023;
  camera.rotation.y-=x*rate;
  camera.rotation.x=Math.max(-1.35,Math.min(1.35,camera.rotation.x+y*rate*(prefs.invert?1:-1)));
}
world.addEventListener('mousedown',()=>{dragging=true;moved=0});
window.addEventListener('mouseup',()=>dragging=false);
document.addEventListener('mousemove',e=>{
  if(mode==='play'&&(document.pointerLockElement||dragging)){
    if(!document.pointerLockElement)moved+=Math.abs(e.movementX)+Math.abs(e.movementY);
    look(e.movementX,e.movementY);
  }
});
world.addEventListener('click',()=>{
  if(mode==='play'&&moved<5)interact(target());
});
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&mode==='play')say('Drag to look • P to pause and recapture');
});
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'&&e.code!=='Escape')return;
  if(e.repeat||['intro','win','launch'].includes(mode))return;
  if(mode!=='play'){
    if(e.code==='Escape'&&seated&&mode!=='desktop')return desktop();
    if(e.code==='Escape'||(mode==='journal'&&e.code==='KeyI'))play();
    return;
  }
  keys.add(e.code);
  if(e.code==='KeyE')interact(target());
  if(e.code==='KeyP')pause();
  if(e.code==='KeyI'){
    const history=Object.entries(transmissions).filter(([id])=>state[id])
      .map(([,entry])=>'<blockquote><small>'+entry[0]+'</small><br>'+entry[1]+'</blockquote>').join('');
    dialog('journal','Mission log','<p>'+journal()+'</p><b>'+objective()+'</b>'+
      (history?'<details><summary>Replay transmissions</summary>'+history+'</details>':''));
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{
  clearTimeout(timer);
  if(mode==='play')pause();
});
function time(){
  return [Math.floor(elapsed/60),Math.floor(elapsed%60)].map(n=>String(n).padStart(2,'0')).join(':');
}
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);
  last=now;
  if(mode==='play'){
    const x=keys.has('KeyD')-keys.has('KeyA'),z=keys.has('KeyS')-keys.has('KeyW');
    if(keys.has('ArrowLeft'))camera.rotation.y+=dt*1.65;
    if(keys.has('ArrowRight'))camera.rotation.y-=dt*1.65;
    const angle=camera.rotation.y,s=Math.sin(angle),c=Math.cos(angle);
    const step=dt*3/Math.max(1,Math.hypot(x,z));
    walk((c*x+s*z)*step,(c*z-s*x)*step);
    const bob=(x||z)&&!reducedMotion?.matches ? .023*Math.sin(now*.012):0;
    camera.position.y+=(1.65+bob-camera.position.y)*Math.min(1,12*dt);
    const id=target();
    $('prompt').textContent=now<until?notice:id==='pc'||id==='pod'?'[ E ]  '+names[id]:'';
    $('task').textContent=ready()?objective():'Flight computer • '+objective();
    $('task').dataset.chapter=chapter();
    const progress=tasks.filter(([key])=>state[key]).length;
    $('progress').value=progress;
    $('total').textContent=String(progress).padStart(2,'0')+' / '+(tasks.length-1);
  }
  if(!['intro','briefing','pause','win','launch'].includes(mode)){
    elapsed+=(now-previous)/1000;
    $('clock').textContent=time();
  }
  previous=now;
  if(['play','intro','launch','win'].includes(mode))render(mode);
  requestAnimationFrame(frame);
}
let previous=last;
screen('intro','<h1>LAST<br><span>ORBIT</span></h1>','<p>You wake aboard a dying ship. The manifest lists one survivor. Two distress signals are coming from your deck.</p><p>WASD · Move　 Mouse · Look　 E · Use<br>I · Mission log　 P · Pause　 Esc · Release mouse</p>'+button('start','Begin mission　 →','primary')+'<a href="settings.html">Settings</a>');
render(mode);
requestAnimationFrame(frame);
