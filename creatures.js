const GLB_PARTS={"m-old.glb":2,"m-purple.glb":2,"m-teal.glb":1};
// Realistic monsters: textured GLB + flat skeleton (made by monsters-design/rig.py), all motion is computed here.
// Same interface as the old monsters.js. Pose frame: origin = middle of the top edge of the box side that faces the car, x right, y up, z out. cm.
const Mon=(()=>{
const Y=V(0,1,0),HW=3.4,S=Math.sin,Q=()=>new THREE.Quaternion(),E=(x,y,z,o='YXZ')=>Q().setFromEuler(new THREE.Euler(x,y,z,o)),ss=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const pulse=(t,a,b,r=.6)=>ss((t-a)/r)*ss((b-t)/r);
// joints in model units, same numbers as rig.py turned to x right, y up, z front
// palm = palm direction in the rest pose, tw = how much the forearm follows the hand's twist, bz = belly front (cm from the hips), lie = hip height when lying
const TYPES=[{file:'m-teal.glb',s:11.5,col:[1.28,1.43,1.46],palm:[-.35,0,-1],tw:0,bz:3,lie:2.3,eyes:[[.003,.358,.1385,.0405]],iris:['#ff9a2e','#a33c08'],lid:'#3c6a62',
 J:{hip:[.12,-.207,-.04],knee:[.145,-.315,0],ankle:[.168,-.43,-.035],shoulder:[.186,.129,-.017],elbow:[.29,-.026,-.075],wrist:[.332,-.129,.043],knuckle:[.34,-.2,.075],tip:[.345,-.285,.12],waist:[0,-.02,-.04],neck:[0,.16,-.03]}},
 {file:'m-purple.glb',s:11.5,open:.3,lx:2.1,col:[1.12,1.15,1.25],palm:[0,0,1],tw:.8,bz:3.1,lie:2.3,eyes:[[-.066,.313,.163,.033],[.067,.313,.163,.033],[-.002,.326,.187,.031]],iris:['#c8b552','#5d5a1c'],lid:'#7d5a92',
 J:{hip:[.115,-.22,-.065],knee:[.13,-.325,-.03],ankle:[.13,-.425,-.07],shoulder:[.185,.13,-.06],elbow:[.262,-.03,-.055],wrist:[.325,-.125,.05],knuckle:[.332,-.19,.075],tip:[.335,-.285,.1],waist:[0,-.04,-.06],neck:[0,.15,-.05]}},
 {file:'m-old.glb',s:11.5,col:[1.35,1.35,1.35],open:.1,palm:[-.8,0,-.6],tw:.5,bz:2.1,lie:1.75,eyes:[[-.051,.369,.08,.027],[.051,.369,.08,.027]],iris:['#86aed2','#2c4f74'],lid:'#b98a78',
 J:{hip:[.075,-.13,-.05],knee:[.1,-.275,-.04],ankle:[.1,-.44,-.07],shoulder:[.155,.17,-.07],elbow:[.203,.02,-.085],wrist:[.265,-.085,-.015],knuckle:[.275,-.17,0],tip:[.28,-.285,-.01],waist:[0,-.06,-.07],neck:[0,.215,-.05]}}];
let ready=[];
function eyeTex(c1,c2){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle='#e9dccb';g.fillRect(0,0,512,512);
  for(let i=0;i<90;i++){const a=i*2.4;g.strokeStyle=`rgba(170,40,30,${.12+.2*Math.abs(S(i*7))})`;g.lineWidth=1+Math.abs(S(i))*1.2;g.beginPath();let r=250,b=a;g.moveTo(256+Math.cos(b)*r,256+S(b)*r);while(r>150+40*Math.abs(S(i*3))){r-=12;b+=S(i*5+r)*.05;g.lineTo(256+Math.cos(b)*r,256+S(b)*r)}g.stroke()}
  let r=g.createRadialGradient(256,256,30,256,256,142);r.addColorStop(0,c1);r.addColorStop(.6,c1);r.addColorStop(.9,c2);r.addColorStop(1,'#1d0d05');g.fillStyle=r;g.beginPath();g.arc(256,256,142,0,7);g.fill();
  for(let i=0;i<260;i++){const a=i*.02417*1.0+S(i*9)*.02,l=60+70*Math.abs(S(i*3.3));g.strokeStyle=i%2?'rgba(255,220,120,.28)':'rgba(70,20,0,.3)';g.lineWidth=1.6;g.beginPath();g.moveTo(256+Math.cos(a)*56,256+S(a)*56);g.lineTo(256+Math.cos(a+S(i)*.05)*(56+l*.62),256+S(a+S(i)*.05)*(56+l*.62));g.stroke()}
  g.fillStyle='#050304';g.beginPath();g.arc(256,256,60,0,7);g.fill();const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function lidTex(col){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,256,128);for(let i=0;i<13;i++){g.strokeStyle=i%2?'rgba(10,25,24,.4)':'rgba(190,215,190,.18)';g.lineWidth=2;g.beginPath();for(let x=0;x<=256;x+=8)g.lineTo(x,i*10+S(x*.05+i)*3);g.stroke()}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
async function load(){const L=new THREE.GLTFLoader();ready=await Promise.all(TYPES.map(async t=>{const gl=await new Promise((a,b)=>{const n=typeof GLB_PARTS=='undefined'?0:GLB_PARTS[t.file];if(!n)return L.load(t.file,a,null,b);Promise.all([...Array(n).keys()].map(i=>fetch(t.file+'.'+i).then(r=>{if(!r.ok)throw Error(t.file);return r.arrayBuffer()}))).then(p=>new Blob(p).arrayBuffer()).then(z=>L.parse(z,'',a,b)).catch(b)}),o={t,W:gl.scene,B:{}};
  gl.scene.updateMatrixWorld(true);gl.scene.traverse(n=>{if(n.isBone){o.B[n.name]={b:n,p:n.position.clone(),q:n.quaternion.clone()}}if(n.isSkinnedMesh){o.mesh=n;n.frustumCulled=false;n.castShadow=n.receiveShadow=true;const m=n.material;m.color.setRGB(...t.col);m.metalness=0;m.metalnessMap=null;m.envMapIntensity=1;m.roughness=.95;if(m.normalScale)m.normalScale.set(1.25,1.25);if(m.map)m.map.anisotropy=8}});
  const j={};for(const k in t.J){const v=t.J[k];j[k]=v[0]?[V(-v[0],v[1],v[2]),V(...v)]:V(...v)}o.J=j;
  const lens=(a,b,c)=>[j[a][1].distanceTo(j[b][1]),j[b][1].distanceTo(j[c][1])];o.arm=lens('shoulder','elbow','wrist');o.leg=lens('hip','knee','ankle');o.AN=(.5+t.J.ankle[1])*t.s;o.FH=(.5+t.J.hip[1])*t.s;o.dl=(o.leg[0]+o.leg[1]-.232)*t.s;o.bz=t.bz;o.lie=t.lie;o.palm=t.palm;o.tw=t.tw;
  o.eyes=t.eyes.map(([x,y,z,r])=>{const g=new THREE.Group(),ball=new THREE.Mesh(new THREE.SphereGeometry(r,32,24),new THREE.MeshPhysicalMaterial({map:eyeTex(...t.iris),roughness:.25,clearcoat:1,clearcoatRoughness:.03}));
    const uv=ball.geometry.attributes.uv,po=ball.geometry.attributes.position;for(let i=0;i<uv.count;i++){const X=po.getX(i)/r,Yy=po.getY(i)/r,Z=po.getZ(i)/r,a=Math.acos(clamp(Z,-1,1))/1.6,d=Math.hypot(X,Yy)||1;uv.setXY(i,.5+X/d*Math.min(a,1)*.49,.5+Yy/d*Math.min(a,1)*.49)}
    const lm=new THREE.MeshStandardMaterial({map:lidTex(t.lid),roughness:.45,side:THREE.DoubleSide}),lid=new THREE.Mesh(new THREE.SphereGeometry(r*1.05,28,14,0,Math.PI*2,0,Math.PI/2),lm),low=new THREE.Mesh(lid.geometry,lm);lid.castShadow=true;g.add(ball,lid,low);gl.scene.add(g);return{g,ball,lid,low,rest:V(x,y,z)}});return o}))}
function make(n){const o=ready[n%ready.length],F=new THREE.Group(),g=new THREE.Group();F.add(g);const s=o.t.s,P0=V(0,o.J.hip[1].y,o.J.hip[1].z);o.W.scale.setScalar(s);o.W.position.copy(P0).multiplyScalar(-s);g.add(o.W);world.add(F);
  return{F,g,o,s,m:o.mesh.material,ord:n,seq:n%ORDER.length,pt:0,k:1,blink:2,look:V(),lookT:0,away:V(),fresh:true,c:V(),H:[V(),V()],T:[V(),V()],Hq:[Q(),Q()],Tq:[Q(),Q()],cq:Q(),vy:0,jig:0,jv:0,jaw:0,lp:V()}}
// per creature: o.FH hip height when standing, o.AN ankle height, o.dl extra leg length, o.bz belly depth
// hands: p wrist, d finger direction, n palm direction. b:1 = position in the body frame (cm from the hips)
const hd=(p,d,n,b=0)=>({p,d,n,b,mix(to,k){return{p,d,n,b,to,k}}}),belly=(o,s,t,w=1)=>hd(V(s*(1.35+S(t*9)*.22*w),1.5+S(t*4.5)*.35*w,o.bz),V(-s*.95,-.2,.1),V(-s*.15,0,-1),1);
const POSES={
 sit(o,t){const w=pulse(t,2.8,5.4),k=pulse(t,7,10.2);o.hip=V(S(t*.8)*.1,1.0,-.75);o.pitch=-.1+S(t*.55)*.03;o.roll=S(t*.8)*.035;o.chest=V(.12+k*.1,S(t*.45)*.12,S(t*.8+.6)*.05-w*.06);
  o.hands=[belly(o,-1,t,k),hd(V(2.5,1.9,1.1),V(-.25,-.55,.8),V(-.1,-.9,-.4)).mix(hd(V(4.4+S(t*8)*.45,7.3,.7),V(.15+S(t*8)*.35,1,.05),V(0,.05,1)),w)];
  const a=S(t*1.7),b=S(t*1.7+2.4);o.feet=[V(-2.15,-.75-o.dl*.8+Math.max(0,a)*.7,.95+a*.45),V(2.15,-.75-o.dl*.8+Math.max(0,b)*.7,.95+b*.45)];o.fp=[-a*.4,-b*.4];o.tap=.6*(1-w)},
 lie(o,t){const d=pulse(t,4.5,7.5);o.hip=V(-1.3,o.lie,-2.6);o.roll=-1.22+S(t*1.1)*.015;o.pitch=0;o.yaw=.05;o.chest=V(.06,.05,.3+S(t*1.1)*.03);o.neck=V(0,0,.42);
  o.hands=[belly(o,-1,t*.6,.8).mix(hd(V(-3.2,5.6+S(t*3)*.2,.4),V(-.4,.8,.3),V(0,0,1)),d),hd(V(2.8,.5,-1.2),V(.45,-.05,.9),V(0,-1,0))];o.elbow=[null,V(.7,.5,-.5)];
  o.feet=[V(-4.1,2.3+Math.max(0,S(t*1.5))*.9,-1.2),V(-4.2,.9,-2.2)];o.knee=[V(0,.5,1),V(0,-.2,1)];o.free=1;o.lazy=1;o.tap=.5},
 lean(o,t,h){const w=pulse(t,4,6.6),b=S(t*1.0)*.05;o.hip=V(7.0+o.lx+b,-h+o.FH-.12,-1.0);o.roll=.17+S(t*1.0)*.015;o.yaw=-.12;o.chest=V(.05,-.1,.08+w*.05);
  o.hands=[hd(V(HW+.5,-h+5.9,-.3),V(-.1,.8,-.55),V(-1,0,0)),belly(o,1,t,1-w).mix(hd(V(11.2+o.lx,-h+9.6+S(t*7)*.5,.2),V(.3+S(t*7)*.3,1,.1),V(0,0,1)),w)];
  o.feet=[V(6.1+o.lx,-h+o.AN,-.9),V(9.0+o.lx,-h+o.AN,-.3)];o.fp=[0,-Math.max(0,S(t*5))*.35*(S(t*.8)>0?1:0)];o.floor=1;o.tap=.7},
 stand(o,t){const s=S(t*1.2),w=pulse(t,3.2,6.4,.9);o.hip=V(s*.4,o.FH-Math.abs(s)*.08+w*.06,-3.1);o.roll=-s*.05;o.yaw=S(t*.4)*.2;o.chest=V(-w*.22,S(t*.6)*.1,s*.09);o.jaw=w;o.squint=w;
  o.hands=[belly(o,-1,t,S(t*.7)>0?1:.1).mix(hd(V(-4.3,10.2,-2.6),V(-.5,.8,0),V(.2,.2,1)),w),hd(V(3.9+S(t*1.2+.5)*.15,2.6,-2.6),V(.1,-.9,.4),V(-1,-.2,-.3)).mix(hd(V(4.3,10.2,-2.6),V(.5,.8,0),V(-.2,.2,1)),w)];o.feet=[V(-1.95,o.AN,-3.0),V(1.95,o.AN,-3.0)];o.fp=[0,0];o.tap=.4},
 peek(o,t,h){const e=ss(.5+.75*S(t*.8-1.2));o.hip=V(lerp(.6,5.2,e),-h+o.FH,-10);o.roll=lerp(.02,-.14,e);o.yaw=-.1;o.chest=V(.08,-.15*e,-.12*e);o.hands=[hd(V(HW+.45,-h+8.6,-7.1),V(-.1,.5,.85),V(-1,0,0)),hd(V(lerp(3.9,8.6,e),-h+5,-9),V(0,-.6,.6),V(-.7,0,-.5))];
  o.feet=[V(lerp(.6,5.2,e)-1.9,-h+o.AN,-10),V(lerp(.6,5.2,e)+1.9,-h+o.AN+Math.abs(S(t*2.4))*.35*(e>.05&&e<.95?1:0),-10)];o.fp=[0,0];o.floor=1;o.tap=1}};
const ORDER=['sit','stand','lean','lie','peek'];
const anchor=f=>{const b=f.b;f.rot=f.side+b[3];f.anchor=(f.anchor||V()).set(0,b[2],HW).applyAxisAngle(Y,f.rot).add(V(b[0],0,b[1]))};
function place(f,b){const d=V(cam.position.x-b[0],0,cam.position.z-b[1]).applyAxisAngle(Y,-b[3]),s=Math.abs(d.x)>Math.abs(d.z);f.side=s?(d.x>0?Math.PI/2:-Math.PI/2):(d.z>0?0:Math.PI);f.b=b;anchor(f)}
// is there room on the floor beside the box, on side m (1 right, -1 left)?
const room=(f,m)=>{const p=V(m*9,0,-1-HW).applyAxisAngle(Y,f.rot).add(V(f.anchor.x,0,f.anchor.z));return boxes.every(b=>b===f.b||!b[4]||Math.hypot(b[0]-p.x,b[1]-p.z)>7.5)&&mons.every(o=>!o||o===f||!o.F.visible||Math.hypot(o.g.position.x-p.x,o.g.position.z-p.z)>7.5)};
function next(f,first){if(!first)f.seq=(f.seq+1)%ORDER.length;place(f,f.b);f.pose=ORDER[f.seq];f.mir=S(f.ord*3.7+f.seq*2.1)>0?1:-1;if((f.pose=='lean'||f.pose=='peek')&&!room(f,f.mir)){if(room(f,-f.mir))f.mir*=-1;else{f.seq=(f.seq+1)%ORDER.length;f.pose=ORDER[f.seq]}}f.pt=0;f.k=first?1:0;f.from=f.g.position.clone();f.fq=f.g.quaternion.clone()}
// first appearance: jumps out of its own box (the box hides it until it is over the edge)
function enter(f){next(f,true);f.k=0;f.fresh=false;f.from.set(f.b[0],f.b[2]*.45,f.b[1]);f.g.position.copy(f.from);f.fq.copy(E(0,f.rot,0));f.lp.copy(f.from)}
const mx=v=>{if(v)v.x*=-1;return v};
function targets(f){const c=f.o,o={FH:c.FH,AN:c.AN,dl:c.dl,bz:c.bz,lie:c.lie,lx:c.t.lx||0,roll:0,pitch:0,yaw:0,tap:0,jaw:0,squint:0,fp:[0,0],neck:V(),chest:V(),elbow:[],knee:[]};POSES[f.pose](o,f.pt,f.b[2]);
  if(f.mir<0){mx(o.hip);o.roll*=-1;o.yaw*=-1;for(const v of[o.chest,o.neck]){v.y*=-1;v.z*=-1}const mh=h=>{mx(h.p);mx(h.d);mx(h.n);if(h.to)mh(h.to)};o.hands.forEach(mh);o.hands.reverse();o.feet.forEach(mx);o.feet.reverse();o.fp=[o.fp[1],o.fp[0]];for(const k of['elbow','knee']){o[k]=[mx(o[k][1]),mx(o[k][0])]}}
  const W=v=>v.applyAxisAngle(Y,f.rot).add(f.anchor);W(o.hip);o.feet.forEach(W);for(const k of['elbow','knee'])o[k].forEach(v=>v&&v.applyAxisAngle(Y,f.rot));o.box=1;o.q=E(o.pitch,f.rot+o.yaw+(f.turn||0),o.roll);return o}
const M=new THREE.Matrix4(),basis=(a,n)=>{const x=a.clone().normalize(),y=n.clone().addScaledVector(x,-n.dot(x)).normalize();return Q().setFromRotationMatrix(M.makeBasis(x,y,x.clone().cross(y)))};
// two-bone IK in model space. returns the end point and both rotations relative to the rest pose
function ik(A,T,[l1,l2],rest,pole){const d=T.clone().sub(A),D=clamp(d.length(),Math.abs(l1-l2)+.04,(l1+l2)*.985);d.normalize();const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),el=A.clone().addScaledVector(d,x).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-x*x))),en=A.clone().addScaledVector(d,D);
  const u0=rest[1].clone().sub(rest[0]),v0=rest[2].clone().sub(rest[1]),n0=u0.clone().cross(v0),u=el.clone().sub(A),v=en.clone().sub(el),n=u.clone().cross(v);return{el,en,q1:basis(u,n).multiply(basis(u0,n0).invert()),q2:basis(v,n).multiply(basis(v0,n0).invert())}}
