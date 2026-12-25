import {cabinOptics} from './optics.js';
import {artwork,print,crt,badge,decal,cloth,hose,keyboard,portGlass} from './workshop.js';
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';
import {hullTextures,deckLights} from './surfaces.js';
import {universe, cinematic} from './orbit.js';
import * as T from '../vendor/three.module.min.js';

const renderer = new T.WebGLRenderer({canvas: document.querySelector('#world'), antialias:true});
const scene = new T.Scene();
const drawDeck=cabinOptics(renderer);
export const camera = new T.PerspectiveCamera(63,1,.04,100);
camera.rotation.order='YXZ';
camera.position.set(0,1.65,2.4);
function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2950000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight);
}
window.addEventListener('resize',resize);
resize();
scene.add(new T.HemisphereLight(0xc8dfff,0x92725f,.53));
for(const [x,z,color] of [[.55,-2.05,0xffc486],[-3.4,.42,0xffc492],[2.65,2.24,0xc0e2ff]]){
  const light=new T.PointLight(color,24,9);
  light.position.set(x,3,z);
  scene.add(light);
}
const finishMaps=hullTextures();
scene.environment=finishMaps.reflections;
scene.environmentIntensity=.29;
const illumination=deckLights(scene,renderer);
const bounce=new T.PointLight(0xff9e4b,.45,1.9);
bounce.position.set(-.18,1.53,-2.83);scene.add(bounce);
const skylight=new T.PointLight(0xaccffb,15,7);
skylight.position.set(-1.37,2.96,-4.69);scene.add(skylight);
const steel=0x868981, dark=0x212726, trim=0x414844, white=0xdbd6c6;
const paper='#efe7cd';
const cube=new T.BoxGeometry();
const materials=new Map();
function material(color){
  if(!materials.has(color)) materials.set(color,typeof color==='string'?
    new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,map:finishMaps.grain,metalness:.39,roughness:.42}));
  return materials.get(color);
}
function box(parent,x,y,z,w,h,d,color){
  const mesh=new T.Mesh(cube,material(color));
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}
function group(x,z,rotation=0){
  const g=new T.Group();
  scene.add(g);
  g.position.set(x,0,z);
  g.rotation.y=rotation;
  return g;
}
function label(parent,x,y,z,width,height,text,color=paper){
  const c=document.createElement('canvas');
  c.width=768;c.height=Math.round(768*height/width);
  const ctx=c.getContext('2d');
  ctx.fillStyle='#282822';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=color;
  ctx.font='bold '+Math.min(c.height*.64,1100/text.length)+'px monospace';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,384,c.height/2,710);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);
  parent.add(mesh);
}
// Prefabricated hull sections, with an observation window on the bow.
function plating(color){
  return new T.MeshStandardMaterial({color,map:finishMaps.metal,bumpMap:finishMaps.panels,bumpScale:.012,metalness:.55,roughness:.4});
}
const walkway=plating(0x999380), floorPlate=plating(0x5d6868), wallPlate=new T.MeshStandardMaterial({color:0xbdb9aa,map:finishMaps.grain,roughness:.68,metalness:.24});
for(let i=-5;i<5;i++)for(let j=-5;j<5;j++){
  box(scene,i+.5,-.05,j+.5,.985,.1,.985,steel).material=(i===0||i===-1)?walkway:floorPlate;
}
box(scene,0,4.55,0,10,.1,10,white);
for(let n=0;n<4;n++){
  const wall=group(0,0,n*Math.PI/2);
  for(let i=-5;i<5;i++){
    if(n || i< -3 || i>=3) box(wall,i+.5,2.25,-5.08,.985,4.5,.16,steel).material=wallPlate;
    else {
      box(wall,i+.5,.55,-5,1,1.1,.2,trim);
      box(wall,i+.5,4.2,-5,1,.6,.2,trim);
    }
    if(n || Math.abs(i)>=3) box(wall,i,2.25,-4.92,.1,4.5,.15,dark);
    box(wall,i+.5,.3,-4.86,.98,.6,.21,dark);
    box(wall,i+.5,.56,-4.74,.87,.024,.02,steel);
    box(wall,i+.5,4.14,-4.87,.94,.46,.32,trim);
  }
  box(wall,0,.76,-4.76,10,.1,.13,trim);
}
for(const x of [-3,-1.45,1.45,3]){
  box(scene,x,2.55,-4.85,.13,3,.25,dark);
  box(scene,x,4.41,0,.22,.2,10,trim);
}
for(let z=-4;z<=4;z+=2)box(scene,0,4.46,z,10,.08,.15,steel);
const space=universe();
scene.add(space);
const exterior=cinematic(space,finishMaps);
const obstacles=[];
const lamps={};
const cream=0xe6dcc0, enamel=0x9b4726, canvasTan=0xaf976b;
const shapes=new Map();
function rounded(g,x,y,z,w,h,d,r,color){
  const key=[w,h,d,r].join('/');
  if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,2,r));
  const m=new T.Mesh(shapes.get(key),material(color));
  m.position.set(x,y,z);g.add(m);return m;
}
function disk(g,x,y,z,r,depth,color){
  const m=new T.Mesh(new T.CylinderGeometry(r,r,depth,40),material(color));
  m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;
}
function fixture(x,z,rotation,w,d,id){
  const g=group(x,z,rotation);
  if(id)g.userData.id=id;
  g.userData.fixture=true;
  const side=Math.abs(Math.sin(rotation))>.5;
  obstacles.push({x,z,rx:(side?d:w)/2+.29,rz:(side?w:d)/2+.29});
  return g;
}
export function activate(id){
  if(id==='power')illumination.restore();
  if(lamps[id])lamps[id].material=material('#b5bd77');
}
// Single operator desk and deep beige CRT, with a bank of analogue meters.
const desk=fixture(0,-3.45,0,3.32,1.42,'pc');
for(const s of [-1,1]){
  rounded(desk,s*1.22,.47,0,.71,.92,1.21,.04,steel);
  for(let i=0;i<3;i++){
    box(desk,s*1.22,.21+i*.27,.613,.62,.235,.04,white);
    box(desk,s*1.22,.25+i*.27,.645,.24,.046,.048,trim);
  }
}
box(desk,0,.58,-.52,2,.63,.1,trim);
rounded(desk,0,.95,0,3.36,.1,1.45,.035,0x855536);
rounded(desk,0,1.06,-.12,1.2,.12,.8,.036,trim);
rounded(desk,0,1.63,-.14,1.47,1.07,.88,.094,cream);
rounded(desk,0,1.66,.301,1.28,.85,.07,.034,0x4c4940);
rounded(desk,0,1.66,.34,1.19,.76,.045,.02,dark);
crt(desk);
lamps.power=disk(desk,.57,1.17,.304,.024,.016,'#b66b35');
rounded(desk,0,1.03,.535,1.27,.065,.33,.022,white);
for(let i=-6;i<=6;i++)for(let j=0;j<4;j++){
  box(desk,i*.09,1.074,.426+j*.068,.079,.032,.055,j===3?steel:cream);
}
rounded(desk,.79,1.04,.52,.15,.075,.225,.035,cream);
for(const s of [-1,1]){
  rounded(desk,s*1.17,1.35,-.18,.74,.7,.76,.04,steel);
  box(desk,s*1.17,1.36,.209,.66,.59,.036,trim);
  for(let j=0;j<2;j++){
    const x=s*1.17+(j-.5)*.303;
    disk(desk,x,1.47,.24,.138,.04,dark);
    disk(desk,x,1.47,.264,.115,.013,cream);
    for(let k=-4;k<=4;k++){
      const a=k*.36;
      box(desk,x+.091*Math.sin(a),1.47+.091*Math.cos(a),.274,.007,.021,.005,dark).rotation.z=-a;
    }
    const a=s*(j?.37:-.64);
    box(desk,x+.04*Math.sin(a),1.47+.04*Math.cos(a),.28,.009,.093,.006,enamel).rotation.z=-a;
    disk(desk,x,1.47,.286,.018,.01,dark);
  }
  for(let k=-2;k<=2;k++){
    const x=s*1.17+k*.119;
    disk(desk,x,1.198,.25,.041,.045,k===-2?enamel:dark);
    box(desk,x,1.21,.28,.009,.028,.007,cream);
  }
}
// Non-interactive canvas bunks and storage replace the old puzzle cabinets.
const textile=cloth();
const berth=fixture(-4.16,.52,Math.PI/2,3.56,1.3);
for(const x of [-1.7,1.7])for(const z of [-.57,.57])box(berth,x,1.32,z,.075,2.64,.075,steel);
for(const h of [.48,1.79]){
  box(berth,0,h,0,3.48,.105,1.3,trim);
  rounded(berth,0,h+.155,0,3.33,.22,1.19,.085,cream).material=textile(0xe3dbc5);
  rounded(berth,-.43,h+.265,.01,2.4,.175,1.2,.08,0x72765d).material=textile(0x71837a);
  rounded(berth,1.23,h+.35,0,.63,.22,.93,.1,white);
  for(const x of [-1.14,.31])box(berth,x,h+.36,0,.083,.012,1.19,canvasTan);
  box(berth,-.48,h+.5,.61,2.52,.04,.04,steel);
}
for(let i=0;i<5;i++)box(berth,1.32,.37+i*.4,.611,.66,.045,.055,steel);
const baggage=fixture(4.23,.56,-Math.PI/2,3.38,1.21);
for(let i=-1;i<=1;i++){
  const x=i*1.1;
  for(let j=0;j<(i===1?2:3);j++){
    const y=.44+.815*j;
    rounded(baggage,x,y,0,1.045,.79,1.08,.108,j===1?canvasTan:0xd9ccb0).material=textile(j===1?0xc28548:0xe9debf);
    for(const s of [-1,1])box(baggage,x+.295*s,y,.544,.065,.75,.029,0x575041);
    box(baggage,x,y,.55,.98,.061,.031,0x575041);
    box(baggage,x,y+.14,.55,.28,.13,.025,cream);
    for(let k=0;k<3;k++)box(baggage,x-.032,y+.168-k*.027,.565,.165,.009,.004,trim);
  }
}
for(const s of [-1,1]){
  const rack=fixture(s*3.79,-4.21,0,1.16,1.06);
  for(const dx of [-.248,.248]){
    const bottle=new T.Mesh(new T.CapsuleGeometry(.213,1.45,10,24),material(s<0?white:0x9e5431));
    bottle.position.set(dx,1.02,0);rack.add(bottle);
    box(rack,dx,2,0,.12,.19,.12,trim);
    for(const h of [.46,1.53]){
      const strap=new T.Mesh(new T.CylinderGeometry(.224,.224,.08,20),material(trim));
      strap.position.set(dx,h,0);rack.add(strap);
    }
  }
  for(const x of [-.53,.53])box(rack,x,1.1,-.28,.07,2.2,.07,steel);
  box(rack,0,.078,0,1.12,.15,.83,trim);
}
const pod=fixture(0,4.05,Math.PI,2.7,1.98,'pod');
rounded(pod,0,1.67,-.1,2.68,3.34,1.48,.21,steel);
rounded(pod,0,1.61,.64,2.31,3.02,.21,.103,dark);
rounded(pod,0,1.61,.75,2.17,2.87,.22,.108,white);
label(pod,0,2.76,.866,1.59,.25,'ESCAPE   POD   01');
disk(pod,0,1.95,.87,.61,.09,trim);
disk(pod,0,1.95,.921,.525,.026,steel);
disk(pod,0,1.95,.94,.442,.024,0x151d22);
for(let i=0;i<16;i++){
  const a=i*Math.PI/8;
  disk(pod,.56*Math.sin(a),1.95+.56*Math.cos(a),.931,.028,.036,white);
}
for(const s of [-1,1]){
  for(const h of [.68,1.63,2.51])rounded(pod,s*1.065,h,.852,.227,.28,.14,.037,trim);
  box(pod,s*.8,1.6,.865,.06,2.54,.02,enamel);
}
label(pod,0,1.13,.865,1.1,.19,'[ E ]  BOARD');
box(pod,0,.79,.91,.68,.102,.107,enamel);
lamps.pin=disk(pod,0,3.18,.669,.074,.065,'#bd582d');
// Recessed overhead conduits, corner braces and light diffusers.
const soft=document.createElement('canvas');
soft.width=soft.height=128;
const brush=soft.getContext('2d');
const gradient=brush.createRadialGradient(64,64,0,64,64,64);
gradient.addColorStop(0,'#fff');gradient.addColorStop(.28,'#ffffff82');gradient.addColorStop(1,'#ffffff00');
brush.fillStyle=gradient;brush.fillRect(0,0,128,128);
const softness=new T.CanvasTexture(soft);
function halo(parent,x,y,z,w,h,color,opacity,angle=0){
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:softness,color,opacity,transparent:true,depthWrite:false,
    blending:color===0?T.NormalBlending:T.AdditiveBlending
  }));
  plane.position.set(x,y,z);plane.rotation.x=angle;plane.raycast=()=>{};parent.add(plane);
  return plane;
}

