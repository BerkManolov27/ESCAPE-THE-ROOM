import * as T from '../vendor/three.module.min.js';

// Canvas drawings stay sharp at arm's length and need no downloads.
export function artwork(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
export function decal(g,x,y,z,w,h,map,lit=true){
  const mat=lit?new T.MeshStandardMaterial({map,roughness:.72,transparent:true}):
                new T.MeshBasicMaterial({map,transparent:true});
  const plane=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  plane.position.set(x,y,z);g.add(plane);
  return plane;
}
export function print(g,x,y,z,w,h,title,ink='#2e2925',stock='#e3decb'){
  const map=artwork(512,Math.max(28,Math.round(512*h/w)),(c,W,H)=>{
    c.fillStyle=stock;c.fillRect(0,0,W,H);
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+Math.min(H*.68,850/title.length)+'px Arial';
    c.fillStyle=ink;c.fillText(title,W/2,H*.54,W*.92);
  });
  return decal(g,x,y,z,w,h,map);
}
export function badge(){
  return artwork(512,512,c=>{
    const circle=(r,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(256,256,r,0,Math.PI*2);c.fill();
    };
    circle(250,'#212828');circle(241,'#eaddbd');circle(234,'#253439');
    c.save();c.translate(256,256);
    c.rotate(-.43);
    for(let i=0;i<8;i++){
      c.strokeStyle=['#b63c21','#df6528','#f19e42','#e6ce9d'][i%4];
      c.lineWidth=7;c.beginPath();c.ellipse(0,0,202-i*4,42+i*6,0,0,Math.PI*2);c.stroke();
    }
    c.restore();circle(107,'#e8d8ae');
    c.fillStyle='#213637';c.textAlign='center';c.font='900 110px Arial';c.fillText('07',256,295);
    c.fillStyle='#f4e3bf';c.font='bold 34px monospace';c.fillText('ORPHEUS',256,109);
    c.font='bold 20px monospace';c.fillText('FLIGHT  DIVISION',256,412);
    for(let j=0;j<8000;j++){
      const x=Math.random()*512,y=Math.random()*512;
      if(Math.hypot(x-256,y-256)<242){c.fillStyle='#f9e3b920';c.fillRect(x,y,1,3)}
    }
  });
}
export function crt(parent){
  const map=artwork(960,600,(c,w,h)=>{
    const glow=c.createRadialGradient(420,285,35,480,300,515);
    glow.addColorStop(0,'#493724');glow.addColorStop(1,'#130f0a');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    c.fillStyle='#e3ac63';c.font='bold 31px monospace';
    c.fillText('ORPHEUS   /   FC-07',60,71);c.fillText('STANDBY',758,71);
    c.fillRect(60,98,840,3);c.fillRect(60,469,840,3);
    c.shadowColor='#efa341';c.shadowBlur=10;
    c.font='bold 92px monospace';c.fillStyle='#ffda91';
    c.fillText('FLIGHT',60,227);c.fillText('CONTROL',60,324);
    c.font='34px monospace';c.fillText('> PRESS  E  TO CONNECT',60,420);
    c.font='26px monospace';c.fillText('SYS 07     •     ORBITAL TELEMETRY',60,536);
    c.save();c.translate(705,267);c.rotate(-.48);
    c.strokeStyle='#ffda91';c.lineWidth=4;
    for(const r of [41,52,64]){
      c.beginPath();c.ellipse(0,0,181,r,0,0,Math.PI*2);c.stroke();
    }
    c.beginPath();c.arc(0,0,95,0,Math.PI*2);c.stroke();c.clip();
    for(let j=-90;j<91;j+=12)c.fillRect(-120,j,240,4);
    c.restore();c.shadowBlur=0;
    c.fillStyle='#00000039';for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1.3);
    const glare=c.createLinearGradient(0,0,120,255);
    glare.addColorStop(0,'#fffff62a');glare.addColorStop(1,'#fffff600');
    c.fillStyle=glare;c.fillRect(0,0,w,h);
  });
  const display=decal(parent,0,1.66,.365,1.141,.713,map,false);
  display.material.transparent=false;
  const glass=new T.PlaneGeometry(1.141,.713,26,18);
  const pos=glass.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/.571,v=pos.getY(i)/.357;
    pos.setXYZ(i,pos.getX(i)*(1-.022*v*v),pos.getY(i)*(1-.022*u*u),.03*(1-u*u)*(1-v*v));
  }
  display.geometry.dispose();display.geometry=glass;
}
export function cloth(){
  const texture=artwork(512,512,c=>{
    c.fillStyle='#dddbcf';c.fillRect(0,0,512,512);
    for(let i=0;i<512;i+=3){
      c.fillStyle='#58493221';c.fillRect(i,0,1,512);c.fillRect(0,i,512,1);
      c.fillStyle='#ffffff33';c.fillRect(i+1,0,1,512);c.fillRect(0,i+1,512,1);
    }
    for(let side=0;side<4;side++){
      const seam=c.createLinearGradient(0,0,0,58);
      seam.addColorStop(0,'#241d0e7e');seam.addColorStop(1,'#38260500');
      c.fillStyle=seam;c.fillRect(0,0,512,58);
      c.fillStyle='#4b3b2b99';c.fillRect(0,24,512,2);
      c.fillStyle='#fff9de';for(let i=0;i<512;i+=8)c.fillRect(i,29,4,1.4);
      c.translate(512,0);c.rotate(Math.PI/2);
    }
  });
  return color=>new T.MeshStandardMaterial({color,map:texture,roughness:.96,metalness:0,bumpMap:texture,bumpScale:.0012});
}
export function hose(parent,points,r,color){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const mesh=new T.Mesh(new T.TubeGeometry(path,36,r,10,false),
    new T.MeshStandardMaterial({color,roughness:.62}));
  parent.add(mesh);
  return mesh;
}
// One texture atlas supplies the keycaps. A single mesh carries all legends.
export function keyboard(g){
  const grid=['1234567890-+=','QWERTYUIOP[]\\','ASDFGHJKL;\'↵ ','ZXCVBNM,./   '];
  const atlas=artwork(1040,320,c=>{
    c.font='bold 34px monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#35352e';
    for(let row=0;row<4;row++)for(let col=0;col<13;col++){
      c.fillText(grid[row][col]||'',col*80+40,row*80+40);
    }
  });
  const geometry=new T.BufferGeometry(),vertices=[],uv=[],indices=[];
  for(let row=0;row<4;row++)for(let col=0;col<13;col++){
    const x=(col-6)*.09,z=.426+row*.068,r=vertices.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      vertices.push(x+(a-.5)*.069,1.091,z+(b-.5)*.05);
      uv.push((col+a)/13,1-(row+b)/4);
    }
    indices.push(r,r+2,r+1,r,r+3,r+2);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const keys=new T.Mesh(geometry,new T.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false}));
  g.add(keys);
}

