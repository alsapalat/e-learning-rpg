/* ---------- 1. Pixel art at 32 px per tile, drawn to match the hero. Runs after the loader has fetched DATA ----------
   Shared rules, taken from her sheet: dark slate ink outline, flat fills, one shadow
   tone cut in as short vertical streaks, muted slates with peach and amber accents. */
const W=40,D=30,AT=2048,PP=32,INK='#2c2a36';
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const h2=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
  return (h2(i,j)*(1-f)+h2(i+1,j)*f)*(1-g)+(h2(i,j+1)*(1-f)+h2(i+1,j+1)*f)*g};
const hex=s=>[1,3,5].map(i=>parseInt(s.substr(i,2),16));
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
const atlas=mk(AT,AT),glowA=mk(AT,AT),R={},jobs=[];let sx=1,sy=1,sh=0,season='winter',asked=0;
const SEA=()=>{asked=1;return season},pick=(sp,su,au,wi)=>({spring:sp,summer:su,autumn:au,winter:wi})[SEA()];
// paint(name,w,h,fn,sprite): sprites get rounded normals, tiles get extruded edges
function paint(name,w,h,fn,sprite,k=1){
  if(sx+w+2>AT){sx=1;sy+=sh+2;sh=0}
  R[name]={x:sx,y:sy,w,h,k};const j={x:sx,y:sy,w,h,fn,sprite};jobs.push(j);
  sx+=w+2;sh=Math.max(sh,h);
}
function draw(j){const{x:sx,y:sy,w,h,fn,sprite}=j;asked=0;
  const c=mk(w,h),e=mk(w,h);
  const px=(x,y,ww,hh,col)=>{c.fillStyle=col;c.fillRect(x,y,ww,hh)},em=(x,y,ww,hh,v=1)=>{const k=v*255|0;e.fillStyle=`rgb(${k},${k},${k})`;e.fillRect(x,y,ww,hh)};
  fn(px,em,c,e);j.seasonal=asked;
  for(const A of[atlas,glowA])A.clearRect(sx-1,sy-1,w+2,h+2);
  if(!sprite)for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1]])atlas.drawImage(c.canvas,sx+dx,sy+dy);
  atlas.drawImage(c.canvas,sx,sy);glowA.drawImage(e.canvas,sx,sy);
}
function outline(c,w,h,col=INK){
  const a=c.getImageData(0,0,w,h).data,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&a[(y*w+x)*4+3]>0;c.fillStyle=col;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!on(x,y)&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))c.fillRect(x,y,1,1);
}
// inked block with clipped corners, a lit top edge and a shadow foot
const slab=(px,x,y,w,h,f,l,s,ink=INK)=>{px(x+1,y,w-2,h,ink);px(x,y+1,w,h-2,ink);px(x+1,y+1,w-2,h-2,f);px(x+2,y+1,w-4,1,l);px(x+1,y+h-3,w-2,2,s)};
// world plan
const inR=(x,z,a,b,c,d)=>x>=a&&x<=b&&z>=c&&z<=d;
const river=(x,z)=>x>=23&&x<=26&&z>=4;
const H=(x,z)=>{if(x<0||z<0||x>=W||z>=D)return 0;if(river(x,z))return z<8?1.4:-.7;return z<4?3.5:z<8?2:0};
// y = floor height, rh = roof rise, ov = eave overhang
const houses=[{x:10,z:10,w:4,d:3,h:2.6,y:0,rh:2.5,ov:.3,roof:'r1',f:'f1'},{x:17,z:9,w:5,d:3,h:2.8,y:0,rh:1.5,ov:.42,roof:'r2',f:'f2'},{x:29,z:11,w:4,d:3,h:2.6,y:0,rh:2.5,ov:.3,roof:'r3',f:'f3'},{x:14.5,z:4.2,w:3,d:1.6,h:1.5,y:2,rh:.95,ov:.4,roof:'r4',f:'f4'}];
const PAD=[[8,21,14,26],[18,21,23,26],[28,22.4,35,26]]; // rice paddies: x0,z0,x1,z1
const padIn=(x,z)=>{let m=-9;for(const[a,b,c,d]of PAD)m=Math.max(m,Math.min(x-a,c-x,z-b,d-z));return m};
const inHouse=(x,z)=>houses.some(o=>x>=Math.floor(o.x)&&x<o.x+o.w&&z>=o.z&&z<o.z+o.d);
const boxDist=(x,z,a,b,c,d)=>Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d));
const pathDist=(x,z)=>Math.min(boxDist(x,z,12.3,21,13.6,19.2),boxDist(x,z,6,22.6,16,18),boxDist(x,z,27.2,36,16,18),boxDist(x,z,15,17,19,27),boxDist(x,z,15,17,2,14),boxDist(x,z,30,32,14,17));
const GS={spring:['#67917a','#86b183','#9cc58e','#b9d9a0'],summer:['#4c7a64','#68996d','#7db077','#9bc886'],autumn:['#8a7a58','#b09a68','#c4b078','#dcc88e'],winter:['#aab4d0','#d9e0ee','#eef2f9','#ffffff']};
const g_=i=>GS[SEA()][i],SNOW='#f3f6fc',SNOWS='#c3cbe2',SK='#8a6a68',WIN=()=>SEA()==='winter';
const RED='#d9604f',REDL='#f08f78',REDS='#a03f45';
paint('ground',W*PP,D*PP,(px,em,c)=>{const keep=seed;seed=77;
  const w=W*PP,h=D*PP,im=c.createImageData(w,h),d=im.data,g=GS[SEA()].map(hex);
  const st=['#cfc3c4','#c2b6bd','#dacdc6','#b8aeb8'].map(hex),hi=hex('#ebdfd4'),lo=hex('#a398a8'),gap=hex('#77708a'),bank=hex(pick('#dcc5ae','#dcc5ae','#d3b896','#e8ebf4')),bank2=hex(pick('#c4a998','#c4a998','#b89a7c','#c9d0e2')),
    mud=hex(pick('#8d8279','#7d7568','#a98d68','#dfe4f0')),mud2=hex(pick('#7a7070','#6b6659','#93784f','#c3cbe2')),snowy=season==='winter',sn=hex(SNOW),sn2=hex(SNOWS);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const wx=x/PP,wz=y/PP;let col;
    const row=Math.floor(y/12),off=(row&1)*8,k0=Math.floor((x+off)/16),wide=h2(k0>>1,row)>.62,cw=wide?32:16,ci=wide?k0>>1:k0,ox=wide?(k0>>1)*32:k0*16,lx=x+off-ox,ly=y-row*12;
    const ccx=(ox-off+cw/2)/PP,ccz=(row*12+6)/PP,jit=(h2(ox,row)-.5)*.5;
    if(pathDist(ccx,ccz)+jit<.12){
      const e=lx===0||ly===0,cn=(lx<3||lx>cw-3)&&(ly<2||ly>10)&&!((lx===2||lx===cw-2)&&(ly>1&&ly<11));
      col=e||cn?gap:ly===1?hi:ly>9?lo:st[h2(ox+3,row)*4|0];
      if(!e&&!cn&&h2(ox,row+77)>.86&&Math.abs(lx-cw*.5-(ly>>2))<1&&ly>2&&ly<9)col=lo;
      if(snowy&&vn(wx*1.3+4,wz*1.6)+(ly<3?.12:0)>.6)col=vn(wx*1.3+4,wz*1.6+.09)>.6?sn:sn2;
    }else{
      const pd=pathDist(wx,wz),n=vn(wx*.55,wz*.75)*.7+vn(wx*1.7+9,wz*2.1)*.3;
      col=n>.6?g[2]:n<.33?g[0]:g[1];
      if(n>=.33&&n<.36&&(x>>1)%3===0)col=g[0];if(n<=.6&&n>.57&&(x>>1)%3===1)col=g[2];
      const pi=padIn(wx,wz);if(pi>.28)col=(x>>1)%9===4||vn(x*.09,y*.25)>.66?mud2:mud;else if(pi>.2)col=hex(snowy?'#aab4d0':'#6f5f5c');else if(pi>0)col=n>.5?g[2]:g[1];
      const near=(river(Math.floor(wx-.42),Math.floor(wz))||river(Math.floor(wx+.42),Math.floor(wz)))&&wz>=4;
      if(near)col=vn(x*.12,y*.2)>.62?bank2:bank;
    }
    const i=(y*w+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;
  }
  c.putImageData(im,0,0);
  const ok=(x,y,m)=>pathDist(x/PP,y/PP)>m&&padIn(x/PP,y/PP)<-.1&&!river(Math.floor(x/PP-.6),Math.floor(y/PP))&&!river(Math.floor(x/PP+.6),Math.floor(y/PP));
  for(let i=0;i<2600;i++){const x=rnd()*w|0,y=rnd()*h|0;if(!ok(x,y,.4))continue;const a=rnd()>.45?g_(0):g_(3);px(x,y,1,4,a);px(x+2,y-2,1,6,a);px(x+4,y+1,1,3,a)}
  const litter=pick(['#f9c3cc','#fbdbe0','#eda0b0'],0,['#d9604f','#eda24f','#f0c860'],0); // fallen petals or leaves
  if(litter)for(let i=0;i<3200;i++){const x=rnd()*w|0,y=rnd()*h|0;if(vn(x*.012,y*.014)<.42||padIn(x/PP,y/PP)>0)continue;const k=litter[rnd()*3|0];px(x,y,2,1,k);px(x+1,y+1,2,1,k)}
  if(!snowy)for(let i=0;i<360;i++){const x=rnd()*w|0,y=rnd()*h|0;if(!ok(x,y,.6))continue;const a=pick(['#fff4ea','#f9bfce','#f5d66a'],['#fff4ea','#a9b8f0','#f0b45c'],['#e8604f','#fff4ea','#eda24f'],[])[rnd()*3|0];px(x+1,y,2,4,a);px(x,y+1,4,2,a);px(x+1,y+1,2,2,a==='#f0b45c'?'#fff4ea':'#d08a2e')}
  seed=keep;
});
for(let v=0;v<3;v++)paint('cliff'+v,32,64,px=>{
  px(0,0,32,64,'#4a4860');
  for(let r=0;r<5;r++){const y=r*13-1,o=-(((r+v)&1)*9);for(let i=0;i<3;i++){const x=o+i*16,k=h2(i+r*4,v),f=k>.6?'#a9a6ba':k>.25?'#9693ab':'#8683a0';px(x+1,y+1,14,11,f);px(x,y+2,16,9,f);px(x+2,y+1,12,1,'#c5c1cf');px(x+1,y+9,14,3,'#6f6c89');if(k>.7){px(x+9,y+4,1,4,'#6f6c89')}}}
  for(let i=0;i<8;i++){const l=5+(h2(i,v+3)*7|0);px(i*4,0,4,l,g_(2));px(i*4+3,2,1,l-2,g_(1));px(i*4,l,3,2,g_(0));px(i*4+1,l+2,1,1,INK)}px(0,0,32,2,g_(3))});
