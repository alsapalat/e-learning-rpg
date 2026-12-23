/* ---------- Circuit lab. Knows nothing about any quest; everything comes from a level. ----------
   Kinds: build, break, choose, count, switch, test, snap. Points are 0-100 on a square board.
   The current in every wire is really solved, so sparks, brightness and shorts are true to life:
   no complete loop means every spark stays put; two lamps in one row are dimmer; separate paths are not. */
globalThis.LABS=globalThis.LABS||{};
LABS.circuit=(()=>{
const lampsOf=L=>L.lamps||[{id:'l',x:50,y:28,w:38,art:L.lamp}];
// every connection point on the board
function points(L){const o={'b-':[25,L.by||80],'b+':[75,L.by||80],...(L.posts||{})};for(const a of lampsOf(L)){o[a.id+1]=[a.x-a.w*.34,a.y+a.w*.44];o[a.id+2]=[a.x+a.w*.34,a.y+a.w*.44]}
  for(const s of L.switches||[]){o[s.id+1]=[s.x-s.w*.4,s.y+s.w*.22];o[s.id+2]=[s.x+s.w*.4,s.y+s.w*.22]}if(L.holder){const h=L.holder;o.h1=[h.x-h.w*.33,h.y-h.w*.13];o.h2=[h.x+h.w*.33,h.y-h.w*.13]}return o}
/* Solve the circuit. Each wire has a tiny resistance, each lamp 1. st: {on:{switch:1}, broken:{lamp:1}, item:true if the held thing conducts} */
function solve(L,wires,st={}){const P=Object.keys(points(L)),N=P.length,ix=Object.fromEntries(P.map((n,i)=>[n,i])),E=[];const add=(a,b,r,k)=>E.push({a,b,g:1/r,k});
  wires.forEach((w,i)=>w.broken||add(w.a,w.b,.002,'w'+i));for(const a of lampsOf(L))if(!(st.broken||{})[a.id])add(a.id+1,a.id+2,1,'L'+a.id);for(const s of L.switches||[])if((st.on||{})[s.id])add(s.id+1,s.id+2,.002,'S'+s.id);if(L.holder&&st.item)add('h1','h2',.002,'H');
  add('b-','b+',.02,'B');const M=P.map(()=>Array(N+1).fill(0));for(const e of E){const i=ix[e.a],j=ix[e.b];M[i][i]+=e.g;M[j][j]+=e.g;M[i][j]-=e.g;M[j][i]-=e.g}for(let i=0;i<N;i++)M[i][i]+=1e-7;M[ix['b+']][N]+=50;M[ix['b-']][N]-=50; // 1 volt behind the battery's own resistance
  for(let c=0;c<N;c++){let p=c;for(let r=c;r<N;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<N;r++)if(r!==c){const f=M[r][c]/M[c][c];if(f)for(let k=c;k<=N;k++)M[r][k]-=f*M[c][k]}}
  const v=n=>M[ix[n]][N]/M[ix[n]][ix[n]],I={};for(const e of E)I[e.k]=e.k==='B'?50-(v('b+')-v('b-'))*50:(v(e.a)-v(e.b))*e.g;
  const bright={};for(const a of lampsOf(L))bright[a.id]=Math.min(1,Math.abs(I['L'+a.id]||0)/.93);return{I,bright,short:I.B>12,lit:Object.values(bright).some(b=>b>.2)}}
const meets=(L,s,st)=>{const g=L.goal||{on:lampsOf(L).map(a=>a.id)};if(s.short)return false;return(g.on||[]).every(i=>s.bright[i]>(g.bright?.85:.2))&&(g.off||[]).every(i=>s.bright[i]<.05)&&(g.closed==null||Object.values(st.on||{}).filter(Boolean).length===g.closed)};
const curve=(a,b,s)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],k=Math.hypot(a[0]-b[0],a[1]-b[1])*(s==null?.14:s),dx=m[0]-50,dy=m[1]-58,l=Math.hypot(dx,dy)||1,c=[m[0]+dx/l*k,m[1]+dy/l*k],o=[];for(let i=0;i<=16;i++){const t=i/16,u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}return o};
function picture(c,api,L,wires,st,mem,dt,o={}){const P=points(L),s=o.off?{I:{},bright:{}}:solve(L,wires,st),t=mem.t=(mem.t||0)+dt;c.save();
  c.fillStyle='#c79f7d';c.fillRect(0,0,100,100);for(let i=0;i<5;i++){c.fillStyle=i&1?'#cda685':'#c1977a';c.fillRect(0,i*20,100,20);c.fillStyle='#a67d66';c.fillRect(0,i*20+19.2,100,.8)}
  for(const a of lampsOf(L)){const b=s.bright[a.id]||0;if(b>.05){const R=a.w*(.7+.55*b),g=c.createRadialGradient(a.x,a.y,2,a.x,a.y,R);g.addColorStop(0,`rgba(255,233,168,${.9*b})`);g.addColorStop(1,'rgba(255,210,126,0)');c.fillStyle=g;c.fillRect(0,0,100,100)}}
  const line=(p,w,k)=>{c.lineWidth=w;c.strokeStyle=k;c.lineCap=c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.stroke()},wire=(p,k='#d9704f',l='#f2a07a')=>{line(p,4.4,'#2c2a36');line(p,2.8,k);line(p.map(q=>[q[0]-.4,q[1]-.6]),.8,l)};
  const sp=(q,k=1)=>{c.fillStyle='#c4602d';c.fillRect(q[0]-1.6*k,q[1]-1.6*k,3.2*k,3.2*k);c.fillStyle='#fff0a8';c.fillRect(q[0]-1*k,q[1]-1*k,2*k,2*k)};
  // sparks ride at the speed of the real current; with none they only shiver
  const flow=(pts,I,key,hide)=>{let T=0;const len=[0];for(let i=1;i<pts.length;i++)len[i]=T+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);const n=Math.max(1,Math.round(T/8.5)),gap=T/n,mv=Math.abs(I)>.03;mem[key]=(mem[key]||0)+(api.calm||!mv?0:Math.sign(I)*Math.min(34,Math.abs(I)*23)*dt);
    for(let i=0;i<n;i++){let d=(((i+.5)*gap+mem[key])%T+T)%T,j=1;while(len[j]<d)j++;const k=(d-len[j-1])/((len[j]-len[j-1])||1),q=[pts[j-1][0]+(pts[j][0]-pts[j-1][0])*k,pts[j-1][1]+(pts[j][1]-pts[j-1][1])*k];if(!mv){if(hide)continue;if(!api.calm){q[0]+=Math.sin(t*11+i*3)*.4;q[1]+=Math.cos(t*13+i*5)*.4}}sp(q,mv?1:.85)}};
  const cs=wires.map(w=>curve(P[w.a],P[w.b],w.sag));
  wires.forEach((w,i)=>{const p=cs[i];if(w.broken){wire(p.slice(0,8));wire(p.slice(10));for(const[q,d]of[[p[7],1],[p[10],-1]])for(const e of[-2,0,2])line([q,[q[0]+(p[10][0]-p[7][0])*.22*d+e*.4,q[1]+(p[10][1]-p[7][1])*.22*d+e]],.7,'#ffd9a0')}else wire(p,w.fresh?'#6fae7c':undefined,w.fresh?'#b4dba8':undefined)});
  if(o.drag)wire([o.drag[0],o.drag[1]],o.far?'#8a8798':'#e98a5f');
  const by=L.by||80;api.art(c,'e_battery',50,by,48);c.fillStyle='#2c2a36';c.fillRect(61,by-.9,7,1.8);c.fillRect(63.6,by-3.5,1.8,7);c.fillRect(35,by-.9,6,1.8);
  for(const s_ of L.switches||[])api.art(c,(st.on||{})[s_.id]?'e_switch_closed':'e_switch_open',s_.x,s_.y,s_.w);
  if(L.holder){const h=L.holder;api.art(c,'e_holder',h.x,h.y,h.w);if(o.item)api.art(c,o.item,h.x,h.y-h.w*.13,h.w*.5)}
  for(const a of lampsOf(L)){const k=a.art||'e_lantern',b=s.bright[a.id]||0;if((st.broken||{})[a.id])api.art(c,'e_lantern_broken',a.x,a.y,a.w);else{api.art(c,k+'_off',a.x,a.y,a.w);if(b>.05){c.globalAlpha=Math.min(1,.25+b*.75);api.art(c,k+'_on',a.x,a.y,a.w);c.globalAlpha=1}}}
  if(L.door)api.art(c,(s.bright[L.door.by]||0)>.2?'e_door_open':'e_door_closed',16,24,28);
  for(const n in P){const[x,y]=P[n],h=o.pick===n||o.near===n,r=o.small?2.4:3.6;c.fillStyle='#2c2a36';c.beginPath();c.arc(x,y,h?5.4:r,0,7);c.fill();c.fillStyle=h?'#f6c95e':'#d5d9e8';c.beginPath();c.arc(x,y,h?4:r-1.2,0,7);c.fill()}
  wires.forEach((w,i)=>{if(!w.broken)flow(cs[i],s.I['w'+i]||0,'w'+i);else{sp(cs[i][3],.85);sp(cs[i][13],.85)}});
  for(const a of lampsOf(L)){const A=P[a.id+1],B=P[a.id+2];if(!(st.broken||{})[a.id])flow([A,[A[0],a.y+a.w*.2],[a.x,a.y],[B[0],a.y+a.w*.2],B],s.I['L'+a.id]||0,'L'+a.id,1)}
  if(Math.abs(s.I.B||0)>.03)flow([P['b-'],P['b+']],Math.min(1.6,s.I.B),'B',1);
  c.restore();return s}
