/* The phone: joins, shows the right controls for the moment, and turns swings into numbers */
{
const el=document.getElementById('pad'),KEY='swing-party-pad',clamp=SP.clamp;
let me={};try{me=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
me.pid=me.pid||Math.random().toString(36).slice(2,10);me.sens=me.sens||2;me.n=me.n||'';me.c=me.c??(Math.random()*8|0);me.extra=me.extra||[];
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(me))}catch{}};
let back=false;try{back=!!sessionStorage.getItem('sp-back');sessionStorage.removeItem('sp-back')}catch{}
let joined=false,tv=null,net={ok:null,connected:false},editing=false,motion='off',view='',lastFx=null,lag=.1,rtts=[],lock;
const st={act:{n:0},nav:{n:0},aim:[0,0],tilt:0,hold:false,live:0};
let sent='',due=0;
/* Counters start from the clock so a reloaded phone is always ahead of what the TV last saw */
st.act.n=st.nav.n=Math.floor(Date.now()/1000)%1e7*10;

function push(now){
 if(!joined)return;
 clearTimeout(due);
 const go=()=>{const v={role:'pad',pid:me.pid,pl:[{n:SP.name(me.n),c:me.c},...me.extra],...st,lag,ping:pingAt},k=JSON.stringify(v);if(k!==sent){sent=k;Arcade.share(v)}};
 if(now)go();else due=setTimeout(go,45);
}
let pingAt=0;
setInterval(()=>{if(joined){pingAt=Math.round(performance.now());push(true)}},2000);

/* ---- Movement ---- */
/* iPhones report gravity with the opposite sign to Android */
const flip=/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)?-1:1;
let peak=[],armed=true,cool=0,src=null,lastMove=0,grav=[0,0,0];
function onMotion(e){
 if(src&&src!==e.currentTarget)return;
 const g=e.accelerationIncludingGravity,a=e.acceleration,r=e.rotationRate;
 if((!g||g.x==null)&&(!r||r.alpha==null))return;
 src=e.currentTarget;const t=performance.now();lastMove=t;
 if(motion!=='on'){motion='on';paint(true)}
 if(g&&g.x!=null){
  const raw=[g.x*flip,g.y*flip,g.z*flip];
  /* with no separate acceleration, slow-moving average is gravity */
  grav=a&&a.x!=null?[raw[0]-a.x*flip,raw[1]-a.y*flip,raw[2]-a.z*flip]:grav.map((v,i)=>v+(raw[i]-v)*.1);
 }
 const acc=a&&a.x!=null?Math.hypot(a.x,a.y,a.z):g&&g.x!=null?Math.hypot(g.x*flip-grav[0],g.y*flip-grav[1],g.z*flip-grav[2]):0;
 const rot=r&&r.alpha!=null?Math.hypot(r.alpha,r.beta,r.gamma):0;
 feel(acc,rot,t);
}
const SENS=[0,.7,1,1.4];
function feel(acc,rot,t){
 const k=SENS[me.sens]||1;acc*=k;rot*=k;
 /* Tilt: right edge down is +1 */
 const m=Math.hypot(...grav)||1,tilt=Math.round(clamp(-grav[0]/m*1.5,-1,1)*10)/10;
 if(tilt!==st.tilt){st.tilt=tilt;push()}
 peak.push([t,acc,rot]);while(peak.length&&t-peak[0][0]>1000)peak.shift();
 meter(Math.max(acc/25,rot/700));
 const mode=tv?.scr==='play'&&mine()?tv.mode:'';
 if(st.hold){const l=Math.round(arm()*20)/20;if(l!==st.live){st.live=l;fillZone(l);push()}return}
 if(mode==='throw'||mode==='golf')return freeSwing(acc,rot,t);
 if(!mode||mode==='box'&&guard)return;
 const lo=mode==='box'?.75:1,hot=acc>9*lo||rot>240*lo;
 if(hot&&armed&&t>cool){
  /* Fire a moment after the start of the swing, so its strength is known but the delay is not felt */
  armed=false;cool=t+(mode==='box'?230:420);
  setTimeout(()=>{const w=peak.filter(p=>p[0]>=t-20),A=Math.max(...w.map(p=>p[1])),R=Math.max(...w.map(p=>p[2]));
   act('swing',clamp(Math.max((A-6)/24,(R-170)/720),.12,1),st.tilt)},55);
 }
 if(acc<6.5*lo&&rot<180*lo||t>cool+450)armed=true;
}
/* Bowling and golf without holding the button: take the strongest moment once the arm has come to rest, so the
   backswing doesn't count as the shot */