const S1='#a9a6ba',S2='#c5c1cf',S3='#7a7793';
paint('stone',32,32,px=>{px(0,0,32,32,INK);for(let r=0;r<3;r++)for(let i=-1;i<3;i++){const x=i*16+(r&1)*8;px(x+1,r*11+1,15,9,S1);px(x+1,r*11+1,15,1,S2);px(x+1,r*11+8,15,2,S3)}});
paint('basin',64,32,px=>{px(0,0,64,32,INK);px(1,1,62,5,'#d9d2d8');px(1,5,62,1,S3);for(let i=0;i<4;i++){px(i*16+1,7,14,13,S1);px(i*16+1,7,14,1,S2);px(i*16+1,16,14,3,S3)}});
paint('rim',64,64,px=>{px(0,0,64,64,INK);px(1,1,62,62,'#d9d2d8');for(let i=16;i<64;i+=16){px(i,0,1,7,S3);px(i,57,1,7,S3);px(0,i,7,1,S3);px(57,i,7,1,S3)}px(6,6,52,52,INK)});
paint('step',32,8,px=>{px(0,0,32,8,'#9d99b0');px(0,0,32,2,'#c9c3cf');if(WIN())px(0,0,32,3,SNOW);px(0,7,32,1,INK);px(0,1,1,7,INK);px(18,3,1,3,S3)});
paint('steptop',32,12,px=>{px(0,0,32,12,'#cdc4cb');px(0,0,32,2,'#9a94aa');px(0,11,32,1,'#ebe2e0');if(WIN()){px(0,0,32,9,SNOW);px(0,8,32,1,SNOWS)}px(0,0,1,12,S3)});
const w1='#b98768',w2='#d9a883',w3='#8a5f56';
paint('plank',32,64,px=>{for(let y=0;y<64;y+=8){px(0,y,32,8,w1);px(0,y+1,32,1,w2);px(0,y+6,32,1,w3);px(0,y+7,32,1,INK);px(2,y+3,2,2,INK);px(28,y+3,2,2,INK);if(h2(y,3)>.4)px(10+(h2(y,4)*8|0),y+4,7,1,w3);if(WIN()&&h2(y,9)>.35){px(0,y+1,h2(y,8)*20|0,5,SNOW);px(20+h2(y,6)*8|0,y+1,12,5,SNOW)}}});
paint('wood',32,32,px=>{px(0,0,32,32,w1);px(0,0,32,1,INK);px(0,31,32,1,INK);px(0,0,1,32,INK);px(31,0,1,32,INK);px(1,1,30,2,w2);px(1,28,30,3,w3);px(9,7,1,12,w3);px(20,12,1,13,w3)});
paint('red',32,32,px=>{px(0,0,32,32,RED);px(0,0,32,3,REDL);px(0,27,32,5,REDS);px(0,31,32,1,INK);px(0,0,1,32,INK);px(31,0,1,32,INK);px(3,4,2,20,REDL)});
paint('redtop',32,32,px=>{px(0,0,32,32,RED);px(0,0,32,2,INK);px(0,30,32,2,INK);px(0,3,32,3,REDL);if(WIN()){px(0,3,32,22,SNOW);px(0,25,32,3,SNOWS)}});
paint('black',32,32,px=>{px(0,0,32,32,'#4a4860');px(0,0,32,3,'#6f6c89');px(0,31,32,1,INK);if(WIN()){px(0,0,32,12,SNOW);px(0,12,32,3,SNOWS)}});
paint('bam',16,32,px=>{const w=WIN();px(0,0,16,32,'#9dbb74');px(0,0,4,32,'#c6da98');px(12,0,4,32,'#6f8f5b');px(0,15,16,2,INK);px(0,31,16,1,INK);px(0,0,1,32,INK);px(15,0,1,32,INK);if(w)px(0,0,16,4,SNOW)});
paint('crate',32,32,px=>{px(0,0,32,32,INK);px(1,1,30,30,w1);px(6,7,20,18,w3);for(let y=8;y<25;y+=6){px(6,y,20,4,w1);px(6,y,20,1,w2)}px(1,1,30,1,w2);px(5,6,22,1,INK);px(5,25,22,1,INK);px(5,6,1,20,INK);px(26,6,1,20,INK);px(2,2,2,2,INK);px(28,2,2,2,INK);px(2,28,2,2,INK);px(28,28,2,2,INK)});
paint('counter',84,32,(px)=>{px(0,0,84,32,INK);px(1,1,82,4,w2);px(1,4,82,1,w3);for(let i=0;i<6;i++){px(1+i*14,6,13,19,i&1?'#8f96b8':'#fbe9dc');px(1+i*14,21,13,4,i&1?'#6d7499':'#dfc6bd')}});
paint('awning',96,58,px=>{for(let i=0;i<8;i++){const p=i&1,x=i*12;px(x,0,12,52,INK);px(x,1,11,49,p?'#fdf0e4':'#6c7cb0');px(x,1,11,3,p?'#ffffff':'#95a4d0');px(x,36,11,3,p?'#dfcbc6':'#4d5a8c');px(x,50,11,3,p?'#fdf0e4':'#6c7cb0');px(x+1,53,9,2,p?'#dfcbc6':'#4d5a8c');px(x+3,55,5,1,INK)}if(WIN()){for(let x=0;x<96;x++){const l=16+(Math.sin(x*.3)*3|0);px(x,0,1,l,SNOW);px(x,l,1,2,SNOWS)}}px(0,0,96,1,INK)});
// plaster over dark timber, paper shoji, plank skirting and an indigo noren
function facade(name,w,h,wall,o){paint(name,w,h,(px,em)=>{
  const[a,b]=wall,k='#6b5260',kl='#92748a',wd='#a87c66',wl='#c99d80',ws='#7d5a55';
  px(0,0,w,h,a);for(let i=0;i<w/10;i++){const x=h2(i,w)*w|0,y=24+h2(i,h)*(h-60)|0;px(x,y,6,1,b);px(x+3,y+2,5,1,b)}
  px(0,h-26,w,26,INK);for(let x=1;x<w;x+=8){px(x,h-25,7,18,wd);px(x,h-25,1,18,wl);px(x+6,h-25,1,18,ws)}px(0,h-7,w,6,wl);px(0,h-7,w,1,INK);px(0,h-2,w,2,ws);
  const bm=(x,y,ww,hh)=>{px(x-1,y-1,ww+2,hh+2,INK);px(x,y,ww,hh,k);ww>hh?px(x,y,ww,1,kl):px(x,y,1,hh,kl)};
  bm(1,1,w-2,6);bm(1,h-30,w-2,4);for(const x of o.b)bm(x,1,5,h-9);
  const shoji=(x,y,ww,hh,nx,ny,v)=>{px(x-2,y-2,ww+4,hh+4,INK);px(x-1,y-1,ww+2,hh+2,ws);px(x,y,ww,hh,'#ffe9c2');em(x,y,ww,hh,v);px(x,y,ww,3,'#fff7e4');
    for(let i=1;i<nx;i++){px(x+i*ww/nx|0,y,1,hh,ws);em(x+i*ww/nx|0,y,1,hh,0)}for(let i=1;i<ny;i++){px(x,y+i*hh/ny|0,ww,1,ws);em(x,y+i*hh/ny|0,ww,1,0)}};
  for(const[x,y,ww]of o.win)shoji(x,y,ww,h-36-y,Math.round(ww/7),3,.85);
  for(const x of o.door){shoji(x,h-52,30,43,4,5,.8);px(x+14,h-52,2,43,ws);em(x+14,h-52,2,43,0);px(x,h-19,30,10,wd);em(x,h-19,30,10,0);px(x,h-19,30,1,INK);
    const c=o.noren||'#5b6aa3';px(x-3,h-55,36,2,INK);for(let i=0;i<3;i++){const X=x-1+i*11;px(X,h-54,11,15,INK);em(X,h-54,11,15,0);px(X,h-54,10,14,c);px(X,h-42,10,2,'#45507f');px(X,h-54,10,1,'#8b98c9')}
    const m='#fdf0e4',q=x+11;px(q+2,h-47,5,4,m);px(q,h-49,2,2,m);px(q+3,h-51,2,2,m);px(q+7,h-49,2,2,m)}
  px(0,0,1,h,INK);px(w-1,0,1,h,INK);
})}
facade('f1',128,84,['#f7ead9','#dccdc4'],{b:[1,40,82,122],win:[[9,26,28],[90,26,28]],door:[49]});
facade('f2',160,90,['#f1eff3','#d2cedb'],{b:[1,50,104,154],win:[[11,26,35],[114,26,35]],door:[65]});
facade('f3',128,84,['#f0dcc0','#d3b99f'],{b:[1,40,82,122],win:[[9,26,28],[49,26,30]],door:[89]});
paint('f4',96,48,(px,em)=>{ // hillside shrine: vermilion posts, sacred rope, offering box
  px(0,0,96,48,'#fdf0e4');px(30,8,36,34,INK);px(31,9,34,33,'#ffdf9e');em(31,9,34,33,.75);for(let i=0;i<5;i++){px(31+i*8,9,1,33,REDS);em(31+i*8,9,1,33,0)}px(31,24,34,1,REDS);
  for(const x of[1,26,66,89]){px(x-1,0,8,42,INK);px(x,0,6,42,RED);px(x,0,2,42,REDL)}px(0,0,96,7,INK);px(0,1,96,5,RED);px(0,1,96,1,REDL);
  for(let x=8;x<88;x++){const y=9+(Math.sin((x-8)/80*Math.PI)*5|0);px(x,y,1,4,(x%6)<3?'#e8cf9a':'#b9966a');em(x,y,1,4,0)}for(const x of[22,46,70]){px(x,14,4,3,'#fff');px(x+2,17,4,3,'#fff');px(x,20,4,3,'#fff');em(x,14,6,9,0)}
  px(0,41,96,7,INK);px(0,42,96,5,S1);px(0,42,96,1,S2);px(36,30,24,13,INK);px(37,31,22,11,'#a87c66');em(36,30,24,13,0);for(let i=0;i<5;i++)px(39+i*4,31,2,5,INK);px(0,0,1,48,INK);px(95,0,1,48,INK)});
