// Paint balls. Paint.shoot() throws one from the car. A hit colours the monster itself (in its own skin, so the paint moves with it), three hits and it is gone.
const Paint=(()=>{
const COL=[0xff2f8e,0x19c8ff,0xffd21f,0x7dff3a,0xff6a1a,0x9a4dff].map(c=>new THREE.Color(c).convertSRGBToLinear()),N=10,HP=3,GR=-130,BR=.78,rnd=(a=1,b=0)=>b+Math.random()*(a-b);
let ci=0,last=-9,T=0,n=0;const balls=[],drops=[],decals=[];
/* paint inside the monster's material: spots are kept in the rest pose */
const HEAD=`uniform vec4 uP[${N}];uniform vec4 uC[${N}];uniform vec4 uAll;uniform vec3 uDn;varying vec3 vRest;float pMask;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void paint(inout vec3 c){pMask=0.;for(int i=0;i<${N};i++){float r=uP[i].w;if(r<=0.)continue;vec3 q=vRest-uP[i].xyz;float s=float(i)*7.3,d=length(q),a=n3(q*26.+s),b=n3(q*62.+s);
 float m=smoothstep(1.,.86,d/r+(a-.5)*.75+(b-.5)*.3);m=max(m,smoothstep(.8,.84,b)*step(d,r*1.75)*step(.45,a)); // blot and spatter
 float dn=dot(q,uDn);vec3 l=q-dn*uDn;float k=n3(l*55.+s);m=max(m,step(0.,dn)*smoothstep(.56,.62,k)*step(length(l),r*.75)*smoothstep(0.,-.012,dn-uC[i].w*(k*1.6-.45))); // drips
 c=mix(c,uC[i].rgb*(.82+.3*a),m);pMask=max(pMask,m);}
 float e=n3(vRest*9.)*.7+n3(vRest*31.)*.3,m2=smoothstep(e-.04,e+.04,uAll.w*1.1-.05);c=mix(c,uAll.rgb,m2);pMask=max(pMask,m2);}
`;
function prep(o){if(o.paint)return o.paint;const u={uP:{value:[]},uC:{value:[]},uAll:{value:new THREE.Vector4()},uDn:{value:V(0,-1,0)}};for(let i=0;i<N;i++){u.uP.value.push(new THREE.Vector4());u.uC.value.push(new THREE.Vector4())}
  const m=o.mesh.material;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
    s.fragmentShader=HEAD+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\npaint(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.2,pMask);')};m.customProgramCacheKey=()=>'paint';m.needsUpdate=true;
  // a thin sample of the skin per bone, for hits that follow the pose
  const g=o.mesh.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,by=o.mesh.skeleton.bones.map(()=>[]);for(let i=0;i<p.count;i+=1){let b=0,w=-1;for(const k of['X','Y','Z','W']){const v=sw['get'+k](i);if(v>w){w=v;b=si['get'+k](i)}}by[b].push(i)}
  const pts=by.map(l=>{const st=Math.max(1,l.length/260),r=[];for(let k=0;k<l.length;k+=st){const i=l[k|0];r.push(p.getX(i),p.getY(i),p.getZ(i))}return new Float32Array(r)});return o.paint={u,pts,k:0,spots:[]}}
function clear(o){const p=prep(o);p.k=0;p.spots=[];for(let i=0;i<N;i++)p.u.uP.value[i].set(0,0,0,0);p.u.uAll.value.set(1,1,1,0)}
const M=new THREE.Matrix4(),q=V();
function touch(f,w){const o=f.o,P=prep(o),sk=o.mesh.skeleton;let best=1e9,at=null;for(let b=0;b<sk.bones.length;b++){const a=P.pts[b];if(!a.length)continue;M.multiplyMatrices(sk.bones[b].matrixWorld,sk.boneInverses[b]).multiply(o.mesh.bindMatrix).invert();q.copy(w).applyMatrix4(M);
    for(let i=0;i<a.length;i+=3){const x=a[i]-q.x,y=a[i+1]-q.y,z=a[i+2]-q.z,d=x*x+y*y+z*z;if(d<best){best=d;at=[a[i],a[i+1],a[i+2]]}}}return{d:Math.sqrt(best)*f.s,at}}
function spot(f,at,c,big=1){const P=prep(f.o),i=P.k++%N;P.u.uP.value[i].set(at[0],at[1],at[2],.001);P.u.uC.value[i].set(c.r,c.g,c.b,0);P.spots=P.spots.filter(s=>s.i!==i);P.spots.push({i,t:0,r:rnd(.18,.14)*big,l:rnd(.26,.12)})}
/* blots on buildings and on the table */
const TEX=[0,1,2].map(v=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=v*91+7;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle='#fff';const blob=(x,y,R)=>{g.beginPath();g.arc(x,y,R,0,7);g.fill()};
  g.beginPath();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,k=62+14*Math.sin(a*3+v)+10*Math.sin(a*7+v*2)+(i%6==v?26*r():0);g.lineTo(128+Math.cos(a)*k,112+Math.sin(a)*k)}g.fill();
  for(let i=0;i<30;i++){const a=r()*7,d=70+r()*48;blob(128+Math.cos(a)*d,112+Math.sin(a)*d*.95,2+r()*8*(1-(d-70)/70))}
  for(let i=0;i<5;i++){const x=84+i*21+r()*8,L=28+r()*66,w=3+r()*4;g.fillRect(x-w/2,140,w,L);blob(x,140+L,w*.95)}
  g.globalCompositeOperation='source-atop';let q=g.createRadialGradient(108,88,6,128,112,92);q.addColorStop(0,'#fff');q.addColorStop(.35,'#eee');q.addColorStop(1,'#bdbdbd');g.fillStyle=q;g.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t});
