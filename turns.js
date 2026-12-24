/* Sports played in turns: bowling, home runs, golf. Each is a function of g (see tv.js) returning update(dt) and act(player,swing). */
{
const T=()=>THREE,{clamp,sfx}=SP,rand=(a,b)=>a+Math.random()*(b-a);

/* ================= Bowling ================= */
const L=16,PINR=.06,BALLR=.115;
const SPOTS=[];for(let r=0;r<4;r++)for(let i=0;i<=r;i++)SPOTS.push([(i-r/2)*.305,-L-r*.264]);
/* Ball and pins as discs on the floor. A struck pin slides and falls, and its lying length sweeps others. */
SP.bowl={L,SPOTS,
 make:up=>SPOTS.map(([x,z],i)=>({i,x,z,vx:0,vz:0,tilt:0,dx:0,dz:-1,down:!up[i],gone:!up[i],spin:0})),
 step(b,pins,dt,hit){
  if(!b.off){
   if(b.gut){b.x+=(b.gut*.64-b.x)*Math.min(1,dt*14)}
   else{if(b.z<-L*.42)b.vx+=b.s*1.2*dt;b.x+=b.vx*dt;if(Math.abs(b.x)>.54&&b.z>-L-1.1){b.gut=Math.sign(b.x);b.vx=0;hit?.('gutter')}}
   b.z+=b.vz*dt;if(b.z<-L-1.7)b.off=true;
  }
  for(const p of pins){
   if(p.gone)continue;
   if(!b.off&&!b.gut){const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),m=BALLR+PINR+p.tilt*.05;if(d<m&&d>0){const nx=dx/d,nz=dz/d,rv=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz;if(rv>0){const j=1.65*rv/(1/6.4+1/1.5);p.vx+=j/1.5*nx;p.vz+=j/1.5*nz;b.vx-=j/6.4*nx;b.vz-=j/6.4*nz;fell(p);hit?.('pin',rv)}p.x=b.x+nx*m;p.z=b.z+nz*m}}
   if(p.down){p.tilt=Math.min(1,p.tilt+dt*4.2);const v=Math.hypot(p.vx,p.vz),f=Math.max(0,1-dt*(1.1+2/(v+.3)));p.vx*=f;p.vz*=f;p.x+=p.vx*dt;p.z+=p.vz*dt;
    if(Math.abs(p.x)>.74){p.x=.74*Math.sign(p.x);p.vx*=-.55}
    if(p.z<-L-1.75)p.gone=true}
  }
  for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){const a=pins[i],c=pins[j];if(a.gone||c.gone||!a.down&&!c.down)continue;
   /* the head of a falling pin reaches ahead of its base */
   const reach=(p,o)=>p.down?[p.x+p.dx*.2*p.tilt,p.z+p.dz*.2*p.tilt,PINR+.055*p.tilt]:[p.x,p.z,PINR];
   const A=reach(a),C=reach(c),dx=C[0]-A[0],dz=C[1]-A[1],d=Math.hypot(dx,dz),m=A[2]+C[2];
   if(d<m&&d>0){const nx=dx/d,nz=dz/d,rv=(a.vx-c.vx)*nx+(a.vz-c.vz)*nz;if(rv>.12){const k=.8*rv;a.vx-=k*nx;a.vz-=k*nz;c.vx+=k*nx;c.vz+=k*nz;if(rv>.3){if(!c.down)fell(c);if(!a.down)fell(a);hit?.('pin',rv)}}}
  }
 }};
