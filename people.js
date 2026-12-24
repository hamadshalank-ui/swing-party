/* The players. Local frame: facing -z, right hand on +x. Hands go where a pose says; elbows and knees follow. */
{
const T=THREE,E=SP.E,V=E.V,HIP=.52,SH=.4,HEAD=.775,ARM=[.25,.24],LEG=[.25,.235];
const cap=(r0,r1,l,seg=14,rings=1)=>{const p=[];for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push([Math.sin(a)*r0,-Math.cos(a)*r0])}for(let i=1;i<rings;i++){const u=i/rings;p.push([r0+(r1-r0)*u,l*u])}for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;p.push([Math.cos(a)*r1,l+Math.sin(a)*r1])}return E.lathe(p,seg)};
const ball=(r,a=20,b=14)=>new T.SphereGeometry(r,a,b);
/* Paint a colour onto a shape, varied by a function of position */
const paint=(g,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3),k=new T.Color();for(let i=0;i<p.count;i++){k.copy(f(p.getX(i),p.getY(i),p.getZ(i)));c.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));return g};
const S=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/* ---- Head: a sphere shaped into cheeks, chin and brow ---- */
const HR=.235;
const shape=(x,y,z)=>{ // unit sphere in, head surface out; the face is at -z
 const f=S(.1,.9,-z),low=S(.1,-.95,y);let w=1-low*.13+S(.05,-.45,y)*S(-.95,-.3,y)*.09,d=1+S(.3,1,z)*.05;
 return[x*w*.98,y*1.06-f*low*.02,z*d*.97-f*S(-.35,-.8,y)*.05]};
const onHead=(yaw,pitch,out=0)=>{const x=Math.sin(yaw)*Math.cos(pitch),y=Math.sin(pitch),z=-Math.cos(yaw)*Math.cos(pitch),p=shape(x,y,z);return V(p[0],p[1],p[2]).multiplyScalar(HR).addScaledVector(V(x,y,z),out)};
const headGeo=skin=>{const g=ball(1,48,36),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(p.getX(i),p.getY(i),p.getZ(i)));g.computeVertexNormals();
 /* close the seam that a sphere has at the back */
 const n=g.attributes.normal,w=49;for(let r=0;r<37;r++){const a=r*w,b=a+48,q=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,q.x,q.y,q.z);n.setXYZ(b,q.x,q.y,q.z)}
 g.scale(HR,HR,HR);const s=E.lin(skin),red=s.clone().lerp(new T.Color(.85,.16,.1),.32),dark=s.clone().multiplyScalar(.62);
 return paint(g,(x,y,z)=>{const c=s.clone(),k=Math.max(0,1-Math.hypot(Math.abs(x)-.115,y+.05)/.062);if(z<0)c.lerp(red,k*.8);return c.lerp(dark,S(-.12,-.25,y)*.5)})};
const eyeTex=(()=>{let t;return()=>t||(t=E.tex(128,128,(c,w)=>{c.fillStyle='#fbfaf6';c.fillRect(0,0,w,w);const g=c.createRadialGradient(64,64,4,64,64,27);g.addColorStop(0,'#120a06');g.addColorStop(.45,'#120a06');g.addColorStop(.5,'#6b3d1c');g.addColorStop(.85,'#8a5426');g.addColorStop(1,'#2a160a');c.fillStyle=g;c.beginPath();c.ellipse(64,64,17,27,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(70,51,4,6.5,0,0,7);c.fill();c.globalAlpha=.6;c.beginPath();c.ellipse(58,76,2.500,3.500,0,0,7);c.fill()}))})();

/* ---- Hair: a shell with a hairline, combed into locks ---- */
const shell=(line,thick,locks,depth,tw=0)=>{const A=84,B=22,P=[],I=[];
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,e=line(a),t=j/B,th=t*(Math.PI/2-e),x=Math.sin(a)*Math.sin(th),y=Math.cos(th),z=-Math.cos(a)*Math.sin(th),s=shape(x,y,z);
  const L=Math.abs(Math.sin(a*locks+t*tw+Math.sin(a*3)*.8)),o=HR*(1+thick*(1-Math.pow(t,6)*.75)*(1-.18*t))-(1-Math.pow(L,.6))*depth*S(0,.4,t)+Math.sin(a*2+1)*.003;P.push(s[0]*o,s[1]*o+.004,s[2]*o)}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const n=g.attributes.normal;if(n.getY(0)<0){I.reverse();g.setIndex(I);g.computeVertexNormals()}g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));return g};
