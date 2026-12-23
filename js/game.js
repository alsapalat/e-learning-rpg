/* ---------- Game layer. Runs any quest module: it knows step types, never a particular lesson.
   Step types: talk, explore, catch, craft, cook, wait, order, lab. Add one in TYPES to extend it. ---------- */
const GAME=(()=>{
const $=i=>document.getElementById(i),KEY='neko-quest-v3',wait=ms=>new Promise(r=>setTimeout(r,ms)),rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),any=a=>a[rint(0,a.length-1)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// profile = carried between quests; run = this attempt
const newProfile=()=>({name:'',charm:'star',easy:true,sound:true,read:false,coins:0,xp:0,stamps:{},done:{}});
const newRun=q=>({quest:q.id,step:0,bag:{},fav:q.secret?any(Object.keys(q.secret.clues)):null,top:null,used:null,seed:rint(1,1e9),took:[],seen:[],inside:false,stars:{},slips:0,lv:0,lit:q.home.lit?[...q.home.lit]:null,free:false});
let QS=[],Q=null,P=newProfile(),G=null;
let RUNS={}; // unfinished quests, so changing module loses nothing
const save=()=>{if(G)RUNS[G.quest]=G;try{localStorage.setItem(KEY,JSON.stringify({P,RUNS,now:G&&G.quest}))}catch(e){}};
// menu pictures: full-quality art from assets/ui.png
const spot_=n=>{const u=DATA.sprites.ui[n];if(u)return[u[4]?DATA.lab:DATA.ui,...u.slice(0,4)];const f=n.startsWith('face_')?n.slice(5)+'0':n,r=R[f]||R.i_star;return[atlas.canvas,r.x,r.y,r.w,r.h]};
const pics={};const pic=n=>{if(!pics[n]){const[im,x,y,w,h]=spot_(n),z=im===atlas.canvas?3:1,m=Math.max(w,h),c=mk(m*z,m*z);c.imageSmoothingEnabled=false;c.drawImage(im,x,y,w,h,(m-w)/2*z,(m-h)/2*z,w*z,h*z);pics[n]=c.canvas.toDataURL()}return`<img class="px" alt="" src="${pics[n]}">`};
const ico=n=>pic('i_'+n);
// sounds: tiny square-wave notes
let AC=null;const note=(f,t=0,d=.09,v=.045,ty='square')=>{if(!P.sound||!AC)return;const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+t;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0005,s+d);o.connect(g).connect(AC.destination);o.start(s);o.stop(s+d)};
const sfx={pick:()=>{note(660);note(990,.07)},tap:()=>note(440,0,.05,.025),bad:()=>{note(200,0,.14);note(150,.1,.18)},win:()=>[523,659,784,1047].forEach((f,i)=>note(f,i*.1,.16)),chop:()=>note(260,0,.05,.05,'triangle'),drop:()=>note(880,0,.07,.03,'sine')};
addEventListener('pointerdown',()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}},true);
const toast=(h,ms=2200)=>{const d=document.createElement('div');d.innerHTML=h;$('toast').append(d);while($('toast').children.length>2)$('toast').firstChild.remove();setTimeout(()=>d.remove(),ms)};
const has=(n,c=1)=>(G.bag[n]||0)>=c,give=(n,c=1)=>{G.bag[n]=(G.bag[n]||0)+c;hud()},take=(n,c=1)=>{G.bag[n]-=c;if(G.bag[n]<=0)delete G.bag[n];hud()};
const mine=()=>P.stamps[Q.id]||(P.stamps[Q.id]=[]);
const stamp=k=>{if(!k||mine().includes(k))return;mine().push(k);P.xp+=DATA.course.points.stamp;sfx.win();toast(`New stamp: ${esc(Q.stamps[k][0])}!`)};
// *key words* become highlights; n limits how many letters show, for the typing effect
const rich=(t,n=1e9)=>{let h='',on=0,c=0;for(const ch of t){if(ch==='*'){h+=on?'</mark>':'<mark>';on=!on;continue}if(c++>=n)break;h+=esc(ch)}return h+(on?'</mark>':'')};
const label=k=>Q.items[k]||k;
const fill=s=>s.replaceAll('{name}',P.name.replaceAll('*','')).replaceAll('{clue}',G.fav?Q.secret.clues[G.fav]:'').replaceAll('{secret}',G.fav?label(G.fav).toLowerCase():'');
const sync=()=>{ENG.busy=!$('modal').hidden||!$('dlg').hidden||!$('fade').classList.contains('gone');if(ENG.busy){ENG.hero.path=[];ENG.hero.cb=null}};

/* --- talking --- */
const face=n=>{const c=Q.cast[n],s=c.sprite||n;$('face').innerHTML=pic(s==='pip'?'pip0':'face_'+s);$('name').textContent=c.name};
const canRead='speechSynthesis'in self,speak=t=>{if(!P.read||!canRead)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replaceAll('*',''));u.lang='en';u.rate=.92;speechSynthesis.speak(u)}catch(e){}},hush=()=>{try{canRead&&speechSynthesis.cancel()}catch(e){}};
function say(n,line,opts){return new Promise(res=>{face(n);speak(fill(line)+(opts?'. '+opts.join(', or '):''));$('dlg').hidden=false;$('more').hidden=!!opts;$('opts').innerHTML='';sync();const t=fill(line),len=[...t.replaceAll('*','')].length;let i=0;const L=$('line');clearInterval(say.t);
  if(ENG.calm)i=len;L.innerHTML=rich(t,i);say.t=setInterval(()=>{i=Math.min(len,i+2);L.innerHTML=rich(t,i);if(i>=len)clearInterval(say.t)},28);
  const end=v=>{hush();clearInterval(say.t);$('dlg').onclick=null;removeEventListener('keydown',key);$('dlg').hidden=true;sfx.tap();sync();res(v)};
  const nx=()=>{if(opts)return;if(i<len){i=len;L.innerHTML=rich(t)}else end()},key=e=>{if((e.key===' '||e.key==='Enter')&&!opts){e.preventDefault();nx()}};
  $('dlg').onclick=nx;addEventListener('keydown',key);
  if(opts)opts.forEach((o,k)=>{const b=document.createElement('button');b.className='btn alt';b.textContent=o;b.onclick=e=>{e.stopPropagation();end(k)};$('opts').append(b)})})}
const talk=async a=>{for(const[n,l]of a)await say(n,l)};
const modal=(h,c='')=>{while($('toast').children.length>1)$('toast').firstChild.remove();$('box').innerHTML=h;$('modal').className=c;$('modal').hidden=false;$('modal').scrollTop=0;$('toast').style.top='6px';sync()},shut=()=>{$('modal').hidden=true;$('toast').style.top='';sync()};
const fade=async(t,fn)=>{$('msg').textContent=t;$('msg').hidden=false;$('fade').classList.remove('gone');sync();await wait(450);fn();await wait(350);$('fade').classList.add('gone');sync()};

/* --- places in the village that a quest can use by name: x, z, bubble height, where to stand, picture, sprite --- */
const PLACES={gate:{x:16,z:7.45,y:4.7,to:[16,6.6],icon:'gate'},well:{x:19.3,z:16.9,y:1.9,to:[19.5,18.5],icon:'drop'},
  table:{x:17.95,z:20.55,y:1.5,to:[17.95,19.5],icon:'craft',sprite:'s_table'},board:{x:19.3,z:20.55,y:1.7,to:[19.3,19.5],sprite:'s_board'},
  lantern:{x:21.4,z:14.6,y:3.35,to:[20.9,15.6],icon:'lantern'},stall:{x:12.1,z:19.4,y:3.1,to:[12.2,20.4],icon:'lantern'},farlamp:{x:28.2,z:15.4,y:3.35,to:[28.3,16.5],icon:'lantern'},shrine:{x:16,z:5.8,y:4.3,to:[16,6.4],icon:'lantern'},garden:{x:14.9,z:20.6,y:2.4,to:[15.6,20.8],icon:'lantern'},
  westroad:{x:9,z:18.2,y:1.6,to:[9.1,17.2],icon:'push'},bridge:{x:20.6,z:16.6,y:2.8,to:[20.7,17.6],icon:'push'},eastroad:{x:30.2,z:16.6,y:2.9,to:[30.3,17.5],icon:'push'},tower:{x:33.6,z:15.9,y:4.2,to:[33.4,17],icon:'push'},
  pan:{x:20.65,z:20.55,y:1.75,to:[20.65,19.5],sprite:'s_pan',smoke:1},kettle:{x:22,z:20.55,y:2.95,to:[22,19.5],sprite:'s_kettle',smoke:1}};
