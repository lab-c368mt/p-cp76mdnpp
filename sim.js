// Test only (car.html?sim): renders printed boxes from known camera poses, so tracking error can be measured.
const Sim=(()=>{const tall=location.search.includes('tall'),w=tall?720:1280,h=tall?1280:720,M=1280,c=document.createElement('canvas'),o=document.createElement('canvas');o.width=w;o.height=h;const ox=o.getContext('2d');let r,s,k;
function init(f=.78,L=null){r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(w,h,false);s=new THREE.Scene();s.background=new THREE.Color(0xb9ada0);s.add(new THREE.AmbientLight(0xffffff,.75));const l=new THREE.DirectionalLight(0xffffff,.4);l.position.set(20,50,35);s.add(l);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshLambertMaterial({color:0x8a7663}));fl.rotation.x=-Math.PI/2;s.add(fl);
 for(const b in J.centres_cm){const H=J.heights_mm[b],W0=J.box_mm,ms=[];for(let side=1;side<=4;side++){const t=document.createElement('canvas');t.width=W0*8;t.height=H*8;const g=t.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,t.width,t.height);
   const id=+Object.keys(J.markers).find(i=>J.markers[i].box==b&&J.markers[i].side==side),M=J.marker_mm,q=M/4,x0=(W0-M)/2,y0=H-J.markers[id].centre_height_mm-M/2;g.fillStyle='#111';g.fillRect(x0*8,y0*8,M*8,M*8);g.fillStyle='#fff';[0,1].forEach(i=>{for(let j=0;j<2;j++)if(id>>(3-i*2-j)&1)g.fillRect((x0+(j+1)*q)*8,(y0+(i+1)*q)*8,q*8+.5,q*8+.5)});
   const T=new THREE.CanvasTexture(t);T.anisotropy=8;ms[side]=new THREE.MeshLambertMaterial({map:T})}
  const e=new THREE.MeshLambertMaterial({color:0x555555}),m=new THREE.Mesh(new THREE.BoxGeometry(W0/10,H/10,W0/10),[ms[2],ms[4],e,e,ms[1],ms[3]]);m.position.set(L?L[b][0]:J.centres_cm[b][0],H/20,L?L[b][1]:J.centres_cm[b][1]);if(L)m.rotation.y=L[b][2];s.add(m)}
 k=new THREE.PerspectiveCamera(2*Math.atan(h/2/(f*M))*180/Math.PI,w/h,.5,900);source=o;fk=f}
function shot(p,look,blur=0){k.position.set(...p);k.lookAt(...look);k.updateMatrixWorld();r.render(s,k);ox.filter=blur?`blur(${blur}px)`:'none';ox.drawImage(c,0,0)}
return{init,shot,cam:()=>k,canvas:o,scene:()=>s}})();
// Test only: contact sheet of poses. plan = [[type,pose,seconds,camAngle,dist,lookY],...]; sends the jpeg to /sig?to=view in pieces
Sim.sheet=async(plan,cols=3,cw=640,ch=540)=>{const c=document.createElement('canvas');c.width=cols*cw;c.height=Math.ceil(plan.length/cols)*ch;const x=c.getContext('2d');let t=performance.now();
 for(let i=0;i<plan.length;i++){const[m,po,sec,a=.25,D=36,ly=16]=plan[i],b=boxes[0];Sim.shot([b[0]+Math.sin(a)*D,15,b[1]+Math.cos(a)*D],[b[0],ly,b[1]],.3);for(let k=0;k<8;k++)frame(t+=40);
  if(fish)world.remove(fish.F);fish=Mon.make(m);fish.b=b;g.st='search';fish.seq=Mon.ORDER.indexOf(po);Mon.next(fish,true);for(let k=0;k<sec/.04;k++)frame(t+=40);fish.blink=1;fish.lookT=2;fish.away.set(0,0,0);for(let k=0;k<12;k++)frame(t+=40);
  const O=$('out'),w=O.height*cw/ch;x.drawImage(O,(O.width-w)/2,0,w,O.height,i%cols*cw,Math.floor(i/cols)*ch,cw,ch)}
 const u=c.toDataURL('image/jpeg',.88);for(let i=0;i<u.length;i+=150000)await fetch('/sig?to=view',{method:'POST',body:JSON.stringify({i,p:u.slice(i,i+150000)})});return u.length};