/* how far down the hair reaches at each angle round the head, 0 at the face, as an angle above the ears */
const face=(front,side,back)=>a=>{const c=Math.cos(a),f=S(.25,.8,c),b=S(.1,-.6,c);return side*(1-f)*(1-b)+front*f+back*b};
const HAIR={
 short:h=>[[shell(a=>face(.6,.08,-.42)(a)+Math.sin(a*2+.6)*.1*S(.2,.9,Math.cos(a)),.15,11,.013,2.5),h]],
 curl:h=>{const o=[[shell(face(.55,.1,-.35),.08,9,.0),h]];for(let i=0;i<120;i++){const y=1-i/120*1.32,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z<-.2&&y<.5||y<-.1&&z<.25)continue;const s=shape(x,y,z);o.push([ball(.042+(i%5)*.004,8,6),h,s.map(v=>v*HR*1.12)])}return o},
 bun:h=>[[shell(face(.62,.16,-.3),.09,15,.007,0),h],[ball(.095,20,14),h,[0,.31,.07]],[new T.TorusGeometry(.058,.018,8,20),'#ff5a1f',[0,.245,.05],[Math.PI/2-.2,0,0]],[new T.TorusKnotGeometry(.05,.03,48,8,2,3),h,[0,.32,.07]]],
 long:h=>{const o=[[shell(a=>face(.5,-.2,-.5)(a)+Math.sin(a+.4)*.12*S(.3,1,Math.cos(a)),.14,13,.012,1),h]];for(let i=0;i<13;i++){const a=(i/12-.5)*3.5,s=Math.sin(a),c=Math.cos(a);o.push([cap(.068,.03,.24+c*.05),h,[s*.215,.03,c*.17+.045],[Math.PI-c*.14,0,-s*.1],[1,1,.8]])}return o},
 spike:h=>{const o=[[shell(face(.6,.14,-.4),.1,12,.01),h]];for(let i=0;i<34;i++){const y=1-i/34*.86,r=Math.sqrt(1-y*y),a=i*2.4,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z<-.55&&y<.55)continue;const d=V(x*.8,y+.35,z*.8+.1).normalize(),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d));o.push([cap(.05,.008,.12,8),h,shape(x,y,z).map(v=>v*HR*.98),[e.x,e.y,e.z]])}return o},
 cap:(h,c)=>[[shell(face(.5,.05,-.4),.06,12,.006),h],[shell(face(.52,.34,.2),.17,0,0),c],[new T.TorusGeometry(.243,.014,8,40),'#ffffff',[0,.088,.005],[Math.PI/2+.12,0,0],[1,1.03,1]],[(()=>{const s=new T.Shape();s.absellipse(0,0,.19,.2,0,Math.PI);const g=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:24});return g})(),c,[0,.098,-.19],[-Math.PI/2-.16,0,0]],[ball(.018,10,8),'#ffffff',[0,.29,.0]]],
};