function setB(o,n,p,q){const b=o.B[n];b.b.position.copy(p);b.b.quaternion.copy(q).multiply(b.q)}
function update(f,dt,T,mode,wild){f.pt+=dt;const G=f.g,o3=f.o,J=o3.J,s=f.s;let o,air=0;
  if(mode=='live'){if(f.fresh)place(f,f.b);else anchor(f);if(f.pt>13)next(f);let off=Math.atan2(cam.position.x-f.b[0],cam.position.z-f.b[1])-f.rot;off=Math.atan2(S(off),Math.cos(off));f.off=Math.abs(off)>.95&&f.k==1?(f.off||0)+dt:0;if(f.off>.9){const pt=f.pt;f.seq=(f.seq+ORDER.length-1)%ORDER.length;next(f);f.pt=pt;f.off=0}
    f.turn=(f.turn||0)+(clamp(off,-.6,.6)*({sit:.45,stand:.9}[f.pose]||.1)-(f.turn||0))*(1-Math.exp(-dt*2.5));o=targets(f);f.k=Math.min(1,f.k+dt/1.15);
    if(f.k<1){const k=f.k,dn=o.hip.y<f.from.y,h=dn?1-(1-k)**3:k**3,v=dn?k**3:1-(1-k)**3;air=S(Math.PI*k);G.position.set(lerp(f.from.x,o.hip.x,h),lerp(f.from.y,o.hip.y,v)+air*2.2,lerp(f.from.z,o.hip.z,h));G.quaternion.copy(f.fq).slerp(o.q,ss(k))}else{const k=f.fresh?1:1-Math.exp(-dt*9);G.position.lerp(o.hip,k);G.quaternion.slerp(o.q,k)}}
  G.updateMatrixWorld(true);const Gq=G.quaternion,GI=Gq.clone().invert(),P0=V(0,J.hip[1].y,J.hip[1].z),toM=w=>G.worldToLocal(w).multiplyScalar(1/s).add(P0),Lw=(x,y,z)=>G.localToWorld(V(x,y,z));
  const flail=mode=='reel'?1:ss(air*1.6),sp=wild?16:8.5;
  // chest and head
  const c=o?o.chest:V(-.1+S(T*sp*.5)*.12,S(T*sp*.6)*.3,S(T*sp*.45)*.15),kk=f.fresh?1:1-Math.exp(-dt*(flail>.1?18:8));f.cq.slerp(E(c.x,c.y,c.z),kk);const cp=v=>v.clone().sub(J.waist).applyQuaternion(f.cq).add(J.waist);
  setB(o3,'body',o3.B.body.p,Q());setB(o3,'chest',cp(o3.B.chest.p),f.cq);
  const fr=f.rot===undefined?0:f.rot;
  for(let i=0;i<2;i++){const L=i?'L':'R',sd=i?1:-1;
    // hand target in model space
    const res=h=>{let p,d=h.d.clone(),n=h.n.clone();if(h.b)p=h.p.clone().multiplyScalar(1/s).add(P0);else{p=toM(h.p.clone().applyAxisAngle(Y,fr).add(f.anchor));for(const v of[d,n])v.applyAxisAngle(Y,fr).applyQuaternion(GI)}let q=basis(d,n);if(h.to){const r=res(h.to);p.lerp(r.p,h.k);p.z+=S(Math.PI*h.k)*.06;q.slerp(r.q,h.k)}return{p,q}};
    const fl={p:V(sd*(.42+S(T*sp+i*2)*.08),.2+S(T*sp*1.1+i*3)*.2,.12+S(T*sp*.9+i)*.12),q:basis(V(sd*.5,.8,.3),V(0,-.3,1))};let a=o?res(o.hands[i]):fl;if(o&&flail){a.p.lerp(fl.p,flail);a.q.slerp(fl.q,flail)}
    f.H[i].lerp(a.p,f.fresh?1:1-Math.exp(-dt*(flail>.1?24:11)));f.Hq[i].slerp(a.q,f.fresh?1:1-Math.exp(-dt*11));
    const pole=o&&o.elbow[i]&&flail<.5?o.elbow[i].clone().applyQuaternion(GI):V(sd*.75,-.45,-.6),A=cp(J.shoulder[i]),r=ik(A,f.H[i],o3.arm,[J.shoulder[i],J.elbow[i],J.wrist[i]],pole);
    setB(o3,'uarm'+L,A,r.q1);
    const h0=J.tip[i].clone().sub(J.wrist[i]),n0=V(sd*o3.palm[0],0,o3.palm[2]),hr=basis(h0,n0),free=f.Hq[i].clone().multiply(hr.clone().invert());if(o3.tw){const ax=r.en.clone().sub(r.el).normalize(),dq=free.clone().multiply(r.q2.clone().invert()),d=dq.x*ax.x+dq.y*ax.y+dq.z*ax.z,a=2*Math.atan2(d,dq.w);r.q2.premultiply(Q().setFromAxisAngle(ax,Math.atan2(S(a),Math.cos(a))*o3.tw))}setB(o3,'farm'+L,r.el,r.q2);let an=free.angleTo(r.q2);const hq=an>1.35?r.q2.clone().slerp(free,1.35/an):free;setB(o3,'hand'+L,r.en,hq);
    const kn=J.knuckle[i].clone().sub(J.wrist[i]),ax=h0.clone().cross(n0).normalize(),tap=(o?o.tap:0)*Math.max(0,S(T*6.5+i))*(S(T*.8+i*2)>0?.35:.04),cu=flail?S(T*sp*1.3+i)*.4:.05+S(T*.9+i*2)*.08+tap,fq=hq.clone().multiply(Q().setFromAxisAngle(ax,cu));setB(o3,'fing'+L,r.en.clone().add(kn.applyQuaternion(hq)),fq);
    // legs
    const ff=V(sd*(.17+S(T*sp+i*3)*.03),-.4+S(T*sp*1.1+i*3.1)*.07,.06+S(T*sp*1.1+i*3.1+1.5)*.13);let ft=o?toM(o.feet[i].clone()):ff;if(o&&flail)ft.lerp(ff,flail);f.T[i].lerp(ft,f.fresh?1:1-Math.exp(-dt*(flail>.1?24:12)));
    const kp=o&&o.knee[i]&&flail<.5?o.knee[i].clone().applyQuaternion(GI):V(sd*.35,.25,1),l=ik(J.hip[i],f.T[i],o3.leg,[J.hip[i],J.knee[i],J.ankle[i]],kp);setB(o3,'thigh'+L,J.hip[i],l.q1);setB(o3,'shin'+L,l.el,l.q2);
    const wq=o&&!o.free?GI.clone().multiply(E(o.fp[i],fr+sd*.18,0)):E(.25+S(T*2+i)*.15,sd*.2,0),fo=l.q2.clone().slerp(wq,o&&!o.free?1-flail:.5);f.Tq[i].slerp(fo,f.fresh?1:1-Math.exp(-dt*14));setB(o3,'foot'+L,l.en,f.Tq[i])}
  // look: mostly at the camera, sometimes around
  f.lookT-=dt;if(f.lookT<0){f.lookT=1+Math.abs(S(T*5.3))*2.6;S(T*7.7)>.3?f.away.set(S(T*3)*22,S(T*4.1)*7,S(T*2.3)*22):f.away.set(0,0,0)}
  const nk=cp(J.neck),aim=toM(cam.position.clone().add(f.away)).sub(nk).applyQuaternion(f.cq.clone().invert()),yaw=Math.atan2(aim.x,Math.max(.1,aim.z)),pit=-Math.atan2(aim.y-.2,Math.hypot(aim.x,aim.z)),e=1-Math.exp(-dt*4.5),yw=clamp(yaw,-.6,.6),pt=clamp(pit,-.35,.35);
  f.look.x+=(yw-f.look.x)*e;f.look.y+=(pt-f.look.y)*e;f.look.z+=((o?o.neck.z:0)+S(T*.6)*.06-f.look.z)*e;const hq=f.cq.clone().multiply(E(f.look.y,f.look.x,f.look.z));setB(o3,'head',o3.B.head.p.clone().sub(J.neck).applyQuaternion(hq).add(nk),hq);
  f.blink-=dt;if(f.blink<-.2)f.blink=S(T*13)>.6?.12:1.4+Math.abs(S(T*11))*3.6;const shut=f.blink<0?S(Math.PI*-f.blink/.2):0,sq=o?o.squint:0,base=(mode=='reel'?-1.25:o.lazy?-.38:-.72)-(o3.t.open||0);
  for(const y of o3.eyes){y.g.position.copy(y.rest).sub(J.neck).applyQuaternion(hq).add(nk);y.g.quaternion.copy(hq);y.ball.rotation.set(clamp(pit-f.look.y,-.3,.35),clamp(yaw-f.look.x,-.55,.55),0);y.lid.rotation.x=lerp(lerp(base,.35,sq*.8)+Math.max(0,y.ball.rotation.x)*.5,.62,shut);y.low.rotation.x=Math.PI-lerp(-.95,-.35,Math.max(sq*.7,shut*.6))}
  // breath, belly jiggle, mouth
  const vy=(G.position.y-f.lp.y)/Math.max(dt,.001);f.lp.copy(G.position);const ac=f.fresh?0:clamp((vy-f.vy)*.02,-.6,.6);f.vy=f.fresh?0:vy;f.jv+=(-f.jig*140-f.jv*7)*Math.min(dt,.03)+ac*3;f.jig=clamp(f.jig+f.jv*Math.min(dt,.03),-1.2,1.2);
  const mi=o3.mesh.morphTargetInfluences,md=o3.mesh.morphTargetDictionary,jw=mode=='reel'?.75+S(T*11)*.35:Math.max(o.jaw*1.1,Math.max(0,S(T*.9))*.18);f.jaw+=(jw-f.jaw)*(1-Math.exp(-dt*9));mi[md.breath]=S(T*(o&&o.lazy?1.3:1.9))*.4+f.jig;mi[md.jaw]=f.jaw;
  f.c.copy(Lw(0,3.4,0));f.fresh=false}
return{load,make,place,next,enter,update,ORDER}})();
