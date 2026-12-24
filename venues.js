/* The five places, and the lawn behind the start screen. Each builds its scenery and returns what the sport needs to move. */
{
const T=THREE,E=SP.E,V=E.V,NO={cast:false,recv:false},FLAT={cast:false};
const flat=(w,l)=>new T.PlaneGeometry(w,l).rotateX(-Math.PI/2);
const words=(w,h,bg,draw)=>E.tex(w,h,(c)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';draw(c,w,h)});
const F='"Lilita One",sans-serif';
SP.venue={};

SP.venue.lawn=()=>{E.reset('gold');E.light(0,0,9);E.park({free:(x,z)=>z<-13||Math.abs(x)>12,area:[60,-90,4],trees:70,ground:'#5aa53a'});
 E.add(new T.CircleGeometry(4.700,64).rotateX(-Math.PI/2),E.lam('#d9a866',{roughness:.9,detail:{f:6,k:.35}}),0,.012,-.3,FLAT);
 E.grass({color:'#58a838',tall:.2,R:17,n:30000,free:'smoothstep(4.6,5.1,length(w-vec2(0.,-.3)))'}).at(0,-4)};

/* ================= Bowling alley ================= */
SP.venue.bowling=()=>{
 E.reset('alley');E.light(0,-7,12);const L=SP.bowl.L,S=SP.bowl.SPOTS,neon=['#ff3d1f','#12e0d0','#ffb800','#ff2f9a','#2f8bff'],W=10.4;
 const wood=E.tex(512,1024,(c,w,h)=>{const r=E.seeded(4);for(let i=0;i<26;i++){const x=i*w/26,l=62+r()*12;for(let y=-r()*300;y<h;y+=300+r()*200){c.fillStyle=`hsl(${30+r()*6},${52+r()*14}%,${l-6+r()*9}%)`;c.fillRect(x,y,w/26+1,520);c.fillStyle='rgba(70,35,10,.4)';c.fillRect(x,y,w/26,1.5);for(let k=0;k<7;k++){c.fillStyle='rgba(110,60,20,.13)';c.fillRect(x+r()*w/26,y,1,500)}}c.fillStyle='rgba(60,30,10,.38)';c.fillRect(x,0,1.2,h)}});
 const lane=E.lam('#fff',{map:wood,phys:true,roughness:.32,clearcoat:.9,clearcoatRoughness:.08,envMapIntensity:.55});
 const gut=E.lam('#2a3042',{side:T.DoubleSide,roughness:.35,metalness:.5});
 for(let i=-2;i<=2;i++){const x=i*1.95;E.add(flat(1.08,L+3),lane,x,.001,-(L+3)/2+.6,FLAT);
  for(const s of[-1,1]){E.add(new T.CylinderGeometry(.115,.115,L+2,14,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),gut,x+s*.655,.0,-(L+2)/2,FLAT);
   E.add(new T.BoxGeometry(.022,.014,L+1.6),E.glow(neon[i+2],1.7),x+s*.785,.03,-(L+1.6)/2,NO)}
  E.add(flat(.38,L+2),E.lam('#141828',{roughness:.4}),x+.975,.012,-(L+2)/2,FLAT);
  /* pin deck: a lit box of its own */
  E.add(new T.PlaneGeometry(1.6,.9),E.lam('#151a2c',{roughness:.9}),x,.45,-L-1.95,FLAT);E.add(new T.BoxGeometry(1.5,.035,.05),E.glow('#fff4dc',3.2),x,.985,-L+.35,NO);for(const s of[-1,1])E.add(new T.BoxGeometry(.06,.75,2.4),E.lam('#20273d',{roughness:.5}),x+s*.8,.3,-L-.85,FLAT);
  /* arrows and dots let into the boards */
  for(let k=-3;k<4;k++){const a=E.add(new T.CircleGeometry(.036,3).rotateZ(Math.PI/2).rotateX(-Math.PI/2),E.lam('#7a2f0c',{roughness:.3}),x+k*.14,.004,-4.9+Math.abs(k)*.26,FLAT);a.scale.z=2.200;E.add(new T.CircleGeometry(.016,12).rotateX(-Math.PI/2),E.lam('#5a2508'),x+k*.14,.004,-1.9,FLAT)}}
 E.mirror(W-.6,L+2.6,0,.0025,-(L+2.6)/2+.55,.7,1.5);
 for(let k=0;k<2;k++){const p=new T.SpotLight(E.lin('#fff1d8'),k?1.1:1.7,9,.95,.8,1.2);p.position.set(k?0:0,2.9,-L+2.2);p.target.position.set(0,0,-L-.5);E.root.add(p,p.target);if(k)p.position.set(0,3.6,2.5),p.target.position.set(0,0,0)}
 /* masking wall over the pins: one wide glowing picture */
 const art=E.tex(2048,300,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#2b0a5e');g.addColorStop(.5,'#7a1470');g.addColorStop(1,'#08306b');c.fillStyle=g;c.fillRect(0,0,w,h);const r=E.seeded(8);for(let i=0;i<46;i++){c.strokeStyle=neon[i%5];c.globalAlpha=.25+r()*.6;c.lineWidth=3+r()*7;c.beginPath();const x=r()*w,q=30+r()*110;c.arc(x,r()*h,q,0,7);c.stroke()}c.globalAlpha=1;c.font='210px '+F;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#14062e';c.lineWidth=34;c.strokeText('SWING PARTY LANES',w/2,h/2+8);c.fillStyle='#ffd21f';c.fillText('SWING PARTY LANES',w/2,h/2+8)});
 E.add(new T.PlaneGeometry(9.8,1.36),new T.MeshBasicMaterial({map:art,color:new T.Color(1.35,1.35,1.35)}),0,1.72,-L+.2,NO);
 E.add(E.box(W,.12,.2),E.lam('#e8ecf2',{metalness:.4,roughness:.6}),0,1.03,-L+.25,FLAT);E.add(E.box(W,.12,.2),E.lam('#e8ecf2',{metalness:.4,roughness:.6}),0,2.42,-L+.25,FLAT);
 E.add(new T.BoxGeometry(W,3,.3),E.lam('#181d33',{roughness:.7}),0,4,-L+.1,FLAT);
 /* room */
 const wall=E.tex(1024,256,(c,w,h)=>{const r=E.seeded(3);for(let i=0;i<32;i++){c.fillStyle=`hsl(${20+r()*8},38%,${17+r()*7}%)`;c.fillRect(i*32,0,32,h);c.fillStyle='rgba(0,0,0,.6)';c.fillRect(i*32,0,3,h);for(let k=0;k<5;k++){c.fillStyle='rgba(255,190,120,.05)';c.fillRect(i*32+r()*30,0,1.5,h)}}});
 for(const s of[-1,1]){E.add(new T.PlaneGeometry(L+10,3.4).rotateY(-s*Math.PI/2),E.lam('#fff',{map:wall,roughness:.55}),s*W/2,1.7,-L/2+3,FLAT);
  E.add(new T.BoxGeometry(.05,.05,L+10),E.glow(s<0?'#ff2f9a':'#12e0d0',2.6),s*(W/2-.05),3.3,-L/2+3,NO);E.add(new T.BoxGeometry(.05,.04,L+10),E.glow(s<0?'#7a48ff':'#2f8bff',1.8),s*(W/2-.04),.12,-L/2+3,NO);
  const pl=new T.PointLight(E.lin(s<0?'#ff2f9a':'#12e0d0'),1.5,9,1.6);pl.position.set(s*(W/2-.7),2.6,-6);E.root.add(pl);
  for(let i=0;i<4;i++){const z=-1.5-i*4;E.add(E.box(.06,1.15,1.7,.02),E.lam('#0c1020',{roughness:.3}),s*(W/2-.04),1.75,z,FLAT);const t=words(256,180,neon[(i+(s>0?2:0))%5],(c,w,h)=>{c.fillStyle='rgba(255,255,255,.95)';c.font='88px '+F;c.fillText(['STRIKE','SPARE','300!','TURKEY'][i],w/2,h/2,w-24)});E.add(new T.PlaneGeometry(1.5,1).rotateY(-s*Math.PI/2),new T.MeshBasicMaterial({map:t}),s*(W/2-.085),1.75,z,NO)}}
 E.add(new T.PlaneGeometry(W,L+10).rotateX(Math.PI/2),E.lam('#11162a',{roughness:.8}),0,3.9,-L/2+3,FLAT);
 for(let z=1;z>-L+1;z-=2.6){E.add(new T.BoxGeometry(5.6,.03,.09),E.glow('#cfe0ff',1.5),0,3.86,z,NO);E.add(E.box(W,.16,.22,.03),E.lam('#1c2340'),0,3.8,z-1.3,FLAT)}
 /* approach */
 const ap=E.tex(512,512,(c,w,h)=>{const r=E.seeded(6);for(let i=0;i<20;i++){c.fillStyle=`hsl(${27+r()*5},58%,${50+r()*10}%)`;c.fillRect(i*w/20,0,w/20+1,h);c.fillStyle='rgba(60,25,5,.4)';c.fillRect(i*w/20,0,1.5,h);for(let k=0;k<9;k++){c.fillStyle='rgba(80,40,10,.12)';c.fillRect((i+r())*w/20,0,1.2,h)}}},[4,1.5]);
 E.add(flat(W,6.2),E.lam('#fff',{map:ap,phys:true,roughness:.4,clearcoat:.6,clearcoatRoughness:.15,envMapIntensity:.5}),0,0,3.7,FLAT);E.add(flat(W,.07),E.lam('#1c1008'),0,.004,.62,FLAT);
 const cp=E.tex(512,512,(c,w,h)=>{c.fillStyle='#141a3a';c.fillRect(0,0,w,h);const r=E.seeded(2);for(let i=0;i<90;i++){c.fillStyle=neon[i%5];c.globalAlpha=.75;c.beginPath();c.save();c.translate(r()*w,r()*h);c.rotate(r()*6);i%3?c.fillRect(-16,-3,32,6):c.arc(0,0,8,0,7);c.fill();c.restore()}},[3,1.4]);E.add(flat(W,5),E.lam('#fff',{map:cp,roughness:1}),0,.002,9.2,FLAT);
 /* ball return */
 const rk=new T.Group();rk.position.set(1.55,0,2.7);E.root.add(rk);E.add(E.merge([[E.box(.5,.5,1.7,.08),'#d9dfe8',[0,.25,0]],[E.box(.56,.07,1.8,.03),'#1a2036',[0,.54,0]],[E.box(.34,.26,.5,.08),'#ff5a1f',[0,.7,-.62]]]),E.vc({phys:true,roughness:.3,clearcoat:.8,metalness:.2,rim:0}),0,0,0,{to:rk});
 for(let i=0;i<6;i++)E.add(new T.SphereGeometry(.12,24,18),SP.venue.ballMat(SP.chars[(i*3+1)%8].c,i),(i%2-.5)*.25,.69,-.22+(i>>1)*.27,{to:rk});
 E.add(E.box(W,4,.3),E.lam('#1b2140'),0,2,11.4,FLAT);for(let i=0;i<5;i++)E.add(new T.BoxGeometry(1.5,.07,.07),E.glow(neon[i],2.4),-4+i*2,3.1,11.2,NO);
 const crowd=E.crowd(0,8.1,12,3,Math.PI,.42,{seat:'#c42d5a'});
 const geo=E.lathe([[0,0],[.026,0],[.03,.012],[.047,.06],[.0605,.115],[.058,.155],[.043,.205],[.026,.25],[.0235,.27],[.027,.3],[.032,.325],[.0315,.35],[.022,.374],[.01,.381],[0,.382]],28),mat=E.tex(8,256,(c,w,h)=>{c.fillStyle='#fdfcf8';c.fillRect(0,0,w,h);c.fillStyle='#e11d1d';c.fillRect(0,h*.415,w,7);c.fillRect(0,h*.47,w,7)}),pm=E.lam('#fff',{map:mat,phys:true,roughness:.25,clearcoat:1,clearcoatRoughness:.06,rim:.12});
 /* v on the pin follows its height, so the two red rings sit on the neck */
 {const p=geo.attributes.position,u=geo.attributes.uv;for(let i=0;i<p.count;i++)u.setY(i,p.getY(i)/.382*.73+.15)}
 const pin=(x,z)=>{const m=new T.Group();m.position.set(x,0,z);E.root.add(m);E.add(geo,pm,0,0,0,{to:m});m.scale.setScalar(1.12);return m};
 const side=new T.InstancedMesh(geo,pm,40),M=new T.Matrix4();let n=0;for(let i=-2;i<=2;i++)if(i)S.forEach(([a,b])=>side.setMatrixAt(n++,M.compose(V(a+i*1.95,0,b),new T.Quaternion(),V(1.12,1.12,1.12))));side.castShadow=side.receiveShadow=true;side.frustumCulled=false;E.root.add(side);
 return{crowd,pins:S.map(([x,z])=>pin(x,z))}};
SP.venue.ballMat=(c,seed=1)=>{const t=E.tex(256,128,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);const r=E.seeded(seed+3);for(let i=0;i<46;i++){g.strokeStyle=i%3?'rgba(255,255,255,.3)':'rgba(0,0,20,.42)';g.lineWidth=1+r()*8;g.beginPath();const x=r()*w,y=r()*h;g.moveTo(x,y);g.bezierCurveTo(x+r()*90-45,y+r()*50-25,x+r()*90-45,y+r()*70-35,x+r()*120-60,y+r()*60-30);g.stroke()}});return E.lam('#fff',{map:t,phys:true,roughness:.12,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.2})};

/* ================= Tennis stadium ================= */
SP.venue.tennis=()=>{
 E.reset('day');E.light(0,0,14);const HW=4.1,HL=10.5;
 E.park({ground:'#5a9f3c',free:(x,z)=>Math.abs(x)>21||z<-31,area:[70,-95,-4],trees:60});
 const X=17.4,Z=31,k=56,court=E.tex(X*k|0,Z*k|0,(c,w,h)=>{const p=(x,z,a,b,f)=>{c.fillStyle=f;c.fillRect((x+X/2)*k,(z+Z/2)*k,a*k,b*k)},r=E.seeded(5);c.fillStyle='#15806f';c.fillRect(0,0,w,h);p(-HW,-HL,HW*2,HL*2,'#2660b8');
  for(let i=0;i<26000;i++){c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,10,40,.05)';c.fillRect(r()*w,r()*h,2,2)}for(let i=0;i<70;i++){c.strokeStyle='rgba(235,240,255,.05)';c.lineWidth=2+r()*3;c.beginPath();const x=(r()*7-3.5+X/2)*k,z=((r()<.5?-1:1)*(8+r()*3)+Z/2)*k;c.moveTo(x,z);c.lineTo(x+r()*80-40,z+r()*30-15);c.stroke()}
  const L='#f6f8fb',d=.065;p(-HW-d/2,-HL,d,HL*2,L);p(HW-d/2,-HL,d,HL*2,L);p(-HW,-HL-d,HW*2,d*1.5,L);p(-HW,HL-d/2,HW*2,d*1.5,L);p(-HW,-5.6,HW*2,d,L);p(-HW,5.6,HW*2,d,L);p(-d/2,-5.6,d,11.2,L);p(-d/2,-HL,d,.25,L);p(-d/2,HL-.25,d,.25,L);
  c.fillStyle='rgba(255,255,255,.85)';c.textAlign='center';c.font=k*1.15+'px '+F;c.fillText('SWING PARTY',w/2,(Z/2-HL-1.9)*k)});
 E.add(flat(X,Z),E.lam('#fff',{map:court,roughness:.78,detail:{f:14,k:.22,big:.2,kb:.1,bump:1.1}}),0,.004,0,FLAT);
 const nt=E.tex(1024,128,c=>{c.clearRect(0,0,1024,128);c.strokeStyle='#0d1118';c.lineWidth=2.6;for(let i=0;i<=1024;i+=12){c.beginPath();c.moveTo(i,0);c.lineTo(i,128);c.stroke()}for(let i=0;i<=128;i+=12){c.beginPath();c.moveTo(0,i);c.lineTo(1024,i);c.stroke()}});
 const sag=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>-.1)p.setY(i,p.getY(i)-.07*(1-Math.min(1,Math.abs(p.getX(i))/4.7)));return g};
 E.add(sag(new T.PlaneGeometry(HW*2+1.2,.94,24,1)),E.lam('#fff',{map:nt,alphaTest:.3,side:T.DoubleSide,roughness:1}),0,.475,0);E.add(sag(new T.BoxGeometry(HW*2+1.2,.07,.035,24,1,1).translate(0,.45,0)),E.lam('#f8f8f8'),0,.475,0);E.add(new T.BoxGeometry(.06,.86,.03),E.lam('#f8f8f8'),0,.44,.01);
 for(const s of[-1,1])E.add(E.merge([[new T.CylinderGeometry(.05,.05,1.05,14),'#1b2a4a',[0,.52,0]],[new T.SphereGeometry(.055,14,10),'#ff5a1f',[0,1.06,0]]]),E.vc({roughness:.35,rim:0,metalness:.3}),s*(HW+.62),0,0);
 /* boards round the court */
 const ad=['SWING PARTY','ACE COLA','GAME SET FUN','PARK OPEN'],ac=['#12305f','#c22f1f','#0e6f63','#e8a400'];const board=(w,x,z,ry,n)=>{const t=words(2048,150,ac[0],(c,W,h)=>{for(let i=0;i<n;i++){const a=W/n;c.fillStyle=ac[i%4];c.fillRect(i*a,0,a,h);c.fillStyle='#fff';c.font='84px '+F;c.fillText(ad[i%4],(i+.5)*a,h/2+5,a-40)}});const m=E.add(E.box(w,1,.12,.02),E.lam('#20304f'),x,.5,z);m.rotation.y=ry;const f=E.add(new T.PlaneGeometry(w-.06,.9),E.lam('#fff',{map:t,roughness:.5}),0,0,.064,{to:m,cast:false})};
 board(17.4,0,-15.6,0,5);board(24,-8.75,-3,Math.PI/2,6);board(24,8.75,-3,-Math.PI/2,6);
 const crowds=[E.crowd(0,-17,26,8,0,.5),E.crowd(-10.2,-3,32,6,Math.PI/2,.5),E.crowd(10.2,-3,32,6,-Math.PI/2,.5)];
 for(const s of[-1,1]){E.mast(s*14.5,-19,14,-s*.5,1.6)}
 /* umpire */
 const c=new T.Group();c.position.set(-5.5,0,-.2);E.root.add(c);const leg=[];for(const a of[-1,1])for(const b of[-1,1])leg.push([new T.CylinderGeometry(.025,.025,1.62,8),'#e9eef5',[a*.24,.8,b*.24],[b*.05,0,-a*.05]]);E.add(E.merge([...leg,[E.box(.55,.06,.55,.02),'#1b2a4a',[0,1.6,0]],[E.box(.06,.55,.55,.02),'#1b2a4a',[-.26,1.9,0]]]),E.vc({roughness:.4,rim:0}),0,0,0,{to:c});
 const fuzz=E.lam('#d3ee1c',{roughness:1,rim:.6,map:E.tex(128,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#c9d6b0';g.lineWidth=5;g.beginPath();for(let i=0;i<=w;i++)g.lineTo(i,h/2+Math.sin(i/w*12.57)*h*.3);g.stroke()})});
 return{crowds,fuzz}};

/* ================= Ballpark ================= */
SP.venue.baseball=FENCE=>{
 E.reset('gold');E.light(0,-4,15);
 E.park({ground:'#4d8f38',free:(x,z)=>Math.hypot(x,z)>FENCE+24,area:[170,-210,-10],trees:110});
 const N=2048,half=FENCE*.78,X0=-half,Z0=-FENCE-2,LEN=FENCE+14,k=N/(half*2),kz=N/LEN,px=x=>(x-X0)*k,pz=z=>(z-Z0)*kz;
 const paintG=(c,mask)=>{const w=N,el=(x,z,r,f)=>{c.fillStyle=f;c.beginPath();c.ellipse(px(x),pz(z),r*k,r*kz,0,0,7);c.fill()},poly=(p,f)=>{c.fillStyle=f;c.beginPath();p.forEach(q=>c.lineTo(px(q[0]),pz(q[1])));c.fill()},G=mask?'#e8e8e8':'#5aa53a',D=mask?'#000':'#b9794a';
  c.fillStyle=G;c.fillRect(0,0,w,w);if(!mask){for(let i=0;i<24;i++){c.fillStyle=i%2?'rgba(255,255,170,.13)':'rgba(0,50,10,.14)';const a=-Math.PI/4-.35+i*(Math.PI/2+.7)/24,b=a+(Math.PI/2+.7)/24;poly([[0,8],[Math.sin(a)*150,8-Math.cos(a)*150],[Math.sin(b)*150,8-Math.cos(b)*150]],c.fillStyle)}for(let r=35;r<FENCE;r+=14){c.strokeStyle='rgba(0,50,10,.09)';c.lineWidth=7*k;c.beginPath();c.ellipse(px(0),pz(0),r*k,r*kz,0,0,7);c.stroke()}}
  /* warning track, infield, mound, home plate circle */
  c.strokeStyle=D;c.lineWidth=5*k;c.beginPath();c.ellipse(px(0),pz(0),(FENCE-2)*k,(FENCE-2)*kz,0,0,7);c.stroke();
  c.save();c.beginPath();c.moveTo(px(0),pz(3));c.lineTo(px(-60),pz(-57));c.lineTo(px(0),pz(-90));c.lineTo(px(60),pz(-57));c.clip();el(0,-16.8,28.5,D);c.restore();poly([[0,-1.6],[-13.2,-14.9],[0,-28.2],[13.2,-14.9]],G);if(!mask)for(let i=-4;i<4;i++)poly([[i*3.3,-14.9-(13.2-Math.abs(i*3.3))],[i*3.3+1.65,-14.9-(13.2-Math.abs(i*3.3+1.65))],[i*3.3+1.65,-14.9+(13.2-Math.abs(i*3.3+1.65))],[i*3.3,-14.9+(13.2-Math.abs(i*3.3))]],'rgba(255,255,170,.1)');
  el(0,0,4.7,D);el(0,-17,2.7,D);for(const b of[[13.4,-14.9],[0,-29],[-13.4,-14.9]])el(b[0],b[1],2.4,D);poly([[-X0*0-30,9],[30,9],[7,3.5],[-7,3.5]],D);
  if(!mask){const r=E.seeded(7);for(let i=0;i<9000;i++){c.fillStyle=i%2?'rgba(60,25,5,.09)':'rgba(255,225,180,.07)';c.fillRect(px(r()*60-30),pz(-r()*50+9),4,4)}
   c.fillStyle='#f7f7f2';for(const s of[-1,1]){poly([[s*1.1,-1.1],[s*(1.1+.12),-1.1],[s*71.2,-71],[s*71,-71.2]],'#f7f7f2');poly([[s*.42,1],[s*.5,1],[s*.5,-1],[s*.42,-1]],'#f4efe6');poly([[s*1.6,1],[s*1.68,1],[s*1.68,-1],[s*1.6,-1]],'#f4efe6');poly([[s*.42,1],[s*1.68,1],[s*1.68,.92],[s*.42,.92]],'#f4efe6');poly([[s*.42,-1],[s*1.68,-1],[s*1.68,-.92],[s*.42,-.92]],'#f4efe6')}}};
 const map=E.tex(N,N,c=>paintG(c)),mask=E.tex(1024,1024,c=>{c.scale(.5,.5);paintG(c,1)});mask.encoding=T.LinearEncoding;
 E.ground([map,X0,Z0,half*2,LEN]);E.grass({map,mask,box:[X0,Z0,half*2,LEN],tall:.075,R:15,n:34000,color:'#5aa53a'}).at(0,-11);
 const dirt=E.lam('#b9794a',{roughness:1,detail:{f:5,k:.4}});E.add(E.lathe([[2.4,0],[1.9,.05],[1.1,.19],[.6,.22],[0,.22]],40),dirt,0,.0,-17,{cast:false});E.add(E.box(.6,.05,.15,.01),E.lam('#fafafa'),0,.24,-17);
 for(const[x,z]of[[13.4,-14.9],[0,-29],[-13.4,-14.9]]){const b=E.add(E.box(.55,.1,.55,.03),E.lam('#fafafa',{roughness:.6}),x,.05,z);b.rotation.y=Math.PI/4}
 {const s=new T.Shape();s.moveTo(-.25,-.22);s.lineTo(.25,-.22);s.lineTo(.25,.03);s.lineTo(0,.28);s.lineTo(-.25,.03);E.add(new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}).rotateX(Math.PI/2),E.lam('#fdfdfd',{roughness:.5}),0,.03,0,{cast:false})}
 for(const s of[-1,1])E.add(new T.CylinderGeometry(.14,.14,15,10),E.lam('#ffd21f',{roughness:.4}),s*FENCE*.7071,7.5,-FENCE*.7071);
 /* padded wall */
 const pad=E.tex(2048,128,(c,w,h)=>{const n=8;for(let i=0;i<n;i++){c.fillStyle=['#0f4d3a','#114f3d'][i%2];c.fillRect(i*w/n,0,w/n,h);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(i*w/n,0,3,h);if(i%2){c.fillStyle='#fff';c.font='72px '+F;c.textAlign='center';c.fillText(['SWING PARTY','ACE COLA','330','GO LONG'][i>>1],(i+.5)*w/n,h*.72,w/n-30)}}c.fillStyle='#ffd21f';c.fillRect(0,0,w,12)});pad.wrapS=T.RepeatWrapping;pad.repeat.set(-3,1);
 E.add(new T.CylinderGeometry(FENCE,FENCE,3,96,1,true,Math.PI-Math.PI/4-.02,Math.PI/2+.04),E.lam('#fff',{map:pad,side:T.BackSide,roughness:.6}),0,1.5,0,FLAT);
 const crowds=[-.62,-.31,0,.31,.62].map(a=>{const b=E.crowd(Math.sin(a)*(FENCE+4.5),-Math.cos(a)*(FENCE+4.5),36,7,-a,1.15,{far:true});b.g.scale.setScalar(1.12);return b});
 for(const a of[-.9,-.47,.47,.9])E.mast(Math.sin(a)*(FENCE+19),-Math.cos(a)*(FENCE+19),30,-a,2.6);
 /* scoreboard */
 const sb=words(1024,512,'#0a1420',(c,w,h)=>{c.fillStyle='#ffd21f';c.font='150px '+F;c.fillText('HOME RUN',w/2,h*.3);c.fillStyle='#fff';c.fillText('DERBY',w/2,h*.64);c.fillStyle='#ff5a1f';c.fillRect(0,h-34,w,34)});const g=new T.Group();g.position.set(0,0,-FENCE-17);E.root.add(g);E.add(E.merge([[E.box(27,13.6,1,.2),'#24324a',[0,17,0]],[new T.CylinderGeometry(.5,.5,11,10),'#8a93a2',[-9,5.5,0]],[new T.CylinderGeometry(.5,.5,11,10),'#8a93a2',[9,5.5,0]]]),E.vc({roughness:.5,rim:0}),0,0,0,{to:g});E.add(new T.PlaneGeometry(25.4,12),new T.MeshBasicMaterial({map:sb,color:new T.Color(1.3,1.3,1.3)}),0,17,.56,{to:g,...NO});
 return{crowds}};