const drift=(px,w,from,amp)=>{for(let x=0;x<w;x++){const l=from+Math.sin(x*.17)*amp+Math.sin(x*.41+2)*amp*.5|0;px(x,1,1,l,SNOW);px(x,l-1,1,3,SNOWS);px(x,l+2,1,1,INK)}for(let i=0;i<w/14;i++)px(h2(i,w)*w|0,8+h2(i,3)*(from-22)|0,6,1,SNOWS)};
const thatch=(n,w,[a,b,s])=>paint(n,w,100,px=>{
  px(0,0,w,100,a);for(let r=0;r<5;r++){const y=8+r*17;for(let x=0;x<w;x++){const q=h2(x>>1,r+n.charCodeAt(1)),l=y+17+(q*5|0);
    if(h2(x,r+20)>.62)px(x,y+4+(q*5|0),1,6+(q*6|0),s);if(h2(x,r+40)>.7)px(x,y+2,1,7,b);px(x,l-2,1,2,s)}}
  if(!WIN())for(let i=0;i<9;i++){const x=h2(i,w+5)*(w-14)|0,y=20+h2(i,8)*58|0;px(x,y,10,2,g_(1));px(x+2,y+2,9,2,g_(0))}
  px(0,90,w,9,s);for(let x=0;x<w;x+=2)px(x,91,1,7,a);px(0,90,w,1,INK);px(0,99,w,1,INK);
  if(WIN())drift(px,w,72,4);
  px(0,0,w,11,INK);px(1,1,w-2,8,WIN()?SNOW:s);if(!WIN())px(1,1,w-2,2,b);for(let x=8;x<w;x+=20){px(x-1,0,7,18,INK);px(x,1,5,16,'#8a6a68');px(x,1,2,16,'#b08d82')}
  px(0,0,1,100,INK);px(w-1,0,1,100,INK)});
