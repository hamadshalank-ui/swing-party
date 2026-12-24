/* Outdoors: ground, grass that moves in the wind, trees, hills, water, and the people watching */
{
const T=THREE,E=SP.E,V=E.V,Q=new T.Quaternion(),NO={cast:false,recv:false};
const seeded=s=>()=>(s=s*16807%2147483647)/2147483647;E.seeded=seeded;

/* Flat ground. map: [texture, x0, z0, width, length] or a colour */
E.ground=(map,o={})=>{const m=typeof map==='string'?E.add(new T.PlaneGeometry(900,900).rotateX(-Math.PI/2),E.lam(map,{roughness:.95,detail:{f:2.2,k:.45,big:.035,kb:.4},...o}),0,-.02,0,{cast:false}):E.add(new T.PlaneGeometry(map[3],map[4]).rotateX(-Math.PI/2),E.lam('#fff',{map:map[0],roughness:.95,detail:{f:3.2,k:.3,big:.06,kb:.25},...o}),map[1]+map[3]/2,0,map[2]+map[4]/2,{cast:false});return m};

/* Blades follow the camera. Their height and colour come from the painted ground: alpha 0..1 in the mask is height. */
E.grass=({map,mask,box,color='#4c9a35',tall=.16,R=20,n=26000,free}={})=>{
 const count=E.q===2?n:E.q?n*.5|0:0;if(!count)return{at(){}};
 const g=new T.InstancedBufferGeometry(),P=[],I=[];for(let b=0;b<4;b++){const a=b*1.7,ox=Math.sin(b*2.3)*.035,oz=Math.cos(b*3.1)*.035,cx=Math.cos(a),cz=Math.sin(a),l=(b%2?1:.75),k=P.length/4;[[-.011,0],[.011,0],[-.007,.5],[.007,.5],[0,1]].forEach(([x,y])=>P.push(ox+cx*x+cz*y*y*.35*tall,y*l,oz+cz*x-cx*y*y*.35*tall,y));I.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)}
 g.setAttribute('pb',new T.Float32BufferAttribute(P,4));g.setIndex(I);const o=new Float32Array(count*3),r=seeded(5);for(let i=0;i<count;i++){o[i*3]=r()*2*R;o[i*3+1]=r()*2*R;o[i*3+2]=r()}g.setAttribute('o',new T.InstancedBufferAttribute(o,3));g.instanceCount=count;
 const u={t:E.time,c:{value:new T.Vector2()},map:{value:map||null},mask:{value:mask||null},box:{value:new T.Vector4(...(box||[0,0,1,1]))},col:{value:E.lin(color)},sun:{value:E.sun.color.clone().multiplyScalar(E.sun.intensity*2.6)},amb:{value:new T.Color(.34,.42,.4)},fogC:{value:E.scene.fog.color},fogN:{value:E.scene.fog.near},fogF:{value:E.scene.fog.far}};
 const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`attribute vec4 pb;attribute vec3 o;uniform float t;uniform vec2 c;uniform vec4 box;uniform vec3 col;varying vec3 vc;varying float vy,vd;${map?'uniform sampler2D map;':''}${mask?'uniform sampler2D mask;':''}${E.NOISE}
  void main(){vec4 p4=pb;vec2 w=mod(o.xy-c,${(2*R).toFixed(1)})-${R.toFixed(1)}+c;float d=length(w-c);vec2 uv=vec2((w.x-box.x)/box.z,1.-(w.y-box.y)/box.w);
  float h=${mask?'(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?1.:texture2D(mask,uv).r':free||'1.'};
  h*=smoothstep(${R.toFixed(1)},${(R*.62).toFixed(1)},d);float a=o.z*6.283;vec2 q=vec2(p4.x*cos(a)-p4.z*sin(a),p4.x*sin(a)+p4.z*cos(a))*(1.+o.z*.8);
  float hh=${tall.toFixed(3)}*h*(.65+o.z*.7);vec2 wind=(vec2(vn(w*.35+t*.9),vn(w*.35+40.+t*.8))-.45)*p4.w*p4.w*hh*1.1;
  vec3 p=vec3(w.x+q.x*(.4+h)+wind.x,p4.y*hh-(h<.03?1.:0.),w.y+q.y*(.4+h)+wind.y);
  vc=${map?'(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?col:pow(texture2D(map,uv).rgb,vec3(2.2))':'col'};vc*=.82+.4*vn(w*.7)+.25*(o.z-.5);vy=p4.w;vec4 mv=viewMatrix*vec4(p,1.);vd=-mv.z;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:'varying vec3 vc;varying float vy,vd;uniform vec3 sun,amb,fogC;uniform float fogN,fogF;void main(){vec3 k=mix(vc*.55,vc*vec3(1.35,1.3,.85),vy*vy);vec3 c=k*(amb+sun*.31*(.55+.6*vy));gl_FragColor=vec4(mix(c,fogC,smoothstep(fogN,fogF,vd)),1.);}'});
 /* the fourth number of a corner (pb.w) is how far up the blade it is */
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.receiveShadow=false;E.root.add(mesh);E.onQuality=()=>{g.instanceCount=E.q===2?count:E.q?count>>1:0};
 return{at(x,z){u.c.value.set(x,z)},mesh}};

/* ---- Trees: trunks with branches, crowns of leaf cards lit as one round mass ---- */
let leaf;const leafTex=()=>leaf||(leaf=E.tex(256,256,(c,w)=>{c.clearRect(0,0,w,w);const r=seeded(11);for(let i=0;i<120;i++){const a=r()*6.28,d=Math.sqrt(r())*98,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,l=17+r()*13,v=150+r()*105|0;c.save();c.translate(x,y);c.rotate(a+r()*2-1);c.fillStyle=`rgb(${v},${v},${v*.9|0})`;c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(0,-l*.62,l,0);c.quadraticCurveTo(0,l*.62,-l,0);c.fill();c.strokeStyle='rgba(60,70,40,.35)';c.lineWidth=1.5;c.beginPath();c.moveTo(-l,0);c.lineTo(l,0);c.stroke();c.restore()}}));
const crown=(lobes,cards)=>{const P=[],N=[],U=[],C=[],r=seeded(23),m=new T.Matrix4(),q=new T.Quaternion();const lo=Math.min(...lobes.map(l=>l[1]-l[3])),hi=Math.max(...lobes.map(l=>l[1]+l[3])),mid=(lo+hi)/2;
 for(const[x,y,z,R]of lobes)for(let i=0;i<cards*R*R;i++){const v=r()*2-1,a=r()*6.283,s=Math.sqrt(1-v*v),d=V(Math.cos(a)*s,v,Math.sin(a)*s),c=V(x,y,z).addScaledVector(d,R*(.78+r()*.24));q.setFromUnitVectors(V(0,0,1),d.clone().add(V(r()-.5,r()-.5,r()-.5).multiplyScalar(1.1)).normalize());m.compose(c,q,V(1,1,1));const k=.5+r()*.28,n=c.clone().sub(V(0,mid-.5,0)).normalize().lerp(d,.45).normalize(),ao=.42+.58*Math.pow(Math.max(0,(c.y-lo)/(hi-lo)),.8);
  const quad=[[-k,-k,0,0],[k,-k,1,0],[k,k,1,1],[-k,-k,0,0],[k,k,1,1],[-k,k,0,1]];for(const[a1,b1,u,w]of quad){const p=V(a1,b1,0).applyMatrix4(m);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(u,w);const t=ao*(.88+r()*.05);C.push(t,t,t)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g};
const sway=s=>{s.uniforms.t=E.time;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x+instanceMatrix[3].z;transformed.x+=sin(t*1.3+ph+position.y*.6)*.05*max(0.,position.y-1.5)*.5;transformed.y+=sin(t*3.1+ph+position.x*3.)*.02;\n#endif')};
E.trees=spots=>{if(!spots.length)return;
 const kinds=[{l:[[0,3.5,0,1.35],[.95,3,.3,1],[-.9,3.1,-.2,1.05],[.1,4.5,.1,.95],[-.1,2.9,.95,.85]],h:3},{l:[[0,2.7,0,1.05],[.05,4,0,1],[0,5.200,.05,.8],[.35,3.300,.4,.75]],h:3.2}];
 kinds.forEach((K,ki)=>{const L=spots.filter((_,i)=>i%5<3===!ki);if(!L.length)return;const M=new T.Matrix4(),e=new T.Euler(),col=new T.Color();
  const tr=[[E.lathe([[.3,0],[.19,.18],[.15,.8],[.12,K.h*.75],[.05,K.h]],9),'#6d4d35']];for(let i=0;i<4;i++)tr.push([new T.CylinderGeometry(.03,.07,1.3,6).translate(0,.65,0),'#6d4d35',[0,K.h*(.45+i*.1),0],[0,i*1.7,.75]]);
  const a=new T.InstancedMesh(E.merge(tr),E.vc({roughness:.95,rim:0,detail:{f:9,k:.7}}),L.length);
  const lm=E.lam('#fff',{map:leafTex(),alphaTest:.45,side:T.DoubleSide,roughness:.75});lm.vertexColors=true;lm.onBeforeCompile=s=>{sway(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.17,.02);')};
  const b=new T.InstancedMesh(crown(K.l,ki?46:42),lm,L.length),dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leafTex(),alphaTest:.45});dm.onBeforeCompile=sway;b.customDepthMaterial=dm;
  L.forEach(([x,z,k],i)=>{Q.setFromEuler(e.set(0,i*2.4,0));M.compose(V(x,-.05,z),Q,V(k,k*(1+(i%3)*.08),k));a.setMatrixAt(i,M);b.setMatrixAt(i,M);b.setColorAt(i,col.copy(E.lin(['#5fae3a','#4c9c3c','#7dbb3f','#3f8f45','#96b83c'][(i*3+ki)%5])))});
  a.castShadow=b.castShadow=true;a.receiveShadow=true;b.receiveShadow=true;a.frustumCulled=b.frustumCulled=false;E.root.add(a,b)});};
/* Rolling hills all round, from r0 outward */
E.hills=(r0=170,h=42,c1='#5a9a3c',c2='#3c7a3e')=>{const A=140,B=16,P=[],C=[],I=[],a1=E.lin(c1),a2=E.lin(c2),k=new T.Color(),f=(a,r)=>Math.sin(a*3+1)*.5+Math.sin(a*7+r*.01)*.3+Math.sin(a*13+2+r*.02)*.16+Math.sin(a*29)*.05;
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,u=j/B,r=r0+u*300,s=u*u*(3-2*u),y=-1+s*h*(1.05+f(a,r)*.85)+Math.sin(u*6.3)*f(a*2,r)*4;P.push(Math.sin(a)*r,y,Math.cos(a)*r);k.copy(a1).lerp(a2,Math.min(1,Math.max(0,.5+f(a*3+u*5,r)*.7)));C.push(k.r,k.g,k.b)}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals();
 E.add(g,E.vc({roughness:1,rim:0,side:T.DoubleSide,detail:{f:.35,k:.5,big:.03,kb:.5}}),0,0,0,NO);
 /* distant woods on the slopes */
 const r=seeded(77),n=1500,m=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),E.lam('#fff',{roughness:1}),n),M=new T.Matrix4(),K=new T.Color();for(let i=0;i<n;i++){const a=r()*6.283,u=.12+r()*.5,R=r0+u*300,s=u*u*(3-2*u),y=-1+s*h*(1.05+f(a,R)*.85)+Math.sin(u*6.3)*f(a*2,R)*4,k=1.8+r()*2.6;M.compose(V(Math.sin(a)*R,y+k*.4,Math.cos(a)*R),Q.identity(),V(k,k*(.9+r()*.5),k));m.setMatrixAt(i,M);m.setColorAt(i,K.copy(E.lin(['#3b7a35','#4b8a3a','#2f6b38'][i%3])))}m.frustumCulled=false;E.root.add(m)};
E.park=({ground='#4f9a36',free=()=>true,trees=60,area=[60,-120,20],hills=true,seed=9}={})=>{if(ground)E.ground(ground);const r=seeded(seed),s=[];for(let i=0;i<trees*9&&s.length<trees;i++){const x=(r()*2-1)*area[0],z=area[1]+r()*(area[2]-area[1]);if(free(x,z)&&!s.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.2))s.push([x,z,.85+r()*.75])}E.trees(s);if(hills)E.hills()};

/* Moving water */
E.water=(x,z,rx,rz)=>{const n=E.bump(128,9,(a,b)=>E.ripple(a,b,8)+E.ripple(a,b,16)*.5,[rx/5,rz/5]),m=E.add(new T.CircleGeometry(1,64).rotateX(-Math.PI/2).scale(rx,1,rz),E.lam('#0c5a78',{roughness:.06,normalMap:n,normalScale:new T.Vector2(.55,.55),envMapIntensity:2.2,transparent:true,opacity:.94}),x,.03,z,{cast:false});E.tick.push(dt=>{n.offset.x+=dt*.018;n.offset.y+=dt*.026});return m};

/* ---- A stand of spectators, seated and cheering ---- */
/* Two builds of one spectator: near ones have hands and a face, far ones are a few dozen triangles */
const fans=far=>{const{cap,ball}=E.palParts,w='#ffffff',n=far?6:10,arm=s=>[cap(.05,.045,.2,far?4:5),w,[.2*s,.36,0],[2.7,0,-.25*s]],hand=s=>[cap(.04,.035,.16,5),w,[.25*s,.18,.08],[1.9,0,.6*s]],eye=s=>[ball(.02,6,4),'#1a1210',[.055*s,.62,.143],[0,0,0],[1,1.4,.5]];return{
 b:E.merge([[E.lathe(far?[[.17,.02],[.21,.32],[.06,.46]]:[[0,0],[.17,.02],[.2,.15],[.21,.32],[.15,.42],[.06,.46]],n),w,[0,0,0],[0,0,0],[1,1,.8]],...(far?[]:[arm(1),arm(-1)])]),
 s:E.merge([[ball(.155,n,far?5:8),w,[0,.6,0],[0,0,0],[.95,1.05,1]],...(far?[]:[hand(1),hand(-1)])]),
 h:E.merge([[new T.SphereGeometry(.166,n,far?4:6,0,7,0,1.55),w,[0,.625,-.012],[-.35,0,0]]]),
 f:far?null:E.merge([eye(1),eye(-1),[new T.TorusGeometry(.045,.007,4,7,2.4),'#5a1a14',[0,.585,.138],[0,0,Math.PI+.37]]])}};
E.crowd=(x,z,cols,rows,yaw=0,rise=.55,{seat='#1d4e9e',full=.93,dim=1,far=false}={})=>{
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;E.root.add(g);const step=[],W=cols*.72+.5;
 for(let r=0;r<rows;r++){step.push([new T.BoxGeometry(W,rise*(r+1),.95),dim<1?'#23283a':far?(r%2?'#5b6678':'#667286'):r%2?'#b9bec6':'#c6cbd2',[0,rise*(r+1)/2,-r*.95]]);step.push([new T.BoxGeometry(W-.2,.07,.4),seat,[0,rise*(r+1)+.2,-r*.95-.12]],[new T.BoxGeometry(W-.2,.34,.05),seat,[0,rise*(r+1)+.42,-r*.95-.36],[-.12,0,0]])}
 E.add(E.merge(step),E.vc({roughness:.8,rim:0,detail:{f:1.4,k:.3}}),0,0,0,{to:g});
 E.add(E.merge([[new T.CylinderGeometry(.025,.025,W,6),dim<1?'#5a6478':'#e9eef5',[0,rise+.75,.52],[0,0,Math.PI/2]],...[...Array(Math.ceil(W/2)+1)].map((_,i,a)=>[new T.CylinderGeometry(.022,.022,.78,6),dim<1?'#5a6478':'#e9eef5',[(i/(a.length-1)-.5)*(W-.1),rise+.37,.52]])]),E.vc({metalness:.7,roughness:.35,rim:0}),0,0,0,{to:g});
 const r=seeded(1+Math.abs(x*31+z*17)|0||3),p=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(r()<full)p.push([(i-(cols-1)/2)*.72+(r()-.5)*.1,rise*(j+1)+.22,-j*.95-.05,r()*7,.92+r()*.16,(r()-.5)*.5,.5+r()]);
 const n=p.length,G=fans(far),mk=(geo,rough,cast)=>{geo.boundingSphere=new T.Sphere(V(0,rows*rise/2,-rows*.47),Math.hypot(W/2,rows*rise/2+1,rows*.5)+.5);const m=E.vc({roughness:rough,rim:.3}),o=new T.InstancedMesh(geo,m,n);o.castShadow=!!cast&&!far&&dim===1&&E.q>1;o.receiveShadow=true;g.add(o);return o},b=mk(G.b,.85,1),s=mk(G.s,.6,1),h=mk(G.h,.7),fc=G.f&&mk(G.f,.6),all=[b,s,h,fc].filter(Boolean),M=new T.Matrix4(),C=new T.Color(),e=new T.Euler();
 for(let i=0;i<n;i++){b.setColorAt(i,C.copy(E.lin(['#ff5a1f','#1f8fff','#ffc400','#e8ecf2','#e0358b','#21a35a','#7a48d8','#20304f','#f3efe4','#d63a2f'][r()*10|0])).multiplyScalar((.75+r()*.35)*dim));s.setColorAt(i,C.copy(E.lin(SP.chars[r()*8|0].skin)).multiplyScalar(dim));h.setColorAt(i,C.copy(E.lin(['#2a1a10','#120d0b','#5a3418','#a8743a','#3a2418','#8a8a92'][r()*6|0])).multiplyScalar(dim))}
 let ex=0,odd=0;const put=(t)=>{for(let i=0;i<n;i++){const q=p[i],f=4+ex*5*q[6],y=q[1]+Math.max(0,Math.sin(t*f+q[3]))*(.012+ex*.3*q[6]);Q.setFromEuler(e.set(0,q[5]+Math.sin(t*.7+q[3])*.12,Math.sin(t*f*.5+q[3])*(.02+ex*.12)));M.compose(V(q[0],y,q[2]),Q,V(q[4],q[4],q[4]));all.forEach(o=>o.setMatrixAt(i,M))}all.forEach(o=>o.instanceMatrix.needsUpdate=true)};
 put(0);return{cheer(){ex=1},update(dt,t){ex=Math.max(0,ex-dt*.4);if(ex||odd++%3===0)put(t)},g}};

/* Floodlight mast */
E.mast=(x,z,h=16,yaw=0,on=2.5)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;E.root.add(g);const l=[[new T.CylinderGeometry(.12,.24,h,10),'#aeb6c2',[0,h/2,0]],[E.box(3.4,1.9,.18,.04),'#6d7683',[0,h+.6,0],[.25,0,0]]];E.add(E.merge(l),E.vc({metalness:.6,roughness:.4,rim:0}),0,0,0,{to:g});const c=[];for(let i=0;i<12;i++)c.push([new T.CylinderGeometry(.21,.21,.08,14),'#ffffff',[(i%4-1.5)*.78,h+.6+((i/4|0)-1)*.56,.14+((i/4|0)-1)*-.14],[Math.PI/2+.25,0,0]]);const m=E.glow('#fff6e0',on);E.add(E.merge(c),m,0,0,0,{to:g,...NO})};
}
