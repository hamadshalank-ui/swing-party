/* Connects the big screen and the phones directly to each other, with no account.
   The big screen makes a short code. Its QR code is this site's address with #CODE on the end.
   PeerJS's free public server only introduces the devices; the game data then goes straight between them.
     Arcade.room(fn)    fn({ok,connected,why,peers:[{peer,me,data}]}) on every change
     Arcade.share(obj)  this device's whole current state, sent to the other side
     Arcade.save(obj), Arcade.score(n), Arcade.ready(fn)   progress, kept in this browser */
window.Arcade=(()=>{
  const LETTERS='ABCDEFGHJKLMNPRSTUVWXYZ',PRE='swing-party-game-',KEY='swing-party';
  const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
  const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>LETTERS[n%LETTERS.length]).join('');
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  let fn=()=>{},host=false,peer=null,mine=null,up=false,why='',code=clean(location.hash.slice(1)),started=false,taken=0;
  const conns=new Map();
  const tell=()=>fn({ok:why!=='blocked'&&why!=='old',connected:up,why,peers:[...conns].filter(([,c])=>c.open&&c.data).map(([k,c])=>({peer:k,me:false,data:c.data}))});
  const send=c=>{if(c.open&&mine)try{c.link.send(mine)}catch{}};
  function add(link){
    const c={link,open:false,data:null,seen:Date.now()};conns.set(link.connectionId,c);
    link.on('open',()=>{c.open=true;c.seen=Date.now();why='';send(c);tell()});
    link.on('data',d=>{if(!d||typeof d!=='object'||(d.role==='tv')===host)return;c.data=d;c.seen=Date.now();tell()});
    const gone=()=>{if(conns.get(link.connectionId)===c){conns.delete(link.connectionId);tell()}};
    link.on('close',gone);link.on('error',gone);
  }
  function call(){
    if(host||!peer||peer.destroyed||peer.disconnected||code.length!==5)return;
    for(const[k,c]of conns)if(c.open||Date.now()-c.seen<15000)return;else{conns.delete(k);try{c.link.close()}catch{}}
    add(peer.connect(PRE+code,{reliable:true,serialization:'json'}));
  }
  function connect(){
    if(!window.Peer){why='blocked';return tell()}
    if(peer)try{peer.destroy()}catch{}
    if(host&&!code)code=fresh();
    if(host){try{sessionStorage.setItem(KEY+'-code',code)}catch{}Arcade.onCode(code)}
    const p=peer=host?new Peer(PRE+code,window.SP_PEER||{}):new Peer(window.SP_PEER||{});
    p.on('open',()=>{up=true;why='';taken=0;tell();call()});
    p.on('connection',l=>add(l));
    p.on('disconnected',()=>{if(p===peer){up=false;tell()}});
    p.on('error',e=>{
      if(p!==peer)return;
      if(e.type==='peer-unavailable'){why='notv';conns.clear();tell()}
      /* after a reload the old name is held for a few seconds, so try it again before taking a new one */
      else if(e.type==='unavailable-id'){if(++taken>8){code='';taken=0}setTimeout(connect,taken?2000:0)}
      else if(e.type==='browser-incompatible'){why='old';tell()}
      else{up=false;why='offline';tell()}
    });
  }
  /* Keeps things alive: reconnects to the introducing server, redials the big screen, drops phones that went silent */
  setInterval(()=>{
    if(!started||!peer)return;
    if(peer.destroyed){if(!taken)connect();return}
    if(peer.disconnected)try{peer.reconnect()}catch{connect()}
    let cut=false;for(const[k,c]of conns)if(c.open&&Date.now()-c.seen>7000){conns.delete(k);cut=true;try{c.link.close()}catch{}}
    if(cut)tell();
    if(host){if(conns.size)for(const c of conns.values())send(c)}else call();
  },2500);
  addEventListener('pagehide',()=>{try{peer?.destroy()}catch{}});
  addEventListener('pageshow',e=>{if(e.persisted&&started)connect()});
  addEventListener('hashchange',()=>{const c=clean(location.hash.slice(1));if(c&&c!==code)location.reload()});
  return{
    get code(){return code},onCode(){},
    setCode(c){code=clean(c);history.replaceState(null,'','#'+code);if(started){conns.clear();why='';call()}return code.length===5},
    link:c=>location.origin+location.pathname+'#'+c,
    ready:f=>setTimeout(()=>f({save:read(KEY+'-save'),best:read(KEY+'-best')})),
    save:v=>write(KEY+'-save',v),score:n=>write(KEY+'-best',Math.max(n,read(KEY+'-best')||0)),exit(){},
    share(v){mine=v;host=v?.role==='tv';if(started)for(const c of conns.values())send(c)},
    room(f){fn=f;if(started)return tell();started=true;
      if(host){let old='';try{old=clean(sessionStorage.getItem(KEY+'-code'))}catch{}code=old||fresh()}
      connect()},
    motion:()=>Promise.resolve('unknown')};
})();