function decal(parent,o,ux,uy,nr,x,y,X0,X1,Y0,Y1,c,flat){const r=rnd(3,2.3),a=Math.max(X0,x-r),b=Math.min(X1,x+r),d=Math.max(Y0,y-r*1.1),e=Math.min(Y1,y+r*.9);if(b-a<.3||e-d<.3)return;
  const g=new THREE.BufferGeometry(),ps=[],uv=[];for(const[i,j]of[[a,d],[b,d],[b,e],[a,e]]){const p=o.clone().addScaledVector(ux,i).addScaledVector(uy,j);ps.push(p.x,p.y,p.z);uv.push((i-x+r)/(2*r),(j-y+r*1.1)/(2*r))}g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,2,3].flatMap(()=>[nr.x,nr.y,nr.z]),3));g.setIndex([0,1,2,0,2,3]);
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:TEX[n++%3],color:c,transparent:true,depthWrite:false,roughness:.25,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.renderOrder=3;parent.add(m);decals.push({m,t:0});if(decals.length>18)drop(decals.shift())}
const drop=d=>{d.m.parent&&d.m.parent.remove(d.m);d.m.geometry.dispose();d.m.material.dispose()};
const SG=new THREE.SphereGeometry(1,14,10),mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.15,metalness:0,emissive:c,emissiveIntensity:.25});
function spray(p,c,k,sp=1){for(let i=0;i<k;i++){const m=new THREE.Mesh(SG,mat(c));m.scale.setScalar(rnd(.38,.12));m.position.copy(p);world.add(m);drops.push({m,v:V(rnd(24,-24),rnd(30,-4),rnd(24,-24)).multiplyScalar(sp),t:rnd(.75,.4)})}}
const emit=(e)=>Net.send({e});
function shoot(){const now=performance.now()/1000;if(now-last<.17||show<.4)return false;last=now;
  let tg=null,bd=.62;for(const f of mons){if(!f||f.dead||!f.b[4]||!f.F.visible||hidden(f))continue;const v=seen2(f);if(v.front&&v.d<bd){bd=v.d;tg=f}} // helps the aim: the nearest one to the middle
  const p=V(1.6,-3.2,-5).applyMatrix4(cam.matrixWorld),to=tg?tg.c.clone().add(V(rnd(1.3,-1.3),rnd(2.6,-1.6),rnd(1.3,-1.3))):cam.getWorldDirection(V()).multiplyScalar(75).add(cam.position),t=clamp(to.distanceTo(p)/150,.16,.55),v=to.sub(p).multiplyScalar(1/t);v.y-=.5*GR*t;
  const c=COL[ci++%COL.length],m=new THREE.Mesh(SG,mat(c));m.scale.setScalar(BR);m.castShadow=true;m.position.copy(p);world.add(m);balls.push({m,v,c,t:0,tr:0});emit('shot');return true}
