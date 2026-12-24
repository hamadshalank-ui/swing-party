/* Drawing core: renderer, film look, materials, light, camera. Units are metres; -z is away from the viewer.
   Colours are written as ordinary hex and turned into linear light by E.lam. The scene is drawn in high dynamic range,
   then glow, film tone curve and a light vignette are added in one last pass. */
{
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cv=document.getElementById('c');
const E=SP.E={V,scene:new T.Scene(),cam:new T.PerspectiveCamera(45,1,.1,1400),time:{value:0},q:2};
E.lin=c=>new T.Color(c).convertSRGBToLinear();
let R,hdr=false,W=1,H=1,scale=1;

/* ---- Materials ---- */
const std=(c,o={})=>{const{rim=0,phys,detail,...r}=o;if(r.emissive)r.emissive=E.lin(r.emissive);
 const m=new T[phys?'MeshPhysicalMaterial':'MeshStandardMaterial']({color:E.lin(c),roughness:.68,metalness:0,envMapIntensity:E.envI,...r});
 if(rim||detail){m.onBeforeCompile=s=>{
  if(rim)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*${rim.toFixed(2)};`);
  if(detail)E.detail(s,detail)};m.customProgramCacheKey=()=>'r'+rim+'d'+JSON.stringify(detail||0)}
 return m};
E.lam=std;
E.glow=(c,k=1,o={})=>{const m=new T.MeshBasicMaterial({color:E.lin(c).multiplyScalar(k),...o});return m};
E.basic=(c,o={})=>E.glow(c,1,o);
E.vc=(o={})=>{const m=std('#fff',{rim:.35,...o});m.vertexColors=true;return m};
/* Large surfaces get fine variation from their place in the world, so they never look like flat paint */
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=0.,b=.5;for(int i=0;i<4;i++){a+=b*vn(p);p=p*2.03+7.1;b*=.5;}return a;}`;
E.NOISE=NOISE;
E.detail=(s,{f=1,k=.35,bump=0,big=.05,kb=.25})=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>',`#include <project_vertex>
  vec4 wpp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpp=instanceMatrix*wpp;\n#endif\nvWP=(modelMatrix*wpp).xyz;`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;\n'+NOISE).replace('#include <map_fragment>',`#include <map_fragment>
  float dn=fbm(vWP.xz*${f.toFixed(3)}+vWP.y*3.),fade=clamp(1.-length(vViewPosition)/70.,0.,1.);
  diffuseColor.rgb*=1.+(dn-.47)*${(k*2).toFixed(3)}*fade+(vn(vWP.xz*${big.toFixed(3)})-.5)*${kb.toFixed(3)};`);
 if(bump)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float e=.012/${f.toFixed(3)}*8.;vec2 q=vWP.xz*${f.toFixed(3)};float a=fbm(q);vec3 g=vec3(fbm(q+vec2(e*${f.toFixed(3)},0))-a,0.,fbm(q+vec2(0,e*${f.toFixed(3)}))-a)*${bump.toFixed(2)}*fade;normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz);}`);
};

/* ---- Textures ---- */
const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
E.canvas=canvas;
E.tex=(w,h,fn,rep)=>{const t=new T.CanvasTexture(canvas(w,h,fn));t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
/* A repeating normal map from a height function on 0..1 */
E.bump=(n,k,fn,rep=[1,1])=>{const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=fn(x/n,y/n);const d=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*k,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*k,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;d[i]=(-dx/l*.5+.5)*255;d[i+1]=(-dy/l*.5+.5)*255;d[i+2]=(1/l*.5+.5)*255;d[i+3]=255}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
/* Smooth repeating noise for E.bump */
E.ripple=(()=>{const N=16,g=[...Array(N*N)].map(Math.random),s=t=>t*t*(3-2*t);return(x,y,f=16)=>{x*=f;y*=f;const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j),a=(p,q)=>g[(q%f%N+N)%N*N+(p%f%N+N)%N];return(a(i,j)*(1-u)+a(i+1,j)*u)*(1-v)+(a(i,j+1)*(1-u)+a(i+1,j+1)*u)*v}})();

/* ---- Start-up and the last pass ---- */
let rt,b1=[],b2=[],quad,qs,qc,mBright,mBlur,mFilm;
const pass=(fs,u)=>new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+fs});
E.boot=()=>{
 if(R)return true;
 try{R=E.R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch{return false}
 try{E.q=Math.max(0,Math.min(2,+(localStorage.getItem('swing-party-q')??2)))}catch{}
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.outputEncoding=T.LinearEncoding;cv.hidden=false;
 hdr=R.capabilities.isWebGL2&&!!R.extensions.get('EXT_color_buffer_float');
 qs=new T.Scene();qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2),null);quad.frustumCulled=false;qs.add(quad);
 mBright=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(texture2D(t,v+vec2(x,y)*p).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.);}',{t:{value:null},p:{value:new T.Vector2()}});
 mBlur=pass('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+p*1.385).rgb+texture2D(t,v-p*1.385).rgb)*.316;c+=(texture2D(t,v+p*3.231).rgb+texture2D(t,v-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new T.Vector2()}});
 mFilm=pass(`uniform sampler2D t,b0,b1,b2;uniform float ex,bl,sat,vig,n;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec3 c=texture2D(t,v).rgb;c+=(texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.35+texture2D(b2,v).rgb*.3)*bl;
  vec2 q=v-.5;c*=1.-dot(q,q)*vig;c=aces(c*ex);float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,sat));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031,c));
  c+=(fract(sin(dot(gl_FragCoord.xy+n,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(c,1.);}`,
  {t:{value:null},b0:{value:null},b1:{value:null},b2:{value:null},ex:{value:1},bl:{value:.6},sat:{value:1.08},vig:{value:.45},n:{value:0}});
 E.size();addEventListener('resize',E.size);return true;
};
E.size=()=>{const w=innerWidth,h=innerHeight;scale=[.8,1,1.25][E.q];R.setPixelRatio(Math.max(.6,Math.min((devicePixelRatio||1)*scale,[1100,1600,2100][E.q]/Math.max(w,h))));R.setSize(w,h,false);
 W=cv.width;H=cv.height;[rt,...b1,...b2].forEach(t=>t?.dispose());b1=[];b2=[];const ty=hdr?T.HalfFloatType:T.UnsignedByteType,o={type:ty,format:T.RGBAFormat,generateMipmaps:false};
 rt=hdr&&E.q?new T.WebGLMultisampleRenderTarget(W,H,o):new T.WebGLRenderTarget(W,H,o);if(rt.samples)rt.samples=4;
 for(let i=0;i<3;i++){const k=4<<i,s=[Math.max(2,W/k|0),Math.max(2,H/k|0)];b1.push(new T.WebGLRenderTarget(...s,{...o,depthBuffer:false}));b2.push(new T.WebGLRenderTarget(...s,{...o,depthBuffer:false}))}
 E.cam.aspect=w/h;E.fov(E._f||45)};
