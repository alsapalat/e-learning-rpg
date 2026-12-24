// albedo + (normal.xy, emissive) texture data, one paint job at a time
const alb=new Uint8Array(AT*AT*4),nrm=new Uint8Array(AT*AT*4);
function bake(r){const w=r.w+2,h=r.h+2,X0=r.x-1,Y0=r.y-1,A=atlas.getImageData(X0,Y0,w,h).data,E=glowA.getImageData(X0,Y0,w,h).data,n=w*h,hg=new Float32Array(n),ds=new Float32Array(n);
  if(r.sprite){const g=(x,y)=>x<0||y<0||x>=w||y>=h?0:ds[y*w+x];for(let i=0;i<n;i++)ds[i]=A[i*4+3]>127?99:0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)ds[y*w+x]=Math.min(ds[y*w+x],g(x-1,y)+1,g(x,y-1)+1);
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)ds[y*w+x]=Math.min(ds[y*w+x],g(x+1,y)+1,g(x,y+1)+1)}
  for(let i=0;i<n;i++)hg[i]=(A[i*4]*.3+A[i*4+1]*.6+A[i*4+2]*.1)/255*(r.sprite?.8:1.25)+(r.sprite?Math.sqrt(Math.min(ds[i],15))*.62:0);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=y*w+x,i=k*4,o=((Y0+y)*AT+X0+x)*4,l=x?k-1:k,t=x<w-1?k+1:k,u=y?k-w:k,d=y<h-1?k+w:k,a=hg[l]-hg[t],b=hg[d]-hg[u],m=Math.sqrt(a*a+b*b+1);
    nrm[o]=128+a/m*127;nrm[o+1]=128+b/m*127;nrm[o+2]=E[i];nrm[o+3]=255;
    let s=i;if(!A[i+3])for(const q of[l,t,u,d])if(A[q*4+3]){s=q*4;break}alb[o]=A[s];alb[o+1]=A[s+1];alb[o+2]=A[s+2];alb[o+3]=A[i+3]}}
// paint and bake every picture in small slices so the loading bar keeps moving
async function paintAll(tick){let t=performance.now();for(let i=0;i<jobs.length;i++){draw(jobs[i]);bake(jobs[i]);if(performance.now()-t>30){tick(i/jobs.length);await new Promise(r=>setTimeout(r));t=performance.now()}}tick(1)}
function setSeason(n){if(n===season)return false;season=n;for(const j of jobs)if(j.seasonal){draw(j);bake(j)}return true}

/* ---------- 2. World mesh: 3D blocks for terrain and houses, upright cards for sprites ---------- */
const WL=-.32,solid=new Uint8Array(W*D),V=[];
const ST=12; // pos3 nrm3 uv2 | offset, sway, kind, ao
function quad(out,p,n,r,kind=0,ao=[1,1,1,1],u=[0,0,1,1],off=[0,0,0,0],sw=[0,0,0,0]){
  const U0=(r.x+r.w*u[0])/AT,U1=(r.x+r.w*u[2])/AT,V0=(r.y+r.h*u[1])/AT,V1=(r.y+r.h*u[3])/AT,uv=[[U0,V1],[U1,V1],[U1,V0],[U0,V0]];
  for(const i of[0,1,2,0,2,3])out.push(...p[i],...n,...uv[i],off[i],sw[i],kind,ao[i]);
}
// only tall scenery turns see-through in front of the player; people, work tables and quest things stay solid
const SEE=new Set(['pine','oak','oak2','peach','bamboo','parasol']);
function card(out,x,y,z,name,sway=0,flip=0,sc=1){const r=R[name],w=r.w/PP/2*sc*r.k,h=r.h/PP*sc*r.k;
  quad(out,[[x,y,z],[x,y,z],[x,y+h,z],[x,y+h,z]],[0,0,1],r,SEE.has(name)?6:1,[.6,.6,1,1],flip?[1,0,0,1]:[0,0,1,1],[-w,w,w,-w],[0,0,sway,sway])}
const Z=[0,0,1],X=[1,0,0],XN=[-1,0,0],Y=[0,1,0];
function box(x0,x1,y0,y1,z0,z1,r,top=r,ao=.7){const u=[0,0,Math.min(1,x1-x0),Math.min(1,y1-y0)],a=[ao,ao,1,1];
  quad(V,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],Z,r,0,a,u);
  quad(V,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],X,r,0,a,u);
  quad(V,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],XN,r,0,a,u);
  quad(V,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],Y,top,0,[1,1,1,1],u)}