thatch('r1',148,['#cfae7e','#ead09e','#a3815f']);thatch('r3',148,['#bfa384','#dcc4a4','#937662']);
const kawara=(n,w,h,[a,b,s])=>paint(n,w,h,px=>{ // rounded clay tiles in columns
  px(0,0,w,h,INK);for(let x=0;x<w;x+=11)for(let y=6;y<h;y+=11){px(x,y,10,10,a);px(x+1,y,2,9,b);px(x+7,y,3,10,s);px(x+1,y+9,8,1,s);px(x,y+10,2,1,INK)}
  for(let x=0;x<w;x+=11){px(x,h-9,10,8,INK);px(x+1,h-8,8,6,a);px(x+3,h-6,4,3,b)}
  if(WIN())drift(px,w,h*.7|0,3);
  px(0,0,w,8,INK);px(1,1,w-2,5,WIN()?SNOW:b);px(1,5,w-2,1,s);px(0,h-1,w,1,INK);px(0,0,1,h,INK);px(w-1,0,1,h,INK)});
kawara('r2',186,74,['#7f86ab','#a9b0cf','#595f86']);kawara('r4',122,46,['#6f9c98','#a0c6ba','#4c7276']);
// cat ears for the roof ridges and lanterns, same build as the hero's
const ears=(n,a,s)=>[0,1].forEach(f=>paint(n+f,24,24,(px,em,c)=>{for(let y=0;y<22;y++){const l=Math.max(0,3-y*.2)|0,r=6+y*.72|0,X=(x,ww,col)=>px(f?23-x-ww+1:x,y+1,ww,1,col);X(2+l,r-l,a);if(y>6&&y<20){const q=(y-6)*.42|0;X(5,2+Math.min(q,6),'#f9b5a2')}if(y>16)X(3,r-1,s)}outline(c,24,24)},1));
ears('e1','#cfae7e','#a3815f');ears('e2','#7f86ab','#595f86');ears('e3','#bfa384','#937662');
// foliage: clumps with a flat base, a lit cap, a cut-in shadow foot and hair-like streaks
function clumps(px,list,[l,a,s,k],sd){for(const[cx,cy,r]of list)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
  const an=Math.atan2(y,x),q=Math.hypot(x,y)/(r*(1+.055*Math.sin(an*7+cx+sd)));if(q>1)continue;
  const q2=Math.hypot(x+r*.2,y+r*.34)/r,q3=Math.hypot(x+r*.3,y+r*.45)/r;let c=q3<.55?l:q2>.98?s:a;
  if(q>.93&&y>-r*.15)c=k;const m=((x+cx*3)%7+7)%7;
  if(c===a&&m===2&&y>r*.05&&y<r*(.25+h2(x+cx,cy)*.45))c=s;if(c===a&&m===5&&y>-r*.25&&y<r*.02&&h2(x+cx,cy+3)>.5)c=l;
  px(cx+x,cy+y,1,1,c)}}