const draw=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(qs,qc)};
E.render=()=>{
 E.pre?.forEach(f=>f(R));
 R.setRenderTarget(rt);R.render(E.scene,E.cam);
 R.shadowMap.autoUpdate=false;
 let src=rt.texture,sw=W,sh=H;
 for(let i=0;i<3;i++){const a=b1[i],b=b2[i];
  if(!i){mBright.uniforms.t.value=src;mBright.uniforms.p.value.set(1/sw,1/sh);draw(mBright,a)}else{mBlur.uniforms.t.value=src;mBlur.uniforms.p.value.set(0,0);draw(mBlur,a)}
  mBlur.uniforms.t.value=a.texture;mBlur.uniforms.p.value.set(1/a.width,0);draw(mBlur,b);mBlur.uniforms.t.value=b.texture;mBlur.uniforms.p.value.set(0,1/a.height);draw(mBlur,a);src=a.texture;sw=a.width;sh=a.height}
 const u=mFilm.uniforms;u.t.value=rt.texture;u.b0.value=b1[0].texture;u.b1.value=b1[1].texture;u.b2.value=b1[2].texture;u.n.value=(u.n.value+1)%97;draw(mFilm,null);
 R.shadowMap.autoUpdate=true;
};
/* Slow computers step down in quality once or twice, and remember it */
let slow=0,seen=0;
E.pace=dt=>{if(++seen<60||!E.q)return;slow+=((dt>1/33?1:0)-slow)*.02;if(slow>.6){E.q--;slow=0;seen=0;E.size();E.onQuality?.();try{localStorage.setItem('swing-party-q',E.q)}catch{}}};

