// Marker detection (black square with 2x2 windows) and camera pose from known box positions. World units: cm. No dependencies.
const Tracker=(()=>{
const BOX={},N={1:[0,0,1],2:[1,0,0],3:[0,0,-1],4:[-1,0,0]};
const world={},POS={},ids={};let cur=null,gid=0; // cur = the group of boxes the camera is working with now
// a box may stand anywhere on the table: x, z, yaw (turn around the vertical). known = its place has been measured
function setBox(b,x,z,yaw){const o=POS[b];o.x=x;o.z=z;o.yaw=yaw;const c=Math.cos(yaw),s=Math.sin(yaw);for(const id of ids[b]){const m=world[id],l=m.loc,T=p=>[x+p[0]*c+p[2]*s,p[1],z-p[0]*s+p[2]*c],D=p=>[p[0]*c+p[2]*s,0,-p[0]*s+p[2]*c];m.c=T(l.c);m.r=D(l.r);m.n=D(l.n);m.p=l.p.map(T)}}
function setup(json){Object.assign(BOX,json.centres_cm);for(const b in BOX){POS[b]={x:0,z:0,yaw:0,g:++gid,met:false,q:[],get known(){return this.met&&this.g===cur}};ids[b]=[]}for(const id in json.markers){const m=json.markers[id],n=N[m.side],r=[n[2],0,-n[0]],h=json.box_mm/20,s=json.marker_mm/20,y=m.centre_height_mm/10,c=[n[0]*h,y,n[2]*h],p=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[c[0]+r[0]*a*s,y+b*s,c[2]+r[2]*a*s]);ids[m.box].push(+id);world[id]={box:m.box,s,loc:{c,r,n,p}}}
  for(const b in BOX)setBox(b,BOX[b][0],BOX[b][1],0)}
let W=0,H=0,gray,bin,integ,mark;
function detect(img){
  const w=img.width,h=img.height,d=img.data;if(w!==W||h!==H){W=w;H=h;gray=new Uint8Array(w*h);bin=new Uint8Array(w*h);mark=new Uint8Array(w*h);integ=new Uint32Array((w+1)*(h+1))}
  for(let i=0,j=0;i<w*h;i++,j+=4)gray[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  const iw=w+1;for(let y=0;y<h;y++){let s=0;for(let x=0;x<w;x++){s+=gray[y*w+x];integ[(y+1)*iw+x+1]=integ[y*iw+x+1]+s}}
  const R=Math.round(Math.max(w,h)/34);bin.fill(0);mark.fill(0);
  for(let y=1;y<h-1;y++){const y0=Math.max(0,y-R),y1=Math.min(h,y+R+1);for(let x=1;x<w-1;x++){const x0=Math.max(0,x-R),x1=Math.min(w,x+R+1),s=integ[y1*iw+x1]-integ[y0*iw+x1]-integ[y1*iw+x0]+integ[y0*iw+x0];if((gray[y*w+x]+8)*(x1-x0)*(y1-y0)<s)bin[y*w+x]=1}}
  const D=[1,1+w,w,w-1,-1,-1-w,-w,1-w],out=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const p0=y*w+x;if(!bin[p0]||bin[p0-1]||mark[p0])continue;
    const c=[];let p=p0,dir=5,n=0;do{mark[p]=1;c.push(p);let k=0;for(;k<8;k++){const nd=(dir+k)&7;if(bin[p+D[nd]]){p+=D[nd];dir=(nd+6)&7;break}}if(k===8)break}while(p!==p0&&++n<6000);
    if(c.length<48||n>=6000)continue;const q=quad(c,w);if(!q)continue;const m=decode(q);if(m)out.push(m)}
  for(const m of out){const q=edges(m.p,3.5);if(q){m.p=q;m.sharp=true}}
  const best={};for(const m of out)if(!best[m.id]||m.area>best[m.id].area)best[m.id]=m;return Object.values(best)}
function quad(c,w){const n=c.length,X=i=>c[i]%w,Y=i=>(c[i]/w)|0;
  const far=i=>{let b=0,k=i;for(let j=0;j<n;j++){const e=(X(j)-X(i))**2+(Y(j)-Y(i))**2;if(e>b){b=e;k=j}}return k};
  const a=far(0),b=far(a),eps=Math.max(2,n*.03),keep=new Set([a,b]);
  const rec=(i,j)=>{const len=(j-i+n)%n;if(len<2)return;const ax=X(i),ay=Y(i),dx=X(j)-ax,dy=Y(j)-ay,l=Math.hypot(dx,dy)||1;let m=0,k=-1;for(let t=1;t<len;t++){const q=(i+t)%n,e=Math.abs((X(q)-ax)*dy-(Y(q)-ay)*dx)/l;if(e>m){m=e;k=q}}if(m>eps){keep.add(k);if(keep.size>6)return;rec(i,k);rec(k,j)}};
  rec(a,b);rec(b,a);if(keep.size!==4)return null;const id=[...keep].sort((p,q)=>p-q),cx=id.reduce((s,i)=>s+X(i),0)/4,cy=id.reduce((s,i)=>s+Y(i),0)/4,L=[];
  for(let s=0;s<4;s++){const i=id[s],len=(id[(s+1)%4]-i+n)%n,t0=Math.ceil(len*.12)+1,t1=len-t0;if(t1-t0<5)return null;let sx=0,sy=0,xx=0,yy=0,xy=0,m=0;for(let t=t0;t<=t1;t++){const q=(i+t)%n,x=X(q),y=Y(q);sx+=x;sy+=y;xx+=x*x;yy+=y*y;xy+=x*y;m++}
    const mx=sx/m,my=sy/m,th=.5*Math.atan2(2*(xy/m-mx*my),xx/m-mx*mx-yy/m+my*my);let nx=-Math.sin(th),ny=Math.cos(th);if((mx-cx)*nx+(my-cy)*ny<0){nx=-nx;ny=-ny}L.push([nx,ny,nx*mx+ny*my+.5*Math.max(Math.abs(nx),Math.abs(ny))])}
  const P=[];for(let s=0;s<4;s++){const[a1,b1,c1]=L[(s+3)%4],[a2,b2,c2]=L[s],det=a1*b2-a2*b1;if(Math.abs(det)<.15)return null;P.push([(c1*b2-c2*b1)/det,(a1*c2-a2*c1)/det])}
  let ar=0;for(let s=0;s<4;s++){const u=P[s],v=P[(s+1)%4];ar+=u[0]*v[1]-v[0]*u[1];if(Math.hypot(u[0]-v[0],u[1]-v[1])<9)return null}ar/=2;if(Math.abs(ar)<150)return null;if(ar<0)P.reverse();{let bs=-1e9,k=0;for(let i=0;i<4;i++){const[A,B,C,D]=[0,1,2,3].map(j=>P[(i+j)%4]),q=D[1]-A[1]+C[1]-B[1]+B[0]-A[0]+C[0]-D[0];if(q>bs){bs=q;k=i}}P.push(...P.splice(0,k))}P.area=Math.abs(ar);return P}
// sub-pixel corners: along every side of the black square find where the grey value crosses half way, fit a line, intersect. null when the square is not really there
const G=(x,y)=>{const a=x|0,b=y|0,u=x-a,v=y-b,i=b*W+a;return(gray[i]*(1-u)+gray[i+1]*u)*(1-v)+(gray[i+W]*(1-u)+gray[i+W+1]*u)*v};
function edges(P,R){const cx=(P[0][0]+P[1][0]+P[2][0]+P[3][0])/4,cy=(P[0][1]+P[1][1]+P[2][1]+P[3][1])/4,L=[],K=22;
  for(let s=0;s<4;s++){const A=P[s],B=P[(s+1)%4],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);if(l<12)return null;let nx=dy/l,ny=-dx/l;if((A[0]-cx)*nx+(A[1]-cy)*ny<0){nx=-nx;ny=-ny}
    const rr=Math.min(R,l*.11),pts=[];for(let k=0;k<K;k++){const t=.1+.8*k/(K-1),x=A[0]+dx*t,y=A[1]+dy*t;if(x-nx*rr<2||y-ny*rr<2||x+nx*rr<2||y+ny*rr<2||x-nx*rr>W-3||x+nx*rr>W-3||y-ny*rr>H-3||y+ny*rr>H-3)continue;
      let g=0,at=0,pv=G(x-nx*rr,y-ny*rr);const v=[pv];for(let d=-rr+.5;d<=rr+.01;d+=.5){const c=G(x+nx*d,y+ny*d);v.push(c)}
      for(let i=2;i<v.length;i++){const q=v[i]-v[i-2];if(q>g){g=q;at=i-1}}if(g<14)continue;let a=at,b=at;while(a>0&&v[a-1]<v[a])a--;while(b<v.length-1&&v[b+1]>v[b])b++;const h=(v[a]+v[b])/2;if(v[b]-v[a]<28)continue;let i=a;while(i<b&&v[i+1]<h)i++;const d=-rr+(i+(h-v[i])/((v[i+1]-v[i])||1))*.5;pts.push([x+nx*d,y+ny*d])}
    if(pts.length<K*.6)return null;let use=pts,ln;for(let it=0;it<3;it++){let sx=0,sy=0,xx=0,yy=0,xy=0;const m=use.length;for(const[x,y]of use){sx+=x;sy+=y}sx/=m;sy/=m;for(const[x,y]of use){xx+=(x-sx)**2;yy+=(y-sy)**2;xy+=(x-sx)*(y-sy)}const th=.5*Math.atan2(2*xy,xx-yy);ln=[-Math.sin(th),Math.cos(th)];ln.push(ln[0]*sx+ln[1]*sy);const e=use.map(p=>Math.abs(ln[0]*p[0]+ln[1]*p[1]-ln[2])),lim=Math.max(.35,2.2*e.slice().sort((a,b)=>a-b)[m>>1]);const n=use.filter((p,i)=>e[i]<=lim);if(n.length===m||n.length<K*.45)break;use=n}
    if(use.length<K*.45)return null;L.push(ln)}
  const Q=[];for(let s=0;s<4;s++){const[a1,b1,c1]=L[(s+3)%4],[a2,b2,c2]=L[s],d=a1*b2-a2*b1;if(Math.abs(d)<.12)return null;const q=[(c1*b2-c2*b1)/d,(a1*c2-a2*c1)/d];if(Math.hypot(q[0]-P[s][0],q[1]-P[s][1])>R*2.2)return null;Q.push(q)}Q.area=P.area;return Q}