// bare winter branches with snow lying on the upper side
function bare(px,x,y,a,l,w,k){for(let i=0;i<l;i++){const X=x+Math.cos(a)*i|0,Y=y+Math.sin(a)*i|0;px(X-(w>>1),Y,w,w>2?2:w,SK);px(X-(w>>1),Y,1,w>2?2:w,'#b08d82');if(Math.abs(Math.cos(a))>.35){px(X-(w>>1),Y-2,Math.max(2,w),2,SNOW)}}
  const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;if(k<1){px(X-2|0,Y-2|0,5,3,SNOW);return}const j=h2(X|0,Y|0)-.5;
  bare(px,X,Y,a-.5-j*.3,l*.78,Math.max(1,w-2),k-1);bare(px,X,Y,a+.52-j*.3,l*.74,Math.max(1,w-2),k-1)}
const oak=(n,ramps,sd)=>paint(n,104,124,(px,em,c)=>{const ramp=ramps[SEA()];
  px(44,78,16,42,SK);px(44,78,4,42,'#b08d82');px(55,78,5,42,'#634c56');px(50,92,1,12,'#634c56');px(38,116,28,5,SK);px(38,119,28,2,'#634c56');
  if(!ramp){bare(px,49,88,-2.15,25,7,4);bare(px,55,88,-1.02,25,7,4);bare(px,52,82,-1.57,24,7,4);px(36,117,32,4,SNOW)}
  else{px(35,74,6,12,'#634c56');px(62,70,6,14,'#634c56');
    clumps(px,[[30,68,20],[74,68,20],[52,74,20],[22,48,18],[82,46,18],[52,52,26],[36,28,20],[66,26,20],[51,19,15]],ramp,sd);
    if(n==='peach'&&season==='spring')for(let i=0;i<46;i++){const x=12+h2(i,1)*80|0,y=8+h2(i,2)*74|0,d=c.getImageData(x,y,1,1).data;if(d[3]&&d[0]>200){px(x,y+1,3,1,'#fffafa');px(x+1,y,1,3,'#fffafa')}}}
  outline(c,104,124)},1);
// zelkova, ginkgo, and the one that matters: cherry in spring, maple in autumn
oak('oak',{spring:['#c3e0a6','#9cc58e','#6f9c7b','#4d6f60'],summer:['#94c487','#6da275','#4c7c66','#375a53'],autumn:['#f6c888','#e29d62','#b87150','#7f4c48']},3);
oak('oak2',{spring:['#dbe8a8','#b6d089','#86a86f','#5f7f5f'],summer:['#b4d283','#8bb16c','#638b5f','#466752'],autumn:['#ffeaa0','#f3cb62','#cf9b48','#94693f']},11);
oak('peach',{spring:['#ffeaee','#f9c3cf','#e096ab','#ad6d86'],summer:['#a8cf8c','#7fae78','#5b8868','#416156'],autumn:['#f79a78','#db5f50','#a93f4a','#6f2f42']},5);
paint('pine',80,144,(px,em,c)=>{const w_=WIN();px(34,116,12,26,SK);px(34,116,3,26,'#b08d82');px(42,116,4,26,'#634c56');
  for(let t=5;t>=0;t--){const y0=3+t*18,hh=34,mw=11+t*5;for(let y=0;y<hh;y++){const w=mw*Math.pow(y/hh,.8)+2;for(let x=-w|0;x<=w;x++){const lob=Math.abs(Math.sin((x+t*3)*.42))*6;if(y>hh-1-lob)continue;
    const foot=y>hh-5-lob;let k=x<-w*.3&&y<hh*.6?'#8fb3a4':x>w*.5?'#4f7170':'#6a9189';if(foot)k='#3f585f';else if(((x+60)%8)===3&&y>hh*.45&&y<hh*.8)k='#4f7170';if(w_&&!foot&&y>hh*.38&&y<hh*.8-lob*.4)k=x>w*.45?SNOWS:SNOW;px(40+x,y0+y,1,1,k)}}}outline(c,80,144)},1);