/* ---- Light ---- */
const hemi=new T.HemisphereLight('#fff','#888',.3),sun=new T.DirectionalLight('#fff',3);E.sun=sun;
sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=2.2;E.scene.add(hemi,sun,sun.target);
let dir=V(-.45,1,.5).normalize(),dome=null;
const envs={};
const env=n=>{if(!envs[n]){const s=atob(SP.ENV[n]),d=new Uint8Array(s.length);for(let i=0;i<d.length;i++)d[i]=s.charCodeAt(i);
 const t=new T.DataTexture(d,256,128,T.RGBEFormat??T.RGBAFormat,T.UnsignedByteType,T.EquirectangularReflectionMapping);t.encoding=T.RGBEEncoding;t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
 const p=new T.PMREMGenerator(R);envs[n]=p.fromEquirectangular(t).texture;t.dispose()}return envs[n]};
const MOODS={
 day:{env:'park',envI:.62,sun:['#fff0d2',1.12],dir:[-.55,.95,.5],hemi:['#cfe6ff','#5d7a3a',.12],top:'#1766c4',mid:'#5cabec',low:'#cfe8f5',fog:['#a9cfe8',110,1000],ex:.92,bl:.35,vig:.35,sat:1.12},
 gold:{env:'park',envI:.55,sun:['#ffd9a6',1.2],dir:[-.8,.62,.42],hemi:['#cfe0ff','#7a6a3a',.12],top:'#2a72bf',mid:'#7fbce6',low:'#ffe6bd',fog:['#cfd8d6',110,1000],ex:.95,bl:.45,vig:.4,sat:1.12},
 alley:{env:'hall',envI:.34,sun:['#ffe9cc',.34],dir:[-.25,1,.32],hemi:['#8fa6ff','#6b4a3a',.12],flat:'#0a0d1c',fog:['#0a0d1c',26,60],ex:1.12,bl:.9,vig:.75,sat:1.1},
 arena:{env:'hall',envI:.26,sun:['#fff4e2',.62],dir:[-.12,1,.3],hemi:['#7d93ff','#1d1a30',.1],flat:'#05060f',fog:['#070a1a',9,34],ex:1.05,bl:.85,vig:.95,sat:1.1},
};
E.mood=n=>{const m=MOODS[n];E.envI=m.envI;sun.color=E.lin(m.sun[0]);sun.intensity=m.sun[1];dir=V(...m.dir).normalize();hemi.color=E.lin(m.hemi[0]);hemi.groundColor=E.lin(m.hemi[1]);hemi.intensity=m.hemi[2];
 const u=mFilm.uniforms;u.ex.value=m.ex;u.bl.value=m.bl;u.vig.value=m.vig;u.sat.value=m.sat;E.scene.environment=env(m.env);E.scene.fog=new T.Fog(E.lin(m.fog[0]),m.fog[1],m.fog[2]);
 E.scene.background=E.lin(m.flat||m.low);
 if(m.top){dome=new T.Mesh(new T.SphereGeometry(1000,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{t:E.time,a:{value:E.lin(m.top)},b:{value:E.lin(m.mid)},c:{value:E.lin(m.low)},s:{value:dir.clone().set(-dir.x*1.2,.5,-1).normalize()},sc:{value:E.lin(m.sun[0])}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`varying vec3 d;uniform float t;uniform vec3 a,b,c,s,sc;${NOISE}
   void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 k=mix(c,b,smoothstep(0.,.2,y));k=mix(k,a,smoothstep(.12,.75,y));
   float g=max(dot(n,s),0.);k+=sc*(pow(g,9.)*.22+pow(g,90.)*.35);
   vec2 p=n.xz/(n.y+.22)*1.5+vec2(t*.006,0.);float w=fbm(p*1.3+fbm(p*2.6)*.55);float m=smoothstep(.47,.74,w)*smoothstep(.015,.16,n.y);
   float sh=fbm(p*1.3+vec2(-.12,.1)+fbm(p*2.6)*.55);vec3 cl=mix(vec3(1.25,1.22,1.18),vec3(.62,.7,.84),clamp((w-.5)*2.2+(sh-w)*2.4+.18,0.,1.));
   k=mix(k,cl,m*.92);gl_FragColor=vec4(k,1.);}`}));dome.frustumCulled=false;dome.renderOrder=-1;root.add(dome)}else dome=null};