function hitMonster(f,at,w,c){spot(f,at,c);spray(w,c,12);f.hits=(f.hits||0)+1;f.jv+=3.5;f.ouch=.42;if(f.hits>=HP){f.dead=.95;prep(f.o).u.uAll.value.set(c.r,c.g,c.b,0);say('בול! נצבעה לגמרי',1.8);emit('dead')}else{say(['פגיעה!','עוד אחת!'][f.hits-1]||'פגיעה!',.9);emit('hit')}}
function step(b,dt){const k=Math.max(1,Math.ceil(b.v.length()*dt/.8)),h=dt/k,p=b.m.position;for(let s=0;s<k;s++){b.v.y+=GR*h;p.addScaledVector(b.v,h);
    for(const f of mons){if(!f||f.dead||!f.F.visible||p.distanceTo(f.c)>9.5)continue;const r=touch(f,p);if(r.d<BR+.35){hitMonster(f,r.at,p,b.c);return true}}
    for(const x of boxes){if(!x[4])continue;const l=V(p.x-x[0],p.y,p.z-x[1]).applyAxisAngle(V(0,1,0),-x[3]),H=3.62,R=H+BR*.6;if(Math.abs(l.x)<R&&Math.abs(l.z)<R&&l.y<x[2]+BR*.6){const top=x[2]-l.y,ax=R-Math.abs(l.x),az=R-Math.abs(l.z);
        if(top<ax&&top<az)decal(x[6],V(0,x[2]+.12,0),V(1,0,0),V(0,0,-1),V(0,1,0),l.x,-l.z,-H,H,-H,H,b.c);else if(ax<az){const g=Math.sign(l.x);decal(x[6],V(g*H,0,0),V(0,0,-g),V(0,1,0),V(g,0,0),-g*l.z,l.y,-H,H,.1,x[2],b.c)}else{const g=Math.sign(l.z);decal(x[6],V(0,0,g*H),V(g,0,0),V(0,1,0),V(0,0,g),g*l.x,l.y,-H,H,.1,x[2],b.c)}
        spray(p,b.c,9,.8);emit('splat');return true}}
    if(p.y<.3){decal(world,V(0,.06,0),V(1,0,0),V(0,0,-1),V(0,1,0),p.x,-p.z,-1e3,1e3,-1e3,1e3,b.c);spray(p,b.c,7,.6);emit('splat');return true}}
  return b.t>2.5||p.length()>400}
// the monster is covered: bursts into paint, comes back after 5 seconds in another pose
function gone(f){const i=mons.indexOf(f),c=prep(f.o).u.uAll.value,k=new THREE.Color(c.x,c.y,c.z);spray(f.c,k,34,1.5);world.remove(f.F);if(i>=0){mons[i]=null;wait[i]=5;nth[i]++}if(fish===f){fish=null;g.lock=false;g.st='search'}g.painted=(g.painted||0)+1}
function update(dt){T+=dt;for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.t+=dt;if((b.tr-=dt)<0){b.tr=.03;const m=new THREE.Mesh(SG,b.m.material);m.scale.setScalar(rnd(.3,.12));m.position.copy(b.m.position);world.add(m);drops.push({m,v:b.v.clone().multiplyScalar(.12),t:.25,keep:1})}if(step(b,dt)){world.remove(b.m);balls.splice(i,1)}}
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t-=dt;d.v.y+=GR*.6*dt;d.m.position.addScaledVector(d.v,dt);if(d.t<.2)d.m.scale.multiplyScalar(1-Math.min(.9,dt*7));if(d.t<0||d.m.position.y<0){world.remove(d.m);if(!d.keep)d.m.material.dispose();drops.splice(i,1)}}
  for(let i=decals.length-1;i>=0;i--){const d=decals[i];d.t+=dt;if(d.t>14)d.m.material.opacity=Math.max(0,1-(d.t-14)/3);if(d.t>17){drop(d);decals.splice(i,1)}}
  for(const f of mons){if(!f)continue;const P=prep(f.o);for(const s of P.spots){s.t+=dt;P.u.uP.value[s.i].w=s.r*(1-Math.exp(-s.t*16));P.u.uC.value[s.i].w=s.l*(1-Math.exp(-Math.max(0,s.t-.1)*1.3))}if(f.ouch>0)f.ouch-=dt;if(f.dead){f.dead-=dt;P.u.uAll.value.w=clamp(1-(f.dead-.25)/.7,0,1);if(f.dead<=0){f.dead=.001;gone(f)}}}}
return{shoot,update,clear,wild:f=>f.ouch>0||f.dead>0,prep}})();