/* ---- Things in the right hand; they point along +y ---- */
const tools={
 racket:()=>{const g=new T.Group(),net=E.tex(128,128,c=>{c.clearRect(0,0,128,128);c.strokeStyle='#fffbe8';c.lineWidth=2.400;for(let i=4;i<128;i+=11){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.moveTo(0,i);c.lineTo(128,i);c.stroke()}});
  const frame=new T.TorusGeometry(.152,.0135,10,40);frame.scale(1,1.26,1.25);
  E.add(E.merge([[new T.CylinderGeometry(.019,.021,.2,10),'#20242e',[0,.05,0]],[new T.CylinderGeometry(.024,.024,.02,10),'#ff5a1f',[0,-.055,0]],[new T.CylinderGeometry(.011,.011,.16,8),'#ff5a1f',[.03,.215,0],[0,0,-.42]],[new T.CylinderGeometry(.011,.011,.16,8),'#ff5a1f',[-.03,.215,0],[0,0,.42]],[frame,'#ff5a1f',[0,.475,0]]]),E.vc({phys:true,roughness:.3,clearcoat:1,clearcoatRoughness:.1,rim:.1}),0,0,0,{to:g});
  const m=E.add(new T.CircleGeometry(.15,28).scale(1,1.26,1),E.lam('#fff',{map:net,alphaTest:.25,side:T.DoubleSide,roughness:.4}),0,.475,0,{to:g,cast:false});return g},
 bat:()=>{const g=new T.Group(),t=E.tex(64,256,(c,w,h)=>{c.fillStyle='#c98645';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.fillStyle=i%2?'rgba(95,50,15,.22)':'rgba(255,215,150,.2)';c.fillRect(Math.random()*w,0,1+Math.random()*3,h)}c.fillStyle='#1c2433';c.fillRect(0,h*.72,w,h*.24);c.fillStyle='#ff5a1f';c.fillRect(0,h*.28,w,7)});
  E.add(E.lathe([[0,-.075],[.034,-.07],[.036,-.055],[.02,-.04],[.019,.12],[.024,.36],[.046,.66],[.05,.84],[.044,.885],[.02,.9],[0,.9]],24),E.lam('#fff',{map:t,phys:true,roughness:.4,clearcoat:.8,clearcoatRoughness:.2}),0,0,0,{to:g});return g},
 club:()=>{const g=new T.Group();E.add(E.merge([[new T.CylinderGeometry(.017,.013,.24,10),'#20242e',[0,-.02,0]],[new T.CylinderGeometry(.008,.008,.72,8),'#dfe6ee',[0,.44,0]]]),E.vc({metalness:.6,roughness:.25,rim:0}),0,0,0,{to:g});
  const h=E.add(ball(.062,20,14),E.lam('#1c2433',{phys:true,roughness:.2,clearcoat:1,metalness:.3}),0,.815,-.045,{to:g});h.scale.set(.85,.62,1.35);const f=E.add(E.box(.012,.055,.1,.004),E.lam('#e8edf3',{metalness:.9,roughness:.25}),-.042,.815,-.05,{to:g});return g},
};
const glove=c=>{const g=new T.Group();E.add(E.merge([[ball(.135,26,20),c,[0,.01,-.055],[0,0,0],[.9,.92,1.1]],[ball(.07,16,12),c,[-.085,.03,.0],[.3,.5,0],[.8,.85,1.45]],[cap(.078,.09,.06,18),c,[0,0,.14],[-Math.PI/2,0,0]],[new T.TorusGeometry(.09,.016,8,24),'#ffffff',[0,0,.15]],[new T.TorusGeometry(.088,.012,8,24),'#ffffff',[0,0,.115]]]),E.vc({phys:true,roughness:.32,clearcoat:.7,clearcoatRoughness:.25,rim:.25}),0,0,0,{to:g});return g};
const hand=(skin,s,fist)=>{const o=[[ball(.05,16,12),skin,[0,0,0],[0,0,0],[.78,.95,1]]];
 for(let i=0;i<4;i++){const y=.03-i*.021;o.push(fist?[new T.TorusGeometry(.027,.0145,8,12,4.4),skin,[-s*.006,y,-.034],[Math.PI/2,0,s>0?1.2:-1.4]]:[cap(.015,.012,.05,8),skin,[-s*.004,y,-.034],[-Math.PI/2+.25,s*.15,0]])}
 o.push([cap(.017,.013,.045,8),skin,[-s*.03,.03,-.012],[-1.1,0,s*.7]]);return E.merge(o)};