for(const fixture of scene.children.filter(g=>g.userData.fixture)){
  halo(fixture,0,.026,0,4.8,3.7,0,.93,-Math.PI/2);
}
for(let n=0;n<4;n++){
  const wall=group(0,0,n*Math.PI/2);
  for(const s of [-1,1]){
    box(wall,4.61*s,2,-4.58,.78,4.1,.38,steel).rotation.y=-s*.78;
    if(n)box(wall,2.52*s,3.39,-4.73,.19,1.52,.23,white).rotation.z=s*.78;
  }
  for(const y of [3.78,3.91]){
    const pipe=new T.Mesh(new T.CylinderGeometry(.053,.053,9.3,12),material(trim));
    pipe.position.set(0,y,-4.65);pipe.rotation.z=Math.PI/2;wall.add(pipe);
  }
  box(wall,0,4.06,-4.34,9.94,.18,1.72,white).rotation.x=.64;
  if(n){
    for(let i=-4;i<=4;i++){
      box(wall,i,3.13,-4.82,.82,.39,.11,trim);
      for(let j=0;j<4;j++)box(wall,i,3.26-j*.08,-4.745,.7,.038,.05,dark);
    }
  }
}
for(const x of [-1.65,1.65])for(const z of [-3,0,3]){
  rounded(scene,x,4.32,z,.53,.19,2.12,.05,steel);
  box(scene,x,4.21,z,.39,.064,1.93,'#fff2d6').material=new T.MeshBasicMaterial({color:new T.Color(4,3.48,2.56)});
  halo(scene,x,4.127,z,1.35,3.55,0xffd698,.20,Math.PI/2);
  for(const dz of [-.89,0,.89])box(scene,x,4.17,z+dz,.47,.03,.032,trim);
}
for(const s of [-1,1]){
  for(let j=-4;j<5;j++)box(scene,s*1.03,.01,j+.5,.044,.014,.85,enamel);
}
// Bolted pressure frames, cable looms and painted service enclosures.
const petrol=0x304849,red=0xb74620, brass=0xb29259;
for(const s of [-1,1]){
  const x=s*2.99;
  // Splayed window lining, rubber gaskets and tie-downs.
  box(scene,x,2.4,-4.65,.3,2.8,.47,petrol);
  box(scene,x,2.41,-4.4,.15,2.82,.028,steel);
  for(let i=0;i<10;i++)disk(scene,x,1.22+i*.262,-4.378,.025,.025,trim);
  box(scene,s*1.45,2.49,-4.69,.062,2.77,.12,steel);
  for(const y of [1.12,3.69]){
    box(scene,s*1.5,y,-4.6,3,.145,.45,dark);
    box(scene,s*1.5,y,-4.36,3,.07,.03,steel);
  }
  for(const y of [1.47,3.35]){
    const sign=y>2?1:-1;
    const corner=new T.Shape();
    corner.moveTo(0,0);corner.lineTo(-s*.89,0);corner.lineTo(0,-sign*.89);corner.closePath();
    const gusset=new T.Mesh(new T.ExtrudeGeometry(corner,{depth:.15,bevelEnabled:false}),material(trim));
    gusset.position.set(s*2.96,y+sign*.34,-4.56);scene.add(gusset);
    box(scene,s*2.52,y-sign*.03,-4.36,.1,1.25,.12,steel).rotation.z=s*sign*.78;
  }
  const ribs=group(0,0,s*Math.PI/2);
  // Large painted side panels. Fasteners and trim stay close to the plating.
  for(let i=-4;i<=4;i+=2){
    rounded(ribs,i,1.87,-4.78,1.82,2.15,.135,.06,0xaaa99b);
    box(ribs,i,2.55,-4.7,1.82,.24,.036,petrol);
    box(ribs,i,2.367,-4.7,1.82,.042,.04,red);
    for(const j of [-.8,.8])for(const h of [.9,2.82])disk(ribs,i+j,h,-4.69,.033,.025,trim);
    for(let k=0;k<8;k++)box(ribs,i-.58+.105*k,1.04,-4.699,.052,.11,.022,trim);
  }
  print(ribs,0,2.55,-4.67,1.7,.195,s<0?'PERSONAL STOWAGE':'CREW QUARTERS','#eff1d7','#304849');
  for(const h of [2.83,2.94]){
    const tube=new T.Mesh(new T.CylinderGeometry(.036,.036,8.85,16),material(h>2.9?red:steel));
    tube.rotation.z=Math.PI/2;tube.position.set(0,h,-4.48);ribs.add(tube);
    for(let j=-4;j<=4;j++)box(ribs,j,h,-4.49,.064,.11,.14,trim);
  }
  for(const z of [-2.57,2.65]){
    // Repeated arch sections define the three bays of the cabin.
    const rib=group(0,z);
    box(rib,4.27*s,1.65,0,.53,3.3,.27,petrol);
    box(rib,4.27*s,1.58,.15,.37,3.12,.05,steel);
    box(rib,4.27*s,1.7,.18,.275,2.37,.024,trim);
    box(rib,4.27*s,2.44,.199,.277,.42,.02,red);
    for(let j=0;j<6;j++)disk(rib,4.27*s,.57+j*.39,.212,.027,.02,steel);
    box(rib,3.56*s,3.53,0,.52,1.88,.28,petrol).rotation.z=s*.815;
    box(rib,3.56*s,3.53,.145,.255,1.85,.04,steel).rotation.z=s*.815;
    box(rib,1.49*s,4.12,0,3,.34,.27,petrol);
    box(rib,1.49*s,4.12,.15,3,.12,.038,steel);
    obstacles.push({x:s*4.27,z,rx:.54,rz:.42});
  }
  for(let j=0;j<7;j++){
    const z=-3+j;
    box(scene,s*2.28,.006,z,.21,.012,.975,trim);
    for(let k=0;k<12;k++)box(scene,s*2.28,.016,z-.444+.08*k,.18,.014,.028,steel);
  }
  // Stencilled rails keep the walking lane readable with the power off.
  box(scene,s*1.14,.005,0,.02,.01,8.8,0xcfbfa1);
  for(let i=0;i<3;i++){
    box(scene,s*.22,.002,-1.7+i*.22,.505,.007,.066,0xd7b576).rotation.y=-s*.49;
  }
}
for(const z of [-3.65,-1.8,0,1.8,3.65]){
  rounded(scene,0,4.38,z,1.98,.14,1.54,.06,trim);
  box(scene,0,4.3,z,1.89,.063,1.45,steel);
  for(let i=0;i<11;i++)box(scene,0,4.262,z-.51+i*.1,1.44,.022,.044,dark);
}
for(const s of [-1,1]){
  for(let j=0;j<3;j++){
    const x=s*(2.14+j*.113);
    const pipe=new T.Mesh(new T.CylinderGeometry(.048,.048,8.1,14),material(j===1?enamel:steel));
    pipe.rotation.x=Math.PI/2;pipe.position.set(x,4.22,0);scene.add(pipe);
    for(const z of [-3,-1,1,3])box(scene,x,4.21,z,.128,.145,.081,trim);
  }
}
// Small cabin objects have physical scale. They never add new interaction IDs.
const patch=badge();
decal(desk,.0,.622,-.464,.43,.43,patch);
decal(pod,-.49,.72,.873,.31,.31,patch);
print(pod,.42,.465,.871,.55,.124,'PULL TO RELEASE','#f8f2d8','#9e351a');
print(desk,-.37,1.174,.306,.51,.067,'ORPHEUS  •  MODEL IV','#ebdec0','#3d3b35');
for(const s of [-1,1]){
  for(const j of [-.15,.15]){
    print(desk,1.17*s+j,1.292,.238,.24,.047,
      s===-1?(j<0?'BUS  A':'BUS  B'):(j<0?'RADIO':'PRESS'),'#eadfca','#2f3431');
  }
  for(let i=0;i<11;i++)box(desk,s*.737,1.65,-.475+i*.044,.008,.42,.017,trim);
  for(let j=0;j<3;j++){
    print(desk,s*1.22,.164+j*.27,.638,.34,.06,
      (s<0?['SUPPLIES','FLIGHT LOG','MAPS']:['SPARES','TAPE','FUSES'])[j]);
  }
  const back=group(0,0,Math.PI);
  print(back,s*2.84,2.26,-4.68,1.94,.37,s<0?'LIFERAFT  01':'EMERGENCY EXIT','#f6e5c4','#9d3e23');
  for(let i=0;i<3;i++){
    const h=.63+i*.47;
    rounded(back,s*2.84,h,-4.67,1.96,.437,.405,.06,steel);
    box(back,s*2.84,h,-4.45,1.76,.303,.04,white);
    for(const k of [-1,1])box(back,s*2.84+k*.69,h,-4.406,.14,.12,.058,trim);
    box(back,s*2.84,h,-4.403,.29,.035,.071,dark);
  }
  obstacles.push({x:-2.84*s,z:4.6,rx:1.26,rz:.53});
  hose(pod,[[s*1.22,.48,.69],[s*1.318,.76,.72],[s*1.36,1.6,.7],[s*1.35,2.81,.68],[s*.96,3.17,.668]],.043,trim);
  for(const i of [0,1,2]){
    box(pod,s*1.07,.685+i*.91,.939,.156,.13,.065,steel);
    disk(pod,s*1.07,.685+i*.91,.981,.041,.028,dark);
  }
}
const glass=disk(pod,0,1.95,.959,.437,.014,0x1d3039);
glass.material=portGlass();
const seal=new T.Mesh(new T.TorusGeometry(.466,.026,10,64),material(dark));
seal.position.set(0,1.95,.956);pod.add(seal);
const checklist=artwork(320,460,c=>{
  c.fillStyle='#efe4c5';c.fillRect(0,0,320,460);
  c.fillStyle='#a64120';c.fillRect(22,28,276,50);
  c.fillStyle='white';c.font='bold 26px monospace';c.fillText('PRE-FLIGHT',45,62);
  c.fillStyle='#282c29';c.font='bold 15px monospace';
  for(let i=0;i<10;i++){
    c.strokeRect(26,104+i*32,16,16);
    c.fillText(['PWR','MAIN BUS','RELAY','UPLINK','SEAL','FUEL','RADIO','BEACON','FLIGHT PLAN','ARM'][i],59,118+i*32);
    c.fillRect(202,109+i*32,65,3);
  }
});
const sheet=decal(desk,-1.14,1.008,.433,.34,.47,checklist);
sheet.rotation.set(-Math.PI/2,0,.162);
const pencil=box(desk,-.886,1.025,.433,.015,.017,.36,0xc0862c);
pencil.rotation.y=.32;
const cup=new T.Mesh(new T.CylinderGeometry(.112,.088,.225,40),material(cream));
cup.position.set(1.235,1.113,.455);desk.add(cup);
const coffee=new T.Mesh(new T.CylinderGeometry(.104,.104,.007,40),material(0x301c14));
coffee.position.set(1.235,1.227,.455);desk.add(coffee);
const lip=new T.Mesh(new T.TorusGeometry(.108,.007,8,36),material(petrol));
lip.position.set(1.235,1.23,.455);lip.rotation.x=Math.PI/2;desk.add(lip);
hose(desk,[[1.31,1.188,.455],[1.405,1.183,.455],[1.41,1.078,.455],[1.31,1.064,.455]],.016,cream);
halo(desk,1.235,1.005,.46,.39,.39,0,.86,-Math.PI/2);
hose(desk,[[.8,1.048,.43],[.92,1.024,.31],[.82,1.025,.244],[.664,1.02,.224]],.009,trim);
for(const s of [-1,1]){
  const rackX=s*3.79;
  for(let i=0;i<2;i++){
    const x=rackX+.248*(2*i-1);
    print(scene,x,1.18,-3.992,.245,.35,s<0?'O₂':'N₂','#242624','#e9dfbc');
    hose(scene,[[x,2.08,-4.2],[x,2.27,-4.13],[x+s*.21,2.42,-4.25],[rackX+s*.51,2.32,-4.46],[rackX+s*.56,1.65,-4.53]],.03,trim);
    disk(scene,x,2.054,-4.125,.086,.041,brass);
    disk(scene,x,2.054,-4.10,.067,.018,cream);
    box(scene,x,2.068,-4.087,.01,.071,.008,dark).rotation.z=s*.73;
  }
  print(scene,rackX,2.792,-4.68,1.11,.22,s<0?'OXYGEN':'NITROGEN','#efe6cf','#344443');
}

