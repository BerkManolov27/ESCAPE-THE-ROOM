import * as T from '../vendor/three.module.min.js';

// Paint a repeating deck plate once. The same height map gives bevels
// to the surface without adding triangles to every floor tile.
function paint(width,height,draw){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  draw(c.getContext('2d'));
  const texture=new T.CanvasTexture(c);
  texture.anisotropy=4;
  return texture;
}
export function hullTextures(){
  const grain=paint(512,512,c=>{
    c.fillStyle='#eeeeee';c.fillRect(0,0,512,512);
    for(let i=0;i<5000;i++){
      c.fillStyle='rgba(35,42,45,'+Math.random()*.13+')';
      c.fillRect(Math.random()*512,Math.random()*512,Math.random()*100,1);
    }
  });
  const panels=paint(512,512,c=>{
    c.fillStyle='#888';c.fillRect(0,0,512,512);
    c.lineWidth=6;c.strokeStyle='#363636';c.strokeRect(16,16,480,480);
    c.strokeStyle='#bbb';c.lineWidth=3;c.strokeRect(22,22,468,468);
    for(const x of [44,468])for(const y of [44,468]){
      c.fillStyle='#333';c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill();
      c.fillStyle='#aaa';c.fillRect(x-7,y-2,14,4);
    }
    for(let y=96;y<=416;y+=32){
      c.fillStyle='#666';c.fillRect(54,y,404,5);
      c.fillStyle='#999';c.fillRect(54,y+5,404,3);
    }
  });
  const metal=paint(512,512,c=>{
    c.drawImage(grain.image,0,0);
    c.globalAlpha=.44;c.drawImage(panels.image,0,0);c.globalAlpha=1;
    c.fillStyle='#242933';c.fillRect(214,27,84,21);
    c.fillStyle='#b9c9cf';c.fillRect(226,34,60,8);
    c.fillStyle='#646e78';c.font='bold 14px monospace';c.fillText('ORP / 07',216,470);
  });
  const reflections=paint(1024,512,c=>{
    const g=c.createLinearGradient(0,0,0,512);
    g.addColorStop(0,'#676460');g.addColorStop(.55,'#928d82');g.addColorStop(1,'#292723');
    c.fillStyle=g;c.fillRect(0,0,1024,512);
    for(let i=0;i<12;i++){
      c.fillStyle=i%3?'#fff3dc':'#eedec5';
      c.fillRect(85*i,96,55,26);
      c.fillRect(85*i,260,5,121);
    }
  });
  reflections.mapping=T.EquirectangularReflectionMapping;
  for(const tex of [metal,grain,reflections])tex.colorSpace=T.SRGBColorSpace;
  return {metal,grain,panels,reflections};
}

export function deckLights(scene,renderer){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const key=new T.DirectionalLight(0xffd099,3.7);
  key.position.set(3.5,3.8,-4.65);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:16});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048,2048);
  key.shadow.normalBias=.018;
  key.shadow.bias=-.0003;
  key.shadow.autoUpdate=false;
  key.shadow.needsUpdate=true;
  scene.add(key);
  const emergency=new T.PointLight(0xff7232,9,6);
  emergency.position.set(-1.6,2.25,2.65);
  scene.add(emergency);
  const data=[];
  for(let i=0;i<490;i++)data.push(Math.random()*9-4.5,Math.random()*4.1,Math.random()*9-4.5);
  const motes=new T.BufferGeometry();
  motes.setAttribute('position',new T.Float32BufferAttribute(data,3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xffedcc,size:.005,transparent:true,opacity:.32,depthWrite:false}));
  dust.raycast=()=>{};
  scene.add(dust);
  const lights=scene.children.filter(n=>n.isPointLight&&n!==emergency);
  let on=false;
  return {
    restore(){on=true},
    frame(t){
      dust.position.y=.12*Math.sin(t*.32);
      dust.rotation.y=.08*Math.sin(t*.18);
      emergency.intensity=on?0:3.5;
      for(const light of lights)light.intensity=on?23:11;
    }
  };
}
