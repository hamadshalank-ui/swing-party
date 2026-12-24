/* Sports played at the same moment: tennis and boxing. Empty places are filled by computer players. */
{
const T=()=>THREE,{clamp,sfx}=SP,rand=(a,b)=>a+Math.random()*(b-a);
/* Everyone together when each player has their own phone; otherwise one match each against the computer */
const matches=(P,per)=>{const own=new Set(P.map(p=>p.pid)).size===P.length;if(!own)return P.map(p=>[p]);const out=[];for(let i=0;i<P.length;i+=per)out.push(P.slice(i,i+per));return out};
const cpu=used=>{let c=6;while(used.includes(c))c=(c+1)%8;used.push(c);return{n:'Computer',c,cpu:true,in:{aim:[0,0],tilt:0,hold:false}}};

/* ================= Tennis ================= */
const HW=4.1,HL=10.5,NET=.95,G=9;
SP.sports.tennis=g=>{
 const E=SP.E,V=E.V,TH=T(),P=g.players,GAMES=g.long?3:1,list=matches(P,4);P.forEach(p=>{p.won=0;p.pts=0});
 let mi=0,sides,A,score,games,server=0,state='',ball,bm,sh,tr,crowds,rally=0,clock=0;
 function build(){
  const v=SP.venue.tennis();crowds=v.crowds;bm=E.add(new TH.SphereGeometry(.1,24,18),v.fuzz,0,-9,0);sh=E.blob(.2,.75);tr=E.trail('#f4ffb0',14,.09);
  const m=list[mi],used=m.map(p=>p.c);sides=[m.filter((_,i)=>i%2===0),m.filter((_,i)=>i%2===1)];
  if(!sides[1].length)sides[1].push(cpu(used));while(sides[1].length<sides[0].length)sides[1].push(cpu(used));
  A=sides.map((s,si)=>s.map((p,i)=>{const pal=new E.Pal(p.c,'racket');const x=s.length>1?(i?2.1:-2.1)*(si?-1:1):0;pal.at(x,(si?-1:1)*(HL+.2),si?Math.PI:0).pose({r:[.25,.9,-.36],l:[-.2,.86,-.34],sq:.06,td:[.1,.8,-.6]});if(p.cpu)p.lvl=.55;return{p,pal,home:x,si,cool:0}}));
  score=[0,0];games=[0,0];server=0;
  E.look([0,7.6,22.2],[0,0,1.5],{f:36,cut:true});
  const names=s=>s.map(p=>p.n).join(' and ');
  if(list.length>1||m.length>1)g.pop(names(sides[0]),'against '+names(sides[1]),2);
  board();g.later(1.6,serve);
 }
 const humans=()=>A.flat().filter(a=>!a.p.cpu).map(a=>a.p);
 const PT=['0','15','30','40'],pt=i=>{const a=score[i],b=score[1-i];return a>=3&&b>=3?(a===b?'40':a>b?'Ad':'40'):PT[Math.min(3,a)]};
 const board=()=>g.board([0,1].map(i=>`<div class="bx${i===server?' on':''}">${sides[i].map(p=>`<span class="dot">${SP.face(p.c)}</span>`).join('')}<span>${sides[i].map(p=>SP.esc(p.n)).join(', ')}<br><small>${GAMES>1?games[i]+(games[i]===1?' game':' games')+', first to '+GAMES:i===server?'Serving':'&nbsp;'}</small></span><b>${pt(i)}</b></div>`).join(''));
 const team=i=>A[i][score[0]+score[1]&1?A[i].length-1:0];
 function serve(){
  state='ready';rally=0;ball=null;bm.position.y=-9;tr.clear();
  const sv=team(server),odd=(score[0]+score[1])%2,sx=(server?-1:1)*(odd?-1.4:1.4);
  A.flat().forEach(a=>{a.tx=a.home;a.tz=(a.si?-1:1)*(HL-.3)});sv.tx=sx;sv.tz=(server?-1:1)*(HL+.25);
  A.flat().forEach(a=>a.pal.pose({r:[.25,.9,-.36],l:[-.2,.86,-.34],sq:.06,td:[.1,.8,-.6]}));
  g.mode('swing',humans(),sv.p.cpu?'Get ready. Swing as the ball reaches you.':sv.p.n+' serves: swing when the ball is at the top.');board();
  g.later(1.5,()=>toss(sv,-sx*.9))}
 function toss(sv,tx){state='toss';sv.pal.play('toss');const p=sv.pal.g.position;ball={toss:0,sv,tx,p:V(p.x+(server?.15:-.15),1.4,p.z+(server?.45:-.45))};}
 const TT=.86;
 /* Send the ball from where it is to a landing point, then work out where it can be hit */
 function shoot(from,x,z,T1,hitter){
  const p=ball.p.clone();if(p.y<.3)p.y=.5;let t=T1,vy;
  for(let i=0;i<30;i++){vy=(.12-p.y+.5*G*t*t)/t;const u=t*(p.z/(p.z-z)),y=p.y+vy*u-.5*G*u*u;if(y>NET+.22||ball.net)break;t+=.05}
  const vx=(x-p.x)/t,vz=(z-p.z)/t,b={vx:vx*.8,vz:vz*.72,vy:Math.min(4.5,(G*t-vy)*.78)};
  /* contact: on the way down after the bounce, about hip high */
  const tc=clamp((b.vy+Math.sqrt(Math.max(0,b.vy*b.vy-2*G*.85)))/G,.2,2);
  Object.assign(ball,{toss:null,p,v:V(vx,vy,vz),t:0,t1:t,b,tc:t+tc,serve:0,side:1-from,out:Math.abs(x)>HW+.1||Math.abs(z)>HL+.1,bounced:0,hit:null,by:from});
  /* The bounce never carries past where the camera can see the player */
  b.vz=clamp(b.vz*tc,-HL-1.2-z,HL+1.2-z)/tc;b.vx=clamp(b.vx*tc,-HW-1.6-x,HW+1.6-x)/tc;
  const cx=x+b.vx*tc,cz=z+b.vz*tc,o=A[1-from],w=o.length>1?o.reduce((a,c)=>Math.abs(c.home-cx)<Math.abs(a.home-cx)?c:a):o[0],s=w.si?-1:1;
  ball.to=w;ball.c=[cx,cz];w.tx=cx-.62*s;w.tz=cz+.35*s;
  A.flat().forEach(a=>{if(a!==w){a.tx=a.home;a.tz=(a.si?-1:1)*(HL-.5)}});
  if(w.p.cpu){const pace=Math.hypot(vx,vz)/20,far=Math.abs(w.pal.g.position.x-w.tx)/6;ball.cpu=!ball.out&&Math.random()<clamp(1.3-pace*.24-far*.16-rally*.02-(ball.ace||0)*.3+(games[0]+(g.long?0:.5))*.02,.1,.97)}
  tr.clear()}
 function strike(a,e,p){ // e: -1 early, 0 perfect, 1 late
  rally++;const s=a.si?-1:1,x=e*4.5*s+rand(-.5,.5)+(a.p.cpu?0:ball.c[0]*.1),deep=(5+p*4.4+rand(-.4,.4)),wild=Math.abs(e)>.72;
  ball.net=false;ball.ace=0;shoot(a.si,x,-s*(wild&&p>.9?HL+1:Math.min(deep,HL-.4)),Math.max(.68,1.22-.42*p-Math.min(.16,rally*.012)),a);
  g.fx('hit',a.p.cpu?null:a.p);state='rally'}
 function point(w,txt,sub=''){
  if(state==='point')return;state='point';score[w]++;const hum=sides[w].some(p=>!p.cpu),other=sides[1-w].some(p=>!p.cpu);sides[w].forEach(p=>{if(!p.cpu)p.pts++});
  let over=false;if(score[w]>=4&&score[w]-score[1-w]>=2){games[w]++;over=games[w]>=GAMES}
  g.pop(txt,sub||(over||score[w]>=4&&score[w]-score[1-w]>=2?'Game to ':'Point to ')+sides[w].map(p=>p.n).join(' and '),1.9);
  if(rally>5||hum){sfx.cheer(.3);crowds.forEach(c=>c.cheer())}g.fx(hum?'good':'bad',hum?sides[w].find(p=>!p.cpu):other?sides[1-w].find(p=>!p.cpu):null);
  A[w].forEach(a=>a.pal.play('win'));A[1-w].forEach(a=>a.pal.play('sad'));
  const won=score[w]>=4&&score[w]-score[1-w]>=2;
  g.later(2,()=>{if(won){score=[0,0];server=1-server}
   if(over){sides[w].forEach(p=>{if(!p.cpu)p.won=1});sides.forEach((s,i)=>s.forEach(p=>p.res=games[i]>games[1-i]?1:0));
    if(++mi<list.length)return build();
    const solo=P.length===1,t=P.some(p=>p.won)?(solo?(P[0].pts>=4&&lost()<=1?3:2):1):0;
    return g.end(P.map((p,i)=>({i,score:p.won*100+p.pts,text:(p.won?'Won':'Lost')+', '+p.pts+(p.pts===1?' point':' points')})),t,'Bronze for any win, silver for beating the computer alone, gold for doing it while losing one point at most.')}
   serve()})}
 let lostPts=0;const lost=()=>lostPts;
 build();
 return{
  /* for tests: when the next swing is due */
  dbg(){if(!ball)return null;if(ball.toss!=null)return ball.sv.p.cpu?null:{k:'s'+score+games,t:TT,now:ball.toss};if(state!=='rally'||ball.to.p.cpu)return null;return{k:'r'+rally+score+games,t:ball.tc,now:ball.t}},
  act(p,a){const m=A.flat().find(q=>q.p===p);if(!m||m.cool>0)return;m.cool=.38;const s=m===ball?.sv&&ball?.toss!=null&&state==='toss';
   m.pal.play(s?'serve':'forehand',1.2);sfx.whoosh();
   if(s){if(ball.toss<.3)return;const e=clamp((ball.toss-a.lag-TT)/.4,-1,1),q=1-Math.abs(e);ball.go={q,p:a.p,e};return}
   if(state!=='rally'||ball.to!==m||ball.hit)return;
   const e=(ball.t-a.lag-ball.tc)/.27;if(Math.abs(e)<=1.08)ball.hit={e:clamp(e*.98,-1,1),p:a.p,at:e<0?ball.tc-.05:0};
  },
  update(dt,t){
   crowds.forEach(c=>c.update(dt,t));
   A.flat().forEach(a=>{a.cool-=dt;if(a.tx!=null)a.pal.go(a.tx,a.tz,a.p.cpu?6:7.5,dt);a.pal.update(dt)});
   if(!ball){sh.visible=false;return}
   if(ball.toss!=null){ball.toss+=dt;const u=ball.toss,p=ball.p;p.y=u<.2?1.4+u:1.6+4.3*(u-.2)-.5*8*(u-.2)**2+ .1;
    if(ball.sv.p.cpu&&u>TT-.05&&!ball.go){ball.sv.pal.play('serve',1.2);ball.go={q:rand(.3,.8),p:rand(.4,.8),e:rand(-.5,.5)}}
    if(ball.go){const{q,p:pw,e}=ball.go,s=server?-1:1;ball.ace=q*pw;p.y=Math.max(2,p.y);const sv=ball.sv,x=clamp(ball.tx+e*1.4*s,Math.min(0,Math.sign(ball.tx)*3.6)+.3,Math.max(0,Math.sign(ball.tx)*3.6)-.3);ball.net=true;shoot(server,x,-s*4.9,1.12-.42*q*pw,sv);ball.net=false;ball.serve=1;state='rally';g.quiet();g.fx('hit',sv.p.cpu?null:sv.p);if(q>.85&&pw>.5)g.pop('Perfect serve!','',.8)}
    else if(u>1.5){state='ready';ball=null;bm.position.y=-9;g.later(.5,()=>toss(team(server),-(server?-1:1)*((score[0]+score[1])%2?-1.4:1.4)*.9))}
   }else{
    ball.t+=dt;const p=ball.p,q=ball;
    if(!q.bounced){q.v.y-=G*dt;p.addScaledVector(q.v,dt);if(q.t>=q.t1){q.bounced=1;p.y=.12;q.v.set(q.b.vx,q.b.vy,q.b.vz);sfx.bounce();E.puff(p.x,.05,p.z,'#cfe0ea',4,.13,.6);if(q.out&&state==='rally'){lostBy(q.by);point(1-q.by,'Out')}}}
    else{q.v.y-=G*dt;p.addScaledVector(q.v,dt);if(p.y<.12){p.y=.12;q.v.y*=-.6;if(++q.bounced===2&&q.t>q.tc&&state==='rally'&&!q.hit&&q.t>q.tc+.5){lostBy(q.side);point(q.by,rally<1?'Ace!':'Missed')}}}
    if(state==='rally'&&!q.out){const w=q.to;
     if(w.p.cpu){if(q.t>=q.tc-.12&&!q.sw){q.sw=1;w.pal.play('forehand',1.2)}if(q.t>=q.tc){if(q.cpu)strike(w,rand(-.62,.62)*(rally>6?1:.8),rand(.25,.75));else if(q.t>q.tc+.15){point(q.by,q.serve?'Ace!':'Winner!')}}}
     else if(q.hit&&q.t>=q.hit.at){const reach=Math.hypot(w.pal.g.position.x-w.tx,w.pal.g.position.z-w.tz);
      if(reach>1.3){q.hit={at:99};}
      else{const h=q.hit;q.p.z=clamp(q.p.z,Math.min(q.c[1],q.c[1]+(w.si?-.8:.8)),Math.max(q.c[1],q.c[1]+(w.si?-.8:.8)));strike(w,h.e,h.p);if(Math.abs(h.e)<.12)g.pop('Perfect!','',.6)}}
     else if(q.t>q.tc+.72&&state==='rally'){lostBy(q.side);point(q.by,q.serve?'Ace!':'Missed')}}
   }
   if(ball){bm.position.copy(ball.p);tr.push(ball.p,dt);sh.visible=true;sh.position.set(ball.p.x,.03,ball.p.z)}
  }};
 function lostBy(si){if(si===0)lostPts++}
};

/* ================= Boxing ================= */
SP.sports.boxing=g=>{
 const E=SP.E,V=E.V,TH=T(),P=g.players,list=matches(P,2),ROUNDS=g.long?3:1,LEN=60;P.forEach(p=>{p.won=0;p.hits=0;p.ko=0});
 let bi=0,F,round,clock,state='',crowds,count,shake=0;
 function build(){
  crowds=SP.venue.boxing().crowds;
  const m=[...list[bi]],used=m.map(p=>p.c);if(m.length<2)m.push(cpu(used));
  F=m.map((p,i)=>({p,i,s:i?-1:1,pal:new E.Pal(p.c,'gloves').at(i?.6:-.6,0,i?Math.PI/2:-Math.PI/2),hp:100,st:100,cool:0,lean:0,hand:0,downs:0,dmg:0,stun:0,punch:null,ai:{t:1.2,g:0,l:0}}));
  round=1;g.pop(F[0].p.n,'against '+F[1].p.n,1.9);E.look([0,2.2,6.4],[0,1,0],{f:36,cut:true});
  g.mode('box',F.filter(f=>!f.p.cpu).map(f=>f.p),F.some(f=>f.p.local)?'Space to punch, down to guard, left and right to dodge.':'Jab to punch. Thumb on the button to guard. Tilt to dodge.');
  state='wait';clock=LEN;board();g.later(2,start)}
 function start(){F.forEach(f=>{f.hp=Math.min(100,f.hp+(round>1?35:0));f.st=100;f.pal.pose({})});clock=LEN;state='fight';sfx.bell();g.pop(ROUNDS>1?'Round '+round:'Fight!','',1)}
 let lastBoard='';
 function board(){const h=F.map((f,i)=>`<div class="bx"><span class="dot">${SP.face(f.p.c)}</span><span>${SP.esc(f.p.n)}<div class="hp"><i style="width:${Math.max(0,Math.round(f.hp))}%"></i></div><div class="hp st"><i style="width:${Math.round(f.st/5)*5}%"></i></div></span></div>`+(i?'':`<div class="bx" style="padding-left:.9rem"><b>${Math.ceil(Math.max(0,clock))}</b></div>`)).join('');if(h!==lastBoard)g.board(lastBoard=h)}
 function punch(f,p){if(state!=='fight'||f.cool>0||f.stun>0||f.p.in.hold&&!f.p.cpu)return;f.cool=.27;f.hand^=1;f.pal.play(f.hand?'jabR':'jabL');f.punch={t:.075,p:p*(.35+.65*f.st/100)};f.st=Math.max(0,f.st-11-6*p);sfx.whoosh()}
 const guard=f=>f.p.cpu?f.ai.g>0:f.p.in.hold;
 function land(f){const o=F[1-f.i],p=f.punch.p;f.punch=null;
  if(Math.abs(o.lean)>.5){sfx.whoosh();f.st=Math.max(0,f.st-10);return}
  if(guard(o)){sfx.block();o.hp-=1+p*1.5;o.st=Math.max(0,o.st-9);f.st=Math.max(0,f.st-6);if(o.st<=0){o.stun=.8;g.pop('Guard broken!','',.8)}g.fx('block',o.p.cpu?null:o.p);o.pal.top.position.z=.05;return}
  const d=(2.8+7*p)*(o.stun>0?1.35:1);o.hp-=d;f.dmg+=d;if(!f.p.cpu)f.p.hits++;shake=Math.min(1,.3+p);g.fx('punch',o.p.cpu?f.p:o.p);
  o.kick=.25+p*.3;E.puff(o.pal.g.position.x*.8,1.3,.12,'#fff3d0',5+p*8|0,.13,1);
  if(o.hp<=0)down(o)}
 function down(o){state='count';o.downs++;o.hp=0;o.fall=0;count={o,t:0,up:0,need:4+o.downs*3,n:0,cpuUp:o.p.cpu&&o.downs<3&&Math.random()<.85-o.downs*.25?rand(4,8):99};sfx.thud();sfx.cheer(.5);crowds.forEach(c=>c.cheer());
  if(o.downs>=3)return;g.pop('Down!',o.p.cpu?'':'Shake the phone to get up, '+o.p.n,1.4)}
 function over(w,how){state='over';F.forEach(f=>f.p.in&&0);const f=F[w],l=F[1-w];sfx.bell();if(!f.p.cpu){f.p.won=1;f.p.ko=how==='Knockout!'?1:0;f.p.left=f.hp;f.p.downs=f.downs}
  g.pop(how,f.p.n+' wins',2.6);crowds.forEach(c=>c.cheer());sfx.cheer(.5);g.fx(f.p.cpu?'bad':'good',f.p.cpu?l.p:f.p);f.pal.play('win');E.burst(f.pal.g.position.x,2,0,60);
  g.later(3,()=>{if(++bi<list.length)return build();
   const s=P.length===1,t=P.some(p=>p.won)?(s?(P[0].ko&&!P[0].downs?3:2):1):0;
   g.end(P.map((p,i)=>({i,score:p.won*1000+p.hits,text:(p.won?p.ko?'Won by knockout':'Won':'Lost')+', '+p.hits+(p.hits===1?' hit':' hits')})),t,'Bronze for any win, silver for beating the computer, gold for a knockout without going down.')})}
 function ai(f,dt){const a=f.ai,o=F[1-f.i],sk=.35+round*.12+(100-o.hp)*.001;a.g-=dt;a.l-=dt;
  f.p.in.tilt=a.l>0?a.ls:0;
  if(o.punch&&!a.seen){a.seen=1;const r=Math.random();if(r<sk*.45)a.g=rand(.3,.8);else if(r<sk*.65){a.l=.4;a.ls=Math.random()<.5?-1:1}}if(!o.punch)a.seen=0;
  /* A pulled-back glove for a third of a second warns the player */
  if(a.wind!=null){a.wind-=dt;if(a.wind<=0){a.wind=null;a.g=0;punch(f,rand(.3,.75));a.t=Math.random()<.35?.3:rand(.6,1.5)-sk*.4}return}
  a.t-=dt;if(a.t<=0&&f.st>25&&a.g<=0){a.wind=a.t<-.01&&a.combo?.16:.34;}else if(a.t<=0)a.t=.3}
 build();
 return{
  dbg:()=>({wind:F[1].ai.wind!=null}),
  act(p,a){const f=F.find(f=>f.p===p);if(!f)return;if(state==='count'&&count.o===f){count.up++;sfx.tick();return}punch(f,a.p)},
  update(dt,t){
   crowds.forEach(c=>c.update(dt,t));
   if(state==='fight'){clock-=dt;F.forEach(f=>{if(f.p.cpu)ai(f,dt)});
    if(clock<=0){if(round<ROUNDS){state='wait';sfx.bell();g.pop('End of round '+round,'Take a breath',2.2);round++;g.later(2.6,start)}
     else{const a=F[0].hp+F[0].dmg*.5-F[0].downs*30,b=F[1].hp+F[1].dmg*.5-F[1].downs*30;over(a>=b?0:1,'Time!')}}}
   if(state==='count'){const c=count,o=c.o;c.t+=dt;const n=Math.floor(c.t/.95)+1;
    if(o.downs>=3){if(c.t>1.2)over(1-o.i,'Knockout!')}
    else{if(n!==c.n&&n<=10&&c.t>1){c.n=n;g.pop(String(n),o.p.cpu?'':'Shake! '+Math.min(c.up,c.need)+' of '+c.need,.9);sfx.tick()}
     if(c.up>=c.need||c.t>c.cpuUp){o.hp=62-o.downs*12;o.st=80;o.fall=null;o.stun=0;state='wait';g.pop('Back up!','',.9);g.later(1.1,()=>{state='fight'})}
     else if(c.t>9.8)over(1-o.i,'Knockout!')}}
   F.forEach(f=>{f.cool-=dt;f.stun-=dt;const gd=guard(f)&&state==='fight',o=F[1-f.i];f.st=Math.min(100,f.st+dt*(gd?9:23));
    const want=state==='fight'&&f.stun<=0?clamp(f.p.in.tilt||0,-1,1):0;f.leanFor=Math.abs(want)>.5?(f.leanFor||0)+dt:Math.max(0,(f.leanFor||0)-dt*1.5);
    /* a dodge lasts under a second, then the fighter has to come back upright */
    const L=f.leanFor>.8?0:want;f.lean+=(L-f.lean)*Math.min(1,dt*16);
    if(f.punch){f.punch.t-=dt;if(f.punch.t<=0){if(state==='fight')land(f);else f.punch=null}}
    const wind=f.ai.wind!=null&&f.p.cpu;
    f.pal.pose(state==='over'||state==='wait'&&clock===LEN&&round===1?{r:[.22,.98,-.34],l:[-.22,.98,-.34]}:gd?{r:[.1,1.29,-.31],l:[-.1,1.29,-.31],fwd:.16,sq:.09}:{r:wind&&!f.hand?[.36,1.12,.06]:[.16,1.12+Math.sin(t*7+f.i)*.02,-.35],l:wind&&f.hand?[-.36,1.12,.06]:[-.16,1.12+Math.cos(t*7+f.i)*.02,-.35],lean:f.lean*.5,sq:.06+Math.abs(f.lean)*.08,mo:f.stun>0?-1:0,fwd:f.stun>0?.35:.1,turn:wind?(f.hand?.45:-.45):0});
    f.kick=Math.max(0,(f.kick||0)-dt*1.6);const g_=f.pal.g;g_.position.x=(f.i?1:-1)*(.6+f.kick*.5);g_.position.z=f.s*f.lean*.3;
    if(f.fall!=null&&f.hp<=0){f.fall=Math.min(1,f.fall+dt*2.6);}const fl=f.fall!=null&&f.hp<=0?f.fall*f.fall:0;g_.rotation.set(0,f.i?Math.PI/2+.42:-Math.PI/2-.42,0);if(fl)g_.rotateX(fl*1.45);
    f.pal.update(dt);g_.position.y+=fl*.2+(state==='fight'?Math.abs(Math.sin(t*6+f.i*2))*.03:0)});
   shake=Math.max(0,shake-dt*4);const s=shake*.05;
   E.look([Math.sin(t*.25)*.5+rand(-s,s),1.75+rand(-s,s),state==='over'?4.1:4.9],[0,1.0,0],{f:32,k:5});
   board();
  }};
};
}