const block=(a,b,c,d)=>{for(let z=c;z<=d;z++)for(let x=a;x<=b;x++)solid[z*W+x]=1};
function wall(a,b,lo,hi,n,v){for(let y=hi,first=1;y>lo+.01;first=0){const y2=Math.max(lo,y-2),t=(y-y2)/2;
  quad(V,[[a[0],y2,a[1]],[b[0],y2,b[1]],[b[0],y,b[1]],[a[0],y,a[1]]],n,R['cliff'+v],0,[.55,.55,1,1],[0,first?0:.25,1,first?t:.25+t*.75]);y=y2}}
const tall=(x,z)=>inHouse(x,z)?9:H(x,z);
for(let z=0;z<D;z++)for(let x=0;x<W;x++){
  const h=H(x,z),wet=river(x,z);
  if(wet){solid[z*W+x]=1;const y=z<8?1.72:WL,s=(cx)=>cx<=23||cx>=27?0:1;
    quad(V,[[x,y,z+1],[x+1,y,z+1],[x+1,y,z],[x,y,z]],Y,R.dot,2,[s(x),s(x+1),s(x+1),s(x)]);
    if(z===8)quad(V,[[x,WL,8.02],[x+1,WL,8.02],[x+1,1.72,8.02],[x,1.72,8.02]],Z,R.dot,3)}
  else{const ao=(cx,cz)=>{let k=0;for(const[a,b]of[[0,0],[-1,0],[0,-1],[-1,-1]])if(tall(cx+a,cz+b)>h+.3)k++;return 1-k*.24};
    quad(V,[[x,h,z+1],[x+1,h,z+1],[x+1,h,z],[x,h,z]],Y,R.ground,0,[ao(x,z+1),ao(x+1,z+1),ao(x+1,z),ao(x,z)],[x/W,z/D,(x+1)/W,(z+1)/D])}
  const v=h2(x,z)*3|0,f=z+1<D?H(x,z+1):-1,e=x+1<W?H(x+1,z):h,w=x?H(x-1,z):h;
  if(f<h)wall([x,z+1],[x+1,z+1],f,h,Z,v);
  if(e<h)wall([x+1,z+1],[x+1,z],e,h,X,v);
  if(w<h)wall([x,z],[x,z+1],w,h,XN,v);
}
for(const o of houses){const{x,z,w,d,rh,ov,y:y0}=o,h=y0+o.h,x1=x+w,z1=z+d,m=z+d/2,f=R[o.f],r=R[o.roof];block(x|0,Math.ceil(x1)-1,z|0,Math.ceil(z1)-1);
  quad(V,[[x,y0,z1],[x1,y0,z1],[x1,h,z1],[x,h,z1]],Z,f,0,[.6,.6,.9,.9]);
  const sd=[0,0,.32,1];
  for(const[xx,n,a,b]of[[x1,X,z1,z],[x,XN,z,z1]]){quad(V,[[xx,y0,a],[xx,y0,b],[xx,h,b],[xx,h,a]],n,f,0,[.6,.6,.9,.9],sd);quad(V,[[xx,h,a],[xx,h,b],[xx,h+rh,m],[xx,h+rh,m]],n,f,0,[.9,.9,1,1],[.02,.1,.3,.4])}
  const k=rh/(d/2),l=Math.hypot(1,k),ey=h-ov*k,X0=x-.3,X1=x1+.3,ry=h+rh+.06,th=o.roof==='r1'||o.roof==='r3'?.3:.16;
  quad(V,[[X0,ey,z1+ov],[X1,ey,z1+ov],[X1,ry,m],[X0,ry,m]],[0,1/l,k/l],r);
  quad(V,[[X1,ey,z-ov],[X0,ey,z-ov],[X0,ry,m],[X1,ry,m]],[0,1/l,-k/l],r);
  quad(V,[[X0,ey-th,z1+ov],[X1,ey-th,z1+ov],[X1,ey,z1+ov],[X0,ey,z1+ov]],Z,R.wood);
  for(const[q,n]of[[X1,X],[X0,XN]])for(const e of[z1+ov,z-ov])quad(V,[[q,ey-th,e],[q,ry-th,m],[q,ry,m],[q,ey,e]],n,R.wood);
  if(o.f!=='f4'){const en='e'+o.roof[1];card(V,x+.4,ry-.1,m+.02,en+'0');card(V,x1-.4,ry-.1,m+.02,en+'1')}
}
// vermilion torii: two posts, tie beam, and a black-capped lintel
function torii(cx,z,y,w,h){const a=cx-w/2,b=cx+w/2;for(const x of[a,b]){box(x-.15,x+.15,y,y+h,z-.15,z+.15,R.red);box(x-.2,x+.2,y,y+.3,z-.2,z+.2,R.black);if(y<1)solid[(z|0)*W+(x|0)]=1}
  box(a-.35,b+.35,y+h*.72,y+h*.72+.22,z-.09,z+.09,R.red,R.redtop,1);box(a-.6,b+.6,y+h,y+h+.24,z-.17,z+.17,R.red,R.redtop,1);box(a-.75,b+.75,y+h+.24,y+h+.42,z-.22,z+.22,R.black,R.redtop,1);box(cx-.16,cx+.16,y+h*.72+.2,y+h,z-.07,z+.07,R.red)}
