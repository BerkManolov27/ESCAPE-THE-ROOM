// Memory of the repair panels survives closing the UI.
const lamps=[false,true,false,false];
const capacity=[8,5,3];
let fuel=[8,0,0],source=-1;
const tankName=['A','B','C'];

export function switchBank(index){
  if(index===-1)lamps.splice(0,4,false,true,false,false);
  else for(let j=0;j<4;j++)if(Math.abs(index-j)<=1)lamps[j]=!lamps[j];
}

export function relayPanel(){
  return `<p>Each switch flips its own relay and its neighbours. Light all four, then hold Shift and click Insert fuse.</p>
    <div class="bank">${lamps.map((on,i)=>`<button data-action="relay${i}" aria-pressed="${on}"><i></i>${i+1}<br>${on?'ON':'OFF'}</button>`).join('')}</div>
    <button data-action="relayReset">Reset</button>
    <button class="primary" data-action="breaker">Insert fuse</button>`;
}
export function live(){return lamps.every(Boolean)}

export function transfer(index){
  if(index===-1){fuel=[8,0,0];source=-1;return}
  if(source===-1){if(fuel[index])source=index;return}
  if(source!==index){
    const amount=Math.min(fuel[source],capacity[index]-fuel[index]);
    fuel[source]-=amount;
    fuel[index]+=amount;
  }
  source=-1;
}
export function balanced(){return fuel[0]===4&&fuel[1]===4}
export function fuelPanel(){
  return `<p>The pod spins if the tanks are uneven. Leave 4 L each in A and B. Choose a source, then a destination. Flow stops when one empties or the other fills.</p>
    <div class="bank tanks">${fuel.map((v,i)=>`<button data-action="tank${i}" aria-pressed="${source===i}">
      <span>${tankName[i]}</span><i style="--level:${100*v/capacity[i]}%"></i>${v} / ${capacity[i]} L</button>`).join('')}</div>
    <button data-action="tankReset">Reset</button>
    ${balanced()?'<button class="primary" data-action="pump">Hold to prime · 2s</button>':'<small>'+(source===-1?'Select source':'From '+tankName[source]+' → select destination')+'</small>'}
    <details><summary>Need a hint?</summary>Start A → B, then B → C, then C → A. Keep the 2 L in B for the next transfer.</details>`;
}

export function wave(frequency){
  const delta=Math.abs(frequency-126);
  const points=Array.from({length:241},(_,i)=>{
    const y=38+Math.sin(i*.22)*Math.min(28,78/(delta+2))+Math.sin(i*3.5)*Math.min(12,delta*2);
    return i+','+y.toFixed(1);
  }).join(' ');
  return `<svg viewBox="0 0 240 76" aria-label="Radio signal"><polyline points="${points}" stroke="${delta?'#e6bd84':'#bccb9c'}" fill="none" stroke-width="1.2"/></svg>`;
}

export function terminalPanel(){
  return `<p>The voice is coming from a hidden element in the ship’s interface. Find it by its ID with one JavaScript call.</p>
    <div class="console"><small>ORPHEUS OS　/　READ ONLY</small>
    <pre>&lt;span id="echo"&gt;••••&lt;/span&gt;</pre>
    <span hidden id="echo">ECHO • Emergency cabin assistant • awake for 2,193 days</span>
    <form><label for="command">Enter document.getElementById with the ID in quotes</label>
    <input id="command" placeholder="document.…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="100" required>
    <button class="primary">Run ↵</button></form></div>
    <details><summary>Show the exact command</summary><code>document.getElementById('echo')</code></details>`;
}

// Accept one DOM lookup only. No user code is executed.
export function lookup(line){
  const match=/^\s*document\s*\.\s*getElementById\s*\(\s*(['"`])echo\1\s*\)\s*;?\s*$/.exec(line);
  if(!match)return null;
  return document.getElementById('echo');
}
export const transmissions={
  power:['02:14 / ENGINEERING','Power restored. A second heartbeat appears on the bus. It repeats every 1.6 seconds, too regular to be human.'],
  radio:['02:16 / UNKNOWN','“I can hear you knocking on the hull. I know the way out. My channel ends in 47.”'],
  vault:['02:19 / CAPTAIN VALE','“I told the crew the ship was empty. I didn’t know what else to call a machine that asked me to leave the lights on.”'],
  beacon:['02:21 / RESCUE CONTROL','“Pod 01, we count one human. Why did we receive two distress calls?”'],
  tank:['02:24 / UNKNOWN','“I sent the other one. There’s a copy of me inside the flight computer. Look for echo.”']
};
export const endings={
  carry:['PLUS','ONE','A second voice comes through your helmet. “Is this what a sunrise looks like?” You and Echo watch the first light hit the rings. The recorder burns with the ship.'],
  record:['ON THE','RECORD','Rescue recovers the evidence. The fleet grounds every ship with the same faulty power bus. In the last second of the recording, Echo says your name.']
};