/* ================= Golf hole ================= */
SP.venue.golf=(h,lie,segD,inE)=>{
 E.reset('gold');E.light(0,0,9);
 const zs=[...h.fair.map(p=>p[1]),h.green[1]],xs=[...h.fair.map(p=>p[0]),h.green[0]],z0=Math.min(...zs)-45,z1=30,x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,W=x1-x0,H=z1-z0,k=Math.min(3072/H,3072/W,12),px=x=>(x-x0)*k,pz=z=>(z-z0)*k,w=Math.round(W*k),hh=Math.round(H*k);
 const paintG=(c,m)=>{const el=(a,col,gr=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(px(a[0]),pz(a[1]),(a[2]+gr)*k,((a[3]??a[2])+gr)*k,0,0,7);c.fill()},path=(wd,s)=>{c.beginPath();h.fair.forEach(p=>c.lineTo(px(p[0]),pz(p[1])));c.lineCap=c.lineJoin='round';c.lineWidth=wd*2*k;c.strokeStyle=s;c.stroke()};
  c.fillStyle=m?'#fff':'#3f8a30';c.fillRect(0,0,w,hh);
  if(!m){const r=E.seeded(3);for(let i=0;i<5200;i++){c.fillStyle=['rgba(20,70,20,.14)','rgba(170,190,70,.1)','rgba(90,150,50,.16)'][i%3];c.beginPath();c.ellipse(r()*w,r()*hh,k*(.5+r()*3.5),k*(.4+r()*2),r()*3,0,7);c.fill()}}
  path(h.w+2.2,m?'#8a8a8a':'#4c9a35');path(h.w,m?'#3c3c3c':'#67b545');
  if(!m){c.save();c.globalCompositeOperation='source-atop';const t=document.createElement('canvas');t.width=w;t.height=hh;const q=t.getContext('2d');q.beginPath();h.fair.forEach(p=>q.lineTo(px(p[0]),pz(p[1])));q.lineCap=q.lineJoin='round';q.lineWidth=h.w*2*k;q.stroke();q.globalCompositeOperation='source-in';q.fillStyle=(()=>{const p=document.createElement('canvas');p.width=p.height=Math.round(14*k);const b=p.getContext('2d'),s=p.width/2;b.fillStyle='rgba(230,250,120,.09)';b.fillRect(0,0,s,s);b.fillRect(s,s,s,s);b.fillStyle='rgba(0,70,20,.08)';b.fillRect(s,0,s,s);b.fillRect(0,s,s,s);return q.createPattern(p,'repeat')})();q.fillRect(0,0,w,hh);c.drawImage(t,0,0);c.restore()}
  el(h.green,m?'#262626':'#58a83c',2.4);
  h.sand.forEach(s=>{el(s,m?'#777':'#3c7d2a',.9);el(s,m?'#000':'#cdb176',.35);el(s,m?'#000':'#efdba6',-.15);if(!m){c.save();c.beginPath();c.ellipse(px(s[0]),pz(s[1]),s[2]*k,(s[3])*k,0,0,7);c.clip();c.strokeStyle='rgba(150,115,60,.28)';c.lineWidth=.09*k;for(let i=-40;i<40;i++){c.beginPath();for(let x=-s[2];x<=s[2];x+=.5)c.lineTo(px(s[0]+x),pz(s[1]+i*.4+Math.sin(x*1.1)*.3));c.stroke()}const g=c.createLinearGradient(px(s[0]-s[2]),0,px(s[0]+s[2]),0);g.addColorStop(0,'rgba(80,50,10,.4)');g.addColorStop(.3,'rgba(80,50,10,0)');c.fillStyle=g;c.fillRect(0,0,w,hh);c.restore()}});
  h.water.forEach(s=>{el(s,m?'#aaa':'#3c7d2a',2.2);el(s,m?'#000':'#a08a58',1);el(s,m?'#000':'#6b5c3a',.2)});
  el(h.green,m?'#000':'#7fd05a');if(!m){c.save();c.beginPath();c.ellipse(px(h.green[0]),pz(h.green[1]),h.green[2]*k,h.green[2]*k,0,0,7);c.clip();for(let i=-20;i<20;i++){c.fillStyle=i%2?'rgba(255,255,200,.1)':'rgba(0,80,20,.07)';c.fillRect(px(h.green[0]+i*1.1),0,1.1*k,hh)}c.restore();}
  c.fillStyle=m?'#111':'#74c44e';c.fillRect(px(-3),pz(-3),6*k,6*k)};
 const map=E.tex(w,hh,c=>paintG(c)),mask=E.tex(w>>1,hh>>1,c=>{c.scale(.5,.5);paintG(c,1)});mask.encoding=T.LinearEncoding;
 E.park({ground:'#3f8a30',trees:130,seed:Math.abs(h.pin[1])*7+3,area:[Math.max(Math.abs(x0),x1)+20,z0-20,40],free:(x,z)=>lie(h,x,z)==='rough'&&!h.fair.some((p,i)=>i&&segD(x,z,h.fair[i-1],p)<h.w+6)&&Math.hypot(x-h.green[0],z-h.green[1])>h.green[2]+10&&!h.sand.some(s=>inE([s[0],s[1],s[2]+4,s[3]+4],x,z))&&!h.water.some(w=>inE([w[0],w[1],w[2]+5,w[3]+5],x,z))&&Math.hypot(x,z)>13&&!(z>0&&Math.abs(x)<14)});
 E.ground([map,x0,z0,W,H]);const grass=E.grass({map,mask,box:[x0,z0,W,H],tall:.2,R:19,n:38000,color:'#3f8a30'});h.water.forEach(s=>E.water(...s));
 const[fx,fz]=h.pin;E.add(new T.CircleGeometry(.13,32).rotateX(-Math.PI/2),E.basic('#0d140c'),fx,.012,fz,NO);E.add(new T.RingGeometry(.125,.145,32).rotateX(-Math.PI/2),E.lam('#f4f4f4'),fx,.014,fz,NO);
 const flag=new T.Group();flag.position.set(fx,0,fz);E.root.add(flag);E.add(new T.CylinderGeometry(.022,.022,3,10),E.lam('#f8f8f8',{roughness:.3}),0,1.5,0,{to:flag});
 const cg=new T.PlaneGeometry(1,.62,14,6).translate(.5,0,0),fl=E.add(cg,E.lam('#ff4a1a',{side:T.DoubleSide,roughness:.7}),.02,2.66,0,{to:flag}),b0=cg.attributes.position.array.slice();
 E.tick.push(()=>{const p=cg.attributes.position,t=E.time.value;for(let i=0;i<p.count;i++){const x=b0[i*3];p.setZ(i,Math.sin(x*6-t*7)*.09*x);p.setY(i,b0[i*3+1]-x*x*.12)}p.needsUpdate=true;cg.computeVertexNormals()});fl.rotation.y=.5;
 for(const s of[-1,1])E.add(new T.SphereGeometry(.1,16,12),E.lam('#ff4a1a',{roughness:.3}),s*2.3,.1,-1.6);
 const crowd=E.crowd(h.green[0]+4,h.green[1]-h.green[2]-9,18,3,0,.5);
 return{crowd,grass}};