torii(16,13.25,0,3.1,3.05);torii(16,7.45,2,2.7,2.3);
// stairs, bridge, fountain, stall
for(let i=0;i<8;i++){const t=(i+1)/4,z1=11-i*.375,z0=z1-.375;for(let x=15;x<17;x++){
  quad(V,[[x,t-.25,z1],[x+1,t-.25,z1],[x+1,t,z1],[x,t,z1]],Z,R.step,0,[.7,.7,1,1]);quad(V,[[x,t,z1],[x+1,t,z1],[x+1,t,z0],[x,t,z0]],Y,R.steptop)}
  for(const[xx,n]of[[15,XN],[17,X]])quad(V,[[xx,0,n===X?z1:z0],[xx,0,n===X?z0:z1],[xx,t,n===X?z0:z1],[xx,t,n===X?z1:z0]],n,R.stone,0,[.6,.6,1,1],[0,0,.4,1])}
for(let x=22;x<28;x++){const y=q=>.06+.55*Math.sin((q-22)/6*Math.PI);
  quad(V,[[x,y(x),18],[x+1,y(x+1),18],[x+1,y(x+1),16],[x,y(x),16]],Y,R.plank);
  for(const z of[16,18]){quad(V,[[x,y(x)-.22,z+.02],[x+1,y(x+1)-.22,z+.02],[x+1,y(x+1),z+.02],[x,y(x),z+.02]],Z,R.red);
    box(x+.42,x+.58,y(x+.5),y(x+.5)+.75,z-.08,z+.08,R.red);box(x+.38,x+.62,y(x+.5)+.75,y(x+.5)+.93,z-.12,z+.12,R.black);
    quad(V,[[x,y(x)+.6,z+.09],[x+1,y(x+1)+.6,z+.09],[x+1,y(x+1)+.75,z+.09],[x,y(x)+.75,z+.09]],Z,R.red);
    quad(V,[[x,y(x)+.75,z+.09],[x+1,y(x+1)+.75,z+.09],[x+1,y(x+1)+.75,z-.09],[x,y(x)+.75,z-.09]],Y,R.red)}}
