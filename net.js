// How the pages talk to each other.
// Local (START.bat / PHONES.bat): signalling through server.js, as before.
// Online (address with #r=room&k=key): PeerJS only introduces the phones. Picture and buttons go straight between them, encrypted (WebRTC).
const Net=(()=>{
const h=new URLSearchParams(location.hash.slice(1));let room=h.get('r'),key=h.get('k');
try{if(room){sessionStorage.sh_r=room;sessionStorage.sh_k=key}else if(sessionStorage.sh_r){room=sessionStorage.sh_r;key=sessionStorage.sh_k}}catch(e){}
if(h.get('r'))history.replaceState(null,'',location.pathname+location.search); // the secret does not stay in the address bar
let online=!!room,ID='sh-'+room+'-car',relay=false;const wait=t=>new Promise(r=>setTimeout(r,t));
const opts=()=>Object.assign({debug:0},relay?{}:{config:{iceServers:[]}},window.PEER_OPTS||{});
const tune=pc=>pc.getSenders().forEach(s=>{if(!s.track||s.track.kind!='video')return;s.track.contentHint='motion';const p=s.getParameters();if(p.encodings&&p.encodings[0]){p.encodings[0].maxBitrate=5e6;p.degradationPreference='maintain-framerate';s.setParameters(p).catch(()=>{})}});
const post=(to,o)=>fetch('/sig?to='+to,{method:'POST',body:JSON.stringify(o)}).catch(()=>{});
const iced=me=>new Promise(r=>{if(me.iceGatheringState=='complete')r();me.onicegatheringstatechange=()=>me.iceGatheringState=='complete'&&r();setTimeout(r,1500)});
let out=null; // sends to the other side
const send=o=>{if(out)try{out(o)}catch(e){}};

/* the page with the camera and the game */
function car({stream,onMsg,onState,onDrop}){
  if(!online){let pc,dc;const call=async sid=>{if(pc)pc.close();const me=pc=new RTCPeerConnection();onState('מתחבר');dc=me.createDataChannel('g',{ordered:true});dc.onmessage=e=>onMsg(JSON.parse(e.data));dc.onclose=()=>onDrop();out=o=>dc.readyState=='open'&&dc.send(JSON.stringify(o));
      stream.getTracks().forEach(t=>me.addTrack(t,stream));tune(me);me.onconnectionstatechange=()=>{if(me===pc)onState({connected:'מחובר',disconnected:'נותק',failed:'נכשל'}[me.connectionState]||'מתחבר')};
      await me.setLocalDescription(await me.createOffer());await iced(me);post('view',{sid,offer:me.localDescription})};
    (async function poll(){try{for(const m of await(await fetch('/sig?to=car')).json()){if(m.hello)await call(m.hello);if(m.answer&&pc&&pc.signalingState=='have-local-offer')await pc.setRemoteDescription(m.answer)}}catch(e){}setTimeout(poll,400)})();return}
  let peer,view=null,viewCall=null;
  const open=()=>{peer=new Peer(ID,opts());
    peer.on('open',()=>onState('ממתין לטלפון השני'));
    peer.on('disconnected',()=>setTimeout(()=>{if(!peer.destroyed)peer.reconnect()},1500));
    peer.on('error',e=>{if(e.type=='unavailable-id'||e.type=='network'||e.type=='server-error'||e.type=='socket-error'){onState('מנסה שוב');peer.destroy();setTimeout(open,2500)}});
    peer.on('connection',c=>{let role='';const t=setTimeout(()=>role||c.close(),6000); // whoever does not show the key is closed
      c.on('data',m=>{if(!role){if(!m||m.k!==key)return c.close();clearTimeout(t);role=m.role;
          if(role=='view'){if(view&&view!==c){const v=view;try{v.send({bye:1})}catch(e){}setTimeout(()=>v.close(),400)}view=c;out=o=>c.open&&c.send(o);if(viewCall)viewCall.close();viewCall=peer.call(c.peer,stream);setTimeout(()=>viewCall&&viewCall.peerConnection&&tune(viewCall.peerConnection),1200);onState('מחובר')}
          c.send({hi:1});return}
        if(m.ping)return c.send({pong:m.ping,v:!!view});onMsg(m,role)});
      c.on('close',()=>{if(c===view){view=null;out=null;onState('נותק');onDrop()}})})};
  open()}

/* a page that joins the car page: the player's phone (view) or the computer that hears the remote (btn) */
function join(role,{video,onMsg,onState}){
  if(!online){let pc,sid,t0=0;const hello=()=>{sid=Math.random().toString(36).slice(2);t0=Date.now();post('car',{hello:sid});onState('try')};hello();
    const offer=async o=>{if(pc)pc.close();const me=pc=new RTCPeerConnection();me.ontrack=e=>{video.srcObject=e.streams[0];if(e.receiver&&'playoutDelayHint'in e.receiver)e.receiver.playoutDelayHint=0;video.play().catch(()=>{})};me.ondatachannel=e=>{const d=e.channel;out=x=>d.readyState=='open'&&d.send(JSON.stringify(x));d.onmessage=m=>onMsg(JSON.parse(m.data));onState('on')};
      await me.setRemoteDescription(o);await me.setLocalDescription(await me.createAnswer());await iced(me);post('car',{answer:me.localDescription})};
    (async function poll(){try{for(const m of await(await fetch('/sig?to=view')).json())if(m.offer&&m.sid===sid)await offer(m.offer)}catch(e){}if((!pc||pc.connectionState!='connected')&&Date.now()-t0>7000)hello();setTimeout(poll,400)})();return{relay(){}}}
  let peer,last=0,gen=0;
  const go=async()=>{const me=++gen;out=null;onState('try');if(peer)peer.destroy();const my=peer=new Peer(opts());let ok=false,missing=false,conn;last=Date.now();
    my.on('call',c=>{if(me!==gen||c.peer!==ID||role!='view')return;c.answer();c.on('stream',s=>{if(video.srcObject===s)return;video.srcObject=s;const r=c.peerConnection.getReceivers()[0];if(r&&'playoutDelayHint'in r)r.playoutDelayHint=0;video.play().catch(()=>{})})});
    my.on('error',e=>{if(e.type=='peer-unavailable')missing=true});
    my.on('open',()=>{if(me!==gen||conn)return;conn=my.connect(ID,{reliable:true,serialization:'json'});conn.on('open',()=>conn.send({k:key,role}));
      conn.on('data',m=>{if(me!==gen)return;last=Date.now();if(m.hi){ok=true;out=o=>conn.open&&conn.send(o);onState('on');return}if(m.bye){gen++;out=null;if(video)video.srcObject=null;setTimeout(()=>my.destroy(),200);onState('moved');return}onMsg(m)});conn.on('close',()=>{if(me===gen)last=0})});
    // watch: nothing heard for a while = start over
    for(let i=0;me===gen;i++){await wait(1000);if(me!==gen)return;if(ok)send({ping:Date.now()});if(missing){onState('nocar');await wait(1500);return me===gen&&go()}
      if(Date.now()-last>(ok?6000:14000)){onState(ok?'try':'blocked');return go()}}};
  go();return{relay(){relay=true;go()}}}
const room16=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
return{car,join,send,get online(){return online},make(){room=room16();key=room16();online=true;ID='sh-'+room+'-car';try{sessionStorage.sh_r=room;sessionStorage.sh_k=key}catch(e){}return{room,key}},get room(){return room},get key(){return key}}})();