paint('bamboo',84,150,(px,em,c)=>{const S=[[12,20],[26,4],[40,14],[54,0],[68,16]],au=season==='autumn';
  for(const[x,t]of S){px(x,t+8,5,142-t,'#9dbb74');px(x,t+8,1,142-t,'#cfe0a2');px(x+4,t+8,1,142-t,'#6f8f5b');for(let y=t+18;y<150;y+=17)px(x-1,y,7,2,'#5f7d58')}
  for(const[x,t]of S)for(let i=0;i<11;i++){const s=i&1?1:-1,X=x+2+s*(3+h2(i,x)*9|0),Y=t+4+i*7+(h2(x,i)*4|0);for(let j=0;j<9;j++){px(X+s*j,Y+(j*.7|0),2,3,j<4?pick('#b5d190','#8fbb78','#c3c681','#a8c08c'):pick('#8cb07a','#679468','#a0a266','#7f9d77'));if(WIN()&&j<6)px(X+s*j,Y+(j*.7|0)-1,2,2,SNOW)}}
  outline(c,84,150,'#3f5450')},1);
// azalea, hydrangea, red dodan, snowy camellia
paint('bush',56,38,(px,em,c)=>{clumps(px,[[15,24,12],[40,24,12],[28,17,15]],pick(['#c3e0a6','#9cc58e','#6f9c7b','#4d6f60'],['#8fbb84','#6a9a73','#4c7c66','#375a53'],['#f2a27c','#d9705a','#a8484d','#713344'],[SNOW,'#e4e9f4','#7d9f8e','#4f6f68']),2);
  const f=pick(['#f59ab8','#fff4f6'],['#8fa2ee','#d9dcff'],0,['#d9604f','#ffe08a']);if(f)for(const[x,y]of[[10,20],[22,9],[36,13],[43,22],[27,24],[17,27]]){px(x,y+1,7,4,f[0]);px(x+1,y,5,6,f[0]);px(x+2,y+1,2,2,f[1]);px(x+4,y+3,1,1,f[1])}outline(c,56,38)},1);
for(let v=0;v<3;v++)paint('tuft'+v,30,22,(px,em,c)=>{for(let x=3;x<27;x++){const p=(x+v)%6,b=(x+v)/6|0,t=1-Math.abs(p-2.5)/3,e=1-Math.abs(x-15)/15,h=3+t*(5+h2(b,v)*6)*(.5+e*.5)|0;px(x,21-h,1,h,p<3?g_(2):g_(1));if(p===0)px(x,17,1,4,g_(0))}if(WIN())for(let x=3;x<27;x++)px(x,17+(h2(x,v)*2|0),1,5,SNOW);
  const f=pick(['#f5d66a','#fff4ea','#f7a9bf'],['#fff4ea','#9fb0f2','#f0b45c'],['#e8504a','#e8504a','#fff4ea'],0);if(f&&v)for(let i=0;i<3;i++){const x=3+i*9,y=2+(i*v*3)%6,k=f[v];if(season==='autumn'&&v===1){px(x,y+2,7,2,k);px(x+3,y-1,1,6,k);px(x+1,y,1,1,k);px(x+5,y,1,1,k);px(x+1,y+5,1,1,k);px(x+5,y+5,1,1,k)}else{px(x,y+1,6,4,k);px(x+1,y,4,6,k);px(x+2,y+2,2,2,'#d08a2e')}}outline(c,30,22,pick('#4f7264','#3f6156','#74624f','#8792b4'))},1);
paint('lamp',40,66,(px,em,c)=>{const l=S2,m=S1,s=S3; // stone toro
  px(17,1,6,5,m);px(17,1,2,5,l);px(12,6,16,3,m);px(7,9,26,4,m);px(4,13,32,4,m);px(4,16,32,2,s);px(12,6,10,1,l);px(5,13,24,1,l);if(WIN()){px(16,0,8,3,SNOW);px(8,8,24,4,SNOW);px(4,12,32,3,SNOW)}
  px(10,18,20,14,m);px(10,18,3,14,l);px(27,18,3,14,s);px(14,19,12,11,INK);px(15,20,10,9,'#ffd27e');em(15,20,10,9,1);px(17,22,6,6,'#fff3cf');px(19,20,2,9,s);em(19,20,2,9,0);
  px(7,32,26,5,m);px(7,32,26,1,l);px(7,35,26,2,s);px(15,37,10,19,m);px(15,37,3,19,l);px(22,37,3,19,s);px(14,45,12,2,s);px(8,56,24,8,m);px(8,56,24,1,l);px(8,61,24,3,s);px(24,58,5,2,g_(1));outline(c,40,66)},1);
paint('chochin',34,96,(px,em,c)=>{px(5,6,4,89,'#8a6a68');px(5,6,1,89,'#b08d82');px(3,10,26,3,'#8a6a68');px(3,10,26,1,WIN()?SNOW:'#b08d82');px(21,13,1,5,INK); // paper lantern on a post
  px(17,18,10,3,INK);px(14,21,16,20,'#ff9d6e');px(12,24,20,14,'#ff9d6e');px(16,23,9,15,'#ffd9a0');em(12,21,20,20,1);for(let y=24;y<40;y+=4){px(12,y,20,1,'#d9604f');em(12,y,20,1,.4)}px(17,41,10,3,INK);px(21,44,2,5,'#d9604f');
  px(19,29,5,4,'#7c3040');px(17,27,2,2,'#7c3040');px(20,26,2,2,'#7c3040');px(23,27,2,2,'#7c3040');outline(c,34,96)},1);
paint('jizo',84,44,(px,em,c)=>{for(let i=0;i<3;i++){const x=6+i*26,y=i===1?0:5; // roadside guardians in red bibs
  px(x+4,y+4,14,12,S1);px(x+6,y+2,10,2,S1);px(x+5,y+4,3,9,S2);px(x+7,y+9,3,1,INK);px(x+13,y+9,3,1,INK);px(x+10,y+12,2,1,INK);px(x+2,y+17,18,38-y-3,S1);px(x+2,y+17,3,35-y,S2);px(x+17,y+17,3,35-y,S3);px(x+4,y+16,14,10,RED);px(x+4,y+16,14,2,REDL);px(x+7,y+25,8,2,REDS);px(x+4,y+1,14,3,WIN()?SNOW:RED);if(WIN())px(x+4,y+4,14,1,RED)}px(2,38,80,5,S3);px(2,38,80,1,WIN()?SNOW:S2);outline(c,84,44)},1);