// markers that the reader missed (blur, bad light): look for them where the last pose says they are
function follow(ms,f,prev){const have=new Set(ms.map(m=>m.id)),out=ms.slice();const cp=[0,1,2].map(i=>-(prev.R[i]*prev.t[0]+prev.R[3+i]*prev.t[1]+prev.R[6+i]*prev.t[2]));
  for(const id in world){const q=world[id];if(have.has(+id)||!POS[q.box].known)continue;if((cp[0]-q.c[0])*q.n[0]+(cp[2]-q.c[2])*q.n[2]<6)continue;const P=q.p.map(w=>{const c=mul(prev.R,w),z=c[2]+prev.t[2];return z>4?[(c[0]+prev.t[0])/z*f+W/2,(c[1]+prev.t[1])/z*f+H/2]:null});if(P.some(p=>!p||p[0]<4||p[1]<4||p[0]>W-5||p[1]>H-5))continue;
    let a=0;for(let i=0;i<4;i++){const u=P[i],v=P[(i+1)%4];a+=u[0]*v[1]-v[0]*u[1]}P.area=Math.abs(a/2);if(P.area<500)continue;const e=edges(P,8)&&edges(edges(P,8),3);if(!e)continue;
    const h=homog([[0,0],[4,0],[4,4],[0,4]],e);if(!h)continue;let hi=0,lo=0,nh=0,nl=0;for(let r=0;r<4;r++)for(let c=0;c<4;c++){const x=c+.5,y=r+.5,z=h[6]*x+h[7]*y+1,v=G((h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z),in_=r>0&&r<3&&c>0&&c<3,w=in_&&(+id>>(3-(r-1)*2-(c-1))&1);if(w){hi+=v;nh++}else{lo+=v;nl++}}
    if(hi/nh-lo/nl>22)out.push({id:+id,area:P.area,p:e,followed:true})}return out}
function homog(src,dst){const A=[];for(let i=0;i<4;i++){const[x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}return solve(A,8)}
function solve(A,n){for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];if(Math.abs(A[i][i])<1e-12)return null;for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];if(f)for(let c=i;c<=n;c++)A[r][c]-=f*A[i][c]}}return A.slice(0,n).map((r,i)=>r[n]/r[i])}
// the picture is upright, so a marker on a standing box has upright sides and is never wider than it is high
function shape(P){const[a,b,c,d]=P,L=Math.hypot(d[0]-a[0],d[1]-a[1]),Q=Math.hypot(c[0]-b[0],c[1]-b[1]),w=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/2,h=(L+Q)/2;return Math.abs(d[0]-a[0])<L*.42&&Math.abs(c[0]-b[0])<Q*.42&&d[1]>a[1]&&c[1]>b[1]&&w<h*1.22&&w>h*.2&&Math.max(L,Q)<Math.min(L,Q)*1.6}
// around the black square there must be white paper on every side
function paper(h,lo,hi){let ok=0,n=0;for(const[x,y]of[[-.38,.7],[-.38,2],[-.38,3.3],[4.38,.7],[4.38,2],[4.38,3.3],[.7,-.4],[2,-.4],[3.3,-.4],[.7,4.4],[2,4.4],[3.3,4.4]]){const z=h[6]*x+h[7]*y+1,u=(h[0]*x+h[1]*y+h[2])/z,v=(h[3]*x+h[4]*y+h[5])/z;if(u<1||v<1||u>W-3||v>H-3)continue;n++;if(G(u,v)>lo+(hi-lo)*.76)ok++}return n>=6&&ok>=n-1}
function decode(P){const h=homog([[0,0],[4,0],[4,4],[0,4]],P);if(!h)return null;const v=[];let lo=255,hi=0;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){let s=0;for(const[a,b]of[[.5,.5],[.3,.5],[.7,.5],[.5,.3],[.5,.7]]){const x=c+a,y=r+b,z=h[6]*x+h[7]*y+1,px=Math.round((h[0]*x+h[1]*y+h[2])/z),py=Math.round((h[3]*x+h[4]*y+h[5])/z);if(px<0||py<0||px>=W||py>=H)return null;s+=gray[py*W+px]}s/=5;v.push(s);lo=Math.min(lo,s);hi=Math.max(hi,s)}
  if(hi-lo<50)return null;if(!shape(P)||!paper(h,lo,hi))return null;const t=(lo+hi)/2,m=(hi-lo)*.15,o=v.map(x=>x>t?1:0);if(v.some(x=>Math.abs(x-t)<m))return null;
  for(let i=0;i<16;i++)if(((i>>2)%3===0||i%4%3===0)&&o[i])return null;const id=o[5]*8+o[6]*4+o[9]*2+o[10];return world[id]?{id,area:P.area,p:P}:null}