const step=()=>!G||G.free?null:Q.steps[G.step],ofType=t=>{const s=step();return s&&s.type===t?s:null};
const spot=(n,o)=>({id:n,...PLACES[n],h:PLACES[n].icon==='lantern'?pic('e_lantern_off'):PLACES[n].icon==='push'?pic('push1'):PLACES[n].icon?ico(PLACES[n].icon):'',...o});
const at=n=>ENG.VILLAGE.npcs.find(p=>p.id===n);
const person=(n,o)=>{const p=at(n),c=Q.cast[n];return{id:n,get x(){return p.x},y:1.95,z:p.z,get to(){if(!c.wander)return c.stand;const w=ENG.VILLAGE,s=ENG.hero.x<p.x?-1:1;for(const d of[s,-s])if(w.can(p.x+d*1.15,p.z+.4,0))return[p.x+d*1.15,p.z+.4];return[p.x,p.z+.95]},h:ico('talk'),...o}};
const next=()=>{G.step++;G.lv=0;stuck=0;guide=0;save();hud();bubs();const s=step();if(!s)return reward();TYPES[s.type].auto?.(s)};
const TYPES={
  talk:{bubbles:s=>[person(s.who,{goal:1,act:async()=>{await talk(s.lines);next()}})]},
  explore:{bubbles:s=>[spot('gate',{goal:1,act:enterWoods})]},
  catch:{bubbles:s=>[spot(s.at,{goal:1,act:()=>catchGame(s)})]},
  craft:{bubbles:s=>[spot('table',{goal:1,act:()=>craft(s)})]},
  cook:{bubbles:cookEnts},
  wait:{bubbles:s=>[spot('table',{goal:1,act:()=>waitGame(s)})],auto:s=>waitGame(s)},
  lab:{bubbles:s=>[spot(s.at,{goal:1,act:()=>labGame(s)})]},
  order:{bubbles:s=>[person(s.who,{goal:1,act:async()=>{await talk(s.lines);orderGame(s)}})]}};
const ents=()=>{ // everything that can be tapped right now
  if(!G)return[];if(inWoods())return woodEnts();const s=step(),o=s?TYPES[s.type].bubbles(s):[];
  if(!s){for(const n in Q.cast)if(at(n))o.push(person(n,{act:()=>say(n,Q.cast[n].idle)}));if(Q.steps.some(s=>s.type==='explore'))o.push(spot('gate',{act:enterWoods}))}
  else{const p=Q.steps.slice(0,G.step).reverse().find(p=>p.remind);if(p&&G.step<=Q.steps.findIndex(s=>s.type==='explore'))o.push(person(p.remind[0],{act:()=>say(...p.remind)}))}
  const h=ENG.hero;if(Math.hypot(h.x-13.6,h.z-15)<3.2||G.free)o.push({id:'modules',x:13.6,y:2.3,z:14,to:[13.9,14.9],h:ico('gate').replace(/src="[^"]*"/,pic('w_board').match(/src="[^"]*"/)[0]),act:modulesBoard});
  return o};
const woodsStep=()=>ofType('explore')||Q.steps.find(s=>s.type==='explore');

/* --- the Whispering Woods: nine rooms joined by a random tree plus one loop --- */
let F=null;const inWoods=()=>F&&ENG.world===F;
function makeWoods(sd,W_=woodsStep()){let s=sd;const rn=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296},ri=(a,b)=>a+Math.floor(rn()*(b-a+1)),mix=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
  const M=5,PX=9,PZ=8,w=M*2+PX*3,d=M*2+PZ*3,fl=new Uint8Array(w*d),rooms=[],links=[];
  const dig=(a,b,c,e,v)=>{for(let z=c;z<=e;z++)for(let x=a;x<=b;x++)if(!fl[z*w+x])fl[z*w+x]=v};
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){const rw=ri(5,7),rh=ri(4,5),x=M+c*PX+ri(0,PX-1-rw),z=M+r*PZ+ri(0,PZ-2-rh);rooms.push({i:r*3+c,x,z,w:rw,h:rh,cx:x+rw/2,cz:z+rh/2});dig(x,x+rw-1,z,z+rh-1,1)}
  // spanning tree from the entrance, then one extra link for a loop
  const nb=i=>[i%3?i-1:-1,i%3<2?i+1:-1,i-3,i+3].filter(j=>j>=0&&j<9),dist={7:0},open=[7],all=[];
  while(Object.keys(dist).length<9){const i=open[rn()<.6?open.length-1:ri(0,open.length-1)],n=nb(i).filter(j=>!(j in dist));if(!n.length){open.splice(open.indexOf(i),1);continue}const j=n[ri(0,n.length-1)];dist[j]=dist[i]+1;open.push(j);links.push([i,j])}
  for(let i=0;i<9;i++)for(const j of nb(i))if(j>i&&!links.some(l=>l.includes(i)&&l.includes(j)))all.push([i,j]);links.push(mix(all)[0]);
  for(const[i,j]of links){const A=rooms[i],B=rooms[j],ax=A.cx|0,az=A.cz|0,bx=B.cx|0,bz=B.cz|0;if(Math.abs(i-j)===1){const lo=Math.min(ax,bx),hi=Math.max(ax,bx),m=i<j?B.x-1:A.x-1;dig(Math.min(ax,m),Math.max(ax,m)+1,az,az+1,2);dig(m,m+1,Math.min(az,bz),Math.max(az,bz)+1,2);dig(Math.min(bx,m),Math.max(bx,m)+1,bz,bz+1,2)}
    else{const m=i<j?B.z-1:A.z-1;dig(ax,ax+1,Math.min(az,m),Math.max(az,m),2);dig(Math.min(ax,bx),Math.max(ax,bx)+1,m,m+1,2);dig(bx,bx+1,Math.min(m,bz),Math.max(m,bz),2)}}
  const st=rooms[7],far=rooms.filter(r=>r.i!==7).sort((a,b)=>dist[b.i]-dist[a.i]),items=[],npc=[],spot=(r,n)=>{const o=[];for(let z=r.z+1;z<r.z+r.h-1;z++)for(let x=r.x+1;x<r.x+r.w-1;x++)o.push([x+.5,z+.6]);return mix(o).slice(0,n)};
  const guard=far.shift(),gold=far.shift(),rest=mix(far),add=(r,n,k)=>spot(r,k).forEach(([x,z])=>items.push({k:n,x,z,id:items.length,r:r.i}));
  const kinds=Object.keys(W_.gather).filter(k=>!(W_.guard&&k===W_.guard.item));kinds.forEach((k,i)=>add(rest[i%rest.length],k,W_.gather[k]));
  const tops=mix(Q.secret?Object.keys(Q.secret.clues):[]);tops.forEach((k_,i)=>{const r=rest[(5-i%6+6)%6];const used=items.filter(t=>t.r===r.i),p=spot(r,9).find(q=>!used.some(u=>Math.hypot(u.x-q[0],u.z-q[1])<1.2))||[r.cx,r.cz];items.push({k:tops[i],top:1,x:p[0],z:p[1],id:items.length,r:r.i})});
  const T={x:guard.cx,z:guard.cz,r:guard.i},C={x:gold.cx,z:gold.cz,r:gold.i},exit={x:st.cx,z:st.z+st.h-.7};
  const puffs=[rest[0],rest[3]].map(r=>({r,x:r.cx,z:r.cz,a:rn()*6,t:0}));
  const isF=(x,z)=>x>=0&&z>=0&&x<w&&z<d&&fl[z*w+x]>0,sol=new Uint8Array(w*d),block=(x,z)=>sol[(z|0)*w+(x|0)]=1;if(W_.guard)block(T.x,T.z);block(C.x,C.z);
  const HI=.75,ht=(x,z)=>isF(x|0,z|0)?0:HI;
  const o=ENG.build(()=>{
    const fq=(x,z,h,u,v,ao)=>quad(V,[[x,h,z+1],[x+1,h,z+1],[x+1,h,z],[x,h,z]],Y,R.ground,0,ao,[u/W,v/D,(u+1)/W,(v+1)/D]);
    for(let z=0;z<d;z++)for(let x=0;x<w;x++){const f=fl[z*w+x],h=f?0:HI,ao=(a,b)=>{let k=0;if(f)for(const[i,j]of[[0,0],[-1,0],[0,-1],[-1,-1]])if(!isF(a+i,b+j))k++;return 1-k*.2},A=[ao(x,z+1),ao(x+1,z+1),ao(x+1,z),ao(x,z)];
      if(f===2)fq(x,z,h,13+x%7,14+z%2,A);else fq(x,z,h,x%6,10+z%5,A);
      if(!f){const v=h2(x,z)*3|0;if(isF(x,z+1))wall([x,z+1],[x+1,z+1],0,HI,Z,v);if(isF(x+1,z))wall([x+1,z+1],[x+1,z],0,HI,X,v);if(isF(x-1,z))wall([x,z],[x,z+1],0,HI,XN,v);
        let up=0;for(let k=1;k<=4;k++)for(const e of[-1,0,1])if(isF(x+e,z-k))up=1;const side=isF(x-1,z)||isF(x+1,z)||isF(x,z+1);
        const q=h2(x+sd%97,z*3);if(!up&&q<.34)card(V,x+.5,HI,z+.35,any2(['pine','oak','peach','oak2','pine'],q*40),.05,x&1);else if(q>.55)card(V,x+.5,HI,z+.5,q>.8?'bush':'tuft'+(x%3),.03,x&1)}
      else if(f===1&&h2(x*3,z+sd%53)>.72)card(V,x+.3+h2(x,z)*.4,0,z+.3,'tuft'+(z%3),.03)}
    const e=exit,b=(x)=>box(x-.13,x+.13,0,2.3,e.z-.13,e.z+.13,R.red);b(e.x-1.1);b(e.x+1.1);box(e.x-1.3,e.x+1.3,1.65,1.83,e.z-.08,e.z+.08,R.red,R.redtop,1);box(e.x-1.6,e.x+1.6,2.3,2.62,e.z-.18,e.z+.18,R.red,R.redtop,1);
    card(V,st.x+.6,0,st.z+.5,'lamp')});
  const gl=[{x:st.x+.6,y:1.35,z:st.z+.8,r:6,c:[2.6,1.4,.6]},{x:T.x,y:1.2,z:T.z+.6,r:5,c:[.7,1,.6]},{x:C.x,y:1,z:C.z+.6,r:5,c:[2.4,1.6,.5]}];
  for(const k of kinds)gl.push({k,x:0,y:.9,z:0,r:4.5,c:[1.7,1.3,.7]});
  const can=(x,z,y)=>{for(const[a,b]of[[-.25,-.12],[.25,-.12],[-.25,.12],[.25,.12]]){const X=x+a|0,Q=z+b|0;if(!isF(X,Q)||sol[Q*w+X])return false}return true};
  // proof that every pickup can be reached
  const seen=new Set([(st.cz|0)*w+(st.cx|0)]),q=[...seen];for(let i=0;i<q.length;i++)for(const k of[1,-1,w,-w]){const n=q[i]+k;if(!seen.has(n)&&fl[n]){seen.add(n);q.push(n)}}
  const okay=items.every(t=>seen.has((t.z|0)*w+(t.x|0)))&&seen.has((T.z|0)*w+(T.x|0));
  return{...o,W:w,D:d,can,heightAt:ht,npcs:[],lights:gl,bounds:[8,w-8,8,d-7],rooms,links,items,T,C,exit,puffs,okay,start:[st.cx,st.cz]}}