const norm=a=>(a||[]).map(([a,b,sag])=>({a,b,sag}));
const start=L=>({on:Object.fromEntries((L.switches||[]).map(s=>[s.id,!!s.on])),broken:Object.fromEntries((L.broken||[]).map(i=>[i,1]))});
function mount(host,L,api){let raf=0,dead=0,last=0,err=0,done=0;const P=points(L),later=(f,ms)=>setTimeout(()=>!dead&&f(),ms),mem={};
  const canvas=px=>{const e=document.createElement('canvas'),k=Math.min(3,(devicePixelRatio||1)*1.5);e.width=e.height=px*k;const c=e.getContext('2d');c.scale(px*k/100,px*k/100);return[e,c]},finish=r=>{if(done)return;done=1;api.solved(r)};
  const loop=f=>{const g=t=>{if(dead)return;const dt=Math.min(.05,(t-last)/1000||0);last=t;f(dt);raf=requestAnimationFrame(g)};raf=requestAnimationFrame(g)};
  if(L.kind==='choose'){host.className='labrow';let run=0;const cs=L.options.map((o,i)=>{const b=document.createElement('button');b.className='opt';b.setAttribute('aria-label',`Picture ${i+1}`);const[e,c]=canvas(150);b.append(e);const n=document.createElement('b');n.textContent=i+1;b.append(n);b.onclick=()=>{if(run||!api.ready())return;run=1;b.classList.add('mine');const ok=solve(o,norm(o.wires),start(o)).lit;ok?api.sfx.win():api.sfx.bad();later(()=>finish({clean:ok,say:o.say}),1500)};host.append(b);return[c,{...L,...o},norm(o.wires),{},start(o)]});
    loop(dt=>{for(const[c,l,w,m,st]of cs)picture(c,api,l,w,st,m,dt,{off:!run})});return{stop(){dead=1;cancelAnimationFrame(raf)},go(){},solve(){host.querySelectorAll('.opt')[L.options.findIndex(o=>solve(o,norm(o.wires),start(o)).lit)].click()}}}
  host.className='labone';const[e,c]=canvas(400);host.append(e);
  let wires=norm(L.wires).map(w=>({...w,fixed:1})),left=L.give||0,pick=null,drag=null,cur=null,moved=0,running=L.kind!=='count',busy=0,n=0,item=null,s0=null;const st=start(L);
  if(L.kind==='break')wires[L.breaks[Math.floor(Math.random()*L.breaks.length)]].broken=1;
  const ids=Object.keys(P),NAME={'b-':'Battery flat end','b+':'Battery bump end'},tell=()=>api.left(L.kind==='build'?left:null);tell();
  const win=(say,extra)=>{busy=1;api.sfx.win();api.say(say||'The sparks are *moving*!','cheer');later(()=>finish({clean:err===0,...extra}),1700)};
  const join=(a,b)=>{if(done||busy||a===b||!api.ready())return;if(wires.some(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a)))return;if(!left){api.say('No wires left. *Tap a wire* to take it back.','think');return}
    if(L.reach&&Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])>L.reach){api.sfx.bad();api.say('That wire is *too short*. Can the *metal post* help?','think');return}wires.push({a,b});left--;api.sfx.tap();tell();judge()};
  const judge=()=>{const s=solve(L,wires,st);if(s.short){busy=1;err++;api.sfx.bad();api.say('Careful! That path *skips the lamp*. A real battery would get *hot*.','comfort');later(()=>{wires.pop();left++;busy=0;tell();api.say(L.say)},2300);return}
    if(meets(L,s,st)){win();return}if(left)return;if(L.expect==='stuck'){busy=1;later(()=>finish({clean:true}),1500);return}err++;api.sfx.bad();
    const lit=Object.values(s.bright).filter(b=>b>.2).length,dim=Object.values(s.bright).some(b=>b>.2&&b<.85);api.say(L.nohints?'Not yet. Follow each path with your finger.':dim&&(L.goal||{}).bright?'They are *dim*, because they share *one path*. Give each lamp its own.':lit?'Some light! Does *every lamp* have a path from *both ends*?':lampsOf(L).length===1&&wires.length>1?'Follow it from the bump, through the lamp, to the *flat end*. Where does it stop?':'A lamp has *two metal feet*. Does each one have a path to the battery?','think')};
  const swap=i=>{if(done||busy||!api.ready())return;const w=wires[i];if(w.broken){w.broken=0;w.fresh=1;win('You found it! The sparks are *moving*!')}else{if(!w.fresh)err++;w.fresh=1;api.sfx.bad();api.say('That wire was fine. Look for a *gap*.','think')}};
  const flip=id=>{if(done||busy||!api.ready())return;st.on[id]=!st.on[id];api.sfx.chop();const s=solve(L,wires,st);if(meets(L,s,st))win(L.win||'That did it!');else if(L.goal&&L.goal.closed!=null&&s.lit)api.say('It works, but can you do it with *fewer switches*?','think')};
  const snapLamp=id=>{if(done||busy||!api.ready()||id!==L.snap)return;busy=1;st.broken[id]=1;api.sfx.bad();later(()=>finish({clean:true}),2300)};
  /* materials: pick a thing, guess, drop it in the gap */
  const left_=[...(L.items||[])],seen={};let right=0;const tray=()=>{if(done)return;api.btns(L.items.map(k=>({html:api.pic('i_'+k.id)+`<small>${k.name}</small>${seen[k.id]?`<i>${k.metal?'Yes':'No'}</i>`:''}`,cls:'thing'+(seen[k.id]?k.metal?' yes':' no':''),off:!!seen[k.id]})),i=>{const k=L.items[i];api.sfx.tap();item=null;st.item=false;api.say(`Will the *${k.name.toLowerCase()}* let sparks through?`,'think');api.btns([{html:'Yes'},{html:'No'}],g=>{item='i_'+k.id;st.item=!!k.metal;seen[k.id]=1;const ok=(g===0)===!!k.metal;if(ok)right++;else err++;k.metal?api.sfx.win():api.sfx.bad();api.say((ok?'Good guess! ':'Surprise! ')+(k.metal?`The ${k.name.toLowerCase()} *lets sparks through*.`:`The ${k.name.toLowerCase()} *stops* the sparks.`),ok?'cheer':'comfort');api.btns([],()=>{});
      later(()=>{if(Object.keys(seen).length===L.items.length)finish({clean:right>=L.items.length-1});else{item=null;st.item=false;tray();api.say('What shall we try next?')}},2100)})})};
  const pos=v=>{const b=e.getBoundingClientRect();return[(v.clientX-b.left)/b.width*100,(v.clientY-b.top)/b.height*100]},near=(p,r)=>{let m=r,o=null;for(const n of ids){const d=Math.hypot(P[n][0]-p[0],P[n][1]-p[1]);if(d<m){m=d;o=n}}return o},hitWire=p=>{let m=6.5,o=-1;wires.forEach((w,i)=>curve(P[w.a],P[w.b],w.sag).forEach(q=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<m){m=d;o=i}}));return o},over=(a,p)=>(a||[]).find(k=>Math.abs(p[0]-k.x)<k.w*.6&&Math.abs(p[1]-k.y)<k.w*.6);
  const tapNode=n=>{if(pick&&pick!==n){const a=pick;pick=null;join(a,n)}else pick=pick===n?null:n};
  e.style.touchAction='none';e.onpointerdown=v=>{const p=pos(v);try{e.setPointerCapture(v.pointerId)}catch(_){}if(L.kind==='break'){const i=hitWire(p);if(i>=0)swap(i);return}if(L.kind==='switch'){const k=over(L.switches,p);if(k)flip(k.id);return}if(L.kind==='snap'){const k=over(lampsOf(L),p);if(k)snapLamp(k.id);return}if(L.kind!=='build')return;
    const n=near(p,12);moved=0;if(n){drag=n;cur=p}else{const i=hitWire(p);if(i>=0&&!wires[i].fixed&&!busy&&!done){wires.splice(i,1);left++;api.sfx.tap();tell()}}};
  e.onpointermove=v=>{if(!drag)return;cur=pos(v);if(Math.hypot(cur[0]-P[drag][0],cur[1]-P[drag][1])>7)moved=1};e.onpointerup=v=>{if(!drag)return;const n=near(pos(v),13),a=drag;drag=null;if(moved){pick=null;if(n)join(a,n)}else tapNode(a)};e.onpointercancel=()=>drag=null;
  const kb=(x,y,label,fn)=>{const b=document.createElement('button');b.className='node';b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label',label);b.onclick=fn;host.append(b)}; // the same moves from a keyboard
  if(L.kind==='build')ids.forEach(n=>kb(...P[n],NAME[n]||(L.posts&&L.posts[n]?'Metal post ':'Lamp foot ')+n,()=>tapNode(n)));if(L.kind==='break')wires.forEach((w,i)=>kb(...curve(P[w.a],P[w.b])[8],'Wire '+(i+1),()=>swap(i)));for(const k of L.kind==='switch'?L.switches:[])kb(k.x,k.y,'Switch '+k.id,()=>flip(k.id));if(L.kind==='snap'){const k=lampsOf(L).find(a=>a.id===L.snap);kb(k.x,k.y,'Lantern to break',()=>snapLamp(k.id))}
  const counter=(x,y,k)=>{c.fillStyle='#2c2a36';c.fillRect(x-9,y-7,18,14);c.fillStyle='#fdf6ee';c.fillRect(x-7.8,y-5.8,15.6,11.6);c.fillStyle='#2c2a36';c.font='700 10px "Alegreya Sans",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(k,x,y+.6)};
  loop(dt=>{const d=drag&&moved?[P[drag],cur]:null,s=picture(c,api,L,wires,st,mem,dt,{drag:d,far:d&&L.reach&&Math.hypot(d[0][0]-d[1][0],d[0][1]-d[1][1])>L.reach,pick,near:d?near(cur,13):drag,off:!running,item,small:L.kind!=='build'});
    if(L.kind==='count'){if(running)n+=Math.abs(s.I.w0)*23/8.5*dt;const k=Math.min(L.need||12,Math.floor(n));counter(10,62,k);counter(90,62,k);if(k>=(L.need||12))finish({clean:true})}
    if(L.kind==='snap'&&!busy&&!api.calm){const k=lampsOf(L).find(a=>a.id===L.snap),r=k.w*.62+Math.sin(mem.t*5);c.strokeStyle='#fdf6ee';c.lineWidth=1.2;c.setLineDash([3,2]);c.beginPath();c.arc(k.x,k.y,r,0,7);c.stroke();c.setLineDash([])}});
  return{stop(){dead=1;cancelAnimationFrame(raf)},go(){if(L.kind==='count')running=true;if(L.kind==='test')tray()},solve(){if(L.kind==='build')(L.answer||[]).forEach(([a,b])=>join(a,b));if(L.kind==='break')swap(wires.findIndex(w=>w.broken));if(L.kind==='switch')(L.answer||[]).forEach(flip);if(L.kind==='snap')snapLamp(L.snap)}}}
// used by tools/check.js: can this level be finished?
function check(L){const e=[],P=points(L),known=(l,w)=>w.forEach(([a,b])=>{for(const n of[a,b])if(!points(l)[n])e.push('no point called '+n)}),st=start(L);known(L,[...(L.wires||[]),...(L.kind==='build'?L.answer||[]:[])]);if(e.length)return e;
  if(L.kind==='build'){const a=L.answer||[];if(a.length>L.give)e.push('answer uses more wires than it gives');if(L.reach)for(const[x,y]of a)if(Math.hypot(P[x][0]-P[y][0],P[x][1]-P[y][1])>L.reach)e.push(`answer wire ${x} to ${y} is longer than reach`);const ok=meets(L,solve(L,norm([...(L.wires||[]),...a]),st),st);if(ok===(L.expect==='stuck'))e.push('answer does not do what the level expects')}
  else if(L.kind==='choose'){L.options.forEach(o=>known({...L,...o},o.wires));if(L.options.filter(o=>solve(o,norm(o.wires),start(o)).lit).length!==1)e.push('exactly one picture should light')}
  else if(L.kind==='switch'){if(meets(L,solve(L,norm(L.wires),st),st))e.push('already solved at the start');(L.answer||[]).forEach(i=>st.on[i]=!st.on[i]);if(!meets(L,solve(L,norm(L.wires),st),st))e.push('answer does not work')}
  else if(L.kind==='test'){if(!meets(L,solve(L,norm(L.wires),{item:true}),{}))e.push('a metal item does not light the lamp')}
  else if(L.kind==='break'||L.kind==='count'||L.kind==='snap'){if(!solve(L,norm(L.wires),st).lit)e.push('the finished circuit does not light')}else e.push('unknown kind '+L.kind);return e}
return{mount,check,solve,norm}})();
if(typeof module!=='undefined')module.exports=LABS.circuit;