/* pose: Xc = R Xw + t, image y down, z forward */
const mul=(A,v)=>[A[0]*v[0]+A[1]*v[1]+A[2]*v[2],A[3]*v[0]+A[4]*v[1]+A[5]*v[2],A[6]*v[0]+A[7]*v[1]+A[8]*v[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const mm=(A,B)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]);return o};
const rodr=w=>{const a=Math.hypot(...w);if(a<1e-9)return[1,0,0,0,1,0,0,0,1];const[x,y,z]=w.map(q=>q/a),c=Math.cos(a),s=Math.sin(a),k=1-c;return[c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]};
function refine(pose,pts,f,it=12){let{R,t}=pose,lam=1e-3;const err=(R,t)=>{let e=0;for(const[w,u,v]of pts){const c=mul(R,w),z=c[2]+t[2];if(z<1)return 1e9;e+=((c[0]+t[0])/z*f-u)**2+((c[1]+t[1])/z*f-v)**2}return e};let e=err(R,t);
  for(let k=0;k<it;k++){const A=Array.from({length:6},()=>new Array(7).fill(0));for(const[w,u,v]of pts){const c=mul(R,w),x=c[0]+t[0],y=c[1]+t[1],z=c[2]+t[2],g=f/z,a=-f*x/z/z,b=-f*y/z/z;
      const J1=[a*c[1],g*c[2]-a*c[0],-g*c[1],g,0,a],J2=[-g*c[2]+b*c[1],-b*c[0],g*c[0],0,g,b],r1=u-x*g,r2=v-y*g;for(let i=0;i<6;i++){for(let j=0;j<6;j++)A[i][j]+=J1[i]*J1[j]+J2[i]*J2[j];A[i][6]+=J1[i]*r1+J2[i]*r2}}
    for(let i=0;i<6;i++)A[i][i]*=1+lam;const s=solve(A,6);if(!s)break;const R2=mm(rodr(s.slice(0,3)),R),t2=[t[0]+s[3],t[1]+s[4],t[2]+s[5]],e2=err(R2,t2);if(e2<e){const g=e-e2;R=R2;t=t2;e=e2;lam*=.3;if(g<1e-5*e)break}else{lam*=8;if(lam>1e6)break}}
  return{R,t,rms:Math.sqrt(e/pts.length)}}