function fell(p){if(!p.down){p.down=true;const v=Math.hypot(p.vx,p.vz)||1;p.dx=p.vx/v;p.dz=p.vz/v}}
/* Frames as lists of pins knocked down; the last frame may hold three balls */
SP.bowlScore=(fr,N)=>{
 const all=fr.flat(),out=[];let k=0,sum=0;
 for(let f=0;f<N;f++){const r=fr[f]||[];if(!r.length)break;
  if(f===N-1){const need=r[0]===10||r[0]+r[1]===10?3:2;if(r.length<need)break;sum+=r.reduce((a,b)=>a+b)}
  else if(r[0]===10){if(all.length<k+3)break;sum+=10+all[k+1]+all[k+2]}
  else{if(r.length<2)break;const s=r[0]+r[1];if(s===10&&all.length<k+3)break;sum+=s+(s===10?all[k+2]:0)}
  out.push(sum);k+=r.length}
 return out;
};
const marks=(r,last)=>r.map((v,i)=>v===10&&(i===0||last&&(r[i-1]===10||r[i-2]+r[i-1]===10))?'X':i&&r[i-1]+v===10&&r[i-1]!==10&&(i===1||r[0]===10)?'/':v||'-').join(' ');
SP.sports.bowling=g=>{
 const E=SP.E,V=E.V,N=g.long?10:5,P=g.players;P.forEach(p=>p.fr=[]);
 const{crowd,pins:meshes}=SP.venue.bowling();
 const pals=P.map((p,i)=>new E.Pal(p.c).at(-2.1-i*.8,3.4+i*.2,-.4));
 const balls=P.map(p=>{const m=E.add(new(T().SphereGeometry)(BALLR*1.12,40,28),SP.venue.ballMat(SP.char(p.c).c,p.c+1),0,-9,0);for(const[a,b]of[[-.03,.1],[.03,.1],[0,.045]])E.add(new(T().SphereGeometry)(.017,8,6),'#111',a,.09,-b+.02,{to:m,cast:false});return m});
 const arrow=E.add(new(T().PlaneGeometry)(.09,5).rotateX(-Math.PI/2).translate(0,0,-2.5),E.glow('#ff5a1f',1.6,{transparent:true,opacity:.7,depthWrite:false}),0,.016,0,{cast:false,recv:false});
 let who=0,frame=0,state='',pins,ball,rolls,t=0,still=0,up,standing,drop=0;
 const cur=()=>P[who];
 const board=()=>g.board(P.map((p,i)=>{const s=SP.bowlScore(p.fr,N);return`<div class="bx${i===who?' on':''}"><span class="dot">${SP.face(p.c)}</span><span>${SP.esc(p.n)}</span><span class="fr">${[...Array(N)].map((_,f)=>`<i>${marks(p.fr[f]||[],f===N-1)||' '}\n${s[f]??''}</i>`).join('')}</span><b>${s[s.length-1]??0}</b></div>`}).join(''));
 function turn(){
  P.forEach((p,i)=>{if(i!==who)pals[i].at(-2.1-i*.8,3.4,-.4).pose({})});
  cur().fr[frame]=cur().fr[frame]||[];up=SPOTS.map(()=>1);rack();ready();
  if(P.length>1)g.pop(cur().n,'Frame '+(frame+1)+' of '+N,1.6);
 }
 function rack(){pins=SP.bowl.make(up);drop=1}
 function ready(){
  state='aim';ball=null;const me=cur();me.in.aim[0]=me.in.aim[0]||0;
  pals[who].at(me.in.aim[0]*.4-.28,1.5,0).pose({r:[.28,1,-.32],l:[0,1,-.32]});
  g.mode('throw',[me],me.local?'Left and right to move, A and D to aim. Hold Space, let go to bowl.':'Hold the button, swing your arm, and let go.');
  E.look([.5,1.95,4.9],[.12,.3,-7],{f:40});board();
 }
 function count(){
  const f=cur().fr[frame],n=pins.filter((p,i)=>up[i]&&p.down).length,last=frame===N-1;f.push(n);
  up=pins.map(p=>p.down?0:1);const left=up.reduce((a,b)=>a+b,0),b=f.length;
  let more;
  if(last){more=b===1||b===2&&(f[0]===10||f[0]+f[1]===10);if(more&&!left)up=SPOTS.map(()=>1)}else more=b===1&&left>0;
  const pal=pals[who];
  if(n===10&&(b===1||last&&!left&&up[0])&&!(b===2&&f[0]!==10)){g.pop('Strike!','',2.2);g.fx('good',cur());sfx.cheer(.5);crowd.cheer();pal.play('win');E.burst(0,2,-6)}
  else if(!left&&b>1){g.pop('Spare!','',2);g.fx('good',cur());sfx.cheer();crowd.cheer();pal.play('win')}
  else if(!n){g.pop(ball.gut?'Gutter ball':'No pins','',1.8);g.fx('bad',cur());pal.play('sad')}
  else{g.pop(n+(n===1?' pin':' pins'),left?left+' left':'',1.8);if(n>6)crowd.cheer()}
  board();state='wait';pal.at(pal.g.position.x,pal.g.position.z,Math.PI);
  E.look([.6,1.7,-2.2],[pal.g.position.x,1,1.5],{f:45,k:4});
  g.later(2.1,()=>{pal.at(pal.g.position.x,1.5,0);
   if(more){rack();return ready()}
   who++;if(who>=P.length){who=0;frame++}
   if(frame>=N)return finish();turn()});
 }
 function finish(){const s=P.map(p=>SP.bowlScore(p.fr,N).pop()||0),best=Math.max(...s)/N;g.end(P.map((p,i)=>({i,score:s[i],text:s[i]+' points'})),best>=18?3:best>=12?2:best>=8?1:0,'Bronze needs '+8*N+' points, silver '+12*N+', gold '+18*N+'.')}
 turn();E.look([.5,1.95,4.9],[.12,.3,-7],{f:40,cut:true});
 return{
  act(p,a){
   if(state!=='aim'||p!==cur())return;state='run';const pal=pals[who];pal.play('bowl',1.25);g.quiet();
   const x=p.in.aim[0]*.42,v=6.5+a.p*6.5;
   g.later(.72,()=>{ball={x,z:.55,vx:p.in.aim[1]*.045*v,vz:-v,s:Math.abs(a.s)<.15?0:a.s*(.75+.25*a.p),t:0};state='roll';still=0;SP.tone(90,1.4,{type:'triangle',v:.16,to:60});sfx.thud()});
  },
  update(dt,t){
   crowd.update(dt,t);pals.forEach(p=>p.update(dt));const me=cur(),pal=pals[who],bm=balls[who];balls.forEach((b,i)=>b.visible=i===who);
   if(state==='aim'){pal.go(me.in.aim[0]*.42-.28,1.5,2,dt);arrow.visible=true;arrow.position.set(me.in.aim[0]*.42,.012,.2);arrow.rotation.y=-me.in.aim[1]*.045}else arrow.visible=false;
   if(state==='run')pal.g.position.z=Math.max(.95,pal.g.position.z-dt*.9),pal.walk=.6;
   if(!ball){const h=pal.hands[0];h.getWorldPosition(bm.position);bm.position.y+=state==='run'?-.1:.09;bm.position.x-=.06}
   if(ball&&state==='roll'){
    let r=dt;while(r>0){const h=Math.min(r,1/500);SP.bowl.step(ball,pins,h,k=>{if(k==='pin'){if(Math.random()<.35)sfx.pin();if(!ball.first){ball.first=true;g.fx('hit',me)}}else sfx.thud()});r-=h}
    bm.position.set(ball.x,BALLR*1.12-(ball.gut?.1:0),ball.z);bm.rotation.x+=ball.vz*dt/BALLR;if(ball.off)bm.position.y=-5;
    E.look([ball.x*.3,1.25+Math.min(1,-ball.z/L)*.5,Math.max(-L+4.300,ball.z+3.8)],[0,.25,Math.min(ball.z-2,-L*.6)],{f:42,k:5});
    ball.t+=dt;const moving=pins.some(p=>!p.gone&&p.down&&(p.tilt<1||Math.hypot(p.vx,p.vz)>.15));
    if(ball.off){still+=dt;if(still>.7&&!moving||still>2.6)count()}
   }
   drop=Math.max(0,drop-dt*2.2);
   pins.forEach((p,i)=>{const m=meshes[i];m.visible=!p.gone;if(p.gone)return;m.position.set(p.x,p.down?.06*p.tilt:drop*1.4,p.z);if(p.down){m.quaternion.setFromUnitVectors(V(0,1,0),V(p.dx*p.tilt,1.0001-p.tilt,p.dz*p.tilt).normalize())}else m.quaternion.set(0,0,0,1)});
  }};
};