paint('parasol',112,104,(px,em,c)=>{px(54,20,4,66,'#8a6a68');px(54,20,1,66,'#b08d82'); // red tea parasol over a felt bench
  for(let y=0;y<30;y++){const w=8+Math.pow(y/29,.72)*45|0;for(let x=-w;x<=w;x++){const s=Math.floor((x/w+1)*4.5);px(56+x,y+3,1,1,y>26?REDS:s&1?RED:REDL)}}for(let i=0;i<9;i++)px(4+i*12,33,8,3,'#fdf0e4');px(52,0,8,4,INK);if(WIN())for(let y=0;y<11;y++){const w=8+Math.pow(y/29,.72)*45|0;px(56-w,y+2,w*2,2,y>9?SNOWS:SNOW)}
  px(16,82,80,8,RED);px(16,82,80,2,REDL);px(16,88,80,3,REDS);px(20,91,5,12,'#8a6a68');px(87,91,5,12,'#8a6a68');px(30,76,10,6,'#fdf0e4');px(31,75,8,2,'#7fae78');px(66,79,18,3,'#6b5260');for(let i=0;i<3;i++)px(68+i*5,75,4,4,['#f7a9bf','#fff4ea','#a8cf8c'][i]);outline(c,112,104)},1);
paint('kakashi',48,72,(px,em,c)=>{px(22,20,4,51,'#8a6a68');px(2,30,44,3,'#8a6a68');px(8,27,32,20,'#6c7cb0');px(8,27,6,14,'#95a4d0');px(34,27,6,14,'#4d5a8c');px(14,42,20,6,'#4d5a8c');px(22,27,4,10,'#fdf0e4');px(3,28,5,6,'#ead09e');px(40,28,5,6,'#ead09e'); // scarecrow
  px(16,11,16,14,'#fdf0e4');px(19,16,2,3,INK);px(27,16,2,3,INK);px(22,20,4,1,INK);for(let y=0;y<10;y++)px(24-4-y*1.6|0,y+3,8+y*3.2|0,1,y>7?'#a3815f':'#ead09e');if(WIN())px(14,3,20,4,SNOW);outline(c,48,72)},1);
// one tile-wide row of rice: seedlings, green, gold and bowed, then snowy stubble
for(let v=0;v<2;v++)paint('rice'+v,64,40,(px)=>{const H=pick(12,28,28,6),hi=pick('#c9e3a0','#a6d088','#f6dc8c',SNOW),md=pick('#8fbd7e','#6da271','#e0b45c','#b79a78'),lo=pick('#5f8f6c','#45745f','#a87d44','#7d675f');
  for(let i=0;i<8;i++){const x=i*8+(v?4:0);for(let b=0;b<5;b++){const h=H-(Math.abs(b-2)*H*.14|0)-(h2(i+b*9,v)*H*.18|0),dx=(b-2);for(let y=0;y<h;y++){const q=y/h,X=x+3+dx*(1+q*q*1.4)|0;px(((X%64)+64)%64,39-y,1,1,q>.72?hi:q>.3?md:lo)}
    if(season==='autumn'){const X=((x+3+dx*2.6|0)%64+64)%64;px(X,40-h,2,5,'#ffe9a8');px(X+1,44-h,1,2,'#c98a35')}}}},1);
paint('sign',40,40,(px,em,c)=>{px(17,20,5,19,w1);px(20,20,2,19,w3);px(2,4,35,19,w1);px(2,4,35,2,w2);px(2,20,35,3,w3);const p=INK;px(17,13,7,5,p);px(13,10,3,3,p);px(17,7,3,3,p);px(22,7,3,3,p);px(26,10,3,3,p);outline(c,40,40)},1);
paint('sake',30,34,(px,em,c)=>{px(2,3,26,28,'#fbeedd');px(23,3,5,28,'#dfcbc6');px(2,3,3,28,'#ffffff');px(3,1,24,4,WIN()?SNOW:'#ead09e');px(2,9,26,2,'#cfae7e');px(2,26,26,2,'#cfae7e');px(9,13,12,11,RED);px(12,16,6,5,'#fbeedd');px(14,14,2,9,RED);outline(c,30,34)},1);
paint('barrel',28,34,(px,em,c)=>{px(3,2,22,30,w1);px(1,8,26,18,w1);px(3,2,4,30,w2);px(20,3,5,29,w3);px(13,8,1,18,w3);px(1,9,26,3,'#8488a8');px(1,23,26,3,'#8488a8');px(1,11,26,1,'#5a5c7a');px(1,25,26,1,'#5a5c7a');px(5,1,18,4,w2);outline(c,28,34)},1);
paint('logs',44,20,(px,em,c)=>{px(4,10,36,8,'#8a6a68');px(8,5,28,7,w1);px(8,5,28,1,w2);px(4,15,36,3,'#634c56');for(const x of[2,35]){px(x,9,7,8,w2);px(x+2,11,3,4,w3)}px(14,11,16,3,'#f7a35c');em(14,11,16,3,.8);outline(c,44,20)},1);
for(let f=0;f<4;f++)paint('fire'+f,28,40,(px,em)=>{for(let y=0;y<40;y++)for(let x=0;x<28;x++){const hh=y/40,w=11*Math.pow(hh,.75)*(hh>.88?.85:1),cx=13.5+Math.sin(y*.27+f*1.57)*(1-hh)*5,d=Math.abs(x-cx)/w;if(d>1||y<4+(h2(x>>2,f)*6|0)*2)continue;px(x,y,1,1,d<.4&&hh>.5?'#fff1c4':d<.72?'#ffc062':'#f4825a');em(x,y,1,1,1)}},1);
paint('dot',2,2,(px)=>px(0,0,2,2,'#ffffff'),1);
paint('tent',116,78,(px,em,c)=>{for(let y=0;y<76;y++){const w=y*.72+2;for(let x=-w|0;x<=w;x++){const door=Math.abs(x)<(y-18)*.3&&y>18,st=Math.floor((x/w+1)*4);px(58+x,y+1,1,1,door?'#45435c':Math.abs(x)<(y-18)*.3+2&&y>16?INK:y>69?'#c98f86':st&1?'#fdf0e4':'#f2a592')}}px(20,60,12,2,'#d07f77');outline(c,116,78)},1);
// Characters, creatures, items and stations come from assets/sprites.png. "k" scales art drawn on a finer grid.
const DIR=['s','sw','w','nw','n','ne','e','se'];
for(const[n,[x,y,w,h,k=1,glow=0]]of Object.entries(DATA.sprites.sprites))paint(n,w,h,(px,em,c,e)=>{c.drawImage(DATA.sheet,x,y,w,h,0,0,w,h);
  if(glow){const d=c.getImageData(0,0,w,h).data;for(let i=0;i<w*h;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];if(d[i*4+3]&&r>215&&g>95&&b<115&&r-b>120)em(i%w,i/w|0,1,1,1)}}},1,k);