/* ---- Poses and moves ---- */
const Y=V(0,1,0);
const REST={r:[.33,.63,-.13],l:[-.33,.63,-.13],td:[.1,.75,-.65],turn:0,lean:0,fwd:0,y:0,sq:.03,mo:0};
const CLIPS={
 forehand:[[0,{r:[.62,1,.22],td:[.6,.35,.7],turn:-.85,sq:.09}],[.12,{r:[.48,.92,-.42],td:[.95,.12,-.3],turn:-.1,sq:.06}],[.28,{r:[-.22,1.25,-.36],td:[-.7,.6,-.3],turn:.8,sq:.03}],[.55,{r:[.25,.9,-.36],td:[.1,.8,-.6]}]],
 serve:[[0,{r:[.42,1.45,.2],td:[.1,.7,.7],turn:-.45,sq:.06}],[.1,{r:[.24,1.7,-.18],td:[0,1,-.25],mo:.6}],[.28,{r:[-.2,.85,-.45],td:[-.3,-.3,-.9],turn:.5,fwd:.25}],[.55,{r:[.25,.9,-.36],td:[.1,.8,-.6]}]],
 toss:[[0,{r:[.33,.85,-.2],l:[-.22,.78,-.4],td:[.2,.6,-.6]}],[.3,{r:[.46,1.25,.22],l:[-.15,1.6,-.25],td:[.1,.8,.5],turn:-.35,sq:.07}],[.9,{r:[.42,1.45,.2],l:[-.2,1.35,-.25],td:[.1,.7,.7],turn:-.45}]],
 bat:[[0,{r:[.38,1.16,.1],l:[.28,1.06,.04],td:[.5,.8,.5],turn:-.6,sq:.08}],[.09,{r:[.12,.96,-.46],l:[.05,.92,-.43],td:[.25,.05,-.95],turn:0,sq:.06}],[.24,{r:[-.38,1.12,-.2],l:[-.4,1.06,-.16],td:[-.75,.4,.4],turn:1}],[.7,{r:[-.38,1.16,-.08],l:[-.4,1.06,-.08],td:[-.6,.6,.5],turn:.9}]],
 golf:[[0,{r:[.05,.64,-.4],l:[-.02,.69,-.4],td:[0,-.8,-.55],fwd:.24,sq:.05}],[.35,{r:[.42,1.2,.0],l:[.36,1.18,-.05],td:[.55,.65,.45],turn:-.95,fwd:.12}],[.5,{r:[.05,.64,-.4],l:[-.02,.69,-.4],td:[0,-.8,-.55],fwd:.24,sq:.05}],[.72,{r:[-.42,1.26,-.02],l:[-.38,1.22,-.05],td:[-.5,.6,.5],turn:1}],[1.5,{r:[-.42,1.22,-.02],l:[-.38,1.18,-.05],td:[-.5,.6,.5],turn:1}]],
 putt:[[0,{r:[.05,.6,-.4],l:[-.02,.65,-.4],td:[0,-.8,-.5],fwd:.32,sq:.05}],[.3,{r:[.17,.65,-.38],l:[.1,.68,-.38],td:[.3,-.75,-.5],fwd:.32,turn:-.15,sq:.05}],[.5,{r:[.05,.6,-.4],l:[-.02,.65,-.4],td:[0,-.8,-.5],fwd:.32,sq:.05}],[.7,{r:[-.15,.65,-.38],l:[-.2,.68,-.38],td:[-.3,-.75,-.5],fwd:.32,turn:.15,sq:.05}],[1.4,{r:[-.1,.62,-.38],l:[-.15,.66,-.38],td:[-.15,-.8,-.5],fwd:.3,sq:.05}]],
 bowl:[[0,{r:[.18,.95,-.32],l:[-.06,.95,-.32]}],[.4,{r:[.3,.6,.22],l:[-.4,.9,-.25],fwd:.2}],[.7,{r:[.3,.86,.56],l:[-.5,1,-.12],fwd:.5,turn:-.25,sq:.08}],[.9,{r:[.26,.3,-.42],l:[-.52,.95,.15],fwd:.55,sq:.17}],[1.1,{r:[.18,1.3,-.42],l:[-.52,.95,.18],fwd:.3,sq:.13}],[1.9,{r:[.28,1.05,-.33],fwd:.1}]],
 jabR:[[0,{r:[.12,1.12,-.42],turn:.1}],[.07,{r:[.03,1.2,-.86],turn:.65,fwd:.26,sq:.05}],[.14,{r:[.03,1.2,-.84],turn:.6,fwd:.26,sq:.05}],[.28,{r:[.18,1.1,-.34]}]],
 jabL:[[0,{l:[-.12,1.12,-.42],turn:-.1}],[.07,{l:[-.03,1.2,-.86],turn:-.65,fwd:.26,sq:.05}],[.14,{l:[-.03,1.2,-.84],turn:-.6,fwd:.26,sq:.05}],[.28,{l:[-.18,1.1,-.34]}]],
 win:[[0,{r:[.4,1.5,-.08],l:[-.4,1.5,-.08],y:.22,sq:0,mo:1}],[.2,{r:[.36,1.38,-.1],l:[-.36,1.38,-.1],y:0,sq:.09,mo:1}],[.4,{r:[.4,1.52,-.08],l:[-.4,1.52,-.08],y:.24,sq:0,mo:1}],[.6,{r:[.36,1.38,-.1],l:[-.36,1.38,-.1],y:0,sq:.09,mo:1}],[.8,{r:[.4,1.52,-.08],l:[-.4,1.52,-.08],y:.22,sq:0,mo:1}],[1.1,{}]],
 sad:[[0,{r:[.24,.5,-.22],l:[-.24,.5,-.22],fwd:.42,sq:.06,mo:-1}],[1.2,{r:[.24,.5,-.22],l:[-.24,.5,-.22],fwd:.42,sq:.06,mo:-1}],[1.5,{}]],
};
const mixv=(a,b,t)=>typeof a==='number'?a+(b-a)*t:a.map((v,i)=>v+(b[i]-v)*t);
/* Two bones from A to C, bending toward the pole; returns the joint, and C pulled in if it was out of reach */
const bend=(A,C,L,pole)=>{const d=C.clone().sub(A);let n=d.length();const full=L[0]+L[1],k=n>full*1.2?full*1.2:n;if(k!==n){d.multiplyScalar(k/n);n=k;C.copy(A).add(d)}const s=Math.max(1,n/(full*.998)),a=L[0]*s,b=L[1]*s,x=(a*a-b*b+n*n)/(2*n||1),h=Math.sqrt(Math.max(0,a*a-x*x));d.divideScalar(n||1);const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return A.clone().addScaledVector(d,x).addScaledVector(p,h)};
const span=(m,a,b,l)=>{const d=b.clone().sub(a),n=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(Y,d.divideScalar(n||1));m.scale.set(1,n/l,1)};