let run=null,restFrom=0,modeAt=0;
function freeSwing(acc,rot,t){
 if(t-modeAt<900)return;
 const v=clamp(Math.max((acc-3)/17,(rot-80)/470));
 if(!run){if(v>.3){run={top:v};restFrom=0}return}
 run.top=Math.max(run.top,v);
 const l=Math.round(run.top*20)/20;if(l!==st.live){st.live=l;fillZone(l);push()}
 if(v>.12)restFrom=0;else if(!restFrom)restFrom=t;
 else if(t-restFrom>220){const p=run.top;run=null;st.live=0;fillZone(0);modeAt=t;act('swing',p,st.tilt)}
}
/* A bar on the phone that jumps when it moves, so it is plain whether the phone is being felt */
let barAt=0,barV=0;
function meter(v){const t=performance.now();barV=Math.max(clamp(v),barV*.93);if(t-barAt<50)return;barAt=t;const i=el.querySelector('#feel i');if(i)i.style.width=barV*100+'%'}
const feelBar=()=>motion==='on'?'<div id="feel"><span>Phone movement</span><b><i></i></b></div>':'';
/* Strength of an arm swing while the button is held: the best of the last moment */
const arm=()=>Math.min(1,peak.reduce((m,[,a,r])=>Math.max(m,(a-3)/17,(r-80)/470),0));
function act(k,p,s=0){st.act={n:st.act.n+1,k,p:Math.round(p*100)/100,s:Math.round(s*100)/100};push(true);navigator.vibrate?.(18);flash()}
function nav(k,v){st.nav={n:st.nav.n+1,k,v};push(true);SP.sfx.tick()}

function listen(){
 for(const w of [window,parent])try{w.removeEventListener('devicemotion',onMotion);w.addEventListener('devicemotion',onMotion)}catch{}
}
async function startMotion(ask){
 /* iOS wants its own question inside the tap, so that comes first */
 const D=window.DeviceMotionEvent;let res='granted',P=null;
 if(!D){motion='none';return}
 if(D.requestPermission){P=D.requestPermission().catch(()=>{try{return parent.DeviceMotionEvent.requestPermission()}catch{return'denied'}}).catch(()=>'denied')}
 motion='asking';listen();
 let shelf='unknown';
 try{shelf=await Promise.race([Arcade.motion(false),new Promise(r=>setTimeout(r,2500,'unknown'))])}catch{}
 if(shelf==='prompt'&&ask){try{sessionStorage.setItem('sp-back','1')}catch{}shelf=await Arcade.motion(true)}
 if(P)res=await P;
 listen();
 await new Promise(r=>setTimeout(r,1300));
 if(motion!=='on')motion=shelf==='unavailable'?'none':res==='denied'||shelf==='denied'?'denied':'none';
 paint(true);
}

/* ---- What to show ---- */
const motBtn=()=>motion==='denied'||motion==='none'?'<button id="mot" style="background:var(--sun)">Turn on motion</button>':'';
const mine=()=>tv?.turn?.find(t=>t.pid===me.pid);
let guard=false;
function fillZone(v){const i=el.querySelector('#zone>i');if(i)i.style.height=v*100+'%'}
function flash(){const z=el.querySelector('#zone');if(z&&!z.dataset.hold){z.classList.add('down');setTimeout(()=>z.classList.remove('down'),160)}}
const chars=sel=>`<div class="chars" role="group" aria-label="Your character">${SP.chars.map((_,i)=>`<button data-char="${i}" aria-pressed="${i===sel}" aria-label="Character ${i+1}">${SP.face(i)}</button>`).join('')}</div>`;
const bar=(btn='')=>{const t=mine()||{n:me.n,c:me.c};return`<div class="bar"><span class="dot">${SP.face(t.c)}</span><span>${SP.esc(SP.name(t.n))}</span>${btn}</div>`};
const motionNote=()=>motion==='on'?'':motion==='denied'?(flip<0?'Motion is blocked for this page. Close Safari completely, open the page again and tap Allow when it asks. Until then, swipe to swing.':'Motion is blocked for this page. Allow motion sensors in the browser\'s settings for this site, then try again. Until then, swipe to swing.'):motion==='none'?"This browser can't feel the phone move, so swipe to swing. Tap the button to try again, or open the page in Safari on an iPhone or Chrome on Android.":'';