const ok=p=>p&&p.pos[1]>1&&p.pos[1]<60&&p.R[4]<-.5&&Math.abs(p.R[3])<.36&&Math.hypot(p.pos[0],p.pos[2])<260;
function pose(ms,f,prev){const a=pose1(ms,f,prev);if(ok(a)&&a.rms<tol(ms.length?ms:[{area:1}],3))return a;if(ms.length<2)return ok(a)?a:null; // a wrong marker: keep the largest set that agrees
  let best=null;for(const m of ms){const p=pose1([m],f,prev);if(!ok(p))continue;const inl=ms.filter(k=>k===m||world[k.id].p.every((w,i)=>{const c=mul(p.R,w),z=c[2]+p.t[2];return z>1&&Math.hypot((c[0]+p.t[0])/z*f-k.p[i][0]+W/2,(c[1]+p.t[1])/z*f-k.p[i][1]+H/2)<20}));const q=pose1(inl,f,prev);if(ok(q)&&(!best||q.n>best.n||q.n===best.n&&q.rms<best.rms))best=q}return best}
function pose1(ms,f,prev){if(!ms.length)return null;const cx=W/2,cy=H/2,pts=[];for(const m of ms)world[m.id].p.forEach((w,i)=>pts.push([w,m.p[i][0]-cx,m.p[i][1]-cy]));
  const cand=[];if(prev)cand.push(prev);const m=ms.reduce((a,b)=>b.area>a.area?b:a),q=world[m.id],h=homog([[-q.s,-q.s],[q.s,-q.s],[q.s,q.s],[-q.s,q.s]],m.p.map(p=>[(p[0]-cx)/f,(p[1]-cy)/f]));
  if(h){let a=[h[0],h[3],h[6]],b=[h[1],h[4],h[7]];const l=2/(Math.hypot(...a)+Math.hypot(...b)),tm=[h[2]*l,h[5]*l,l];a=unit(a);b=unit(b.map((x,i)=>x-dot(a,b)*a[i]));const z=cross(a,b),Rm=[a[0],b[0],z[0],a[1],b[1],z[1],a[2],b[2],z[2]],v=unit(tm),k=2*dot(v,z),z2=v.map((x,i)=>k*x-z[i]),ax=cross(z,z2),sn=Math.hypot(...ax);
    const flip=mm(rodr(unit(ax).map(x=>x*Math.atan2(sn,dot(z,z2)))),Rm),Mt=[q.r[0],q.r[1],q.r[2],0,-1,0,-q.n[0],-q.n[1],-q.n[2]];for(const r of[Rm,flip]){const R=mm(r,Mt),c=mul(R,q.c);cand.push({R,t:tm.map((x,i)=>x-c[i])})}}
  let best=null,bs=1e9;const cp=o=>{const R=o.R,t=o.t;return[0,1,2].map(i=>-(R[i]*t[0]+R[3+i]*t[1]+R[6+i]*t[2]))};
  for(const c of cand){const r=refine(c,pts,f);r.pos=cp(r);let s=r.rms;if(r.R[4]>-.3)s+=6;if(r.pos[1]<0)s+=6;if(prev){const p=cp(prev);s+=Math.min(1,Math.hypot(...p.map((x,i)=>x-r.pos[i]))/40)}if(s<bs){bs=s;best=r}}
  best.n=ms.length;return best&&best.rms<tol(ms,6)?best:null}