E.light=(x,z,r=14)=>{sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(dir,40);const c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=90;c.updateProjectionMatrix();sun.shadow.normalBias=.012+r*.0016}
 const s=[1024,2048,2048][E.q];if(sun.shadow.mapSize.x!==s){sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null}};

/* ---- Camera eases to where it is told; cut=true jumps ---- */
E.fov=f=>{E._f=f;const a=E.cam.aspect;E.cam.fov=a<1.3?Math.min(86,2*Math.atan(Math.tan(f*Math.PI/360)*Math.pow(1.3/a,.8))*180/Math.PI):f;E.cam.updateProjectionMatrix()};
const cp=V(0,3,8),cl=V(),tp=V(0,3,8),tl=V();let rate=3;E.eye=cp;E.aim=cl;
E.look=(p,l,{f=45,cut=false,k=3}={})=>{tp.set(...p);tl.set(...l);rate=k;if(f!==E._f)E.fov(f);if(cut){cp.copy(tp);cl.copy(tl)}};
E.camera=dt=>{E.time.value+=dt;const a=1-Math.exp(-dt*rate);cp.lerp(tp,a);cl.lerp(tl,a);E.cam.position.copy(cp);E.cam.lookAt(cl);E.cam.updateMatrixWorld();dome?.position.copy(cp);E.tick.forEach(f=>f(dt))};

/* ---- Scene building ---- */
let root=null;E.tick=[];E.pre=[];
E.reset=(mood='day')=>{if(root){E.scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.customDepthMaterial?.dispose();[].concat(o.material||[]).forEach(m=>{for(const k of['map','normalMap','roughnessMap','alphaMap'])m[k]?.dispose();m.dispose()})})}
 E.tick=[];E.pre.forEach(f=>f.dispose?.());E.pre=[];E.onQuality=null;root=E.root=new T.Group();E.scene.add(root);if(R)E.mood(mood);return root};
E.add=(geo,mat,x=0,y=0,z=0,{cast=true,recv=true,to=root}={})=>{const m=new T.Mesh(geo,typeof mat==='string'?std(mat):mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=recv;to.add(m);return m};
E.lathe=(pts,seg=32)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),seg);
/* Join shapes into one, each with its own colour: [geometry, colour, [x,y,z], [rx,ry,rz], scale] */
E.merge=list=>{let n=0;const gs=list.map(([g,c,p=[0,0,0],r=[0,0,0],s=1])=>{const k=g.index?g.toNonIndexed():g.clone();k.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),typeof s==='number'?V(s,s,s):V(...s)));g.dispose();n+=k.attributes.position.count;return[k,c&&E.lin(c)]});
 const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
 for(const[k,c]of gs){const a=k.attributes,m=a.position.count;P.set(a.position.array,o*3);N.set(a.normal.array,o*3);if(a.uv)U.set(a.uv.array,o*2);if(a.color)C.set(a.color.array,o*3);else for(let i=0;i<m;i++){C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b}o+=m;k.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('uv',new T.BufferAttribute(U,2));return g};