const any2=(a,k)=>a[(k|0)%a.length];
const homeLook=()=>({season:(G&&G.free?Q.after:Q.home).season,time:(G&&G.free?Q.after:Q.home).time,lit:G&&!G.free&&G.lit?G.lit:null});
const woodSeason=()=>{const a=woodsStep().seasons||['spring','summer','autumn'];return a[G.seed%a.length]};
async function enterWoods(){const s=ofType('explore'),w=woodsStep();if(s)await talk(s.lines);else{G.seed=rint(1,1e9);G.took=[];G.seen=[]}
  const n=woodSeason();await fade(`${w.title}\n…it is ${n} in here!`,openWoods);toast('Walk into things to pick them up')}
function openWoods(){if(F)ENG.free(F);let n=0;do{if(n++)G.seed=(G.seed*7+13)%1e9|0;F=makeWoods(G.seed)}while(!F.okay&&n<9);G.inside=true;ENG.setLook({season:woodSeason(),time:woodsStep().time||(G.seed%2?'dusk':'noon')});ENG.enter(F,F.start[0],F.start[1]+.3,'n');idle=0;save();hud();bubs()}
const goHome=async()=>{const s=ofType('explore');await fade('Back to the village',()=>{G.inside=false;ENG.setLook(homeLook());s?ENG.enter(ENG.VILLAGE,15,18.9,'w'):ENG.enter(ENG.VILLAGE,16,6.2,'s')});if(s){stamp(s.stamp);next()}else{hud();bubs()}};
const listDone=()=>{const g=woodsStep().gather;return Object.keys(g).every(k=>has(k,g[k]))};
const here=t=>!G.took.includes(t.id)&&!(t.top&&G.top===t.k);
function woodEnts(){const o=[];if(!F)return o;const w=woodsStep(),done=listDone(),fr=G.free;
  if(w.guard&&!has(w.guard.item)&&!fr)o.push({id:'guard',x:F.T.x,y:1.7,z:F.T.z,to:[F.T.x,F.T.z+1],h:ico('talk'),near:7,act:riddle});
  if(!G.took.includes('chest'))o.push({id:'chest',x:F.C.x,y:1.3,z:F.C.z,to:[F.C.x,F.C.z+1],h:ico('coin'),near:7,act:()=>{G.took.push('chest');P.coins+=DATA.course.coins.chest;P.xp+=DATA.course.points.chest;sfx.win();toast(`Treasure! +${DATA.course.coins.chest} coins`);save();hud();bubs()}});
  if(!fr)for(const t of F.items)if(t.top&&here(t))o.push({id:'t'+t.id,x:t.x,y:1.35,z:t.z,to:[t.x,t.z],h:ico(t.k),near:5,act:()=>{G.top=t.k;sfx.pick();toast(`${esc(label(t.k))} is in your bag. ${esc(Q.secret.ask)}`,2600);save();hud();bubs()}});
  o.push({id:'exit',x:F.exit.x,y:2.9,z:F.exit.z,to:[F.exit.x,F.exit.z-.6],h:ico('gate'),goal:done||fr,near:done||fr?0:5,act:()=>done||fr?goHome():say(...w.notYet)});return o}
async function riddle(){const u=woodsStep().guard,w=u.who,q=any(u.riddles);let k=await say(w,q.q,q.a);while(k!==q.ok){sfx.bad();await say(w,q.no);k=await say(w,q.q,q.a)}sfx.win();await say(w,u.thanks);give(u.item,woodsStep().gather[u.item]);toast(`+${woodsStep().gather[u.item]} ${esc(label(u.item))}`);save();bubs();checkList()}
const checkList=()=>{if(ofType('explore')&&listDone())toast('List complete! Head back to the gate',3200)};

/* --- minigame: catch the good things, dodge the bad --- */
function catchGame(s){const need=s.need,lv=P.easy?0:1;let x=100,got=0,leafs=0,spout=100,t=0,drops=[],due=.5,on=0,last=0;
  modal(`<h2>${esc(s.title)}</h2><canvas id="pond" width="400" height="400"></canvas><p id="wp">${rich(s.say)}</p>`);
  const c=$('pond').getContext('2d');c.scale(2,2);const put=(n,X,Y,s=1)=>{const[a,b,w,h]=DATA.sprites.ui['i_'+n],z=36*s;c.drawImage(DATA.ui,a,b,w,h,X-z/2,Y-z/2,z,z)};
  const mv=e=>{const b=$('pond').getBoundingClientRect();x=Math.max(14,Math.min(186,(e.clientX-b.left)/b.width*200))};$('pond').onpointerdown=e=>{$('pond').setPointerCapture(e.pointerId);mv(e)};$('pond').onpointermove=mv;
  const k={},kd=e=>{k[e.key]=1},ku=e=>delete k[e.key];addEventListener('keydown',kd);addEventListener('keyup',ku);
  const loop=n=>{const dt=Math.min(.05,(n-last)/1000||.016);last=n;t+=dt;if(k.ArrowLeft)x=Math.max(14,x-170*dt);if(k.ArrowRight)x=Math.min(186,x+170*dt);
    spout=100+Math.sin(t*1.1)*52+Math.sin(t*2.3)*22;due-=dt;if(due<0){const leaf=Math.random()<s.badShare[lv];drops.push({x:leaf?20+Math.random()*160:spout,y:leaf?-10:50,leaf,v:s.speed[lv]+Math.random()*24});due=s.every[lv]}
    c.fillStyle='#46607c';c.fillRect(0,0,200,200);c.fillStyle='#577592';for(let i=0;i<9;i++)c.fillRect(i*24+4,0,8,200);c.fillStyle='#f3f6fc';c.fillRect(0,186,200,14);c.fillStyle='#c3cbe2';c.fillRect(0,186,200,3);
    c.fillStyle='#2c2a36';c.fillRect(0,22,spout+9,16);c.fillStyle='#9dbb74';c.fillRect(0,24,spout+7,12);c.fillStyle='#d3e6a6';c.fillRect(0,24,spout+7,3);c.fillStyle='#5f7d58';for(let i=20;i<spout;i+=34)c.fillRect(i,24,2,12);
    for(const d of drops){d.y+=d.v*dt;put(d.leaf?s.bad:s.good,d.x,d.y,.7);if(!d.end&&d.y>152&&d.y<176&&Math.abs(d.x-x)<17){d.end=1;d.y=999;if(d.leaf){leafs++;got=Math.max(0,got-1);sfx.bad();$('wp').textContent=s.oops}else{got++;sfx.drop();$('wp').textContent=got<5?'Good catch!':got<need?'Nearly full!':'Full!'}}}drops=drops.filter(d=>d.y<215);
    put(s.tool,x,170,1.15);c.fillStyle='#2c2a36';c.fillRect(8,6,184,12);c.fillStyle='#8fb4ec';c.fillRect(10,8,180*got/need,8);
    if(got>=need){removeEventListener('keydown',kd);removeEventListener('keyup',ku);on=1;if(s.star)G.stars[s.star]=leafs<=s.starIfMissed?1:0;for(const k in s.give)give(k,s.give[k]);stamp(s.stamp);setTimeout(()=>{shut();next();toast(esc(s.fact))},600)}
    if(!on)catchGame.f=requestAnimationFrame(loop)};catchGame.win=()=>{got=need};requestAnimationFrame(loop)}