// steady pose: fit the picture AND stay close to the last pose. The pivot is the middle of the visible markers, so what one marker cannot tell well (tilt, depth) stays calm
// while its place in the picture is followed at once. The bigger the real movement in the picture, the looser the tie to the last pose
function track(ms,f,prev){if(!prev)return pose(ms,f,null);if(!ms.length)return null;const pts=[],c0=[0,0,0];let n=0;for(const m of ms)for(const w of world[m.id].p){c0[0]+=w[0];c0[1]+=w[1];c0[2]+=w[2];n++}for(let i=0;i<3;i++)c0[i]/=n;
  for(const m of ms)world[m.id].p.forEach((w,i)=>pts.push([[w[0]-c0[0],w[1]-c0[1],w[2]-c0[2]],m.p[i][0]-W/2,m.p[i][1]-H/2]));
  const q0=mul(prev.R,c0),T0=prev.t.map((x,i)=>x+q0[i]);let R=prev.R,t=T0,w=[0,0,0],e0=0;const res=(R,t)=>{let e=0;for(const[p,u,v]of pts){const c=mul(R,p),z=c[2]+t[2];if(z<2)return 1e9;e+=((c[0]+t[0])/z*f-u)**2+((c[1]+t[1])/z*f-v)**2}return e};e0=Math.sqrt(res(R,t)/pts.length);if(e0>90)return pose(ms,f,null);
  const mv=Math.max(0,e0-.35),sr=.0006+mv*.0011,st=(.12+mv*1.6)*T0[2]/f,L=[1/sr**2,1/sr**2,1/sr**2,1/st**2,1/st**2,1/(st*5)**2].map(x=>x*.09);
  for(let k=0;k<8;k++){const A=Array.from({length:6},()=>new Array(7).fill(0));for(const[p,u,v]of pts){const c=mul(R,p),x=c[0]+t[0],y=c[1]+t[1],z=c[2]+t[2],g=f/z,a=-f*x/z/z,b=-f*y/z/z,r1=u-x*g,r2=v-y*g,h=1/Math.max(1,Math.hypot(r1,r2)/2.5),J1=[a*c[1],g*c[2]-a*c[0],-g*c[1],g,0,a],J2=[-g*c[2]+b*c[1],-b*c[0],g*c[0],0,g,b];for(let i=0;i<6;i++){for(let j=0;j<6;j++)A[i][j]+=h*(J1[i]*J1[j]+J2[i]*J2[j]);A[i][6]+=h*(J1[i]*r1+J2[i]*r2)}}
    const d=[w[0],w[1],w[2],t[0]-T0[0],t[1]-T0[1],t[2]-T0[2]];for(let i=0;i<6;i++){A[i][i]+=L[i];A[i][6]-=L[i]*d[i]}const s=solve(A,6);if(!s)return pose(ms,f,null);R=mm(rodr(s.slice(0,3)),R);w=w.map((x,i)=>x+s[i]);t=t.map((x,i)=>x+s[i+3]);if(Math.hypot(...s)<1e-5)break}
  const qc=mul(R,c0),tt=t.map((x,i)=>x-qc[i]),o={R,t:tt,rms:Math.sqrt(res(R,t)/pts.length),n:ms.length};o.pos=[0,1,2].map(i=>-(R[i]*tt[0]+R[3+i]*tt[1]+R[6+i]*tt[2]));if(ms.length>1){const rm=ms.map(m=>Math.sqrt(world[m.id].p.reduce((e,w,i)=>{const c=mul(R,w),z=c[2]+tt[2];return e+((c[0]+tt[0])/z*f+W/2-m.p[i][0])**2+((c[1]+tt[1])/z*f+H/2-m.p[i][1])**2},0)/4)),lo=Math.min(...rm);const lim=Math.max(tol(ms,2.2),lo*2.5);if(Math.max(...rm)>lim){const g=ms.filter((m,i)=>rm[i]<=lim);if(g.length&&g.length<ms.length)return track(g,f,prev)}} // half hidden marker: leave it out
  return ok(o)&&o.rms<tol(ms,4)?o:null}