/* A box with soft edges */
E.box=(w,h,d,r=.03)=>{const s=new T.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2,steps:1});g.translate(0,0,-(d-2*r)/2);return g};
/* A polished floor: draws the scene from below the floor and lets it show through */
E.mirror=(w,l,x,y,z,k=.4,blur=1)=>{
 const t=new T.WebGLRenderTarget(512,512,{type:hdr?T.HalfFloatType:T.UnsignedByteType}),c2=new T.PerspectiveCamera(),M=new T.Matrix4();
 const m=new T.Mesh(new T.PlaneGeometry(w,l).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:t.texture},m:{value:M},k:{value:k},r:{value:blur/512}},
  vertexShader:'uniform mat4 m;varying vec4 u;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=m*p;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D t;uniform float k,r;varying vec4 u;varying vec3 w;void main(){vec2 q=u.xy/u.w;vec3 c=vec3(0.);float d=0.;for(int i=-3;i<4;i++){float g=1.-abs(float(i))/4.;c+=texture2D(t,q+vec2(float(i)*.25,float(i))*r*1.6).rgb*g;d+=g;}
   vec3 n=normalize(cameraPosition-w);float f=.12+.88*pow(1.-max(n.y,0.),3.);gl_FragColor=vec4(min(c/d,vec3(4.)),k*f);}`}));
 m.position.set(x,y,z);m.renderOrder=2;root.add(m);const pl=new T.Plane(V(0,1,0),-y);
 const f=r=>{m.visible=false;if(!E.q)return;const c=E.cam;c2.projectionMatrix.copy(c.projectionMatrix);const p=c.position.clone();p.y=2*y-p.y;const a=V(0,0,-1).applyQuaternion(c.quaternion);a.y*=-1;c2.up.set(0,1,0).applyQuaternion(c.quaternion);c2.up.y*=-1;c2.up.negate();c2.position.copy(p);c2.lookAt(p.clone().add(a));c2.updateMatrixWorld();c2.matrixWorldInverse.copy(c2.matrixWorld).invert();
  M.set(-.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);M.multiply(c2.projectionMatrix).multiply(c2.matrixWorldInverse);
  /* tilt the near plane onto the floor so nothing under it shows */
  const q=pl.clone().applyMatrix4(c2.matrixWorldInverse),cp4=new T.Vector4(q.normal.x,q.normal.y,q.normal.z,q.constant),pm=c2.projectionMatrix,e=pm.elements,qv=new T.Vector4((Math.sign(cp4.x)+e[8])/e[0],(Math.sign(cp4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp4.multiplyScalar(2/cp4.dot(qv));e[2]=cp4.x;e[6]=cp4.y;e[10]=cp4.z+1-.003;e[14]=cp4.w;
  const su=r.shadowMap.autoUpdate;r.setRenderTarget(t);r.render(E.scene,c2);r.shadowMap.autoUpdate=su;m.visible=true};
 f.dispose=()=>t.dispose();E.pre.push(f);return m};

/* ---- Small effects ---- */
let soft;E.soft=()=>soft||(soft=E.tex(64,64,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}));
E.blob=(r=.35,k=.5)=>{const m=E.add(new T.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:E.soft(),color:0,transparent:true,opacity:k,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,.02,0,{cast:false,recv:false});return m};
E.trail=(c='#fff',n=18,r=.09)=>{const m=[...Array(n)].map((_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:E.soft(),color:E.lin(c).multiplyScalar(1.3),transparent:true,opacity:.55*(1-i/n),depthWrite:false}));s.scale.setScalar(r*4*(1-i/n*.75));s.position.y=-50;root.add(s);return s});let pts=[],a=0;
 return{push(p,dt){a+=dt;if(a>.016){a=0;pts.unshift(p.clone());pts.length=Math.min(pts.length,n)}m.forEach((s,i)=>pts[i]?s.position.copy(pts[i]):s.position.set(0,-50,0))},clear(){pts=[];m.forEach(s=>s.position.y=-50)}}};
let bits=[];
E.burst=(x,y,z,n=40)=>{for(let i=0;i<n;i++){const m=E.add(new T.PlaneGeometry(.1,.16),E.lam(SP.chars[i%8].c,{side:T.DoubleSide,roughness:.35,emissive:SP.chars[i%8].c,emissiveIntensity:.25}),x,y,z,{cast:false,recv:false});bits.push([m,(Math.random()-.5)*6,3+Math.random()*5,(Math.random()-.5)*6,2.6,root])}};
/* Dust, sand, sparks or drops thrown up where something lands */
E.puff=(x,y,z,c='#d9b98a',n=10,r=.3,up=1.2)=>{for(let i=0;i<n;i++){const s=new T.Sprite(new T.SpriteMaterial({map:E.soft(),color:E.lin(c),transparent:true,opacity:.6,depthWrite:false}));s.position.set(x,y,z);s.scale.setScalar(r*(.5+Math.random()));root.add(s);bits.push([s,(Math.random()-.5)*2.4,up*(.4+Math.random()),(Math.random()-.5)*2.4,.7+Math.random()*.4,root,1])}};
E.bits=dt=>{bits=bits.filter(b=>{b[2]-=(b[6]?3:7)*dt;const m=b[0];m.position.x+=b[1]*dt;m.position.y=Math.max(.02,m.position.y+b[2]*dt);m.position.z+=b[3]*dt;if(b[6]){m.scale.multiplyScalar(1+dt*1.6);m.material.opacity=Math.max(0,b[4]*.8)}else{m.rotation.x+=dt*9;m.rotation.y+=dt*7;b[1]*=1-dt*.8}b[4]-=dt;if(b[4]<0||b[5]!==root){m.parent?.remove(m);m.material.dispose();return false}return true})};
}