/* ================= Boxing arena ================= */
SP.venue.boxing=()=>{
 E.reset('arena');E.light(0,0,6);
 E.add(flat(60,60),E.lam('#0f1222',{roughness:.5,detail:{f:2,k:.3}}),0,-1.02,0,FLAT);
 const mat=E.tex(1024,1024,(c,w,h)=>{c.fillStyle='#8d97a8';c.fillRect(0,0,w,h);const r=E.seeded(9);for(let i=0;i<9000;i++){c.fillStyle=i%2?'rgba(60,70,90,.05)':'rgba(255,255,255,.08)';c.fillRect(r()*w,r()*h,3,3)}for(let i=0;i<16;i++){c.fillStyle='rgba(120,90,70,.045)';c.beginPath();c.ellipse(r()*w,r()*h,20+r()*60,12+r()*40,r()*3,0,7);c.fill()}c.strokeStyle='#e4431b';c.lineWidth=20;c.beginPath();c.arc(w/2,h/2,250,0,7);c.stroke();c.fillStyle='#16244a';c.textAlign='center';c.font='104px '+F;c.fillText('SWING PARTY',w/2,h/2+10);c.fillStyle='#e4431b';c.font='58px '+F;c.fillText('FIGHT NIGHT',w/2,h/2+82);c.strokeStyle='#16244a';c.lineWidth=26;c.strokeRect(13,13,w-26,h-26)});
 E.add(flat(6.6,6.6),E.lam('#fff',{map:mat,roughness:.72,detail:{f:9,k:.12,big:.5,kb:.08,bump:.5}}),0,.003,0,FLAT);E.add(E.box(6.7,.1,6.7,.03),E.lam('#16244a'),0,-.055,0);
 const ap=words(2048,300,'#16244a',(c,w,h)=>{c.fillStyle='#ffd21f';c.font='170px '+F;c.fillText('SWING PARTY   FIGHT NIGHT',w/2,h/2)});for(let i=0;i<4;i++){const g=new T.Group();g.rotation.y=i*Math.PI/2;E.root.add(g);E.add(new T.PlaneGeometry(6.6,.92),E.lam('#fff',{map:ap,roughness:.9}),0,-.56,3.32,{to:g,cast:false})}
 for(const[x,z,k]of[[-3,-3,'#e4261c'],[3,-3,'#1f6fe8'],[-3,3,'#f4f6fa'],[3,3,'#f4f6fa']]){if(z>0)continue;E.add(new T.CylinderGeometry(.075,.075,1.62,16),E.lam('#c8d0db',{metalness:.85,roughness:.25}),x,.8,z);for(let i=0;i<3;i++){const b=E.add(E.box(.26,.27,.13,.04),E.lam(k,{phys:true,roughness:.35,clearcoat:.6}),x-Math.sign(x)*.15,.55+i*.38,z+.15);b.rotation.y=Math.sign(x)*-Math.PI/4}}
 const rope=(a,b,y,k)=>{const m=a.clone().lerp(b,.5);m.y-=.035;E.add(new T.TubeGeometry(new T.CatmullRomCurve3([a,m,b]),16,.021,10),E.lam(k,{roughness:.45,rim:.4}),0,0,0)};
 ['#e4261c','#f4f6fa','#1f6fe8'].forEach((k,i)=>{const y=.55+i*.38;rope(V(-2.9,y,-3),V(2.9,y,-3),y,k);for(const s of[-1,1])rope(V(s*3,y,-2.9),V(s*3,y,3.4),y,k)});
 const crowds=[E.crowd(0,-6.2,34,9,0,.52,{seat:'#4a0c14',dim:.3}),E.crowd(-7.4,-1.2,24,7,Math.PI/2,.52,{seat:'#4a0c14',dim:.3}),E.crowd(7.4,-1.2,24,7,-Math.PI/2,.52,{seat:'#4a0c14',dim:.3})];crowds.forEach(c=>c.g.position.y=-1);
 /* lighting rig with visible beams */
 const rig=[];for(const s of[-1,1]){rig.push([new T.BoxGeometry(8,.09,.09),'#59657a',[0,5.2,s*2.6]],[new T.BoxGeometry(8,.09,.09),'#59657a',[0,5.6,s*2.6]],[new T.BoxGeometry(.09,.09,5.3),'#59657a',[s*3.9,5.2,0]],[new T.BoxGeometry(.09,.09,5.3),'#59657a',[s*3.9,5.6,0]]);for(let i=0;i<16;i++)rig.push([new T.CylinderGeometry(.016,.016,.62,5),'#59657a',[-3.75+i*.5,5.4,s*2.6],[0,0,i%2?.85:-.85]])}E.add(E.merge(rig),E.vc({metalness:.8,roughness:.4,rim:0}),0,0,0,NO);
 const cone=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:E.lin('#bcd0ff')}},vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;varying vec2 v;varying vec3 n,e;void main(){float a=pow(abs(dot(n,e)),2.2)*pow(v.y,1.6)*.075;gl_FragColor=vec4(c*a,a);}'});
 for(let i=0;i<10;i++){const s=i<5?-1:1,x=(i%5-2)*1.7;E.add(new T.CylinderGeometry(.13,.16,.3,14),E.lam('#1a1f2e'),x,5.05,s*2.6,NO);E.add(new T.CircleGeometry(.12,18).rotateX(Math.PI/2),E.glow('#fff5e2',7),x,4.89,s*2.6,NO);const g=new T.CylinderGeometry(.12,1.25,5,28,1,true).translate(0,-2.5,0),m=E.add(g,cone,x,4.9,s*2.6,NO);m.rotation.set(s*.42,0,x*-.1)}
 for(const[x,k]of[[-9,'#ff2a3d'],[9,'#2a6bff']]){const p=new T.PointLight(E.lin(k),3.4,22,1.5);p.position.set(x*.75,5.5,-3);E.root.add(p)}
 const screen=words(1024,360,'#0a0f22',(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#8c0f1c');g.addColorStop(.5,'#0a0f22');g.addColorStop(1,'#0f3a9c');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#ffd21f';c.font='150px '+F;c.fillText('FIGHT NIGHT',w/2,h*.52)});E.add(new T.PlaneGeometry(9,3.1),new T.MeshBasicMaterial({map:screen,color:new T.Color(1.5,1.5,1.5),fog:false}),0,6.4,-15,NO);
 /* camera flashes in the dark */
 const fl=[...Array(9)].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:E.soft(),color:new T.Color(6,6,7),transparent:true,depthWrite:false,fog:false}));s.scale.setScalar(.5);E.root.add(s);s.t=Math.random()*3;return s});E.tick.push(dt=>fl.forEach(s=>{s.t-=dt;if(s.t<0){s.t=.6+Math.random()*4;const r=Math.random()*8|0;s.position.set((Math.random()-.5)*22,r*.52+.3,-6.2-r*.95)}s.material.opacity=Math.max(0,Math.min(1,(s.t-.0)<.09?s.t*11:0))}));
 return{crowds}};
}