const codeBox=()=>`<input type="text" id="cd" maxlength="5" placeholder="Code on the TV" aria-label="Code on the TV" autocomplete="off" autocapitalize="characters" value="${SP.esc(Arcade.code)}">`;
function paint(force){
 const scr=!joined?'join':editing?'edit':!net.ok&&net.ok!==null?'nonet':!tv?'notv'+(net.why||''):tv.scr==='play'?'play-'+tv.mode+'-'+!!mine()+'-'+(mine()?.n||''):tv.scr+'-'+(tv.long?1:0)+'-'+me.extra.length;
 document.getElementById('swap').hidden=joined||el.hidden;
 if(!force&&scr===view){hint();return}
 if(scr==='join'&&view==='join'&&!force)return;
 view=scr;st.hold=false;guard=false;run=null;st.live=0;modeAt=performance.now();
 el.className=scr.startsWith('play')?'play':'';
 el.style.setProperty('--pc',joined?SP.char(mine()?.c??me.c).c:'#0a8f9c');
 if(scr==='join'||scr==='edit'){
  el.innerHTML=`<div class="panel"><h2>${joined?'Your player':'Turn this phone into a controller'}</h2>
   <input type="text" id="nm" maxlength="12" placeholder="Your name" aria-label="Your name" autocomplete="off" value="${SP.esc(me.n)}">${chars(me.c)}${joined||Arcade.code.length===5?'':codeBox()}
   ${joined?`<div><p style="margin-bottom:8px">How hard do you swing?</p><div class="seg" role="group">${['Hard','Normal','Gently'].map((t,i)=>`<button data-sens="${i+1}" aria-pressed="${me.sens===i+1}">${t}</button>`).join('')}</div></div>
   ${me.extra.map((p,i)=>`<div class="bar" style="color:var(--ink)"><span class="dot">${SP.face(p.c)}</span><span>${SP.esc(p.n)}</span><button data-drop="${i}">Remove</button></div>`).join('')}
   ${me.extra.length<3?'<button id="add">Add someone who shares this phone</button>':''}<button class="main" id="done">Done</button>`
   :`<button class="main" id="join">${back?'Motion is on. Tap to join':'Join the game'}</button><p>Your browser may ask to use motion. Allow it so the game can feel your swing.</p>`}</div>`;
 }else if(scr==='nonet')el.innerHTML=bar()+`<div class="panel"><h2>Can't reach the TV</h2><p>This browser can't connect to other devices. Open the page in Safari or Chrome.</p></div>`;
 else if(scr.startsWith('notv'))el.innerHTML=bar('<button id="edit">Edit player</button>')+`<div class="panel"><h2>${net.why==='notv'?'No game with that code':'Connecting to the TV'}</h2><p>${net.why==='notv'?'Check the code on the TV, or scan it again. This phone keeps trying.':'This takes a few seconds. If it goes on, put the phone and the TV on the same Wi-Fi.'}</p>${codeBox()}<p>${motionNote()}</p></div>`;
 else if(tv.scr==='lobby')el.innerHTML=bar('<button id="edit">Edit player</button>')+`<div class="panel"><h2>Pick a sport</h2><div class="pick">${SP.list.map(s=>`<button data-go="${s.id}" style="background:var(--mist)">${s.art}${s.name}</button>`).join('')}</div><div class="seg" style="grid-template-columns:1fr 1fr"><button data-len="0" aria-pressed="${!tv.long}">Quick game</button><button data-len="1" aria-pressed="${!!tv.long}">Full game</button></div><p>${motionNote()||'Hold the phone tightly and check there is space around you.'}</p>${feelBar()}${motBtn()}</div>`;
 else if(tv.scr==='end'||tv.scr==='wait')el.innerHTML=bar()+`<div class="panel"><h2>${tv.scr==='end'?'Good game!':'Paused'}</h2>${tv.scr==='end'?'<button class="main" data-nav="again">Play again</button>':'<p>Waiting for a player to come back.</p>'}<button data-nav="other" style="background:var(--mist)">Choose another sport</button></div>`;
 else{
  const quit='<button id="quitp">Quit</button>',m=tv.mode,hold=(h,p)=>`<div id="zone" data-hold="1"><i></i><h2>${h}</h2><p>${p}</p></div>`;
  const range=(i,l)=>`<label><span>${l}</span><input type="range" data-aim="${i}" min="-1" max="1" step="0.02" value="${st.aim[i]}"></label>`;
  let b;
  if(!mine())b=`<div id="zone"><h2>Watch the TV</h2><p id="ph"></p></div>`;
  else if(m==='throw')b=range(0,'Where to stand')+range(1,'Where to aim')+(motion==='on'?hold('Hold, swing, let go','Hold here, swing your arm like a real bowl, and lift your thumb as it comes forward. Or just swing and stop.'):hold('Swipe up to bowl','A faster swipe is a faster ball. Swipe at an angle to add spin.'));
  else if(m==='golf')b=range(1,'Where to aim')+(motion==='on'?hold('Hold, swing, let go','Lift your thumb as the club comes through, or just swing and stop. Match the line on the TV.'):hold('Swipe up to swing','A faster swipe hits further. Match the line on the TV.'));
  else if(m==='box')b=`<div id="zone" data-hold="1"><h2>${motion==='on'?'Punch!':'Tap to punch'}</h2><p>${motion==='on'?'Jab with the phone. Rest your thumb here to guard. Tilt left or right to dodge.':'Tap here to punch.'}</p></div>${motion==='on'?'':'<div class="two"><button data-lean="-1">Dodge left</button><button data-lean="1">Dodge right</button><button id="grd" style="grid-column:1/3">Hold to guard</button></div>'}`;
  else b=`<div id="zone"><h2>${motion==='on'?'Swing the phone':'Swipe or tap to swing'}</h2><p id="ph"></p></div>`;
  el.innerHTML=bar(quit)+b+(mine()?feelBar()+motBtn():'');
  wire(m);
 }
 hint();push(true);
}
function hint(){const h=el.querySelector('#ph');if(h)h.textContent=mine()?tv.hint||'Get ready':tv?.turn?.length?tv.turn.map(t=>SP.name(t.n)).join(' and ')+(tv.turn.length>1?' are playing.':' is up.'):''}

