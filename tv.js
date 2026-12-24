/* The big screen: lobby, players, and the loop that runs whichever sport is on */
{
const $=i=>document.getElementById(i),{clamp,sfx,esc}=SP,E=SP.E;
let on=false,save={},scr='lobby',sport=null,game=null,players=[],T=0,timers=[],long=false,localOn=false,since=Date.now(),selfPause=false;
let net={ok:null,connected:false},pads=new Map(),modeNow='watch',turn=[],hint='',fxN=0,fx=null,lastEnd=null,missing=0;
const local={pid:'local',n:'You',c:0,local:true,lag:0,in:{aim:[0,0],tilt:0,hold:false,live:0}};

/* ---- Phones ---- */
function onRoom(r){
 net=r;const seen=new Set();
 for(const q of r.peers){const d=q.data;if(q.me||d?.role!=='pad'||!d.pid)continue;
  const pid=String(d.pid).slice(0,20);seen.add(pid);let p=pads.get(pid);
  if(!p){p={pid,act:d.act?.n,nav:d.nav?.n,in:{}};pads.set(pid,p);if(on&&scr==='lobby')sfx.good()}
  p.here=true;p.lag=clamp(d.lag,0,.35);p.ping=d.ping;
  p.pl=(Array.isArray(d.pl)?d.pl:[]).slice(0,4).map(x=>({n:SP.name(x?.n),c:clamp(x?.c,0,7)|0}));if(!p.pl.length)p.pl=[{n:'Player',c:0}];
  p.in.aim=[clamp(d.aim?.[0],-1,1),clamp(d.aim?.[1],-1,1)];p.in.tilt=clamp(d.tilt,-1,1);p.in.hold=!!d.hold;p.in.live=clamp(d.live);
  if(d.act&&d.act.n!==p.act){const first=p.act===undefined;p.act=d.act.n;if(!first)act(p.pid,{p:clamp(d.act.p,.05,1),s:clamp(d.act.s,-1,1),lag:p.lag+.03})}
  if(d.nav&&d.nav.n!==p.nav){const first=p.nav===undefined;p.nav=d.nav.n;if(!first)nav(d.nav.k,d.nav.v)}
 }
 for(const[pid,p]of pads)if(!seen.has(pid)){p.here=false;if(scr==='lobby')pads.delete(pid)}
 if(!on)return;
 if(scr==='lobby')lobby();tell();
}
let told='';
function tell(){
 const echo={};pads.forEach(p=>{if(p.here&&p.ping)echo[p.pid]=p.ping});
 const v={role:'tv',since,scr,sport,long,mode:modeNow,turn:turn.map(p=>({pid:p.pid,n:p.n,c:p.c})),hint,fx,echo},k=JSON.stringify(v);
 if(k!==told){told=k;Arcade.share(v)}
}
function act(pid,a){
 if(scr!=='play'||selfPause)return;const p=turn.find(p=>p.pid===pid);if(p)game?.act(p,a);
}
function nav(k,v){
 if(k==='go'&&scr!=='play'&&SP.sports[v])start(v);
 if(k==='len'){long=!!v;save.long=long;Arcade.save(save);lobby();tell()}
 if(k==='again'&&scr==='end')start(sport);
 if(k==='other')toLobby();
}

/* ---- What a sport may use ---- */
const g={get players(){return players},get long(){return long},
 mode(m,who,h){modeNow=m;turn=who;hint=h||'';if(touch&&who.some(p=>p.local))hint=hint.replace(/(Left and right to |Press Space|Space to )[^]*/,'')+({throw:'Arrows to move. Hold the orange button, let go to bowl.',golf:'Arrows to aim. Hold the orange button, let go at the line.',swing:/plate/.test(h)?'Tap as the ball crosses the plate.':'',box:'Arrows to dodge.'}[m]||'');$('hint').textContent=hint;who.forEach(p=>{if(p.local){p.in.aim=[0,0];p.in.live=0}});charge=null;
  $('keys').hidden=!(touch&&who.some(p=>p.local));$('kguard').hidden=m!=='box';$('kswing').textContent=m==='throw'||m==='golf'?'Hold and release':m==='box'?'Punch':'Swing';$('meter').hidden=!(m==='throw'||m==='golf');$('need').hidden=true;tell()},
 quiet(){$('hint').textContent=''},
 meter(n){$('need').hidden=n==null;if(n!=null)$('need').style.bottom=n*100+'%'},
 board(h){$('board').innerHTML=h},
 pop(a,b='',s=1.5){const p=$('pop');p.children[0].textContent=a;p.children[1].textContent=b;p.classList.add('in');popT=s},
 fx(k,p){if(sfx[k])sfx[k]();if(p&&!p.local&&p.pid){fx={n:++fxN,pid:p.pid,k};tell()}},
 later(s,f){timers.push([T+s,f])},
 end(rows,trophy,how){
  scr='end';game=null;turn=[];modeNow='watch';
  rows.sort((a,b)=>b.score-a.score);const top=rows[0].score,many=players.length>1;
  $('etitle').textContent=many?(rows.filter(r=>r.score===top).length>1?"It's a tie":players[rows[0].i].n+' wins!'):'All done!';
  $('erows').innerHTML=rows.map(r=>`<div class="res"><span class="dot">${SP.face(players[r.i].c)}</span><span>${esc(players[r.i].n)}</span><b>${esc(r.text)}</b></div>`).join('');
  const old=save.tro?.[sport]||0,name=['','bronze','silver','gold'][trophy];
  save.tro={...save.tro,[sport]:Math.max(old,trophy)};Arcade.save(save);
  const all=Object.values(save.tro).reduce((a,b)=>a+b,0);if(all)Arcade.score(all);
  $('etro').textContent=(trophy>old?`New ${name} trophy! `:trophy?`That's a ${name} trophy round. `:'')+how;
  $('end').hidden=false;$('keys').hidden=$('meter').hidden=true;$('hint').textContent='';$('again').focus();sfx.good();tell()},
};
let popT=0;

function start(id){
 if(!E.boot())return;
 SP.audio();const ph=[...pads.values()].filter(p=>p.here);
 players=ph.flatMap(p=>p.pl.map(x=>({pid:p.pid,n:x.n,c:x.c,get in(){return p.in},resetAim(){}})));
 if(localOn||!players.length)players.push({...local,in:local.in});
 players=players.slice(0,4);
 /* two people with the same name or colour are still told apart */
 const names={},cs=new Set();players.forEach(p=>{if(names[p.n])p.n=p.n.slice(0,10)+' '+(++names[p.n]);else names[p.n]=1;while(cs.has(p.c))p.c=(p.c+1)%8;cs.add(p.c)});
 sport=id;scr='play';timers=[];selfPause=false;missing=0;$('lobby').hidden=$('end').hidden=$('wait').hidden=true;$('hud').hidden=false;$('board').innerHTML='';$('pop').classList.remove('in');
 game=null;
 game=SP.sports[id](g);document.activeElement?.blur();tell();
}
function toLobby(){
 scr='lobby';game=null;timers=[];turn=[];modeNow='watch';hint='';selfPause=false;
 for(const[k,p]of pads)if(!p.here)pads.delete(k);
 $('end').hidden=$('wait').hidden=$('hud').hidden=true;$('lobby').hidden=false;backdrop();lobby();tell();$('sports').firstElementChild?.focus();
}

/* ---- Lobby ---- */
let stage=[],who='';
function backdrop(){if(!E.boot())return;SP.venue.lawn();who='';stage=[]}
function people(){
 const a=[...pads.values()].filter(p=>p.here).flatMap(p=>p.pl);if(localOn)a.push(local);return a.slice(0,4)}
function lobby(){
 const a=people();$('tline').hidden=a.length>0;
 $('who').innerHTML=a.map(p=>`<div class="chip"><span class="dot">${SP.face(p.c)}</span>${esc(p.n)}</div>`).join('');
 $('len').textContent=long?'Full games':'Quick games';$('here').textContent=localOn?'Remove me from this screen':'Play on this screen too';$('here').hidden=!a.length;$('mute').textContent=SP.quiet?'Sound off':'Sound on';
 $('net').textContent=!net.ok&&net.ok!==null?"Phones can't connect in this browser. Try Chrome or Edge, or play on this screen.":net.why==='offline'?'No connection to the internet for phones yet. Still trying.':!net.connected&&!a.length?'Getting ready for phones…':a.length?a.length+(a.length===1?' player is in. Pick a sport on the phone.':' players are in. Pick a sport on a phone.'):'Waiting for phones. You can also pick a sport now and play on this screen.';
 const k=JSON.stringify(a.map(p=>p.c));
 if(k!==who&&E.R){who=k;stage.forEach(p=>E.root.remove(p.g));const l=a.length?a:[{c:0},{c:3},{c:4}],tools=['racket','bat','gloves','club'];stage=l.map((p,i)=>{const q=new E.Pal(p.c,tools[i]);q.at((i-(l.length-1)/2)*1.25-1.4,-Math.abs(i-(l.length-1)/2)*.3,Math.PI+(i-(l.length-1)/2)*.12);if(a.length)q.play('win');q.next=2+i*1.4;return q})}
}

/* ---- This computer as a controller ---- */
const touch=matchMedia('(pointer:coarse)').matches;if(touch)document.body.classList.add('touch');
let charge=null;const held={};
const mineNow=()=>turn.find(p=>p.local);
function key(k,down){
 const me=mineNow();if(!me||scr!=='play')return;const i=me.in;
 if(k===' '||k==='Enter'){
  if(modeNow==='throw'||modeNow==='golf'){if(down&&charge==null)charge=0;else if(!down&&charge!=null){const p=power(charge);charge=null;i.live=0;act('local',{p,s:0,lag:0})}}
  else if(down&&!held[k])act('local',{p:modeNow==='box'?.6:.62,s:0,lag:0})}
 held[k]=down;
 if(modeNow==='box'){i.hold=!!held.ArrowDown;i.tilt=held.ArrowLeft?-1:held.ArrowRight?1:0}
}
const power=c=>1-Math.abs(1-(c/1.15)%2);
addEventListener('keydown',e=>{
 if(!on)return;const k=e.key.length===1?e.key.toLowerCase():e.key;
 if(k==='m'){$('mute').click();return}
 if(scr==='play'){if(e.target.tagName==='BUTTON'&&e.target.id!=='kswing'&&(k===' '||k==='Enter'))return;if([' ','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(k))e.preventDefault();if(k==='Escape')return toLobby();if(!e.repeat)key(k,true);return}
 if(k==='Escape'&&scr==='end')return toLobby();
 /* arrows walk through the buttons, so a TV remote works */
 const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[k];if(d){const b=[...(scr==='lobby'?$('lobby'):scr==='end'?$('end'):$('wait')).querySelectorAll('button')].filter(b=>!b.hidden);const i=b.indexOf(document.activeElement);b[(i+d+b.length)%b.length]?.focus();e.preventDefault()}
});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(on)key(k,false);held[k]=false});
document.querySelectorAll('#keys [data-k]').forEach(b=>{const k=b.dataset.k;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(k,true)};b.onpointerup=b.onpointercancel=()=>key(k,false)});

/* ---- Loop ---- */
function step(dt){
 T+=dt;
 if(scr==='play'){
  /* A phone that drops out pauses the match */
  const gone=turn.find(p=>!p.local&&!pads.get(p.pid)?.here);missing=gone?missing+dt:0;
  const stop=missing>2.5;if(stop!==selfPause){selfPause=stop;$('wait').hidden=!stop;if(stop){$('wtitle').textContent='Waiting for '+gone.n;$('wtext').textContent='Their phone lost its connection or went to sleep. Wake it up and the game carries on.'}tell()}
  if(selfPause){T-=dt;return}
  const me=mineNow();
  if(me){const i=me.in,v=dt*(modeNow==='golf'?.5:1.1);if(charge!=null){charge+=dt;i.live=power(charge)}
   if(modeNow==='throw'||modeNow==='golf'){const k=modeNow==='golf'?1:0;i.aim[k]=clamp(i.aim[k]+((held.ArrowRight?1:0)-(held.ArrowLeft?1:0))*v,-1,1);if(!k)i.aim[1]=clamp(i.aim[1]+((held.d?1:0)-(held.a?1:0))*v,-1,1)}}
  if(!$('meter').hidden)$('fill').style.height=(turn[0]?.in.live||0)*100+'%';
 }
 const due=timers.filter(t=>t[0]<=T);if(due.length){timers=timers.filter(t=>t[0]>T);due.forEach(t=>t[1]())}
 if(popT>0&&(popT-=dt)<=0)$('pop').classList.remove('in');
 if(game)game.update(dt,T);
 if(scr==='lobby'&&E.R){stage.forEach((p,i)=>{p.update(dt);if((p.next-=dt)<0){p.next=5+i;p.play(['forehand','win','jabR','win'][i%4])}});const a=E.cam.aspect;E.look(a>1?[-.1+Math.sin(T*.2)*.3,1.8,9]:[-1.4,2.2,7],a>1?[1.02,.56,0]:[-1.4,-.7,0],{f:36,k:20})}
 E.bits(dt);E.camera(dt);
}
let last=0;
function loop(now){
 if(on&&!SP.manual){const dt=Math.min(.05,(now-last)/1000||0);
  if(!document.hidden){step(dt);if(E.R){E.pace((now-last)/1000);E.render()}}}
 last=now;requestAnimationFrame(loop);
}
SP.tv={step,render:()=>E.render(),start,toLobby,nav,get s(){return{scr,sport,modeNow,turn,pads,players,T,save,game,net}},local};

$('sports').innerHTML=SP.list.map(s=>`<button class="sport" data-id="${s.id}">${s.art}<b>${s.name}</b><span>${s.sub}</span></button>`).join('');
$('sports').onclick=e=>{const b=e.target.closest('[data-id]');if(b)start(b.dataset.id)};
$('len').onclick=()=>nav('len',!long);
$('here').onclick=()=>{localOn=!localOn;lobby()};
$('mute').onclick=()=>{SP.quiet=!SP.quiet;save.quiet=SP.quiet;Arcade.save(save);lobby()};
$('quit').onclick=$('wback').onclick=$('other').onclick=toLobby;$('again').onclick=()=>start(sport);
Arcade.onCode=c=>{$('qr').innerHTML=SP.QR(Arcade.link(c));$('code').textContent=c;$('jcode').hidden=false};
$('full').hidden=!document.fullscreenEnabled||touch;$('full').onclick=()=>(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});
document.addEventListener('fullscreenchange',()=>$('full').textContent=document.fullscreenElement?'Exit full screen':'Full screen');
const awake=()=>{if(on&&!document.hidden)try{navigator.wakeLock?.request('screen').catch(()=>{})}catch{}};document.addEventListener('visibilitychange',awake);
addEventListener('pointerdown',()=>{if(on){SP.audio();awake()}});

function big(){
 on=true;$('pad').hidden=true;$('swap').hidden=true;$('tv').hidden=false;document.title='Swing Party';
 if(touch)$('tline').textContent='Best on a TV, with phones as the controllers. You can also play right here.';if(touch)$('jtext').textContent='Other phones can become controllers for this screen.';
 if(!window.THREE||!E.boot()){$('net').textContent="This browser can't draw the 3D game. Try Chrome or Edge on a computer connected to the TV.";$('sports').hidden=true}
 toLobby();Arcade.room(onRoom);requestAnimationFrame(loop);setInterval(tell,500);
}
Arcade.ready(({save:s})=>{save=s&&typeof s==='object'?{...s}:{};long=!!save.long;SP.quiet=!!save.quiet;if(on)lobby()});
/* A phone or tablet starts as a controller; anything else is the big screen */
const phone=touch&&Math.min(screen.width,screen.height)<600;
if(phone){SP.pad.show();$('swap').hidden=false;$('swap').onclick=big}else big();
}