// which markers may be used for the camera position: only boxes whose place is known. The first box seen becomes the starting point
// folded paper is never a perfect box: allowed error grows with the size of the marker in the picture
const tol=(ms,k)=>Math.max(k,k*Math.sqrt(Math.max(...ms.map(m=>m.area)))/45);
// a marker counts only after it was seen in the same place for several pictures. The first box seen starts a group of its own.
let seenAt={};function steady(ms,need=5){const now={};for(const m of ms){const c=[(m.p[0][0]+m.p[2][0])/2,(m.p[0][1]+m.p[2][1])/2],o=seenAt[m.id],r=Math.sqrt(m.area);now[m.id]={c,r,miss:0,n:o&&Math.hypot(o.c[0]-c[0],o.c[1]-c[1])<r*.9+14&&r<o.r*1.5&&r>o.r*.66?o.n+(m.sharp||m.followed?1:.34):0}}
  for(const id in seenAt)if(!now[id]&&seenAt[id].miss<3)now[id]={...seenAt[id],miss:seenAt[id].miss+1};seenAt=now;return ms.filter(m=>now[m.id].n>=need)}
let alone=0;function pick(ms,f){const st=steady(ms),k=ms.filter(m=>POS[world[m.id].box].known);if(k.length){alone=0;return k}if(!st.length||++alone<3)return[];
  const m=st.reduce((a,b)=>b.area>a.area?b:a),b=world[m.id].box,same=st.filter(k=>POS[world[k.id].box].g===POS[b].g&&(POS[world[k.id].box].met||world[k.id].box===b));if(f&&!pose(st.filter(k=>world[k.id].box===b),f,null))return[];
  POS[b].met=true;POS[b].q=[];cur=POS[b].g;alone=0;return same}
