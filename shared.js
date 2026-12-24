/* Used by both the TV and the phone: characters, sports, small helpers.
   How the two talk: each page keeps one small object up to date for the others (Arcade.room).
   Phone: {role:'pad',pid,pl:[{n,c}],act:{n,k,p,s},aim:[x,a],tilt,hold,live,nav:{n,k,v},ping,lag}
   TV:    {role:'tv',scr,sport,mode,turn:[{pid,n,c}],hint,long,fx:{n,pid,k},echo:{pid:ping}}
   act.n, nav.n and fx.n are counters, so an update that arrives twice acts once. */
{
SP.esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
SP.name=s=>String(s??'').replace(/[^\p{L}\p{N} .'-]/gu,'').trim().slice(0,12)||'Player';
SP.clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number(v)||0));
SP.chars=[
 {c:'#ff5a1f',skin:'#ffd3ad',hair:'#4a2a18',h:'short'},{c:'#1f8fff',skin:'#b97a50',hair:'#1c1410',h:'curl'},
 {c:'#ffc400',skin:'#f3b98c',hair:'#8a3b12',h:'bun'},{c:'#e0358b',skin:'#8a5233',hair:'#1a1010',h:'long'},
 {c:'#21a35a',skin:'#ffdcc0',hair:'#e0a030',h:'spike'},{c:'#7a48d8',skin:'#d99c6c',hair:'#2b1a3a',h:'cap'},
 {c:'#14213d',skin:'#f0c09a',hair:'#b8b8c4',h:'short'},{c:'#0fb5b5',skin:'#6e4128',hair:'#140c0a',h:'bun'}];
SP.char=i=>SP.chars[(Number(i)|0)%8]||SP.chars[0];
SP.face=i=>{const k=SP.char(i),H={short:'M20 44C18 14 82 14 80 44C70 30 34 28 20 44Z',curl:'M16 50C8 14 92 14 84 50C80 32 24 32 16 50Z',bun:'M50 4a13 13 0 1 1-.1 0ZM20 44C18 14 82 14 80 44C66 26 40 26 20 44Z',long:'M14 84C8 12 92 12 86 84L76 84C80 40 70 34 50 34C30 34 20 40 24 84Z',spike:'M18 46L22 16L36 24L48 8L58 22L76 14L82 46C70 30 34 30 18 46Z',cap:'M18 42C18 10 82 10 82 42L96 46L96 50L18 46Z'}[k.h];
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${k.c}" d="M18 100C18 78 82 78 82 100Z"/><circle cx="50" cy="52" r="32" fill="${k.skin}"/><path fill="${k.h==='cap'?k.c:k.hair}" d="${H}"/><circle cx="39" cy="54" r="4.5" fill="#14213d"/><circle cx="61" cy="54" r="4.5" fill="#14213d"/><path d="M39 66Q50 76 61 66" stroke="#14213d" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`};
const art={
 bowling:'<circle cx="42" cy="46" r="26" fill="#7a48d8"/><circle cx="36" cy="34" r="4" fill="#14213d"/><circle cx="47" cy="32" r="4" fill="#14213d"/><circle cx="43" cy="42" r="4" fill="#14213d"/><path d="M92 72C80 52 92 38 90 24a9 9 0 0 1 18 0C106 38 118 52 106 72Z" fill="#fff" stroke="#14213d" stroke-width="3"/><path d="M90.500 30h17M91 36h16" stroke="#ff5a1f" stroke-width="4"/>',
 tennis:'<ellipse cx="52" cy="30" rx="26" ry="23" fill="#fff" stroke="#ff5a1f" stroke-width="7" transform="rotate(-30 52 30)"/><path d="M36 15L68 45M30 28L54 50M50 9L75 33M70 14L34 47M76 28L48 52M56 8L29 34" stroke="#14213d" stroke-width="1.500"/><path d="M68 50L88 72" stroke="#14213d" stroke-width="9" stroke-linecap="round"/><circle cx="106" cy="24" r="12" fill="#c6e821"/><path d="M97 17Q106 24 98 32M115 16Q106 24 115 32" stroke="#fff" stroke-width="2.500" fill="none"/>',
 baseball:'<path d="M22 70L30 62L88 8Q98 2 103 9Q107 16 98 22L36 68L28 76Z" fill="#d98a45" stroke="#14213d" stroke-width="3"/><circle cx="104" cy="54" r="16" fill="#fff" stroke="#14213d" stroke-width="3"/><path d="M93 44Q101 54 94 65M115 44Q107 54 114 65" stroke="#ff3b2f" stroke-width="3" fill="none"/>',
 golf:'<path d="M10 72Q70 48 130 72Z" fill="#21a35a"/><path d="M82 62V8" stroke="#14213d" stroke-width="4"/><path d="M82 8L114 18L82 30Z" fill="#ff5a1f"/><circle cx="42" cy="58" r="8" fill="#fff" stroke="#14213d" stroke-width="2.500"/>',
 boxing:'<path d="M36 64V52C22 46 22 14 50 12C78 10 86 24 82 42C80 52 74 54 70 56V64Z" fill="#ff3b2f" stroke="#14213d" stroke-width="3"/><path d="M78 44C96 46 96 28 82 28" fill="#ff3b2f" stroke="#14213d" stroke-width="3"/><rect x="33" y="62" width="40" height="12" rx="4" fill="#fff" stroke="#14213d" stroke-width="3"/><path d="M104 14L112 6M108 30H122M104 46L114 54" stroke="#ffb400" stroke-width="6" stroke-linecap="round"/>'};
SP.list=[['bowling','Bowling','Take turns, up to 4'],['tennis','Tennis','One phone each, up to 4'],['baseball','Home runs','Take turns, up to 4'],['golf','Golf','Take turns, up to 4'],['boxing','Boxing','1 on 1, one phone each']]
 .map(([id,name,sub])=>({id,name,sub,art:`<svg viewBox="0 0 134 80" aria-hidden="true">${art[id]}</svg>`}));
let ac;
SP.quiet=false;
SP.audio=()=>{try{ac=ac||new(window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch{}return ac};
/* One short synth note, or filtered noise when f is 0 */
SP.tone=(f,d=.12,{type='sine',v=.2,to=f,at=0,band=1500,q=.8}={})=>{
 if(SP.quiet||!SP.audio()||ac.state!=='running')return;
 const t=ac.currentTime+at,g=ac.createGain();let s;
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);
 if(f){s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);s.connect(g)}
 else{const n=ac.sampleRate*d|0,b=ac.createBuffer(1,Math.max(1,n),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  s=ac.createBufferSource();s.buffer=b;const w=ac.createBiquadFilter();w.type='bandpass';w.frequency.value=band;w.Q.value=q;s.connect(w);w.connect(g)}
 g.connect(ac.destination);s.start(t);s.stop(t+d);
};
SP.sfx={
 hit:()=>{SP.tone(0,.07,{v:.5,band:2200});SP.tone(420,.1,{type:'triangle',v:.4,to:160})},
 crack:()=>{SP.tone(0,.1,{v:.9,band:1400});SP.tone(900,.08,{type:'square',v:.12,to:300})},
 whoosh:()=>SP.tone(0,.22,{v:.18,band:700,q:1.5}),
 pin:()=>{SP.tone(0,.08,{v:.4,band:1700+Math.random()*900,q:4});SP.tone(700+Math.random()*500,.09,{type:'triangle',v:.12,to:300})},
 thud:()=>SP.tone(140,.2,{v:.5,to:50}),
 punch:()=>{SP.tone(0,.09,{v:.8,band:500});SP.tone(170,.14,{v:.5,to:60})},
 block:()=>SP.tone(0,.07,{v:.35,band:300}),
 bounce:()=>SP.tone(260,.07,{v:.18,to:140}),
 cup:()=>[0,.07,.13].forEach((a,i)=>SP.tone(900-i*180,.06,{type:'triangle',v:.25,at:a})),
 splash:()=>SP.tone(0,.6,{v:.4,band:900,q:.5}),
 bell:()=>{SP.tone(880,.9,{type:'triangle',v:.3});SP.tone(1320,.7,{v:.12})},
 cheer:(v=.3)=>{SP.tone(0,1.7,{v,band:1100,q:.6});SP.tone(0,1.2,{v:v*.7,band:1900,q:.8,at:.12})},
 good:()=>[523,659,784,1047].forEach((f,i)=>SP.tone(f,.22,{type:'triangle',v:.2,at:i*.09})),
 bad:()=>[330,262].forEach((f,i)=>SP.tone(f,.26,{type:'triangle',v:.18,at:i*.16})),
 tick:()=>SP.tone(700,.05,{type:'triangle',v:.15}),
};
}
SP.QR=text=>{const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
 return`<svg viewBox="-2 -2 ${n+4} ${n+4}" role="img" aria-label="QR code that opens Swing Party on a phone" shape-rendering="crispEdges"><path fill="#14213d" d="${d}"/></svg>`};
