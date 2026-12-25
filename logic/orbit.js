import * as T from '../vendor/three.module.min.js';

// The exterior is shared by the cockpit windows and the cinematic camera.
const vertex=`
varying vec3 localPos;
void main(){
  localPos=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const noise=`
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
}
float fbm(vec2 p){
 float v=0.,a=.5;
 for(int i=0;i<6;i++){ v+=valueNoise(p)*a; p=mat2(1.6,1.2,-1.2,1.6)*p+13.;a*=.5;}
 return v;
}`;
function surface(geometry,fragment,options={}){
  const inCabin={value:false};
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{inCabin},
    vertexShader:vertex, fragmentShader:'varying vec3 localPos; uniform bool inCabin;\n'+noise+
      fragment.replace('void main()', 'void drawOrbit()')+
      '\nvoid main(){drawOrbit(); if(inCabin) gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.1));}',...options
  }));
  mesh.onBeforeRender=renderer=>{inCabin.value=!!renderer.getRenderTarget()};
  return mesh;
}
export function universe(){
  const space=new T.Group();
  // Stars are well outside the planet and rings. Dust is a faint silver band.
  const sky=surface(new T.SphereGeometry(77,32,20),`
  void main(){
    vec3 n=normalize(localPos);
    vec2 p=n.xy*3.;
    float dust=fbm(p*3.+fbm(p*5.));
    float band=exp(-abs(p.y-p.x*.4+.98+dust)*2.);
    gl_FragColor=vec4(vec3(.012,.024,.044)+vec3(.23,.29,.34)*band*dust*dust*.8,1.);
  }`,{side:T.BackSide,depthWrite:false});
  sky.renderOrder=-5;
  space.add(sky);
  for(let i=1;i<=3;i++){
    const xyz=[];
    for(let k=0;k<13200/(i*i*i);k++)xyz.push(...new T.Vector3().randomDirection().multiplyScalar(59).toArray());
    const stars=new T.BufferGeometry();
    stars.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    space.add(new T.Points(stars,new T.PointsMaterial({color:[0,0x899495,0xffebce,0xffffff][i],size:i*.095})));
  }
  const giant=new T.Group();
  giant.position.set(6.6,-2.5,-29);
  giant.rotation.z=.31;
  // Planet and ring share a tilted equatorial plane. Ray tests in local
  // coordinates project the globe's shadow onto the rings and vice versa.
  const light='const vec3 lightDir=vec3(-.69,.67,-.275);';
  const globe=surface(new T.SphereGeometry(11,136,88),light+`
    void main(){
      vec3 n=normalize(localPos);
      vec2 uv=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)));
      float v=uv.y+.027*fbm(uv*16.)+.005*sin(uv.x*9.+uv.y*13.);
      float stripe=fbm(vec2(uv.x*2.,v*37.));
      vec3 color=mix(vec3(.58,.36,.225),vec3(1.,.888,.676),smoothstep(.15,.83,stripe));
      color+=.068*fbm(uv*72.)+.017*sin(600.*v);
      color=mix(color,vec3(.52,.56,.58),.36*smoothstep(.57,1.31,abs(v)));
      float sun=dot(n,lightDir);
      vec3 eye=normalize(vec3(.21,-.16,.965)*vec3(-1.,1.,1.)-n*.36);
      float rim=pow(1.-clamp(dot(n,eye),0.,1.),5.);
      vec3 normal=normalize(vec3(0.,.97,-.24));
      float dist=-dot(localPos,normal)/dot(lightDir,normal);
      float r=length(localPos+lightDir*dist);
      float shadow=step(.0,dist)*smoothstep(13.,14.,r)*(1.-smoothstep(20.,23.,r));
      vec3 night=vec3(.028,.057,.091)+vec3(.06,.069,.083)*stripe;
      vec3 lit=mix(night,color*(1.-shadow*.47),smoothstep(-.14,.91,sun));
      lit+=vec3(.46,.29,.11)*rim*smoothstep(-.45,.42,sun);
      gl_FragColor=vec4(lit,1.);
    }`);
  giant.add(globe);
  const rings=surface(new T.RingGeometry(13,24,256,1),light+`
    void main(){
      float r=length(localPos.xy);
      vec3 p=vec3(localPos.x,localPos.y*.24,localPos.y*.97077);
      float nearSun=length(p+lightDir*max(0.,-dot(p,lightDir)));
      float day=smoothstep(10.3,11.5,nearSun);
      float streak=.48+.31*valueNoise(vec2(r*9.,1.))+.16*valueNoise(vec2(r*88.,2.));
      float density=smoothstep(13.,15.,r)*(1.-smoothstep(21.3,23.8,r));
      density*=1.-.94*smoothstep(18.9,19.04,r)*(1.-smoothstep(19.73,19.79,r));
      density*=1.-.76*smoothstep(21.6,21.64,r)*(1.-smoothstep(21.78,21.83,r));
      vec3 dust=mix(vec3(.18,.22,.28),vec3(.97,.84,.68),day);
      gl_FragColor=vec4(dust*streak,density*streak);
    }`,{side:T.DoubleSide,transparent:true,depthWrite:false});
  rings.rotation.x=Math.acos(.24);
  giant.add(rings);
  space.add(giant);
  const moon=surface(new T.SphereGeometry(1.38,56,36),`
    void main(){
      vec3 n=normalize(localPos);
      vec2 p=n.xy;
      float dust=fbm(p*7.+fbm(p*3.))+.25*fbm(p*74.);
      vec3 col=mix(vec3(.027,.043,.059),vec3(.82,.77,.71)*dust,
                    smoothstep(-.1,.7,dot(n,vec3(-.86,.48,-.17))));
      gl_FragColor=vec4(col,1.);
    }`);
  moon.position.set(-2.78,5.25,-21);
  space.add(moon);
  space.traverse(o=>o.raycast=()=>{});
  return space;
}

// Baked heat streaks and a printed identification band on the pressure shell.
function livery(){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=640;
  const c=canvas.getContext('2d');
  c.fillStyle='#eee9dd';c.fillRect(0,0,2048,640);
  for(let i=0;i<13000;i++){
    c.fillStyle='rgba(57,42,27,'+Math.random()*.09+')';
    c.fillRect(Math.random()*2048,Math.random()*640,Math.random()*2,Math.random()*65);
  }
  for(const y of [40,102,462,589]){
    c.fillStyle='#8c8a83';c.fillRect(0,y,2048,2);
    c.fillStyle='#fffbec';c.fillRect(0,y+2,2048,2);
    for(let x=6;x<2048;x+=16){c.fillStyle='#625b53';c.fillRect(x,y+5,3,3)}
  }
  for(let x=0;x<2048;x+=512){
    c.fillStyle='#232620';c.font='bold 54px Arial';c.fillText('01',x+65,187);
    c.fillStyle='#a94821';c.fillRect(x+67,199,62,7);
    c.fillStyle='#302f2c';c.font='bold 23px monospace';c.fillText('ORPHEUS',x+333,238);
    c.fillRect(x+334,248,95,2);
    for(let i=0;i<8;i++)c.fillRect(x+340,270+i*8,60+13*Math.sin(i),3);
    c.fillStyle='#903e1f';c.fillRect(x+284,485,84,38);
    c.fillStyle='#fff5cf';c.font='bold 14px monospace';c.fillText('DANGER',x+299,508);
  }
  const patina=c.createLinearGradient(0,0,0,640);
  patina.addColorStop(0,'#1c130a66');patina.addColorStop(.14,'#513a1000');
  patina.addColorStop(.72,'#38250600');patina.addColorStop(1,'#291c13b0');
  c.fillStyle=patina;c.fillRect(0,0,2048,640);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
// Pod axis points along local +Y. The aft engines face -Y.
export function cinematic(space,maps){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.04,350);
  const background=space.clone();
  // Keep the entire launch corridor in front of the nearest ring particles.
  background.scale.setScalar(4);
  background.traverse(node=>{
    if(node.material?.isShaderMaterial || node.isPoints)node.material=node.material.clone();
    if(node.isPoints)node.material.size*=4;
  });
  scene.add(background);
  scene.environment=maps.reflections;
  scene.environmentIntensity=.23;
  const ship=new T.Group();
  scene.add(ship);
  const pearl=0xcad3d5,iron=0x323d49,ink=0x0d1523,orange=0xe45515;
  function part(geometry,color,x,y,z,parent=ship){
    const material=typeof color==='string'?new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:.35,metalness:.4,map:maps.grain});
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function shell(y,top,bottom,h,color){
    return part(new T.CylinderGeometry(top,bottom,h,48),color,0,y,0);
  }
  shell(0,.84,1.04,1.76,pearl).material.map=livery();
  shell(.98,.77,.85,.23,orange);
  shell(1.28,.6,.77,.38,ink);
  shell(1.49,.56,.61,.08,pearl);
  shell(1.6,.37,.56,.18,iron);
  shell(1.71,.32,.37,.05,'#eadab7');
  shell(-.87,1.055,1.055,.16,orange);
  shell(-1.08,1.04,1.04,.26,iron);
  shell(-1.24,1.07,1.07,.08,pearl);
  shell(-1.4,.85,.64,.26,ink);
  // Nested open bells with recessed throats and metal cooling collars.
  const brass=0x9d764a;
  function bell(parent,y,z,r){
    const bellGroup=new T.Group();
    parent.add(bellGroup);bellGroup.position.set(0,y,z);bellGroup.scale.setScalar(r);
    const body=part(new T.CylinderGeometry(.47,1,1.12,48,1,true),iron,0,-.56,0,bellGroup);
    body.material.metalness=.83;body.material.roughness=.38;
    const liner=part(new T.CylinderGeometry(.43,.954,1.1,48,1,true),0x11151c,0,-.56,0,bellGroup);
    liner.material.side=T.BackSide;
    part(new T.CylinderGeometry(.48,.48,.06,40),0x030405,0,-.03,0,bellGroup);
    for(let i=0;i<7;i++){
      const radius=.49+i*.086;
      const rim=part(new T.TorusGeometry(radius,i===6?.045:.022,8,48),i===6?0xa9a69e:i<3?brass:0x62615c,0,-.03-i*.181,0,bellGroup);
      rim.rotation.x=Math.PI/2;
    }
  }
  bell(ship,-1.48,0,.62);
  for(let j=0;j<20;j++){
    const a=2*Math.PI*j/20;
    const rib=part(new T.BoxGeometry(.046,.22,.061),j%5===0?brass:iron,.74*Math.sin(a),-1.42,.74*Math.cos(a));
    rib.rotation.set(.52,a,0,'YXZ');
  }
  for(let i=0;i<16;i++){
    const mount=new T.Group();
    ship.add(mount);mount.rotation.y=i*Math.PI/8;
    const block=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),c,x,y,z,mount);
    block(0,-1.08,1.045,.26,.15,.035,i%2?ink:pearl);
    block(0,1.28,.683,.048,.42,.058,pearl).rotation.x=-.41;
    block(0,.06,.944,.018,1.6,.028,iron).rotation.x=-.112;
    block(.14,.66,.872,.13,.04,.03,ink);
    if(i%4===0){
      block(0,-.64,1.07,.35,1.25,.25,iron);
      block(0,-.55,1.21,.29,.88,.08,pearl);
      block(0,-.26,1.26,.3,.13,.025,orange);
      for(let j=0;j<4;j++)block(0,-.65-j*.065,1.26,.19,.026,.02,ink);
      bell(mount,-1.27,1.07,.2);
      for(const s of [-1,1]){
        block(s*.162,-.53,1.19,.023,.88,.064,0x777d7d);
        block(s*.088,-.39,1.258,.048,.045,.02,ink);
        block(s*.16,-.99,1.143,.065,.09,.092,brass);
      }
      block(0,.16,1.05,.21,.055,.09,'#fff4d9');
    }
    if(i%4===2){
      for(const [radius,depth,c] of [[.35,.96,iron],[.305,1.01,orange],[.27,1.04,ink],[.235,1.06,0x174560]]){
        part(new T.CylinderGeometry(radius,radius,.06,40),c,0,.03,depth,mount).rotation.x=Math.PI/2;
      }
      const crystal=part(new T.SphereGeometry(.229,32,24),0x192a3b,0,.03,1.09,mount);
      crystal.scale.z=.28;
      crystal.material.metalness=.63;
      crystal.material.roughness=.08;
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6;
        block(.322*Math.cos(angle),.03+.322*Math.sin(angle),1.004,.029,.029,.025,pearl);
      }
      block(0,-.51,1.026,.22,.07,.02,orange);
    }
  }
  for(const s of [-1,1]){
    const radio=part(new T.CylinderGeometry(.008,.015,1.15,10),0xc0c0bb,s*.96,.94,0);
    radio.rotation.z=-s*.32;
    part(new T.SphereGeometry(.028,10,8),orange,s*1.14,1.49,0);
    const handle=new T.CatmullRomCurve3([new T.Vector3(s*.54,1.45,.17),new T.Vector3(s*.52,1.82,.17),new T.Vector3(s*.52,1.82,-.17),new T.Vector3(s*.54,1.45,-.17)]);
    part(new T.TubeGeometry(handle,16,.028,8,false),iron,0,0,0);
  }
  // Fade the exhaust at grazing angles and advect the bright bands aft.
  const burnTime={value:0};
  function exhaust(radius,length,tint,opacity){
    const shape=new T.CylinderGeometry(radius,radius*.18,length,48,1,true);
    shape.translate(0,-length/2,0);
    const gas=new T.ShaderMaterial({
      uniforms:{burnTime,heat:{value:new T.Color(tint)},density:{value:opacity}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec3 normalView, eye;
        varying float tail;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          normalView=normalMatrix*normal;
          eye=-mv.xyz;
          tail=1.-uv.y;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 normalView, eye;
        varying float tail;
        uniform float burnTime,density;
        uniform vec3 heat;
        void main(){
          float facing=max(0.,dot(normalize(normalView),normalize(eye)));
          float waves=1.+.085*sin(39.*tail-28.*burnTime)+.035*sin(91.*tail-59.*burnTime);
          float brightness=waves*pow(1.-tail,1.52)*smoothstep(.01,.72,facing);
          gl_FragColor=vec4(heat*1.35,density*brightness);
          #include <colorspace_fragment>
        }`
    });
    const plume=new T.Mesh(shape,gas);
    plume.position.y=-2.14;
    ship.add(plume);
    plume.renderOrder=2;
    return plume;
  }
  const flame=exhaust(.55,4.2,'#ff9944',.73);
  const jet=exhaust(.39,2.9,'#fff4d4',.97);
  const thrust=new T.PointLight(0xffad5b,0,5);
  thrust.position.set(0,-2.36,0);ship.add(thrust);
  const sun=new T.DirectionalLight(0xffedcd,4.7);
  sun.position.set(-4,6,2.1);
  const edge=new T.DirectionalLight(0x8dbbf7,3.8);
  edge.position.set(1,-2,-2);
  scene.add(sun,edge,new T.HemisphereLight(0xe0edff,0x9b8064,.54));
  let start;
  return (renderer,mode,time,aspect)=>{
    camera.aspect=aspect;camera.updateProjectionMatrix();
    if(mode==='launch')start??=time;
    const t=mode==='launch'?Math.min(1,(time-start)/3.3):mode==='win'?1:0;
    jet.visible=flame.visible=mode==='launch';
    burnTime.value=time;
    flame.scale.y=.94+.055*Math.sin(time*47);
    thrust.intensity=flame.visible?12+2*Math.sin(time*42):0;
    const z=6.9+12*t*t;
    const lateral=Math.min(3.12,aspect*1.64);
    ship.position.set(lateral*(1+1.79*t*t),.065+Math.sin(time*.52)*.095+3.95*t*t,-z);
    ship.rotation.set(-.29-t*.39,.65+.34*Math.sin(time*.13)+t*.65,-.61-t*.28,'ZXY');
    renderer.render(scene,camera);
  };
}