// move a whole group so that box b comes to (x,z,yaw), and join it to the current group
function join(b,x,z,yaw){const o={...POS[b],x:POS[b].x,z:POS[b].z,yaw:POS[b].yaw},g=POS[b].g,a=yaw-o.yaw,c=Math.cos(a),s=Math.sin(a);for(const k in POS){const p=POS[k];if(p.g!==g)continue;const dx=p.x-o.x,dz=p.z-o.z;setBox(k,x+dx*c+dz*s,z-dx*s+dz*c,p.yaw+a);p.g=cur;p.q=[]}POS[b].met=true}
// place of one box (x, z, yaw) that fits its markers best, for a given camera position
function fitBox(ms,f,P){const pts=[];for(const m of ms)world[m.id].loc.p.forEach((l,i)=>pts.push([l,m.p[i][0]-W/2,m.p[i][1]-H/2]));
  const err=(v,out)=>{const c=Math.cos(v[2]),s=Math.sin(v[2]);let e=0;for(const[l,a,b]of pts){const q=mul(P.R,[v[0]+l[0]*c+l[2]*s,l[1],v[1]-l[0]*s+l[2]*c]),z=q[2]+P.t[2];if(z<2)return 1e9;const du=(q[0]+P.t[0])/z*f-a,dv=(q[1]+P.t[1])/z*f-b;if(out)out.push(du,dv);e+=du*du+dv*dv}return e};
  // start: straight on the line of sight, at the height of the marker middle, facing the camera
  const w=world[ms[0].id].loc,cx=ms[0].p.reduce((s,p)=>s+p[0],0)/4-W/2,cy=ms[0].p.reduce((s,p)=>s+p[1],0)/4-H/2,sz=Math.sqrt(ms[0].area),Z=f*5/sz,q=[cx/f*Z-P.t[0],cy/f*Z-P.t[1],Z-P.t[2]],g=[0,1,2].map(i=>P.R[i]*q[0]+P.R[3+i]*q[1]+P.R[6+i]*q[2]),face=Math.atan2(P.pos[0]-g[0],P.pos[2]-g[2])-Math.atan2(w.n[0],w.n[2]);
  let best=null;for(const d of[-.7,-.25,.25,.7]){const y=face+d;let v=[g[0]-Math.sin(y+Math.atan2(w.n[0],w.n[2]))*3.4,g[2]-Math.cos(y+Math.atan2(w.n[0],w.n[2]))*3.4,y],e=err(v),lam=1e-3;
    for(let k=0;k<14;k++){const r0=[];if(err(v,r0)>1e8)break;const Jc=[0,1,2].map(i=>{const h=i<2?.01:.001,u=v.slice(),o=[];u[i]+=h;err(u,o);return o.map((x,j)=>(x-r0[j])/h)}),A=[0,1,2].map(i=>[0,1,2,3].map(j=>j<3?Jc[i].reduce((s,x,n)=>s+x*Jc[j][n],0):-Jc[i].reduce((s,x,n)=>s+x*r0[n],0)));for(let i=0;i<3;i++)A[i][i]*=1+lam;const st=solve(A,3);if(!st)break;const u=v.map((x,i)=>x+st[i]),e2=err(u);if(e2<e){const dn=e-e2<1e-4*e;v=u;e=e2;lam*=.3;if(dn)break}else{lam*=8;if(lam>1e5)break}}
    if(!best||e<best.e)best={v,e}}return best&&{x:best.v[0],z:best.v[1],yaw:best.v[2],rms:Math.sqrt(best.e/pts.length)}}