const FX=18,FZ=16;box(FX,FX+2,0,.6,FZ,FZ+2,R.basin,R.rim);quad(V,[[FX+.2,.62,FZ+1.8],[FX+1.8,.62,FZ+1.8],[FX+1.8,.62,FZ+.2],[FX+.2,.62,FZ+.2]],Y,R.dot,2,[1,1,1,1]);
box(FX+1.55,FX+1.72,.5,1.6,FZ+.5,FZ+.67,R.bam);box(FX+.95,FX+1.75,1.3,1.44,FZ+.52,FZ+.65,R.bam);block(FX,FX+1,FZ,FZ+1);
box(10,12.6,0,.7,19.1,19.65,R.counter,R.plank);block(10,12,18,19);
quad(V,[[9.8,2.25,19.3],[12.8,2.25,19.3],[12.8,2.8,17.8],[9.8,2.8,17.8]],[0,.94,.33],R.awning);for(const x of[9.95,12.55])for(const z of[17.95,19.15])box(x,x+.1,0,z<19?2.7:2.25,z,z+.1,R.wood);
box(13.3,14.1,0,.8,18.6,19.4,R.crate);box(13.45,14,.8,1.35,18.7,19.25,R.crate);block(13,13,18,19);
const lamps=[[11.2,14.3,0],[21.4,14.6,1],[22.4,18.7,0],[28.2,15.4,1],[14.5,22.3,0],[9.2,15.4,1]]; // x, z, paper lantern?
for(const[x,z,p]of lamps){card(V,x,0,z,p?'chochin':'lamp');solid[(z|0)*W+(x|0)]=1}
const CF=[30.5,21];card(V,CF[0],0,CF[1],'logs');card(V,28.8,0,19.6,'jizo');card(V,31.3,0,14.1,'parasol');block(27,30,19,19);block(30,30,20,21);block(30,32,14,14);
card(V,13.6,0,14.0,'w_board');card(V,22.45,0,12.2,'sake');card(V,22.45,1,12.19,'sake');card(V,22.6,0,12.9,'sake');card(V,9.5,0,12.8,'barrel');
card(V,12.6,.05,23.6,'kakashi');card(V,20.4,.05,23.1,'kakashi');
for(const[a,b,c,d]of PAD){const n=Math.ceil((c-a-.7)/2);for(let z=b+.6,i=0;z<d-.3;z+=.62,i++)for(let q=0;q<n;q++)card(V,a+1.35+q*(c-a-2.7)/(n-1),.02,z+q*.004,'rice'+(i&1),.02);
  block(a,c-1,b|0,d-1);quad(V,[[a+.3,.05,d-.3],[c-.3,.05,d-.3],[c-.3,.05,b+.3],[a+.3,.05,b+.3]],Y,R.dot,5)}
// foliage scatter
const TR=[],free=(x,z)=>!inHouse(x|0,z|0)&&!river(x|0,z|0)&&pathDist(x,z)>.9&&padIn(x,z)<-.25;
const tree=(x,z,n,s=1)=>{TR.push([x,z]);card(V,x,H(x|0,z|0),z,n,.06,(x*7|0)&1);if(H(x|0,z|0)<.5)solid[(z|0)*W+(x|0)]=1};
tree(12.9,15.2,'peach');tree(27.9,13.2,'peach');tree(7.6,12.2,'oak');block(17,22,20,20);tree(36.5,18.9,'oak2');
for(let i=0;i<900;i++){const x=rnd()*W,z=rnd()*D,h=H(x|0,z|0),side=x<7.5||x>35,front=z>27.6,top=z<7.4;
  if(!free(x,z)||!(side||front||top))continue;if(front&&!side&&(rnd()>.3||Math.abs(x-16)<3))continue;
  if(top&&(z%4>3.4||houses.some(o=>0)))continue;
  if(TR.some(t=>Math.hypot(t[0]-x,(t[1]-z)*1.3)<(front&&!side?5:1.55)))continue;
  const k=rnd();if(!h&&x<7.5&&z>9&&z<20&&k<.6){TR.push([x,z]);card(V,x,0,z,'bamboo',.05);solid[(z|0)*W+(x|0)]=1;continue}
  tree(x,z,h>1||(k<.35&&!front)?(k<.45?'pine':k<.65?'oak':'peach'):k<.6?'oak':k<.85?'oak2':'peach',.85+rnd()*.35)}
for(let i=0;i<520;i++){const x=rnd()*W,z=rnd()*D;if(!free(x,z)||(z%4>3.8&&z<8))continue;card(V,x,H(x|0,z|0),z,i%9?'tuft'+(rnd()*3|0):'bush',.03,rnd()>.5)}
const mesh=new Float32Array(V);
const VILLAGE={lights:0,npcs:[],bounds:[11,31,8,20.5]};
const heightAt=(x,z)=>{if(x>=15&&x<=17&&z>=8&&z<=11)return Math.min(2,(11-z)/3*2);if(x>=22&&x<=28&&z>=16&&z<=18)return .06+.55*Math.sin((x-22)/6*Math.PI);return H(x|0,z|0)};
const can=(x,z,y)=>{if(x<7||x>35.5||z<5||z>25.4)return false;for(const[a,b]of[[-.25,-.12],[.25,-.12],[-.25,.12],[.25,.12]]){const X=x+a,Q=z+b,br=X>=22&&X<=28&&Q>=16.1&&Q<=17.95;
  if(!br&&solid[(Q|0)*W+(X|0)])return false;if(Math.abs(heightAt(X,Q)-y)>.5)return false}return true};