E.Pal=class{
 constructor(ci,tool){
  const k=SP.char(ci),g=this.g=new T.Group(),t=this.top=new T.Group();g.add(t);t.position.y=HIP;E.root.add(g);
  const cloth=E.vc({roughness:.85,rim:.25}),skin=E.vc({roughness:.5,rim:.3}),second=k.c==='#14213d'?'#e8ecf2':'#ffffff',shorts=k.c==='#14213d'?'#5b6b8c':'#1c2740';
  /* shirt, with a side stripe, a chest band and a number on the back */
  const shirt=E.tex(512,512,(c,w,h)=>{c.fillStyle=k.c;c.fillRect(0,0,w,h);const sh=c.createLinearGradient(0,0,0,h);sh.addColorStop(0,'rgba(255,255,255,.1)');sh.addColorStop(.6,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle='rgba(0,0,30,.22)';for(const x of[.25,.75])c.fillRect(w*x-26,0,52,h);c.fillStyle=second;c.globalAlpha=.9;c.fillRect(0,h*.33,w,17);c.fillRect(0,h*.385,w,6);c.globalAlpha=1;c.fillStyle=k.c;c.fillRect(-60,h*.28,140,h*.4);c.fillRect(w-80,h*.28,140,h*.4);
   c.font='150px "Lilita One",sans-serif';c.textAlign='center';c.fillStyle=second;for(const x of[0,w])c.save(),c.translate(x,h*.62),c.fillText(String((ci|0)+1),0,0),c.restore();c.fillStyle=sh;c.fillRect(0,0,w,h);for(let i=0;i<5000;i++){c.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.06)';c.fillRect(Math.random()*w,Math.random()*h,2,2)}});
  const body=E.lathe([[.001,-.045],[.12,-.045],[.178,-.03],[.186,0],[.174,.06],[.17,.12],[.176,.2],[.19,.28],[.194,.33],[.186,.37],[.165,.402],[.135,.425],[.1,.442],[.072,.456],[.056,.472]],40);body.computeVertexNormals();
  {const p=body.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);p.setZ(i,z*(.76-S(.3,.46,y)*.06)+(z>0?.01:0));p.setX(i,p.getX(i)*(1+S(.26,.36,y)*S(.46,.38,y)*.06))}body.computeVertexNormals()}
  const b=E.add(body,E.lam('#fff',{map:shirt,roughness:.85,rim:.25,normalMap:E.weave||(E.weave=E.bump(128,9,(x,y)=>E.ripple(x+y*.25,y,4)+E.ripple(x,y+x*.5,8)*.35)),normalScale:new T.Vector2(.5,.5)}),0,0,0,{to:t});b.material.normalMap.repeat.set(3,1);
  E.add(E.merge([[new T.TorusGeometry(.061,.013,10,28),second,[0,.463,0],[Math.PI/2,0,0],[1,.85,1]],[ball(.172,28,14),shorts,[0,-.055,0],[0,0,0],[1,.62,.78]],[new T.TorusGeometry(.168,.009,8,36),second,[0,-.035,0],[Math.PI/2,0,0],[1,.78,1]]]),cloth,0,0,0,{to:t});
  E.add(paint(cap(.052,.05,.1,18),()=>E.lin(k.skin).multiplyScalar(.85)),skin,0,.425,0,{to:t});
  /* head */
  const head=this.head=new T.Group();head.position.y=HEAD;t.add(head);
  E.add(headGeo(k.skin),skin,0,0,0,{to:head});
  const inner=E.lin(k.skin).multiplyScalar(.6),ear=[];for(const s of[-1,1])ear.push([paint(ball(.05,16,12),(x,y,z)=>Math.hypot(y,z+.008)<.028&&x*s>0?inner:E.lin(k.skin)),0,[s*.226,-.012,.02],[0,s*-.35,0],[.42,1,.72]]);
  E.add(E.merge([...ear,[ball(.029,16,12),k.skin,onHead(0,-.13,-.004).toArray(),[0,0,0],[1.05,.85,.95]]]),skin,0,0,0,{to:head,cast:false});
  const em=E.lam('#fff',{map:eyeTex(),roughness:.16,envMapIntensity:.35});
  this.lids=[];for(const s of[-1,1]){const p=onHead(s*.39,.09,-.026),e=E.add(ball(.05,24,18).rotateY(Math.PI/2),em,p.x,p.y,p.z,{to:head,cast:false});e.rotation.y=-s*.26;e.scale.set(.86,1.2,.86);
   const l=E.add(new T.SphereGeometry(.0525,22,12,0,Math.PI*2,0,Math.PI/2),E.lam(k.skin,{roughness:.55,rim:.4}),p.x,p.y,p.z,{to:head,cast:false});l.scale.copy(e.scale);l.rotation.set(.45,-s*.26,0,'YXZ');this.lids.push(l)}
  this.brows=[-1,1].map(s=>{const c=new T.CatmullRomCurve3([-.17,0,.17].map((d,i)=>onHead(s*.39+d,.47+(i===1?.045:0),.004))),m=E.add(new T.TubeGeometry(c,10,.0105,7),E.lam(k.h==='cap'?k.hair:k.hair,{roughness:.8}),0,0,0,{to:head,cast:false});return m});
  const mouth=(w,up,open)=>{const g=new T.Group();head.add(g);if(open){const s=new T.Shape();s.absellipse(0,0,.052,.044,Math.PI,0,false);const m=E.add(new T.ShapeGeometry(s,20),E.lam('#5c1018',{roughness:.5,side:T.DoubleSide}),0,-.082,-.247,{to:g,cast:false});m.rotation.set(-.2,Math.PI,0);const te=new T.Shape();te.moveTo(-.043,-.001);te.lineTo(.043,-.001);te.lineTo(.037,-.013);te.lineTo(-.037,-.013);E.add(new T.ShapeGeometry(te),E.lam('#fff',{side:T.DoubleSide}),0,-.082,-.249,{to:g,cast:false}).rotation.set(-.2,Math.PI,0)}
   else{const c=new T.CatmullRomCurve3([-1,-.5,0,.5,1].map(u=>onHead(u*w,-.45+up*u*u,.002)));E.add(new T.TubeGeometry(c,18,.0068,7),E.lam('#7a2320',{roughness:.6}),0,0,0,{to:g,cast:false})}return g};
  this.mouths=[mouth(.28,.13),mouth(0,0,true),mouth(.2,-.13)];
  E.add(E.merge(HAIR[k.h](k.hair,k.c)),E.vc({roughness:.46,rim:.5,side:T.DoubleSide}),0,0,0,{to:head});
  /* limbs: each bone is one mesh, stretched between joints */
  const sl=E.lin(k.c),sk=E.lin(k.skin),two=E.lin(second),sh=E.lin(shorts);
  const bone=(r0,r1,l,f,m)=>E.add(paint(cap(r0,r1,l,18,40),(x,y)=>f(y/l)),m,0,0,0,{to:g});
  this.arms=[1,-1].map(s=>({s,a:bone(.062,.046,ARM[0],u=>u<.62?sl:u<.7?two:sk,skin),b:bone(.045,.034,ARM[1],()=>sk,skin)}));
  this.legs=[1,-1].map(s=>({s,a:bone(.083,.063,LEG[0],u=>u<.86?sh:sk,cloth),b:bone(.055,.043,LEG[1],u=>u<.42?sk:u<.5?sl:E.lin('#fff'),cloth),
   f:E.add(E.merge([[ball(.066,20,14),'#f7f7f4',[0,.005,-.045],[0,0,0],[.92,.78,1.6]],[ball(.058,16,12),'#f7f7f4',[0,.03,.018],[0,0,0],[.9,.95,1]],[E.box(.118,.026,.235,.012),'#ffffff',[0,-.036,-.036]],[E.box(.122,.01,.24,.004),k.c,[0,-.026,-.036]],[ball(.03,10,8),k.c,[s*.052,.008,-.03],[0,0,0],[.3,.7,1.500]]]),E.vc({roughness:.5,rim:.2}),0,0,0,{to:g})}));
  this.hands=[1,-1].map(s=>{const h=new T.Group();g.add(h);if(tool==='gloves')h.add(glove(k.c==='#ff5a1f'?'#e8261c':k.c==='#14213d'?'#23366b':k.c));else E.add(hand(k.skin,s,!!tool&&(s>0||tool!=='racket')),skin,0,0,0,{to:h});return h});
  this.gl=tool==='gloves';
  if(tools[tool]){this.tool=tools[tool]();this.hands[0].add(this.tool)}
  this.shade=E.blob(.36,.55);this.shade.position.y=.012;this.shade.removeFromParent?.();E.root.remove(this.shade);g.add(this.shade);
  this.rest={...REST};this.cur={...REST};this.t=0;this.clip=null;this.walk=0;this.ph=Math.random()*6;this.bl=1+Math.random()*3;this.stand=.12;
 }
 at(x,z,yaw){this.g.position.set(x,0,z);if(yaw!=null)this.g.rotation.y=yaw;return this}
 play(n,sp=1){this.clip=CLIPS[n];this.ct=0;this.sp=sp;return this}
 pose(p){this.rest={...REST,...p};return this}
 update(dt){
  this.t+=dt;let p=this.rest,k=14;
  if(this.clip){this.ct+=dt*this.sp;const c=this.clip,n=c.length;let i=0;while(i<n-1&&c[i+1][0]<=this.ct)i++;
   if(i>=n-1)this.clip=null;else{const a={...this.rest,...c[i][1]},b={...this.rest,...c[i+1][1]};let u=(this.ct-c[i][0])/(c[i+1][0]-c[i][0]);u=u*u*(3-2*u);p={};for(const q in REST)p[q]=mixv(a[q],b[q],u);k=45}}
  const e=1-Math.exp(-dt*k),c=this.cur;for(const q in REST)c[q]=mixv(c[q],p[q],e);
  const t=this.top,br=Math.sin(this.t*2.2+this.ph);this.walk*=Math.exp(-dt*8);const wk=Math.min(1,this.walk/.6),st=this.t*12;
  this.g.position.y=Math.max(0,c.y);t.position.set(Math.sin(this.t*.9+this.ph)*.008,HIP-Math.min(.22,c.sq)-Math.max(0,-c.y)+br*.004+Math.abs(Math.sin(st))*.025*wk,0);
  t.rotation.set(-c.fwd,c.turn,-c.lean);t.scale.set(1+br*.005,1,1+br*.01);t.updateMatrix();
  this.head.rotation.set(c.fwd*.75,-c.turn*.75,c.lean*.5);
  /* blink, brows and mouth */
  this.bl-=dt;if(this.bl<-.13)this.bl=1.5+Math.random()*3.5;const lid=this.bl<0?1:0;this.lids.forEach((l,i)=>l.rotation.x=lid?-1.5:.42+(c.mo<-.4?-.35:0));
  this.brows.forEach((b,i)=>{b.position.y=c.mo>.4?.014:c.mo<-.4?-.006:0});const mo=c.mo>.4?1:c.mo<-.4?2:0;this.mouths.forEach((m,i)=>m.visible=i===mo);
  [c.r,c.l].forEach((h,i)=>{const A=this.arms[i],s=A.s,a=V(.168*s,SH-.045,0).applyMatrix4(t.matrix),H=V(h[0],h[1],h[2]);if(this.gl||c.turn)a.x+=0;
   const j=bend(a,H,ARM,V(s*.7,-1,.55));span(A.a,a,j,ARM[0]);const w=H.clone().lerp(j,.12);span(A.b,j,w,ARM[1]);
   const hd=this.hands[i];hd.position.copy(H);
   if(this.tool&&!i)hd.quaternion.setFromUnitVectors(Y,V(...c.td).normalize());
   else if(this.gl)hd.quaternion.setFromUnitVectors(V(0,0,-1),H.clone().sub(j).normalize().lerp(V(0,0,-1),.45).normalize());
   else hd.quaternion.setFromUnitVectors(V(0,0,-1),H.clone().sub(j).normalize())});
  this.legs.forEach((L,i)=>{const s=L.s,ph=st+(i?Math.PI:0),f=V(this.stand*s*(1+c.sq*1.4),.052+Math.max(0,Math.cos(ph))*.12*wk,-.0-Math.sin(ph)*.2*wk),a=V(.085*s,-.055,0).applyMatrix4(t.matrix),j=bend(a,f.clone().setY(f.y+.035),LEG,V(s*.25,0,-1));
   span(L.a,a,j,LEG[0]);span(L.b,j,f.clone().setY(f.y+.02),LEG[1]);L.f.position.copy(f);L.f.rotation.set(Math.max(0,-Math.sin(ph))*-.5*wk,-s*.2,0)});
  this.shade.position.y=.012-this.g.position.y;
  return this;
 }
 /* Steps toward x,z at up to v metres a second; true once there */
 go(x,z,v,dt){const p=this.g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.02)return true;const s=Math.min(d,v*dt);p.x+=dx/d*s;p.z+=dz/d*s;this.walk=Math.min(.75,s/dt*.3);return d<=s+.02}
};
E.palParts={cap,ball,paint,HIP};
}
