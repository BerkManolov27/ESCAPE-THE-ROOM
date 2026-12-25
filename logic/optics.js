import * as T from '../vendor/three.module.min.js';

// The opaque cabin is rendered once. A half-resolution depth pass estimates
// how much of the hemisphere around each surface is blocked by nearby parts.
export function cabinOptics(renderer){
  if(!renderer.capabilities?.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float')){
    return (scene,camera)=>renderer.render(scene,camera);
  }
  const screen=new T.Vector2();
  const color=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:Math.min(4,renderer.capabilities.maxSamples)
  });
  const contact=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType});
  const uniforms={
    frame:{value:color.texture},depthMap:{value:color.depthTexture},occlusion:{value:contact.texture},
    invProjection:{value:new T.Matrix4()},pixel:{value:new T.Vector2()}
  };
  const pass=new T.Scene();
  const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function shader(fragment){
    return new T.ShaderMaterial({
      depthTest:false,depthWrite:false,uniforms,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
        varying vec2 v;
        uniform sampler2D depthMap, frame, occlusion;
        uniform mat4 invProjection;
        uniform vec2 pixel;
        vec3 unproject(vec2 uv){
          vec4 p=invProjection*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
          return p.xyz/p.w;
        }
        float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      `+fragment
    });
  }
  const ambient=shader(`
    void main(){
      vec3 p=unproject(v);
      vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
      if(p.z < -13.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}
      float sum=0.;
      float phase=grain(gl_FragCoord.xy)*6.283;
      vec2 dir=vec2(cos(phase),sin(phase));
      vec2 radius=vec2(1./invProjection[0][0],1./invProjection[1][1])*.175/max(.7,-p.z);
      for(int i=0;i<16;i++){
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        vec3 delta=unproject(v+dir*radius*(float(i)+1.)*.0625)-p;
        float len=max(.0001,length(delta));
        sum+=max(0.,dot(normal,delta)/len-.095)*(1.-smoothstep(.01,.42,len));
      }
      gl_FragColor=vec4(max(.30,1.-sum*.195),-p.z,0.,1.);
    }`);
  const finish=shader(`
    void main(){
      float dist=-unproject(v).z;
      float shade=0.,weight=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 a=texture2D(occlusion,v+vec2(float(x),float(y))*pixel*1.65).rg;
        float w=1./(1.+abs(a.g-dist)*50.);
        shade+=a.r*w;weight+=w;
      }
      vec3 c=texture2D(frame,v).rgb*mix(1.,shade/max(.001,weight),min(1.,weight*2.));
      // Highlight rolloff keeps the cream paint distinct from the bulbs.
      c*=1.23;
      c=c/(1.+c*.76);
      c=pow(max(vec3(0.),c),vec3(.50));
      vec2 pos=v*2.-1.;
      c=mix(vec3(.0,.017,.033),c,1.075);
      c+=vec3(-.011,.008,.024)*(1.-smoothstep(.08,.52,c.r));
      c*=1.-.109*dot(pos,pos);
      c+=vec3(.007,.012,.018)+(grain(gl_FragCoord.xy)-.5)*.012;
      gl_FragColor=vec4(c,1.);
    }`);
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),ambient);
  plane.frustumCulled=false;
  pass.add(plane);
  return (scene,camera)=>{
    renderer.getDrawingBufferSize(screen);
    if(screen.x!==color.width||screen.y!==color.height){
      color.setSize(screen.x,screen.y);
      contact.setSize(Math.ceil(screen.x/2),Math.ceil(screen.y/2));
      uniforms.pixel.value.set(1/screen.x,1/screen.y);
    }
    uniforms.invProjection.value.copy(camera.projectionMatrixInverse);
    renderer.setRenderTarget(color);
    renderer.render(scene,camera);
    plane.material=ambient;
    renderer.setRenderTarget(contact);
    renderer.render(pass,lens);
    plane.material=finish;
    renderer.setRenderTarget(null);
    renderer.render(pass,lens);
  };
}