export function portGlass(){
  // Slight parallax between the curved visor reflection and the distant horizon.
  return new T.ShaderMaterial({
    vertexShader:`
      varying vec2 coord;
      varying vec3 view;
      void main(){
        coord=vec2(position.x,-position.z)/.44;
        vec4 p=modelMatrix*vec4(position,1.);
        view=normalize(cameraPosition-p.xyz);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying vec3 view;
      void main(){
        vec2 p=coord;
        float r=length(p);
        vec2 sky=p+vec2(view.x*.39,-view.y*.32);
        float horizon=length(sky-vec2(-1.32,-2.36))-2.49;
        vec3 c=vec3(.008,.015,.025);
        float wav=sin(sky.x*30.+sin(sky.y*47.)*2.)*.022;
        c+=mix(vec3(.045,.09,.13),vec3(.57,.41,.26),exp(-abs(horizon)*6.)+wav)*(1.-smoothstep(-.02,.0,horizon));
        c+=vec3(.49,.65,.76)*exp(-abs(horizon)*74.);
        vec2 glare=p-vec2(view.x*.31,-view.y*.35);
        glare.y+=glare.x*.21+glare.x*glare.x*.24;
        float strip=(1.-smoothstep(.032,.066,abs(glare.y-.55)))*(1.-smoothstep(.32,.54,abs(glare.x+.17)));
        c+=vec3(.54,.51,.43)*strip+.083*exp(-length(glare-vec2(-.18,.55))*4.);
        c+=vec3(.07,.1,.13)*pow(r,6.);
        gl_FragColor=vec4(c*(1.-smoothstep(.87,1.,r)),1.);
      }`
  });
}