/* ================= Home runs ================= */
SP.sports.baseball=g=>{
 const E=SP.E,V=E.V,N=g.long?10:5,P=g.players,TH=T(),FENCE=100;P.forEach(p=>{p.sum=0;p.hr=0;p.best=0});
 const{crowds}=SP.venue.baseball(FENCE);
 const pitcher=new E.Pal(6).at(0,-17,Math.PI);pitcher.g.position.y=.2;
 [[-22,-40,0],[20,-44,3],[0,-62,4]].forEach(([x,z,c])=>new E.Pal(c).at(x,z,Math.PI).update(.5));
 const pals=P.map((p,i)=>new E.Pal(p.c,'bat').at(-4.5-i*.9,1.5+i*.4,-1));
 const bt=.055,bm=E.add(new TH.SphereGeometry(bt*1.6,24,18),E.lam('#fff',{roughness:.6,rim:.5,emissive:'#ffffff',emissiveIntensity:.12,map:E.tex(128,64,(c,w,h)=>{c.fillStyle='#fdfcf6';c.fillRect(0,0,w,h);c.strokeStyle='#d02a22';c.lineWidth=3;c.setLineDash([3,2]);c.beginPath();for(let i=0;i<=w;i++)c.lineTo(i,h/2+Math.sin(i/w*12.57)*h*.3);c.stroke()})}),0,-9,0),trail=E.trail('#fff',26,.055);
 const shadow=E.blob(.3,.6);
 let who=0,ball=0,state='',pitch,fly,clock=0,swung=null;
 const cur=()=>P[who];
 const board=()=>g.board(P.map((p,i)=>`<div class="bx${i===who?' on':''}"><span class="dot">${SP.face(p.c)}</span><span>${SP.esc(p.n)}<br><small>${p.hr} home run${p.hr===1?'':'s'}</small></span><b>${p.sum} m</b></div>`).join('')+`<div class="bx" style="padding-left:.9rem">Ball ${Math.min(ball+1,N)} of ${N}</div>`);
 const READY={r:[.36,1.15,.08],l:[.27,1.06,.03],td:[.3,.9,.4],turn:-.45,sq:.07};
 function turn(){pals.forEach((p,i)=>{if(i!==who)p.at(-4.5-i*.9,1.5+i*.4,-1).pose({r:[.4,.9,-.2],td:[.2,1,0]})});pals[who].at(-.98,.1,-Math.PI/2).pose(READY);if(P.length>1)g.pop(cur().n,'Batter up',1.5);ready(P.length>1?1.4:.4)}
 function view(cut){E.look([.75,1.9,5.3],[-.05,1.25,-8],{f:38,k:4,cut})}
 function ready(d=.2){state='ready';fly=pitch=null;swung=null;bm.position.y=-9;trail.clear();pals[who].at(-.98,.1,-Math.PI/2).pose(READY);view();board();
  g.mode('swing',[cur()],cur().local?'Press Space to swing as the ball crosses the plate.':'Swing as the ball crosses the plate.');
  g.later(d+rand(.5,1.3),()=>{state='wind';pitcher.play('serve',.42);g.later(.42,()=>{const k=Math.random(),hard=ball/N;pitch={t:0,T:k<.4?1.35-hard*.15:k<.75?1.12-hard*.17:1.6,curve:k>.55?rand(-1,1)*.9:0,x:rand(-.14,.16),y:rand(.8,1.15)};state='pitch';sfx.whoosh()})})}
 function posAt(p,q){const u=q/p.T;return V(.2+(p.x-.2)*u+p.curve*Math.sin(Math.PI*Math.min(1.2,u))*.9,1.75+(p.y-1.75)*u+Math.sin(Math.PI*Math.min(1,u))*(p.T-.9)*1.3,-16.4*(1-u))}
 function judge(){ // the swing in seconds before (-) or after (+) the ideal moment
  const e=swung.e;if(Math.abs(e)>1)return false;
  const deg=e*50+rand(-6,6),q=1-.6*e*e,pw=.4+.6*swung.p;let up=30-Math.abs(e)*12+rand(-7,7),dist=(35+103*pw)*q*rand(.87,1.06);
  const foul=Math.abs(deg)>45,a=deg*Math.PI/180,th=up*Math.PI/180,v=Math.sqrt(dist*9.8/Math.sin(2*th));
  E.puff(bm.position.x,1,bm.position.z,'#fff6d8',5,.18,.6);fly={p:bm.position.clone().setZ(Math.min(.1,Math.max(-.6,bm.position.z))),v:V(Math.sin(a)*Math.cos(th)*v,Math.sin(th)*v,-Math.cos(a)*Math.cos(th)*v),foul,b:0,land:null,t:0};
  if(fly.p.y<.5)fly.p.y=.9;state='fly';g.fx('crack',cur());g.quiet();
  return true}
 function result(txt,sub,good){state='done';g.pop(txt,sub,2);g.fx(good?'good':'bad',cur());const p=pals[who];if(good){sfx.cheer(.5);crowds.forEach(c=>c.cheer())}p.play(good?'win':'sad');
  board();g.later(2.1,()=>{ball++;if(ball>=N){ball=0;who++;if(who>=P.length){who=P.length-1;ball=N;return finish()}turn()}else ready()})}
 function finish(){const b=Math.max(...P.map(p=>p.hr))/N;g.end(P.map((p,i)=>({i,score:p.sum,text:p.sum+' m, '+p.hr+' home run'+(p.hr===1?'':'s')})),b>=.8?3:b>=.5?2:b>=.2?1:0,'Home runs for a trophy: '+Math.ceil(N*.2)+' for bronze, '+Math.ceil(N*.5)+' silver, '+Math.ceil(N*.8)+' gold.')}
 turn();view(true);
 return{
  dbg:()=>state==='pitch'?{k:who*100+ball,t:pitch.T,now:pitch.t}:null,
  act(p,a){if(p!==cur()||state!=='pitch'&&state!=='wind'&&state!=='ready')return;
   if(swung)return;pals[who].play('bat',1.1);sfx.whoosh();
   if(state!=='pitch')return;
   swung={p:a.p,e:(pitch.t-a.lag-pitch.T)/.2};
   if(swung.e>=-1&&swung.e<0)swung.hold=pitch.T-.04; // a little early still meets the ball at the plate
  },
  update(dt,t){
   crowds.forEach(c=>c.update(dt,t));pals.forEach(p=>p.update(dt));pitcher.update(dt);pitcher.g.position.y=.22;
   if(state==='pitch'){pitch.t+=dt;bm.position.copy(posAt(pitch,pitch.t));trail.push(bm.position,dt);
    if(swung&&swung.e<=1&&swung.e>=-1&&(!swung.hold||pitch.t>=swung.hold)){if(!judge())swung.e=9}
    else if(pitch.t>pitch.T+.62){bm.position.y=-9;result(swung?'Strike':'Too late',swung?(swung.e<0?'You swung too early':'You swung too late'):'Swing as it reaches you',false)}}
   if(state==='fly'||state==='done'&&fly){
    const f=fly;f.t+=dt;f.v.y-=9.8*dt;f.p.addScaledVector(f.v,dt);
    const d=Math.hypot(f.p.x,f.p.z);
    if(d>=FENCE-.3&&!f.over){if(f.p.y>3)f.over=true;else if(!f.foul){f.v.x*=-.3;f.v.z*=-.3;f.p.multiplyScalar(.995)}}
    if(f.p.y<.1){f.p.y=.1;if(f.land==null)f.land=d;f.v.y=Math.abs(f.v.y)*.42;f.v.x*=.62;f.v.z*=.62;f.b++;if(f.b<3){sfx.bounce();E.puff(f.p.x,.1,f.p.z,'#c9a67a',8,.8,1.5)}}
    bm.position.copy(f.p);trail.push(f.p,dt);bm.scale.setScalar(1+Math.min(4,d/22));
    if(state==='fly'){const k=Math.min(1,f.t*1.4);E.look([f.p.x*.42*k+.6,3+7*k+f.p.y*.32,f.p.z*.55*k+7],[f.p.x,f.p.y*.8,f.p.z-3],{f:42,k:3.5});
     if(f.foul?f.t>1.5:f.over?f.t>2.4&&f.p.y<9||f.land!=null:f.land!=null&&f.b>1||f.t>7){const m=Math.round(f.land??d),me=cur();
      if(f.foul)result('Foul',swung.e<0?'A little too early':'A little too late',false);
      else if(f.over){me.sum+=m;me.hr++;E.burst(f.p.x*.9,f.p.y+3,f.p.z*.9,60);result('Home run!',m+' metres',true)}
      else{me.sum+=m;result(m+' metres',m>75?'So close':'',m>75)}}}
   }else bm.scale.setScalar(1);
   shadow.position.set(bm.position.x,.03,bm.position.z);shadow.visible=bm.position.y>0;shadow.scale.setScalar(state==='fly'?2:.6);
  }};
};