keyboard(desk);
// Metal edge around the desktop, power leads and paint worn off the foot rail.
box(desk,0,.924,.728,3.28,.032,.014,steel);
for(let i=0;i<3;i++){
  const x=-.25+i*.23;
  hose(desk,[[x,.84,-.09],[x+.014,.32,-.1],[x-.054,.24,-.24],[x-.115,.35,-.47]],.016,i===0?enamel:dark);
}
box(desk,0,.144,.21,1.76,.045,.1,trim);
for(const s of [-1,1]){
  box(desk,s*.764,.057,.206,.085,.11,.11,trim);
  for(const z of [-2.57,2.65]){
    const x=s*4.27;
    box(scene,x,2.44,z-.145,.28,.42,.012,red);
    for(let i=0;i<3;i++){
      box(scene,x,2.33+i*.111,z+.22,.15,.044,.015,cream).rotation.z=.34;
      box(scene,x,2.33+i*.111,z-.156,.15,.044,.015,cream).rotation.z=.34;
    }
  }
  // Auxiliary lamps cast warm pools on the upper rails.
  box(scene,s*2.52,3.34,-4.26,.55,.084,.093,trim).rotation.z=-s*.78;
  box(scene,s*2.52,3.34,-4.207,.467,.04,.021,cream).rotation.z=-s*.78;
  const strip=box(scene,s*2.52,3.34,-4.182,.43,.028,.02,'#fff2e0');
  strip.rotation.z=-s*.78;
  strip.material=new T.MeshBasicMaterial({color:new T.Color(4.5,2.6,.88)});
  const gleam=halo(scene,s*2.52,3.34,-4.163,1.14,.42,0xffb05c,.17);
  gleam.rotation.z=-s*.78;
  // Socket, hose brackets and stamped metal shelves under the safety kits.
  const rack=group(s*2.84,4.52,Math.PI);
  for(const j of [-.94,.94]){
    box(rack,j,1.02,.07,.095,2.04,.15,petrol);
    box(rack,j,.156,.18,.13,.31,.32,trim);
  }
  box(rack,0,.347,.1,2.04,.111,.52,trim);
  for(const x of [-.74,.74]){
    for(let j=0;j<3;j++){
      box(rack,x,.63+j*.47,.156,.058,.068,.025,steel);
    }
  }
}
// Canopy perimeter: two continuous seals, plus narrow inspection marks.
for(let i=-16;i<=16;i++){
  const long=i%4===0;
  box(scene,i*.153,3.691,-4.331,.013,long?.053:.026,.011,cream);
}
for(const s of [-1,1]){

  for(const y of [1.32,3.49]){
    disk(scene,s*1.45,y,-4.605,.04,.04,trim);
    disk(scene,s*1.45,y,-4.58,.017,.024,brass);
  }
}