/* --- crafting grid --- */
function craft(st){const id=st.recipes.find(k=>!has(k)),r=Q.recipes[id],bonus=r.bonus!=null&&G.top,want=r.grid,cells=Array(9).fill(null),stock={...G.bag};if(bonus)stock[G.top]=1;let sel=null;
  const uses=[...new Set(want.filter(Boolean)),...(bonus?[G.top]:[])],hid=k=>(r.hide||[]).includes(k);
  modal(`<h2>${esc(r.title)}</h2><p>${rich(r.say)}</p><div class="craft"><div class="grid"></div><span class="pix">▸</span><button class="out" aria-label="Take it"></button></div><div class="row" id="stock"></div><p class="small" id="cm">Drag a piece to the grid, or tap it and then a square.</p>`);
  const box=$('box'),match=()=>want.every((v,k)=>(v||null)===cells[k]||(bonus&&r.bonus===k&&cells[k]===G.top));
  const draw=()=>{const ok=match();box.querySelector('.grid').innerHTML=cells.map((v,i)=>{const w=want[i],hint=!v&&w&&!hid(w),q=v?'':w&&hid(w)?'?':bonus&&r.bonus===i?'+':'';return`<button class="cell ${q?'hint':''}" data-i="${i}" aria-label="Square ${i+1}">${v?ico(v):hint?`<span class="ghost">${ico(w)}</span>`:q}</button>`}).join('');
    const o=box.querySelector('.out');o.className='out'+(ok?' ok':'');o.innerHTML=ok?ico(id):'';
    $('stock').innerHTML=uses.map(k=>`<button class="it ${sel===k?'sel':''}" data-k="${k}" aria-label="${esc(label(k))}" ${stock[k]>0?'':'disabled style="opacity:.3"'}>${ico(k)}<b>${stock[k]||0}</b></button>`).join('');
    if(ok)$('cm').textContent=bonus&&!cells[r.bonus]?'It works! Add your secret item in the + square, or tap to take it.':'It works! Tap it to take it.';
    else if(cells.filter(Boolean).length>=want.filter(Boolean).length)$('cm').textContent='Not quite. Look at the faint shapes.'};
  const put=(i,k)=>{if(cells[i]){stock[cells[i]]++;cells[i]=null}if(k&&stock[k]>0){cells[i]=k;stock[k]--;if(!stock[k])sel=null;sfx.tap()}draw()};
  let dr=null;const mvv=e=>{if(!dr)return;if(!dr.el&&Math.hypot(e.clientX-dr.x,e.clientY-dr.y)>8){dr.el=document.createElement('div');dr.el.id='drag';dr.el.innerHTML=ico(dr.k);document.body.append(dr.el)}if(dr.el){dr.el.style.left=e.clientX+'px';dr.el.style.top=e.clientY+'px'}};
  const up=e=>{if(!dr)return;const d=dr;dr=null;if(d.el){d.el.remove();const c=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.cell');if(d.from!=null)put(d.from,null);if(c)put(+c.dataset.i,d.k);supp=performance.now()}};let supp=0;
  box.onpointerdown=e=>{const b=e.target.closest('.it,.cell');if(!b)return;const k=b.dataset.k||cells[b.dataset.i];if(!k||(b.dataset.k&&!(stock[k]>0)))return;dr={k,x:e.clientX,y:e.clientY,from:b.dataset.k?null:+b.dataset.i};if(e.pointerType!=='mouse')b.releasePointerCapture?.(e.pointerId)};
  $('box').style.touchAction='none';window.onpointermove=mvv;window.onpointerup=up;window.onpointercancel=()=>{dr?.el?.remove();dr=null};
  box.onclick=e=>{if(performance.now()-supp<80)return;const it=e.target.closest('.it'),c=e.target.closest('.cell'),o=e.target.closest('.out');
    if(it){sel=sel===it.dataset.k?null:it.dataset.k;sfx.tap();draw()}
    else if(c){const i=+c.dataset.i;put(i,cells[i]?null:sel)}
    else if(o){if(!match()){o.classList.add('shake');sfx.bad();return}
      for(const v of want)if(v)take(v);if(bonus&&cells[r.bonus]){G.used=G.top;G.top=null}
      box.onclick=box.onpointerdown=window.onpointermove=window.onpointerup=null;box.style.touchAction='';give(id);sfx.win();save();
      toast(esc(r.fact),3200);if(st.recipes.some(k=>!has(k)))craft(st);else{shut();stamp(st.stamp);next()}}};
  craft.solve=()=>{want.forEach((v,k)=>v&&put(k,v));if(bonus)put(r.bonus,G.top);box.querySelector('.out').click()};draw()}
function waitGame(s){let n=0;modal(`<h2>${esc(s.title)}</h2><div>${ico(s.item)}</div><p>${rich(s.say)}</p><button class="btn" id="mi">${esc(s.unit)} 1</button><p class="small">${esc(s.note)}</p>`);
  $('box').querySelector('img').style.width='128px';$('mi').onclick=()=>{n++;note(330+n*110,0,.15);if(n<s.taps)$('mi').textContent=s.unit+' '+(n+1);else{shut();next()}}}

/* --- kitchen: tap jobs and timed pots, all running at once --- */
const K={};const lvl=()=>P.easy?0:1,zone=(v,j)=>v<j.green[lvl()][0]?'cold':v<=j.green[lvl()][1]?'good':'bad';
const gauge=(v,j)=>{const[a,b]=j.green[lvl()];return`<span class="gauge"><i class="g" style="left:${a*100}%;width:${(b-a)*100}%"></i><i class="r" style="left:${b*100}%"></i><b style="left:${Math.min(1,v)*100}%"></b></span>`};
function cookEnts(s){const o=[],E=(j,h,act,c='',goal=0)=>o.push(spot(j.at,{h:`<span class="col"${c?` data-g="${j.at}"`:''}>${h}</span>`,act,c,goal}));
  for(const j of s.jobs){if(j.at in K&&j.do==='timer'){const z=zone(K[j.at],j);E(j,`${gauge(K[j.at],j)}<span>${esc(z==='cold'?j.under:z==='good'?'Take it!':j.over)}</span>`,()=>{const z=zone(K[j.at],j);if(z==='cold'){sfx.bad();toast(esc(j.early));return}delete K[j.at];if(z==='bad')return slip(j);finish(s,j)},z)}
    else if(has(j.in)&&!has(j.out))E(j,ico(j.icon)+(j.do==='tap'&&K[j.at]?`${K[j.at]}/${j.taps}`:esc(j.label)),()=>{if(j.do==='timer'){K[j.at]=0;sfx.tap();bubs();return}K[j.at]=(K[j.at]||0)+1;sfx.chop();if(K[j.at]>=j.taps){delete K[j.at];finish(s,j)}else bubs()},'',1)}
  return o}
const slip=j=>{G.slips++;sfx.bad();toast(esc(j.late),2600);save();bubs()};
const finish=(s,j)=>{take(j.in);give(j.out);stamp(j.stamp);toast(esc(j.fact),3000);const made=s.jobs.filter(a=>!s.jobs.some(b=>b.in===a.out));save();if(made.every(a=>has(a.out))){if(s.star)G.stars[s.star]=G.slips?0:1;next()}else bubs()};
function cookStep(dt){const s=ofType('cook');if(!s||ENG.busy)return;let ch=0;for(const j of s.jobs)if(j.do==='timer'&&j.at in K){const a=zone(K[j.at],j);K[j.at]+=dt/j.secs[lvl()];if(K[j.at]>1.12){delete K[j.at];return slip(j)}const b=zone(K[j.at],j);if(a!==b){ch=1;if(b==='good'){note(880);note(1175,.09)}}const e=document.querySelector(`[data-g=${j.at}] .gauge b`);if(e)e.style.left=Math.min(1,K[j.at])*100+'%'}if(ch)bubs()}

/* --- lab: a run of small puzzles from js/labs. Beats: guess, try, see, say why --- */
let LAB=null;
function labGame(s){const L=s.levels[G.lv],easy=P.easy;let ready=!L.guess,box;if(LAB)LAB.stop();if(!G.lv)G.miss=0;
  modal(`<div class="lh"><button class="btn alt x" id="lx" aria-label="Leave">Back</button><h2>${esc(L.title)}</h2><span class="dots">${s.levels.length>1?s.levels.map((_,i)=>`<i class="${i<G.lv?'on':i===G.lv?'now':''}"></i>`).join(''):''}</span></div><div id="lab"></div><div class="pipbar"><div id="pip"></div><p id="ltalk" aria-live="polite"></p></div><div class="row" id="lbtn"></div>`,'lab');
  const tell=(t,m='')=>{$('ltalk').innerHTML=rich(fill(t));$('pip').innerHTML=pic({cheer:'pip4',comfort:'pip5',think:'pip3'}[m]||'pip0');$('pip').className=m;speak(fill(t))},btns=(a,f)=>{$('lbtn').innerHTML='';a.forEach((t,i)=>{const b=document.createElement('button'),o=t.html!=null;b.className='btn '+(o?(t.cls==='go'?'':'alt '+(t.cls||'')):i||a.length>1?'alt':'');if(o)b.innerHTML=t.html;else b.textContent=t;b.disabled=!!t.off;b.onclick=()=>f(i,b);$('lbtn').append(b)})};
  const count=n=>{if(n!=null&&ready&&LAB)$('lbtn').innerHTML=`<span class="left">${ico('wire')}<b>${n} wire${n===1?'':'s'} left</b></span>`};let leftN=null;
  const go=()=>{ready=true;tell(L.say);$('lbtn').innerHTML='';count(leftN);LAB.go()};
  const nextLv=()=>{G.lv++;save();if(G.lv<s.levels.length)return labGame(s);LAB.stop();LAB=null;hush();for(const k in s.use||{})take(k,s.use[k]);if(s.star)G.stars[s.star]=G.miss?0:1;if(s.light&&G.lit){G.lit=[...G.lit,...s.light];ENG.setLook(homeLook())}shut();stamp(s.stamp);next()};
  const why=()=>{const w=L.why;tell(w.q,'think');btns(w.a,(i,b)=>{if(i===w.ok){sfx.win();tell(w.yes,'cheer');btns(['Next'],nextLv)}else{G.miss=(G.miss||0)+1;sfx.bad();b.disabled=true;tell(w.no[i]||'Not quite. Try another.','comfort')}})};
  const api={calm:ENG.calm,easy,sfx,ready:()=>ready,say:tell,btns,pic,gong:()=>{note(196,0,1.6,.09,'sine');note(294,0,1.3,.05,'sine');note(392,.02,1,.035,'sine');note(98,0,1.9,.08,'triangle')},left:n=>{leftN=n;count(n)},
    art(c,n,x,y,w,r){const[im,a,b,ww,hh]=spot_(n),h=w*hh/ww;c.imageSmoothingEnabled=im!==atlas.canvas;c.imageSmoothingQuality='high';if(r){c.save();c.translate(x,y);c.rotate(r);c.drawImage(im,a,b,ww,hh,-w/2,-h/2,w,h);c.restore()}else c.drawImage(im,a,b,ww,hh,x-w/2,y-h/2,w,h)},
    solved(r){if(!r.clean)G.miss=(G.miss||0)+1;save();const ok=r.clean||L.kind!=='choose';tell(!ok&&r.say?r.say:L.after,ok?'cheer':'comfort');btns(['Next'],L.why?why:nextLv)}};
  LAB=LABS[s.game].mount($('lab'),L,api);
  leftN!=null&&count(leftN);if(L.guess){tell(L.guess.q,'think');btns(L.guess.a,i=>{sfx.tap();go()})}else go();
  $('lx').onclick=()=>{LAB&&LAB.stop();LAB=null;hush();save();shut()}}
// a safe activity for the kitchen table
function tryHome(){const t=Q.tryhome;modal(`<h2>${esc(t.title)}</h2>${t.draw?'<canvas id="th" width="600" height="380"></canvas>':''}<ol class="steps">${t.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><p class="safe"><b>Stay safe.</b> ${esc(t.safe)}</p><button class="btn" id="tc">Close</button>`);$('tc').onclick=()=>{hush();shut()};speak(t.steps.join(' ')+' Stay safe. '+t.safe);if(t.draw==='bulb')drawBulb($('th').getContext('2d'))}
// bulb tip on the bump; foil from the bulb's metal side down to the flat end
function drawBulb(c){const I='#2c2a36',r=(x,y,w,h,k)=>{c.fillStyle=I;c.fillRect(x-5,y-5,w+10,h+10);c.fillStyle=k;c.fillRect(x,y,w,h)};c.fillStyle='#fdf0dc';c.fillRect(0,0,600,380);
  c.lineJoin='round';for(const[w,k]of[[24,I],[14,'#c9cdda']]){c.lineWidth=w;c.strokeStyle=k;c.beginPath();c.moveTo(246,150);c.lineTo(150,150);c.lineTo(150,350);c.lineTo(270,350);c.stroke()}
  r(230,204,90,136,'#f0b04a');r(230,226,90,26,'#5f6690');r(258,190,34,14,'#d5d9e8');c.fillStyle='#fdf6ee';c.fillRect(263,268,24,5);c.fillRect(272.5,258.5,5,24);c.fillRect(263,318,24,5);
  r(252,126,46,46,'#b9bdcc');for(let i=0;i<3;i++){c.fillStyle=I;c.fillRect(252,136+i*12,46,3)}r(266,172,18,12,'#7b81a0');c.fillStyle=I;c.beginPath();c.arc(275,78,52,0,7);c.fill();c.fillStyle='#ffe9a8';c.beginPath();c.arc(275,78,46,0,7);c.fill();c.strokeStyle='#e0952f';c.lineWidth=5;c.beginPath();c.moveTo(262,120);c.lineTo(258,82);c.lineTo(275,70);c.lineTo(292,82);c.lineTo(288,120);c.stroke();
  c.fillStyle=I;c.font='700 24px "Alegreya Sans",sans-serif';c.textBaseline='middle';const l=(t,x,y,X,Y)=>{c.lineWidth=3;c.strokeStyle=I;c.beginPath();c.moveTo(x-8,y);c.lineTo(X,Y);c.stroke();c.fillText(t,x,y)};l('Small torch bulb',380,60,330,70);l('Metal side of the bulb',380,140,304,146);l('Tip touches the bump',380,196,298,186);l('AA battery',380,270,328,270);c.textAlign='right';c.fillText('Kitchen foil',128,250);c.textAlign='left'}

/* --- recall, then reward --- */
function orderGame(s){const want=s.order,mix=[...want].sort(()=>Math.random()-.5);let n=0;if(mix.every((m,i)=>m===want[i]))mix.reverse();
  modal(`<h2>${esc(s.title)}</h2><p>${rich(s.say)}</p><div class="row">${mix.map(m=>`<button class="big" style="flex-basis:42%" data-i="${want.indexOf(m)}" data-k="${m.icon}">${ico(m.icon)}<span>${esc(m.text)}</span></button>`).join('')}</div><p id="om">What came first?</p>`);
  $('box').onclick=e=>{const b=e.target.closest('.big');if(!b||b.disabled)return;if(+b.dataset.i===n){n++;b.setAttribute('aria-pressed','true');b.disabled=true;b.querySelector('span').textContent=n+'. '+want[n-1].text;sfx.pick();$('om').textContent=n<want.length?'Yes! What came next?':'Perfect!';if(n===want.length){$('box').onclick=null;setTimeout(async()=>{shut();stamp(s.stamp);const hit=Q.secret&&G.used===G.fav;if(Q.secret&&Q.stars.secret)G.stars.secret=hit?1:0;await talk(hit&&s.endSecret||s.end);if(s.consume)take(s.consume);next()},700)}}
    else{b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');sfx.bad();$('om').textContent=want[n].hint}}}
const rank=()=>{const a=DATA.course.ranks,i=a.reduce((m,r,k)=>P.xp>=r[0]?k:m,0);return{n:a[i][1],p:a[i+1]?(P.xp-a[i][0])/(a[i+1][0]-a[i][0]):1,to:a[i+1]}};
const starRow=()=>`<div class="stars">${Object.entries(Q.stars).map(([k,n])=>`<figure class="${G.stars[k]?'':'no'}">${ico('star')}<span>${esc(n)}</span></figure>`).join('')}</div>`;
const xpBar=()=>{const r=rank();return`<p><b>${esc(r.n)}</b>, ${P.xp} points${r.to?`. Next: ${esc(r.to[1])} at ${r.to[0]}`:''}</p><div class="bar"><i style="width:${Math.round(r.p*100)}%"></i></div>`};
const open_=q=>(q.requires||[]).every(id=>P.done[id]);
const MODS=()=>DATA.course.modules,modOf=q=>MODS().find(m=>m.quests.includes(q.id))||MODS()[0],qOf=id=>QS.find(q=>q.id===id);
const inMod=m=>m.quests.map(qOf).filter(Boolean),fresh_=m=>inMod(m).find(q=>!P.done[q.id]&&open_(q)),upNext=()=>{const q=fresh_(modOf(Q));return q&&q!==Q?q:null};
const nextCard=()=>{const q=upNext();if(q)return`<div class="next"><b>New quest: ${esc(q.title)}</b><div style="margin-top:8px"><button class="btn" data-quest="${esc(q.id)}">Start</button></div></div>`;const s=modOf(Q).soon;return s?`<div class="next"><p class="small">${esc(s)}</p></div>`:''};
// best stars so far, one group of stars per quest
const modStars=a=>{let got=0,all=0;const sets=a.map(q=>{const m=Object.keys(q.stars).length,n=Math.min(m,(P.done[q.id]||{}).stars||0);got+=n;all+=m;return`<span class="set">${Array.from({length:m},(_,i)=>`<i class="${i<n?'':'no'}">${ico('star')}</i>`).join('')}</span>`}).join('');return all?`<span class="prog" role="img" aria-label="${got} of ${all} stars"><span class="sets">${sets}</span><span class="n">${got} of ${all}</span></span>`:''};
const modCards=()=>`<div class="mods">${MODS().map(m=>{const a=inMod(m),d=a.filter(q=>P.done[q.id]).length;return`<button class="mod" data-m="${m.id}" ${a.length?'':'disabled'}>${pic(m.icon)}<span><b>${esc(m.title)}</b><small>${esc(m.text)}</small>${(e=>e?`<em>${e}</em>`:'')(a.length?(d===a.length?'Finished! Play again':a.some(q=>RUNS[q.id]&&!P.done[q.id])?'Continue':''):esc(m.soon||'Coming soon'))}</span>${modStars(a)}</button>`}).join('')}</div>`;
const wireMods=()=>$('box').querySelectorAll('.mod').forEach(b=>b.onclick=()=>{const m=MODS().find(m=>m.id===b.dataset.m),q=fresh_(m)||inMod(m)[0];sfx.win();if(G&&G.quest===q.id&&!G.free)return shut();begin(q,RUNS[q.id]&&!RUNS[q.id].free)});
function modulesBoard(){modal(`<h2>What do you want to learn?</h2>${modCards()}<button class="btn alt" id="mc">Close</button>`);wireMods();$('mc').onclick=shut}
const wireNext=()=>$('box').querySelectorAll('[data-quest]').forEach(b=>b.onclick=()=>begin(qOf(b.dataset.quest)));
function reward(){const first=!P.done[Q.id],n=Object.values(G.stars).filter(Boolean).length,best=(P.done[Q.id]||{}).stars||0;P.xp+=DATA.course.points.star*Math.max(0,n-best);if(first)P.coins+=DATA.course.coins.quest;P.done[Q.id]={stars:Math.max(best,n)};G.free=true;G.top=null;save();hud();bubs();
  fade(Q.after.fade,()=>{ENG.setLook(homeLook());const c=ENG.hero;ENG.enter(ENG.VILLAGE,c.x,c.z,'s')}).then(()=>{party=9;sfx.win();setTimeout(()=>{modal(`<h2>Quest complete!</h2>${(s=>s?`<div class="seal">${pic(s)}</div>`:'')((Object.values(Q.stamps)[0]||[])[2])}${starRow()}${xpBar()}<p>${esc(Q.after.text)}</p>${nextCard()}<div class="row"><button class="btn" id="rk">Explore</button>${Q.tryhome?'<button class="btn alt" id="rt">Try it at home</button>':''}<button class="btn alt" id="rm">Other subjects</button></div>`);wireNext();if($('rt'))$('rt').onclick=tryHome;$('rm').onclick=modulesBoard;$('rk').onclick=()=>{shut();toast('Tap the chat bubbles to visit your friends')}},1600)})}
// load a quest module into the village
function load(q){Q=q;ENG.VILLAGE.npcs=Object.entries(q.cast).filter(([,c])=>c.stand).map(([id,c])=>({id,n:c.sprite||id,x:c.x,z:c.z,dir:c.dir,home:c.dir,wander:c.wander,v:1,go:0}))}
function begin(q,resumeIt){if(G)save();load(q);G=resumeIt?RUNS[q.id]:newRun(q);stuck=guide=0;trail=[];pip=null;for(const k in K)delete K[k];save();shut();fade(q.title,()=>{if(G.inside)return openWoods();ENG.setLook(homeLook());ENG.enter(ENG.VILLAGE,16,18.9)}).then(()=>{hud();bubs();const go=()=>{if(!G.inside)toast('Tap the gold bubble to begin',3000)};P.tut?go():tutorial(()=>{shut();go()})})}
function journal(){modal(`<h2>${esc(P.name)}'s quest book</h2>${xpBar()}<p><b>${esc(Q.title)}</b></p><div class="stamps">${Object.entries(Q.stamps).map(([k,[n,d,p]])=>`<div class="${mine().includes(k)?'on':''}">${p?pic(p):''}<b>${esc(n)}</b>${esc(d)}</div>`).join('')}</div>${P.done[Q.id]?`<p class="small">You learned: ${esc(Q.summary)}</p>`:''}${nextCard()}<div class="row">${P.done[Q.id]&&Q.tryhome?'<button class="btn alt" id="jt">Try it at home</button>':''}<button class="btn alt" id="jm">Change subject</button><button class="btn" id="jc">Close</button></div>`);wireNext();$('jc').onclick=shut;$('jm').onclick=modulesBoard;if($('jt'))$('jt').onclick=tryHome}

/* --- help note: what to do, how, what is missing, and the clue --- */
const heard=()=>Q.steps.slice(0,G.step).filter(s=>s.remind).pop();
const target=()=>inWoods()?hint():(e=>e?ENG.route(ENG.hero.x,ENG.hero.z,e.to[0],e.to[1]):[])(B.find(e=>e.goal)||B.find(e=>e.c));
function help(){stuck=0;$('bHelp').classList.remove('nudge');const s=step(),n=Q.steps.length,w=s&&G.inside,c=s&&heard();
  const list=w?`<ul class="todo">${Object.entries(s.gather).map(([k,m])=>`<li class="${has(k,m)?'ok':''}">${ico(k)}<span>${esc(label(k))}</span><b>${has(k,m)?'Done':`${G.bag[k]||0} of ${m}`}</b></li>`).join('')}</ul>`:'';
  modal(`<h2>${s?'What do I do now?':'Quest finished!'}</h2><div class="note"><p class="do">${s?rich(w?s.inside:s.goal):'Visit your friends, or explore the woods again.'}</p>${s?`<p>${rich((w?s.insideHelp:s.help)||'Follow the gold bubble.')}</p>`:''}${list}${c&&!G.used?`<p class="clue"><b>${esc(Q.cast[c.remind[0]].name)}'s clue:</b> ${rich(fill(c.remind[1]))}${G.top?`<br>In your bag: <mark>${esc(label(G.top))}</mark>`:''}</p>`:''}</div>${s?`<div class="bar"><i style="width:${Math.round(G.step/n*100)}%"></i></div><p class="small">Step ${G.step+1} of ${n}</p>`:''}<div class="row">${s?'<button class="btn" id="hs">Show me the way</button>':''}<button class="btn alt" id="ht">How to play</button><button class="btn alt" id="hc">Close</button></div>`);$('ht').onclick=()=>tutorial(help);
  $('hc').onclick=shut;if(s)$('hs').onclick=()=>{shut();guide=8;gt=0;toast('Follow the sparkles!')}}

/* --- first run: name, charm, pace --- */
function title(){modal(`<h1>${esc(DATA.course.title)}</h1><p style="font-size:20px">${esc(DATA.course.tagline)}</p><button class="btn" id="go">${G?'Continue':'Play'}</button>`,'title');$('go').onclick=()=>{sfx.win();if(G)resume();else ask1()}}
function ask1(){modal(`<h2>What is your name?</h2><p class="small">Use a nickname, not your real name.</p><input type="text" id="nm" maxlength="12" autocomplete="off" aria-label="Nickname" value="${esc(P.name)}"><div class="row"><button class="btn alt" id="rn">Surprise me</button><button class="btn" id="ok">Next</button></div>`);
  $('rn').onclick=()=>{$('nm').value=any(DATA.course.nicknames);sfx.tap()};const ok=()=>{P.name=$('nm').value.trim()||any(DATA.course.nicknames);sfx.pick();ask2()};$('ok').onclick=ok;$('nm').onkeydown=e=>{if(e.key==='Enter')ok()}}
function ask2(){modal(`<h2>Pick a lucky charm</h2><p>It will sparkle behind you, ${esc(P.name)}.</p><div class="row">${[['star','Star'],['bell','Bell'],['leaf','Leaf']].map(([k,n])=>`<button class="big" data-k="${k}">${ico(k)}<span>${n}</span></button>`).join('')}</div>`);$('box').onclick=e=>{const b=e.target.closest('.big');if(!b)return;$('box').onclick=null;P.charm=b.dataset.k;sfx.pick();ask3()}}
function ask3(){modal(`<h2>How do you like to play?</h2><div class="row"><button class="big" data-k="1">${ico('leaf')}<span>Relaxed</span><small>Slower pots, more time</small></button><button class="big" data-k="0">${ico('hot')}<span>Speedy</span><small>Quick pots, more leaves</small></button></div>`);$('box').onclick=e=>{const b=e.target.closest('.big');if(!b)return;$('box').onclick=null;P.easy=b.dataset.k==='1';save();sfx.pick();ask4()}}
function ask4(){modal(`<h2>What do you want to learn?</h2><p>You can change this any time at the notice board.</p>${modCards()}${canRead?`<label class="rd"><input type="checkbox" id="rd" ${P.read?'checked':''}> Read the words to me</label>`:''}`);wireMods();if($('rd'))$('rd').onchange=e=>{P.read=e.target.checked;save();speak('I will read to you.')}}
const tutorial=makeTutorial({$,modal,rich,esc,pic,ico,speak,hush,sfx,save,profile:()=>P});
function resume(){if(!P.tut)return tutorial(resume);shut();if(G.inside)fade('Back into the woods',openWoods).then(()=>{hud();bubs()});else if(!G.free&&!step())reward();else{hud();bubs();const s=step();s&&TYPES[s.type].auto?.(s)}}

/* --- heads-up display and world bubbles --- */
function hud(){const on=!!G;$('hud').hidden=!on;$('bag').hidden=!on;if(!on)return;$('charm').innerHTML=ico(P.charm);$('charm').firstChild.style.width='32px';$('who').innerHTML=`${esc(P.name)}<span class="rk">, ${esc(rank().n)}</span>`;$('goal').textContent=(s=>!s?'Quest done! Explore the village':G.inside?s.inside:s.goal)(step());$('bSound').className='card'+(P.sound?'':' off');
  let h='';if(ofType('explore')&&G.inside){h=Object.entries(step().gather).map(([k,n])=>`<div class="it ${has(k,n)?'done':has(k)?'':'need'}">${ico(k)}<b>${G.bag[k]||0}/${n}</b></div>`).join('')}else h=Object.entries(G.bag).map(([k,n])=>`<div class="it">${ico(k)}${n>1?`<b>${n}</b>`:''}</div>`).join('');
  if(G.top)h+=`<div class="it sel">${ico(G.top)}</div>`;$('bag').innerHTML=h;$('map').hidden=!inWoods()}
let B=[];function bubs(){B=ents();$('bubs').innerHTML='';for(const e of B){const b=document.createElement('button');b.className='bub '+(e.c||'')+(e.goal&&!e.c?' goal':'');b.innerHTML=e.h;b.setAttribute('aria-label',e.id);const i=b.querySelector('img');if(i)i.style.width='42px';b.onclick=()=>use(e);e.el=b;$('bubs').append(b)}place()}
const use=e=>{if(ENG.busy)return;sfx.tap();const h=ENG.hero,d=Math.hypot(h.x-e.to[0],h.z-e.to[1]);if(d<.75)return look(e);ENG.go(e.to[0],e.to[1],()=>{if(Math.hypot(h.x-e.to[0],h.z-e.to[1])<1.5)look(e)})};
const look=e=>{const h=ENG.hero,cur=B.find(b=>b.id===e.id);h.dir=DIR[Math.round(Math.atan2(-(e.x-h.x),e.z-h.z)/(Math.PI/4))&7];(cur||e).act()};
addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!ENG.busy&&!e.target.closest('button,input')){const h=ENG.hero,n=B.map(b=>[Math.hypot(h.x-b.to[0],h.z-b.to[1]),b]).sort((a,b)=>a[0]-b[0])[0];if(n){e.preventDefault();use(n[1])}}});
function place(){const w=$('view').clientWidth,hh=$('view').clientHeight,h=ENG.hero,t=ENG.time(),hide=ENG.busy;for(const e of B){const el=e.el,p=ENG.project(e.x,e.y,e.z),bw=el.offsetWidth/2||30,bh=el.offsetHeight||60;const near=e.near&&Math.hypot(h.x-e.x,h.z-e.z)>e.near;
    let x=p[0],y=p[1]-10+(ENG.calm?0:Math.sin(t*4+e.x)*3),far=x<bw+6||x>w-bw-6||y<bh+80||y>hh-84;if(hide||near||(far&&!e.goal&&!e.c)){el.style.visibility='hidden';continue}
    x=Math.max(bw+8,Math.min(w-bw-8,x));y=Math.max(bh+82,Math.min(x-bw<158?hh-166:hh-86,y));el.style.visibility='';el.classList.toggle('far',far);el.style.transform=`translate(${x-bw|0}px,${y-bh|0}px)`}}
function drawMap(){const c=$('map').getContext('2d'),h=ENG.hero;c.fillStyle='#26253a';c.fillRect(0,0,96,96);const f=F,cs=30,X=i=>18+(i%3)*cs,Yy=i=>18+(i/3|0)*cs,s=G.seen;c.fillStyle='#8f96b8';for(const[a,b]of f.links)if(s.includes(a)||s.includes(b)){c.fillRect(Math.min(X(a),X(b))-2,Math.min(Yy(a),Yy(b))-2,Math.abs(X(a)-X(b))+4,Math.abs(Yy(a)-Yy(b))+4)}
  for(const r of f.rooms)if(s.includes(r.i)){c.fillStyle='#fdeee2';c.fillRect(X(r.i)-8,Yy(r.i)-7,16,14);if(r.i===7){c.fillStyle='#d9604f';c.fillRect(X(7)-4,Yy(7)+1,8,4)}}const n=f.rooms.reduce((m,r)=>{const d=Math.hypot(h.x-r.cx,h.z-r.cz);return d<m[0]?[d,r]:m},[1e9])[1];c.fillStyle='#f6c95e';c.fillRect(X(n.i)-4,Yy(n.i)-5,8,8);
  if(!s.includes(n.i)&&h.x>n.x-1&&h.x<n.x+n.w+1&&h.z>n.z-1&&h.z<n.z+n.h+1){s.push(n.i);save()}}

/* --- per-frame hooks --- */
let pip=null,idle=0,trail=[],guide=0,gt=0,stuck=0,party=0,mt=0,dizzy=0,sparks=[];
function onStep(dt){cookStep(dt);if(G&&!G.free&&!ENG.busy&&!Object.keys(K).length){stuck+=dt;if(stuck>25)$('bHelp').classList.add('nudge')}if(guide>0&&!ENG.busy){guide-=dt;gt-=dt;if(gt<0){gt=.25;trail=target().slice(0,16)}if(guide<=0)trail=[]}if(party>0)party-=dt;const h=ENG.hero;if(h.mv&&!ENG.calm&&Math.random()<dt*9)sparks.push([h.x+Math.random()*.4-.2,h.y+.1+Math.random()*.5,h.z-.05,.7]);sparks=sparks.filter(s=>(s[3]-=dt)>0);
  ENG.shift=!$('dlg').hidden?1.6:0;for(const p of ENG.VILLAGE.npcs){p.hop=party>0;const X=h.x-p.x,Z=h.z-p.z,near=!inWoods()&&Math.hypot(X,Z)<2.3;p.go=0;
    if(near)p.dir=Math.abs(X)>Math.abs(Z)*1.1?(X>0?'e':'w'):Z>0?'s':'n';else if(p.wander&&!ENG.calm&&!ENG.busy&&(ENG.time()+p.x*0)%9<6){p.go=1;p.x+=p.v*dt*1.1;p.dir=p.v>0?'e':'w';if(p.x>p.wander[1])p.v=-1;if(p.x<p.wander[0])p.v=1}else p.dir=p.wander?'s':p.home}
  if(inWoods()){idle+=dt;mt-=dt;if(mt<0){mt=.25;drawMap();if(guide<=0)trail=idle>7&&!ENG.busy?hint():[]}
    for(const t of F.items)if(!t.top&&here(t)&&!G.free&&Math.hypot(h.x-t.x,h.z-t.z)<.7){G.took.push(t.id);give(t.k);P.xp+=DATA.course.points.pickup;sfx.pick();toast(`${esc(label(t.k))} ${G.bag[t.k]}/${woodsStep().gather[t.k]}`,1300);idle=stuck=0;save();bubs();checkList()}
    dizzy-=dt;for(const p of F.puffs){p.t+=dt;const x=p.r.cx+Math.sin(p.t*.7+p.a)*(p.r.w/2-1),z=p.r.cz+Math.cos(p.t*.9+p.a)*(p.r.h/2-1);p.x=x;p.z=z;if(dizzy<0&&!ENG.busy&&Math.hypot(h.x-x,h.z-z)<.6){dizzy=1.6;h.path=[];h.cb=null;const a=Math.atan2(h.z-z,h.x-x);for(let i=0;i<8;i++){const X=h.x+Math.cos(a)*.16,Zz=h.z+Math.sin(a)*.16;if(F.can(X,Zz,0)){h.x=X;h.z=Zz}}sfx.bad();if(P.coins){P.coins--;toast('Boing! A puff took 1 coin',1300)}else toast('Boing!',900)}}
    for(const l of F.lights)if(l.k){const t=F.items.find(t=>t.k===l.k&&here(t));l.off=!t;if(t){l.x=t.x;l.z=t.z+.4}}}
  place()}
function hint(){const h=ENG.hero;let tg=null,bd=1e9;const c=[...F.items.filter(t=>!t.top&&here(t)),...(!woodsStep().guard||has(woodsStep().guard.item)?[]:[{x:F.T.x,z:F.T.z+1}])];if(listDone()||G.free)c.push({x:F.exit.x,z:F.exit.z-.6});
  for(const t of c){const d=Math.hypot(t.x-h.x,t.z-h.z);if(d<bd){bd=d;tg=t}}return tg?ENG.route(h.x,h.z,tg.x,tg.z).slice(0,9):[]}
const S_dark=()=>!!ENG.S.lit&&!inWoods();
const CH={star:[1.6,1.2,.35],bell:[1.7,.8,.3],leaf:[.6,1.5,.5]};
function onActors(o,bit){const t=ENG.time();if(Q.companion&&G){const h=ENG.hero,w=ENG.world;if(!pip||Math.hypot(pip.x-h.x,pip.z-h.z)>6)pip={x:h.x-.8,z:h.z-.3};const dx=h.x-pip.x,dz=h.z-.25-pip.z,d=Math.hypot(dx,dz);if(d>1){pip.x+=dx/d*Math.min(.09,d-1);pip.z+=dz/d*Math.min(.09,d-1)}ENG.card(o,pip.x,w.heightAt(pip.x,pip.z)+(ENG.calm?.1:.15+Math.sin(t*3)*.1),pip.z,'pip'+((t%3)>2.85?1:0),0,0,.85);if(S_dark())for(let i=0;i<5;i++)bit(pip.x+Math.sin(t*2+i*1.3)*.5,.35+w.heightAt(pip.x,pip.z)+Math.cos(t*1.7+i*2)*.3+.3,pip.z+.1,.03,[2.2,1.5,.4])}
  trail.flatMap(([x,z],i)=>i?[[(x+trail[i-1][0])/2,(z+trail[i-1][1])/2],[x,z]]:[[x,z]]).forEach(([x,z],i)=>{const g=.5+.5*Math.sin(t*6-i*.7);bit(x,ENG.world.heightAt(x,z)+.1+.12*g,z,.085+.05*g,i&1?[2.2,.62,.08]:[2.4,1.25,.12])})
  for(const[x,y,z,l]of sparks)bit(x,y,z,.03*l+.012,CH[P.charm]);
  if(!inWoods()){for(const k in PLACES){const p=PLACES[k];p.sprite&&ENG.card(o,p.x,0,p.z,p.sprite)}for(const p of Q.props||[])if(G&&(p.from==null||G.free||G.step>=p.from)&&(p.to==null||!G.free&&G.step<p.to))ENG.card(o,p.x,ENG.world.heightAt(p.x,p.z)+(p.y||0),p.z,p.sprite,0,p.flip?1:0,p.k||1);
    if(Object.keys(P.done).length)ENG.card(o,12.95,0,17.6,'nobori',.04);
    for(const k in K)if(PLACES[k].smoke)for(let i=0;i<10;i++){const a=(t*.9+i/10)%1,d=K[k]>.95?.12:.9,S=PLACES[k];bit(S.x+Math.sin(i*7+a*5)*.22,1.35+a*1.1,S.z+.05,.05*(1-a)+.015,[d,d,d*1.05])}
    if(party>0)for(let i=0;i<110;i++){const a=(t*.5+i*.137)%1;bit(9+(i*3.7)%14+Math.sin(t*2+i)*.4,7.5*(1-a),14+(i*2.3)%6,.055,[[1.5,.5,.45],[1.5,1.1,.3],[.5,1.1,.6],[.6,.7,1.5]][i&3])}return}
  for(const i of F.items){if(G.free||!here(i))continue;ENG.card(o,i.x,.12+Math.abs(Math.sin(t*2.4+i.id))*.16,i.z,'i_'+i.k,0,0,1.05);for(let k=0;k<2;k++){const a=(t*.7+k*.5+i.id*.3)%1;bit(i.x+Math.sin(k*9+i.id+t)*.4,.2+a*1.1,i.z+.1,.028*(1-a),[1.6,1.3,.6])}}
  const bl=(t%2.6)>2.45?1:0,gd=woodsStep().guard;if(gd)ENG.card(o,F.T.x,0,F.T.z,(Q.cast[gd.who].sprite||gd.who)+bl);ENG.card(o,F.C.x,0,F.C.z,'chest'+(G.took.includes('chest')?1:0));for(const p of F.puffs)ENG.card(o,p.x,Math.abs(Math.sin(t*4+p.a))*.3,p.z,'puff'+((t*4+p.a|0)&1));}
function boot(){Object.assign(ENG,{onStep,onActors});
  QS=DATA.quests.filter(q=>{const e=checkQuest(q,{pics:R,places:PLACES,types:TYPES,labs:LABS});if(e.length)console.error('Quest '+q.id+' was skipped:\n'+e.join('\n'));return!e.length});
  try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.P){P={...newProfile(),...o.P};for(const k in o.RUNS)if(qOf(k)&&o.RUNS[k].step<=qOf(k).steps.length)RUNS[k]=o.RUNS[k];G=RUNS[o.now]||null}}catch(e){}
  load(G?QS.find(q=>q.id===G.quest):QS[0]);$('quest').onclick=()=>{if(!ENG.busy)journal()};$('bHelp').onclick=()=>{if(!ENG.busy)help()};$('bSound').onclick=()=>{P.sound=!P.sound;save();hud()};
  const lab=v=>{ENG.S.lab=v;$('panel').hidden=!v;ENG.ui()};$('bLook').onclick=()=>lab($('panel').hidden?1:0);$('bClose').onclick=()=>lab(0);let sure=0;$('bReset').onclick=()=>{if(!sure){sure=1;$('bReset').textContent='Tap again to erase progress';return}try{localStorage.removeItem(KEY)}catch(e){}location.reload()};
  ENG.setLook(homeLook());$('bRead').hidden=!canRead;const rd=()=>$('bRead').textContent=P.read?'Stop reading aloud':'Read aloud';rd();$('bRead').onclick=()=>{P.read=!P.read;save();rd();P.read?speak('I will read to you.'):hush()};title()}
return{boot,help,tutorial,rich,begin,get LAB(){return LAB},labGame,modulesBoard,tryHome,get G(){return G},get P(){return P},get Q(){return Q},K,catchGame,craft,makeWoods,get F(){return F},place:id=>PLACES[id],use:id=>{const b=B.find(b=>b.id===id);b?look(b):0;return!!b},B:()=>B.map(b=>b.id)}})();window.GAME=GAME;