/* ================= Golf ================= */
/* fair: middle line of the fairway from the tee at 0,0; sand and water are [x,z,rx,rz] */
const HOLES=[
 {par:3,w:11,fair:[[0,0],[0,-60],[4,-112]],green:[4,-112,11],pin:[6,-115],sand:[[-10,-108,5,7],[18,-104,5,5]],water:[]},
 {par:4,w:13,fair:[[0,0],[-4,-90],[14,-165],[34,-225]],green:[34,-225,12],pin:[31,-228],sand:[[28,-150,6,9],[20,-222,5,8]],water:[[-34,-140,16,30]]},
 {par:3,w:9,fair:[[0,0],[0,-24],[0,-98],[0,-104]],green:[0,-104,13],pin:[-4,-108],sand:[[0,-122,10,4]],water:[[0,-60,42,24]]},
 {par:4,w:12,fair:[[0,0],[10,-80],[-18,-150],[-46,-196]],green:[-46,-196,12],pin:[-50,-194],sand:[[-30,-196,5,6],[2,-134,8,5]],water:[]},
 {par:3,w:10,fair:[[0,0],[-6,-70],[-10,-138]],green:[-10,-138,10],pin:[-7,-141],sand:[[-24,-134,5,8]],water:[[16,-132,12,16]]},
 {par:5,w:14,fair:[[0,0],[0,-110],[24,-200],[16,-290],[-6,-352]],green:[-6,-352,13],pin:[-10,-356],sand:[[10,-346,6,6],[38,-196,6,12]],water:[[-34,-300,24,30]]}];