paint('nobori',22,96,(px,em,c)=>{px(3,1,3,94,w1);px(3,3,17,2,w1);px(6,5,14,62,RED);px(6,5,14,2,REDL);px(18,5,2,62,REDS);for(let i=0;i<4;i++){const y=11+i*14;px(9,y,8,2,'#fdf6ee');px(8,y+3,10,2,'#fdf6ee');px(11,y+5,4,4,'#fdf6ee')}outline(c,22,96)},1);
/* ---------- Placeholder art for the science quests. A picture of the same name in assets/ui.png or sprites.png wins. ---------- */
const spare=(n,w,h,fn,k)=>{if(!R[n])paint(n,w,h,fn,1,k)};
spare('i_wire',48,48,(px,em,c)=>{for(let r=0;r<3;r++)for(let a=0;a<220;a++){const q=a/220*Math.PI*2,x=24+Math.cos(q)*(15-r*.5),y=18+r*6+Math.sin(q)*8;px(x|0,y|0,3,3,Math.sin(q)>.2?'#b9683f':'#e39a62')}px(38,30,8,3,'#e39a62');px(44,31,3,7,'#e39a62');px(5,12,3,8,'#e39a62');outline(c,48,48)},.67);
const cell=(px,x,y,w,h)=>{px(x,y,w,h,'#f0b04a');px(x,y,w,h*.22|0,'#ffd98f');px(x,y+h*.78|0,w,h*.22|0,'#c98035');px(x+w*.16|0,y,w*.17|0,h,'#5f6690');px(x+w*.16|0,y,w*.17|0,h*.22|0,'#8b93bd');px(x+w,y+h*.28|0,5,h*.44|0,'#d5d9e8');px(x-3,y+2,3,h-4,'#aab0c6')};
spare('i_battery',48,48,(px,em,c)=>{cell(px,7,14,32,20);outline(c,48,48)},.67);
spare('e_battery',96,48,(px,em,c)=>{cell(px,8,8,78,32);outline(c,96,48)});
const lamp=(on)=>(px,em,c)=>{const a=on?'#ffb95e':'#cfc8cf',l=on?'#fff0b8':'#e6e0e2',s=on?'#e98a45':'#a29caa';px(27,2,10,4,'#5a5c7a');
  for(let y=0;y<36;y++){const w=8+Math.sqrt(1-((y-17.5)/18.5)**2)*17|0;px(32-w,6+y,w*2,1,a);px(32-w+3,6+y,w*.5|0,1,l);px(32+w-6,6+y,5,1,s)}for(let y=11;y<40;y+=6)px(12,y,40,1,s);if(on){px(24,16,14,16,'#fff6d2')}
  px(16,43,32,8,'#b98768');px(16,43,32,2,'#d9a883');px(16,49,32,2,'#8a5f56');px(10,46,7,5,'#d5d9e8');px(47,46,7,5,'#d5d9e8');outline(c,64,56)};
spare('e_lantern_off',64,56,lamp(0));spare('e_lantern_on',64,56,lamp(1));
const fish=on=>(px,em,c)=>{const a=on?'#ffab86':'#c5c3d4',l=on?'#ffe9b0':'#e2e0ea',s=on?'#e0705a':'#9793ab';for(let x=0;x<36;x++){const h=Math.sin((x+3)/41*Math.PI)*14|0;px(10+x,24-h,1,h*2,a);px(10+x,24-h+2,1,h*.6|0,l);if(x%8===7)px(10+x,24-h+3,1,h*2-5|0,s)}px(44,14,8,20,s);px(48,10,6,8,s);px(48,30,6,8,s);px(16,20,4,4,INK);px(26,6,10,5,s);
  px(16,43,32,8,'#b98768');px(16,43,32,2,'#d9a883');px(30,37,4,7,'#8a5f56');px(10,46,7,5,'#d5d9e8');px(47,46,7,5,'#d5d9e8');outline(c,64,56)};
spare('e_fishlamp_off',64,56,fish(0));spare('e_fishlamp_on',64,56,fish(1));
spare('w_board',56,60,(px,em,c)=>{px(8,14,5,45,w1);px(43,14,5,45,w1);px(4,12,48,30,w1);px(4,12,48,2,w2);px(4,39,48,3,w3);px(0,5,56,7,'#7f86ab');px(0,5,56,2,'#a9b0cf');px(5,2,46,4,'#7f86ab');for(const[x,y,k]of[[8,17,'#fdf0e4'],[23,19,'#ffe2a6'],[37,16,'#f9d5c3']]){px(x,y,12,16,k);px(x+5,y+1,2,2,RED);px(x+2,y+6,8,1,S3);px(x+2,y+9,8,1,S3);px(x+2,y+12,5,1,S3)}outline(c,56,60)});