/* ---- Touch: the hold button, and swipes for phones that can't feel movement ---- */
function wire(m){
 const z=el.querySelector('#zone');if(!z||!mine())return;
 let s=null,path=[];
 z.onpointerdown=e=>{z.setPointerCapture(e.pointerId);SP.audio();s=[e.clientX,e.clientY];path=[[e.timeStamp,...s]];
  if(z.dataset.hold){z.classList.add('down');
   if(m==='box'){if(motion==='on'){guard=true;st.hold=true;push(true)}else act('swing',.6)}
   else{peak=[];st.hold=true;st.live=0;push(true)}}
 };
 z.onpointermove=e=>{if(s){path.push([e.timeStamp,e.clientX,e.clientY]);while(path.length>2&&e.timeStamp-path[0][0]>160)path.shift()}};
 z.onpointerup=z.onpointercancel=e=>{
  if(!s)return;s=null;z.classList.remove('down');
  const a=path[0],b=[e.timeStamp,e.clientX,e.clientY],dt=Math.max(16,b[0]-a[0]),dx=b[1]-a[1],dy=b[2]-a[2],speed=Math.hypot(dx,dy)/dt;
  st.hold=false;guard=false;const live=arm();st.live=0;fillZone(0);
  if(e.type==='pointercancel'){push(true);return}
  if(m==='box'){push(true);return}
  if(m==='throw'||m==='golf'){
   if(motion==='on'&&live>.12)act('swing',live,st.tilt);
   else if(speed>.35&&dy<0)act('swing',clamp((speed-.2)/2.6,.1,1),clamp(dx/Math.max(40,-dy)*1.2,-1,1));
   else{push(true);const p=z.querySelector('p');p.textContent=motion==='on'?'No swing felt. Keep your thumb down while your arm moves, then lift it.':'Swipe up in one quick move.'}
  }else act('swing',speed>.35?clamp(speed/2.6,.3,1):.6,0);
 };
 el.querySelectorAll('[data-lean]').forEach(b=>{b.onpointerdown=()=>{st.tilt=+b.dataset.lean;push(true)};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{st.tilt=0;push(true)}});
 const g=el.querySelector('#grd');if(g){g.onpointerdown=()=>{st.hold=true;push(true)};g.onpointerup=g.onpointercancel=g.onpointerleave=()=>{st.hold=false;push(true)}}
}
let typing=false;
el.addEventListener('input',e=>{
 if(e.target.id==='cd'){typing=true;if(Arcade.setCode(e.target.value))e.target.blur()}
 if(e.target.id==='nm'){typing=true;me.n=e.target.value;keep();push()}
 if(e.target.dataset.aim){st.aim=[...st.aim];st.aim[e.target.dataset.aim]=+e.target.value;push()}
});
el.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.char){me.c=+d.char;keep();paint(true);push(true)}
 if(d.sens){me.sens=+d.sens;keep();paint(true)}
 if(d.drop){me.extra.splice(d.drop,1);keep();paint(true)}
 if(b.id==='add'){const used=[me.c,...me.extra.map(p=>p.c)];me.extra.push({n:'Player '+(me.extra.length+2),c:[0,1,2,3,4,5,6,7].find(c=>!used.includes(c))});keep();paint(true)}
 if(b.id==='mot'){startMotion(true);b.textContent='Checking…'}
 if(b.id==='edit'){editing=true;paint(true)}
 if(b.id==='done'){editing=false;paint(true)}
 if(b.id==='join'){
  if(Arcade.code.length!==5){el.querySelector('#cd')?.focus();return}
  joined=true;SP.audio();try{navigator.wakeLock?.request('screen').then(l=>lock=l,()=>{})}catch{}
  Arcade.room(onRoom);startMotion(true);push(true);paint(true);
 }
 if(d.go)nav('go',d.go);if(d.len)nav('len',+d.len);if(d.nav)nav(d.nav);
 if(b.id==='quitp'){if(b.dataset.sure)nav('other');else{b.dataset.sure=1;b.textContent='Tap again to quit';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Quit'}},2500)}}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&joined)try{navigator.wakeLock?.request('screen').catch(()=>{})}catch{}});

function onRoom(r){
 net=r;
 const tvs=r.peers.filter(p=>!p.me&&p.data?.role==='tv').map(p=>p.data).sort((a,b)=>(b.since||0)-(a.since||0));
 tv=tvs[0]||null;
 const echo=tv?.echo?.[me.pid];
 if(echo&&echo===pingAt&&!rtts.includes(echo)){rtts.push(echo);const w=clamp((performance.now()-echo)/2000,.01,.35);lag=Math.round((lag*.6+w*.4)*100)/100;if(rtts.length>4)rtts.shift()}
 const f=tv?.fx;
 if(f&&f.n!==lastFx){if(lastFx!==null&&(!f.pid||f.pid===me.pid)){navigator.vibrate?.(f.k==='bad'?[60,40,60]:f.k==='good'?[30,30,90]:45);SP.sfx[f.k]?.()}lastFx=f.n}
 paint();
}
SP.pad={show(){el.hidden=false;paint(true)},feel:(a,r,t,g)=>{if(g)grav=g;motion='on';feel(a,r,t)},get state(){return{motion,tv,st,lag}}};
}