const inE=(a,x,z)=>((x-a[0])/a[2])**2+((z-a[1])/a[3])**2<1;
const segD=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u)};
const lie=(h,x,z)=>h.water.some(w=>inE(w,x,z))?'water':Math.hypot(x-h.green[0],z-h.green[1])<h.green[2]?'green':h.sand.some(s=>inE(s,x,z))?'sand':h.fair.some((p,i)=>i&&segD(x,z,h.fair[i-1],p)<h.w)?'fairway':'rough';
SP.sports.golf=g=>{
 const E=SP.E,V=E.V,TH=T(),P=g.players,holes=g.long?HOLES:HOLES.slice(0,3);P.forEach(p=>p.cards=[]);
 const CL={driver:{n:'Driver',max:215,a:.5},iron:{n:'Iron',max:140,a:.72},wedge:{n:'Wedge',max:65,a:.98},putter:{n:'Putter',max:22,a:0}};
 let hi=0,h,who=0,state='',pals,bm,tr,shot,club,aim=0,need=0,line,mark,crowd,grass,sh;
 const cur=()=>P[who],dist=p=>Math.hypot(h.pin[0]-p.x,h.pin[1]-p.z),tot=p=>p.cards.reduce((a,b)=>a+b,0),par=n=>holes.slice(0,n).reduce((a,b)=>a+b.par,0);
 const rel=n=>n===0?'level':n>0?'+'+n:''+n;
 const board=()=>g.board(P.map((p,i)=>`<div class="bx${i===who?' on':''}"><span class="dot">${SP.face(p.c)}</span><span>${SP.esc(p.n)}<br><small>${p.cards.length?rel(tot(p)-par(p.cards.length))+' after '+p.cards.length:'First hole'}</small></span><b>${p.in_?'In: '+p.st:'Shot '+(p.st+1)}</b></div>`).join('')+`<div class="bx" style="padding-left:.9rem">Hole ${hi+1} of ${holes.length}, par ${h.par}</div>`);
 function build(){
  h=holes[hi];P.forEach(p=>{p.pos=V(0,0,0);p.st=0;p.in_=false});
  const v=SP.venue.golf(h,lie,segD,inE),[fx,fz]=h.pin;crowd=v.crowd;grass=v.grass;
  pals=P.map(p=>new E.Pal(p.c,'club'));bm=P.map(p=>E.add(new TH.SphereGeometry(.055,24,18),E.lam('#fff',{roughness:.3,rim:.4,emissive:'#ffffff',emissiveIntensity:.15}),0,.06,0));tr=E.trail('#fff',30,.12);
  line=E.add(new TH.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,-.5),E.glow('#fff',1.1,{transparent:true,opacity:.42,depthWrite:false}),0,.03,0,{cast:false,recv:false});
  mark=E.add(new TH.RingGeometry(.75,1,32).rotateX(-Math.PI/2),E.glow('#ff5a1f',2,{transparent:true,opacity:.9,depthWrite:false}),0,.05,0,{cast:false,recv:false});
  sh=E.blob(.13,.7);
  /* fly in from the flag */
  E.look([fx,9,fz+22],[fx,0,fz],{f:42,cut:true});g.pop('Hole '+(hi+1),'Par '+h.par+', '+Math.round(dist(V()))+' metres',2);state='intro';who=0;board();pals.forEach(p=>p.g.visible=false);
  g.mode('watch',[],'');g.later(2.3,next);
 }
 function next(){
  const open=P.filter(p=>!p.in_);if(!open.length)return endHole();
  /* Whoever is furthest from the flag plays, as in real golf; the first shots go in order */
  const fresh=open.find(p=>!p.st);const me=fresh||open.sort((a,b)=>dist(b.pos)-dist(a.pos))[0];who=P.indexOf(me);
  const d=dist(me.pos),l=lie(h,me.pos.x,me.pos.z);
  club=l==='green'?CL.putter:d>150&&l!=='sand'?CL.driver:d>58?CL.iron:CL.wedge;
  /* aim along the fairway when the flag is out of reach */
  let tx=h.pin[0],tz=h.pin[1];
  if(club!==CL.putter&&d>club.max*1.12){let best=1e9;h.fair.forEach((p,i)=>{if(!i)return;const a=h.fair[i-1];for(let u=0;u<=1;u+=.05){const x=a[0]+(p[0]-a[0])*u,z=a[1]+(p[1]-a[1])*u,r=Math.abs(Math.hypot(x-me.pos.x,z-me.pos.z)-club.max*.92);if(z<me.pos.z+5&&r<best){best=r;tx=x;tz=z}}})}
  const go=Math.hypot(tx-me.pos.x,tz-me.pos.z);aim=Math.atan2(tx-me.pos.x,-(tz-me.pos.z));
  need=club===CL.putter?clamp(Math.sqrt((go+.35)/club.max),.05,1):clamp(go*(l==='rough'?1.12:l==='sand'?1.2:1)*.93/club.max,.12,1);
  me.in.aim=[me.in.aim[0],0];me.resetAim?.();state='aim';
  g.mode('golf',[me],`${club.n}, ${d<20?d.toFixed(1):Math.round(d)} metres to the flag${l==='rough'||l==='sand'?', in the '+l:''}. ${me.local?'Left and right to aim. Hold Space, let go at the line.':'Hold, swing, let go. Match the line on the meter.'}`);
  g.meter(need);if(P.length>1)g.pop(me.n,'',1.1);place(true);board();
 }
 const dir=()=>aim+(cur().in.aim[1]||0)*(club===CL.putter?.3:.45);
 function place(cut){const me=cur(),a=dir(),p=me.pos,s=Math.sin(a),c=-Math.cos(a),pal=pals[who];
  pals.forEach((q,i)=>{q.g.visible=i===who&&!P[i].in_});bm.forEach((b,i)=>{b.visible=!P[i].in_&&(i===who||P[i].st>0);if(!shot||i!==who)b.position.set(P[i].pos.x,.06,P[i].pos.z);b.scale.setScalar(1.25)});
  /* right-handed: stand left of the ball, facing it */
  pal.at(p.x+c*.86,p.z-s*.86,-a-Math.PI/2);pal.pose({r:[.05,.64,-.4],l:[-.02,.69,-.4],td:[0,-.8,-.55],fwd:.24,sq:.05});
  const putt=club===CL.putter,len=putt?Math.min(dist(p)+1,14):Math.min(need*club.max*1.03,club.max);
  line.position.set(p.x,.03,p.z);line.rotation.y=-a;line.scale.set(putt?.07:.5,1,len);mark.position.set(p.x+s*len,.05,p.z+c*len);mark.visible=!putt;mark.scale.setScalar(2.2);
  E.look(putt?[p.x-s*3.3,1.9,p.z-c*3.300]:[p.x-s*4.8-c*.5,2.1,p.z-c*4.8+s*.5],putt?[p.x+s*3,0,p.z+c*3]:[p.x+s*14,1.1,p.z+c*14],{f:42,k:cut?9:6,cut:cut&&true});
  E.light(p.x,p.z,8)}
 function land(txt,sub,good){state='done';g.pop(txt,sub,1.9);if(good!=null)g.fx(good?'good':'bad',cur());if(good){sfx.cheer();crowd.cheer()}shot=null;g.later(1.9,next)}
 function holed(){const me=cur(),d=me.st-h.par;me.in_=true;me.cards.push(me.st);sfx.cup();E.burst(h.pin[0],1,h.pin[1],36);board();
  land(me.st===1?'Hole in one!':d<=-3?'Albatross!':d===-2?'Eagle!':d===-1?'Birdie!':d===0?'Par':d===1?'Bogey':'In the hole',me.st+(me.st===1?' shot':' shots'),d<=1)}
 function rest(){const me=cur(),p=shot.p,l=lie(h,p.x,p.z);
  if(Math.abs(p.x)>150||p.z>28||p.z<h.green[1]-60){me.st++;board();return over(me,'Out of bounds','One extra shot')}
  me.pos.set(p.x,0,p.z);const d=dist(me.pos);if(me.st>=h.par+4)return over(me);
  land(l==='green'?(shot.putt?d.toFixed(1)+' m left':'On the green'):l==='sand'?'In the sand':l==='rough'?'In the rough':'On the fairway',l==='green'?'':Math.round(d)+' metres to go',l==='green'&&!shot.putt?true:undefined)}
 function over(me,a='',b=''){if(me.st>=h.par+4){me.st=h.par+4;me.in_=true;me.cards.push(me.st);board();return land('Pick it up',me.st+' shots is the most for this hole',false)}land(a,b,false)}
 function endHole(){hi++;if(hi>=holes.length){hi--;const s=P.map(tot),pr=par(holes.length),b=Math.min(...s)-pr;return g.end(P.map((p,i)=>({i,score:-s[i],text:s[i]+' shots, '+rel(s[i]-pr)})),b<=-1?3:b<=1?2:b<=holes.length?1:0,'Bronze for '+rel(holes.length)+' or better, silver for +1, gold for under par.')}build()}
 build();
 return{
  act(me,a){if(state!=='aim'||me!==cur())return;state='swing';g.quiet();const putt=club===CL.putter;let p=clamp(a.p);
   /* help with the hardest part: a swing that was nearly right becomes a little righter */
   const off=p-need;if(Math.abs(off)<.22)p=need+off*(putt?.55:.65);
   pals[who].play(putt?'putt':'golf',1);sfx.whoosh();
   g.later(.47,()=>{me.st++;const l=lie(h,me.pos.x,me.pos.z),d=dir(),wild=a.p>.97&&need<.85?rand(-.09,.09):rand(-.012,.012);
    if(putt){const go=p*p*club.max,v=Math.sqrt(2*2.4*go);shot={p:me.pos.clone(),v:V(Math.sin(d)*v,0,-Math.cos(d)*v),putt:true,roll:true,t:0}}
    else{const go=p*club.max/(l==='rough'?1.12:l==='sand'?1.2:1),v=Math.sqrt(go*9.8/Math.sin(2*club.a)),A=d+wild,T=2*v*Math.sin(club.a)/9.8;
     shot={p:me.pos.clone().setY(.06),v:V(Math.sin(A)*Math.cos(club.a)*v,Math.sin(club.a)*v,-Math.cos(A)*Math.cos(club.a)*v),side:2*(a.s*.09*go)/(T*T),n:[Math.cos(A),Math.sin(A)],t:0,from:me.pos.clone()}}
    if(!putt)E.puff(me.pos.x,.05,me.pos.z,l==='sand'?'#f0dca8':'#7fae4e',12,.16,1.8);state='fly';g.fx(putt?'bounce':'hit',me);g.meter(null)})},
  update(dt,t){
   crowd.update(dt,t);pals.forEach(p=>p.update(dt));{const a=E.aim,b=E.eye;grass.at(b.x+(a.x-b.x)*.9,b.z+(a.z-b.z)*.9)}
   if(state==='aim'){place()}
   line.visible=state==='aim'||state==='swing';mark.visible=line.visible&&club!==CL.putter;
   if(state==='fly'&&shot){const s=shot;s.t+=dt;let r=dt;
    while(r>0&&state==='fly'){const e=Math.min(r,1/120);r-=e;const pd=Math.hypot(h.pin[0]-s.p.x,h.pin[1]-s.p.z),sp=Math.hypot(s.v.x,s.v.z);
     if(!s.roll){s.v.y-=9.8*e;s.v.x+=s.n[0]*s.side*e;s.v.z+=s.n[1]*s.side*e;s.p.addScaledVector(s.v,e);
      if(s.p.y<=.06&&s.v.y<0){s.p.y=.06;const l=lie(h,s.p.x,s.p.z);
       if(l==='water'){sfx.splash();E.puff(s.p.x,.2,s.p.z,'#e8f6ff',26,.6,4.5);cur().st++;board();bm[who].visible=false;const m=cur();over(m,'Splash!','One extra shot from the same place');break}
       if(l==='sand'){E.puff(s.p.x,.1,s.p.z,'#f0dca8',16,.5,2.6);s.v.set(0,0,0);s.roll=true}else{const vy=-s.v.y;s.v.y=vy*(l==='rough'?.22:.32);s.v.x*=l==='rough'?.4:.52;s.v.z*=l==='rough'?.4:.52;s.side=0;if(vy<2.5){s.v.y=0;s.roll=true}sfx.bounce()}}
      if(pd<.22&&s.p.y<.5&&sp<9){holed();break}}
     else{const l=lie(h,s.p.x,s.p.z);if(l==='water'){sfx.splash();cur().st++;board();over(cur(),'Splash!','One extra shot from the same place');break}
      const fr={green:2.4,fairway:4,rough:9,sand:16}[l],n=Math.max(0,sp-fr*e);if(n<=.02){rest();break}s.v.x*=n/sp;s.v.z*=n/sp;s.p.x+=s.v.x*e;s.p.z+=s.v.z*e;
      if(pd<.26&&sp<3.6){holed();break}}}
    if(shot){bm[who].position.copy(shot.p);if(shot.putt){E.look([h.pin[0]*.5+shot.p.x*.5-Math.sin(dir())*4,2.4,h.pin[1]*.5+shot.p.z*.5+Math.cos(dir())*4],[shot.p.x,0,shot.p.z],{f:42,k:2})}
     else{tr.push(shot.p,dt);const f=shot.p,u=Math.atan2(h.pin[0]-shot.from.x,-(h.pin[1]-shot.from.z));bm[who].scale.setScalar(shot.t<.4?1.25:3);if(shot.t>.25)E.look([f.x-Math.sin(u)*13,Math.max(3.4,f.y*.75+4),f.z+Math.cos(u)*13],[f.x+Math.sin(u)*8,f.y*.7,f.z-Math.cos(u)*8],{f:42,k:3.2});E.light(f.x,f.z,12)}}
    else bm[who].visible=!cur().in_}
   else if(state==='aim'){tr.clear()}
   const b=bm[who].position;sh.position.set(b.x,.02,b.z);sh.visible=bm[who].visible;
  }};
};
}