// Batch static trim per parent and finish. Keep the lamp meshes independent.
scene.updateMatrixWorld(true);
const staticGroups=new Set();
scene.traverse(node=>{if(node.geometry===cube)staticGroups.add(node.parent)});
for(const parent of staticGroups){
  const batches=new Map();
  for(const mesh of parent.children){
    if(mesh.geometry!==cube||Object.values(lamps).includes(mesh))continue;
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);
    batches.get(mesh.material).push(mesh);
  }
  for(const [finish,meshes] of batches){
    if(meshes.length<3)continue;
    const batch=new T.InstancedMesh(cube,finish,meshes.length);
    meshes.forEach((mesh,i)=>batch.setMatrixAt(i,mesh.matrix));
    parent.remove(...meshes);parent.add(batch);
  }
}

scene.traverse(node=>{
  if(!node.isMesh||!node.material.isMeshStandardMaterial)return;
  node.receiveShadow=true;
  let parent=node.parent;
  while(parent&&!parent.userData.fixture)parent=parent.parent;
  node.castShadow=Boolean(parent);
});
scene.updateMatrixWorld(true);
export function walk(dx,dz){
  const p=camera.position;
  function clear(x,z){
    return Math.max(Math.abs(x),Math.abs(z))<4.4 &&
      !obstacles.some(o=>Math.abs(x-o.x)<o.rx && Math.abs(z-o.z)<o.rz);
  }
  if(clear(p.x+dx,p.z))p.x+=dx;
  if(clear(p.x,p.z+dz))p.z+=dz;
}
const interactive=scene.children.filter(g=>g.userData.fixture);
const ray=new T.Raycaster();
ray.far=2.85;
export function target(){
  camera.updateMatrixWorld();
  ray.setFromCamera({x:0,y:0},camera);
  let obj=ray.intersectObjects(interactive,true)[0]?.object;
  while(obj&&!obj.userData.id)obj=obj.parent;
  return obj?.userData.id;
}
export function render(mode='play'){
  const t=performance.now()/1000;
  if(['intro','win','launch'].includes(mode))return exterior(renderer,mode,t,camera.aspect);
  illumination.frame(t);
  drawDeck(scene,camera);
}