// a box that should be in full view but is not there for a while was taken away (or was never there): forget it
function gone(ms,f,P){for(const b in POS){const o=POS[b];if(!o.known)continue;if(ms.some(m=>world[m.id].box===b)){o.lost=0;continue}let vis=false;for(const id of ids[b]){const q=world[id];if((P.pos[0]-q.c[0])*q.n[0]+(P.pos[2]-q.c[2])*q.n[2]<14)continue;const c=mul(P.R,q.c),z=c[2]+P.t[2];if(z<12||z>75)continue;const u=(c[0]+P.t[0])/z*f+W/2,v=(c[1]+P.t[1])/z*f+H/2,r=f*4/z;if(u<r||v<r||u>W-r||v>H-r)continue;
      let hid=false;for(const k in POS)if(k!==b&&POS[k].known)for(let t=.1;t<.95;t+=.05)if(Math.hypot(P.pos[0]+(q.c[0]-P.pos[0])*t-POS[k].x,P.pos[2]+(q.c[2]-P.pos[2])*t-POS[k].z)<5.5)hid=true;if(!hid)vis=true}
    o.lost=vis?(o.lost||0)+1:Math.max(0,(o.lost||0)-1);if(o.lost>45){o.lost=0;o.met=false;o.g=++gid;o.q=[]}}}
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// watch the boxes next to the one that fixes the camera, and move them in the model to where they really stand
function learn(ms,f,P){gone(ms,f,P);const by={};for(const m of ms.filter(m=>POS[world[m.id].box].known||seenAt[m.id]&&seenAt[m.id].n>=5))(by[world[m.id].box]=by[world[m.id].box]||[]).push(m);const ar=b=>by[b].reduce((s,m)=>s+m.area,0),bs=Object.keys(by),kn=bs.filter(b=>POS[b].known);if(bs.length<2||!kn.length)return;const ref=kn.reduce((a,b)=>ar(b)>ar(a)?b:a);let cam=null;
  for(const b of bs){if(b===ref)continue;const o=POS[b];if(!cam){cam=kn.length>1?pose1(by[ref],f,P):P;if(!cam||cam.rms>tol(by[ref],2))return;if(!cam.pos)cam.pos=P.pos}
    const q=fitBox(by[b],f,cam);if(!q||q.rms>tol(by[b],2.5)||Math.hypot(q.x-POS[ref].x,q.z-POS[ref].z)<6)continue;q.yaw=o.yaw+wrap(q.yaw-o.yaw);o.q.push(q);if(o.q.length>24)o.q.shift();if(o.q.length<(o.known?16:12))continue;
    const L=o.q,x=med(L.map(k=>k.x)),z=med(L.map(k=>k.z)),y=med(L.map(k=>k.yaw)),sp=med(L.map(k=>Math.hypot(k.x-x,k.z-z)));if(sp>1.5)continue;
    const d=Math.hypot(x-o.x,z-o.z),a=Math.abs(y-o.yaw);if(!o.known)join(b,x,z,y);else if(d>1.5||a>.14){setBox(b,x,z,y);o.q=[]}else setBox(b,o.x+(x-o.x)*.04,o.z+(z-o.z)*.04,o.yaw+(y-o.yaw)*.04)}}
// lens strength from single boxes seen from a corner (two sides at once): the angle between the sides is always 90 degrees, so the distance between boxes does not matter
const corner=ms=>{const by={};for(const m of ms)(by[world[m.id].box]=by[world[m.id].box]||[]).push(m);return Object.values(by).filter(a=>a.length>1)};
function calibrate(frames){const gs=frames.flatMap(corner);let bf=0,be=1e9;const run=(a,b,st)=>{for(let k=a;k<b;k+=st){let e=0;for(const ms of gs){const p=pose1(ms,k*Math.max(W,H),null);e+=p?Math.min(p.rms,8)**2:64}if(e<be){be=e;bf=k}}};run(.5,1.25,.03);run(bf-.03,bf+.031,.005);return{f:bf,err:Math.sqrt(be/gs.length)}}
return{setup,detect,pose,follow,track,pick,learn,corner,POS,calibrate,world,BOX,size:()=>[W,H],group:()=>cur}})();
