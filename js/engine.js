/* ---------- 4. Renderer, game loop and controls ---------- */
{
const $=i=>document.getElementById(i),cv=$('view'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const STY=['Flat 16-bit','HD-2D','Ink outline','Four-tone','CRT'];
const LAY=[['fS','Sun shadows','Shadow map; sprites turn to face the light when casting'],['fN','Pixel normals','Relief per texel, from brightness and silhouette'],['fA','Contact shade','Darker where walls meet ground'],['fL','Lantern light','Nine point lights, glowing windows and fire'],['fR','Water reflections','Mirrored scene, rippled on the pixel grid'],['fF','Fog and mist','Depth haze plus low drifting mist'],['fG','Light shafts','Marches through the shadow map'],['fB','Bloom','Bright texels bleed over five blur levels'],['fD','Tilt-shift blur','Depth of field focused on the hero'],['fC','Film grade','Split toning, contrast and vignette']];
const n3=v=>{const l=Math.hypot(...v);return v.map(a=>a/l)};
const TIM={
 dawn:{n:'Misty dawn',L:n3([.5,.5,-.5]),sun:[2.9,2.0,1.25],sky:[.5,.56,.66],gnd:[.3,.27,.27],fog:[.78,.66,.56],fd:.026,mist:.3,shaft:.0105,lamp:.5,exp:.66,sat:1.05,lo:[.92,.97,1.1],hi:[1.05,1,.93]},
 noon:{n:'Clear noon',L:n3([-.5,.85,.45]),sun:[2.7,2.5,2.1],sky:[.55,.68,.88],gnd:[.36,.36,.32],fog:[.55,.75,.9],fd:.012,mist:.05,shaft:.004,lamp:.12,exp:.52,sat:1.12,lo:[.95,1,1.08],hi:[1.03,1.01,.96]},
 dusk:{n:'Golden hour',L:n3([-.8,.5,.3]),sun:[2.95,1.72,1.02],sky:[.42,.43,.74],gnd:[.26,.18,.26],fog:[.72,.36,.34],fd:.018,mist:.08,shaft:.007,lamp:1,exp:.56,sat:1.14,lo:[.88,.93,1.2],hi:[1.05,1,.94]},
 night:{n:'Lantern night',L:n3([-.45,.75,-.4]),sun:[.34,.52,1.05],sky:[.1,.15,.32],gnd:[.05,.06,.12],fog:[.05,.09,.2],fd:.03,mist:.22,shaft:.016,lamp:1.45,exp:.86,sat:1.1,lo:[.86,.95,1.2],hi:[1.08,1,.9]}};
const SEAS={ // tint on the light, fleck = what drifts on the water, pad = flooded paddies
 spring:{n:'Spring',sun:[1,.98,1.02],sky:[1.04,1,1.06],exp:1,mist:1,fleck:[.95,.55,.64,.27],pad:1},
 summer:{n:'Summer',sun:[1.05,1.06,.98],sky:[.96,1.06,1.02],exp:1.04,mist:.6,fleck:[0,0,0,0],pad:1},
 autumn:{n:'Autumn',sun:[1.08,.97,.86],sky:[1.02,.97,.98],exp:.98,mist:1.2,fleck:[.75,.2,.1,.2],pad:0},
 winter:{n:'Winter',sun:[.88,.93,1.02],sky:[.92,1.02,1.16],exp:.76,mist:1.5,fleck:[.85,.9,.98,.16],pad:0}};
const goal=()=>{const t=JSON.parse(JSON.stringify(TIM[S.time])),q=SEAS[S.season];t.sun=t.sun.map((v,i)=>v*q.sun[i]);t.sky=t.sky.map((v,i)=>v*q.sky[i]);t.exp*=q.exp*(S.lit?1.3:1);t.mist*=q.mist;return t};
let S={style:1,season:'winter',time:'dusk',lab:0,cut:.3,blur:.6,glow:1,tilt:33,turn:0,on:Object.fromEntries(LAY.map(l=>[l[0],1])),hero:[16,18.9]};
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const fail=m=>LOADER.fail(m);
if(!gl)fail('This demo needs WebGL 2, which this browser has switched off or does not support.');
else{
const hdr=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){fail('A shader did not compile on this device.');throw Error(gl.getShaderInfoLog(o))}gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=[gl.getUniformLocation(p,a.name),a.type,a.size]}return{p,u}};
let cur;const use=(P,o)=>{cur=P;gl.useProgram(P.p);set(o)};
const set=o=>{for(const k in o){const u=cur.u[k];if(!u)continue;const v=o[k],[l,t]=u;
  if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,v);else if(t===gl.FLOAT_MAT4)gl.uniformMatrix4fv(l,false,v);
  else if(t===gl.INT)gl.uniform1i(l,v);else{const slot=v[1];gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,v[0]);gl.uniform1i(l,slot)}}};
const P={sh:prog(SCENE_VS,SHADOW_FS),sc:prog(SCENE_VS,SCENE_FS),vol:prog(FULL_VS,VOL_FS),comb:prog(FULL_VS,COMB_FS),half:prog(FULL_VS,HALF_FS),dof:prog(FULL_VS,DOF_FS),down:prog(FULL_VS,DOWN_FS),up:prog(FULL_VS,UP_FS),fin:prog(FULL_VS,FINAL_FS)};
const par=(f)=>{for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
const dataTex=d=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,AT,AT,0,gl.RGBA,gl.UNSIGNED_BYTE,d);par(gl.LINEAR);return t};
const tA=dataTex(alb),tN=dataTex(nrm);
const season_=()=>{if(setSeason(S.season))for(const[t,d]of[[tA,alb],[tN,nrm]]){gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,AT,AT,gl.RGBA,gl.UNSIGNED_BYTE,d)}};
const target=(w,h,o={})=>{const r={w,h,f:gl.createFramebuffer()};gl.bindFramebuffer(gl.FRAMEBUFFER,r.f);
  if(!o.depthOnly){r.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,r.t);if(hdr&&!o.ldr)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);par(gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.t,0)}
  if(o.depth||o.depthOnly){r.d=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,r.d);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);par(o.depthOnly?gl.LINEAR:gl.NEAREST);if(o.depthOnly){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,r.d,0)}
  return r};
const kill=r=>{gl.deleteFramebuffer(r.f);r.t&&gl.deleteTexture(r.t);r.d&&gl.deleteTexture(r.d)};
const vao=(data,use)=>{const a=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,use);let o=0;[3,3,2,4].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,o);o+=n*4});return{a,b}};
const stat=vao(mesh,gl.STATIC_DRAW),dyn=vao(),none=gl.createVertexArray(),SMAP=target(2048,2048,{depthOnly:1});
// matrices (column-major)
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t)=>{const z=n3([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=n3(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])};
const persp=(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,-(r+n)/(r-n),-1,0,0,-2*r*n/(r-n),0])};
const ortho=(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
const inv=m=>{const a=[...m].map(Number),I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let c=0;c<4;c++){let p=c;for(let r=c;r<4;r++)if(Math.abs(a[c*4+r])>Math.abs(a[c*4+p]))p=r;for(let k=0;k<4;k++){[a[k*4+c],a[k*4+p]]=[a[k*4+p],a[k*4+c]];[I[k*4+c],I[k*4+p]]=[I[k*4+p],I[k*4+c]]}
  const d=a[c*4+c];for(let k=0;k<4;k++){a[k*4+c]/=d;I[k*4+c]/=d}for(let r=0;r<4;r++)if(r!==c){const f=a[c*4+r];for(let k=0;k<4;k++){a[k*4+r]-=f*a[k*4+c];I[k*4+r]-=f*I[k*4+c]}}}return new Float32Array(I)};
let T=null,RW=0,RH=0,dpr=1,scale=1;
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;dpr=Math.min(devicePixelRatio||1,2)*scale;const m=Math.sqrt(2.2e6/(w*h*dpr*dpr));if(m<1)dpr*=m;const a=Math.max(2,w*dpr|0),b=Math.max(2,h*dpr|0);
  if(a===RW&&b===RH&&T)return true;RW=cv.width=a;RH=cv.height=b;if(T)[T.sc,T.raw,T.rf,T.vol,T.c2,T.hf,T.df,...T.bl,...T.bu].forEach(kill);
  const q=n=>[Math.max(2,RW/n|0),Math.max(2,RH/n|0)];T={sc:target(RW,RH,{depth:1}),raw:target(RW,RH,{ldr:0,depth:1}),rf:target(...q(2),{depth:1}),vol:target(...q(3)),c2:target(RW,RH),hf:target(...q(2)),df:target(...q(2)),bl:[4,8,16,32,64].map(n=>target(...q(n))),bu:[4,8,16,32].map(n=>target(...q(n)))};return true}
const pass=(r,p,o)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,r?r.f:null);gl.viewport(0,0,r?r.w:RW,r?r.h:RH);use(p,o);gl.bindVertexArray(none);gl.drawArrays(gl.TRIANGLES,0,3)};
// actors
const hero={x:0,z:0,y:0,dir:'s',walk:0,mv:0,path:[],cb:null};
VILLAGE.npcs=[{n:'shop',x:11.3,z:18.8,dir:'s'},{n:'farmer',x:29.2,z:21.5,dir:'e'},{n:'miko',x:18.6,z:13.6,dir:'s'},{n:'kid',x:15.4,z:15.7,dir:'e'},{n:'guest',x:12.9,z:16.9,dir:'s'}];
Object.assign(VILLAGE,{a:stat.a,count:mesh.length/ST,can,heightAt,W,D});let WD=VILLAGE;
const parts=[...Array(190)].map((_,i)=>({x:8+rnd()*27,z:8+rnd()*18,y:rnd()*3,p:rnd()*9,s:.5+rnd(),i}));
const keys={};let env=goal(),cam=[0,0,0],M={},time=3,DN=0;
const lerp=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*k):typeof a==='number'?a+(b-a)*k:b;
const camGoal=()=>{const b=WD.bounds;return[Math.max(b[0],Math.min(b[1],hero.x)),hero.y*.7+.8,Math.max(b[2],Math.min(b[3],hero.z-.6+(ENG.shift||0)))]};
const arrive=()=>{const f=hero.cb;hero.cb=null;f&&f()};
const clear=([x,z])=>{const dx=x-hero.x,dz=z-hero.z,l=Math.hypot(dx,dz),n=Math.ceil(l/.2);let y=hero.y;for(let i=1;i<=n;i++){const X=hero.x+dx*i/n,Q=hero.z+dz*i/n;if(!WD.can(X,Q,y))return false;y=WD.heightAt(X,Q)}return true};
// breadth-first route over tiles; ends on the nearest reachable tile when the target is blocked
function route(x0,z0,x1,z1){const w=WD.W,d=WD.D,id=(x,z)=>z*w+x,from=new Int32Array(w*d).fill(-2),q=[],free=(x,z)=>x>=0&&z>=0&&x<w&&z<d&&WD.can(x+.5,z+.5,WD.heightAt(x+.5,z+.5));
  const sx=x0|0,sz=z0|0;q.push([sx,sz]);from[id(sx,sz)]=-1;let best=[sx,sz],bd=1e9;
  for(let i=0;i<q.length;i++){const[x,z]=q[i],e=Math.hypot(x+.5-x1,z+.5-z1);if(e<bd){bd=e;best=q[i]}const h=WD.heightAt(x+.5,z+.5);
    for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Q=z+b;if(!free(X,Q)||from[id(X,Q)]!==-2||Math.abs(WD.heightAt(X+.5,Q+.5)-h)>.8)continue;from[id(X,Q)]=id(x,z);q.push([X,Q])}}
  const o=[];let k=id(...best);while(from[k]>=0){o.push([k%w+.5,(k/w|0)+.5]);k=from[k]}o.reverse();if(bd<.75&&WD.can(x1,z1,WD.heightAt(x1,z1)))o.push([x1,z1]);return o}
function go(x,z,cb){dropStick();hero.path=route(hero.x,hero.z,x,z);hero.cb=cb||null;hero.stuck=0;if(!hero.path.length)arrive()}
// on-screen stick: x, y is the direction and m the speed (0 to 1). It rests bottom left, and comes to the thumb anywhere in the lower part of the screen
const stick={id:null,x:0,y:0,m:0,ox:0,oy:0},RAD=48,REST=[84,84];
const dropStick=()=>{stick.id=null;stick.m=0;const e=$('stick');e.classList.remove('on');e.style.transform=e.firstElementChild.style.transform=''};
const holdStick=(id,x,y)=>{const b=cv.getBoundingClientRect(),e=$('stick');hero.path=[];hero.cb=null;Object.assign(stick,{id,ox:x,oy:y,m:0});e.classList.add('on');e.style.transform=`translate(${x-b.left-REST[0]}px,${y-b.bottom+REST[1]}px)`};
const pullStick=(x,y)=>{const dx=x-stick.ox,dy=y-stick.oy,l=Math.hypot(dx,dy),k=Math.min(1,RAD/(l||1)),p=Math.min(1,l/RAD);stick.m=p<.2?0:.4+.6*(p-.2)/.8;stick.x=dx/(l||1);stick.y=dy/(l||1);$('stick').firstElementChild.style.transform=`translate(${dx*k}px,${dy*k}px)`};
function step(dt){
  let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dz=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  if(ENG.busy){dx=dz=0;if(stick.id!==null)dropStick()}
  let sp=1;if(!dx&&!dz&&stick.m){dx=stick.x;dz=stick.y;sp=stick.m}
  const hid=ENG.busy||$('hud').hidden;if($('stick').hidden!==hid)$('stick').hidden=hid;
  if(dx||dz){hero.path=[];hero.cb=null}else if(hero.path.length){while(hero.path.length>1&&clear(hero.path[1]))hero.path.shift();
    dx=hero.path[0][0]-hero.x;dz=hero.path[0][1]-hero.z;if(Math.hypot(dx,dz)<.12){hero.path.shift();dx=dz=0;if(!hero.path.length)arrive()}}
  const l=Math.hypot(dx,dz);let mv=0;
  if(l){dx/=l;dz/=l;hero.dir=DIR[Math.round(Math.atan2(-dx,dz)/(Math.PI/4))&7];const v=4.1*dt*sp;
    for(const[a,b]of[[dx,0],[0,dz]])if(WD.can(hero.x+a*v,hero.z+b*v,hero.y)){if(Math.abs(a+b)>.05)mv=1;hero.x+=a*v;hero.z+=b*v}
    if(!mv&&hero.path.length&&(hero.stuck=(hero.stuck||0)+dt)>.3){hero.path=[];hero.stuck=0;arrive()}else if(mv)hero.stuck=0}
  hero.mv=mv;hero.walk=mv?hero.walk+dt*(3+5*sp):0;const hy=WD.heightAt(hero.x,hero.z);hero.y+=(hy-hero.y)*Math.min(1,dt*18);
  ENG.onStep&&ENG.onStep(dt);
  const k=1-Math.exp(-dt*3.2);const to=goal();for(const p in env)env[p]=lerp(env[p],to[p],k);env.L=n3(env.L);
  const kc=1-Math.exp(-dt*5);camGoal().forEach((v,i)=>cam[i]+=(v-cam[i])*kc);
}
const lampC=[2.9,1.55,.62];
function lights(){const p=[],c=[],k=env.lamp,fl=i=>calm?1:1+.07*Math.sin(time*9+i*2.3)+.05*Math.sin(time*17+i*5);
  if(WD.lights){for(let i=0;i<9;i++){const l=WD.lights[i];if(l&&!l.off){p.push(l.x,l.y,l.z,l.r);c.push(...l.c.map(v=>v*Math.max(k,.45)*fl(i)))}else{p.push(0,-50,0,1);c.push(0,0,0)}}return{uLp:new Float32Array(p),uLc:new Float32Array(c)}}
  const on=i=>!S.lit||S.lit.includes(i)?(S.lit?1.35:1):0; // S.lit lists the working lanterns during a blackout
  lamps.forEach(([x,z,q],i)=>{p.push(x+(q?.15:0),q?2.05:1.35,z+.3,6.5);c.push(...lampC.map(v=>v*k*fl(i)*on(i)))});p.push(CF[0],.75,CF[1]+.3,9);c.push(...[5,1.9,.5].map(v=>v*Math.max(k,.35)*fl(7)));
  p.push(12,1.4,13.9,4.5);c.push(...lampC.map(v=>v*k*.6*(S.lit?0:1)));p.push(19.5,1.5,12.9,5);c.push(...lampC.map(v=>v*k*.6*(S.lit?0:1)));return{uLp:new Float32Array(p),uLc:new Float32Array(c)}}
function actors(){const o=[],blink=p=>(time+p)%2.52>2.4?1:0,ft=1/PP;
  // walk = columns 3-6 at 8 fps; idle = open 2.4 s, blink 0.12 s
  card(o,hero.x,hero.y-ft,hero.z,'hero_'+hero.dir+(hero.mv?2+(hero.walk|0)%4:blink(0)));
  for(const n of WD.npcs){if(n.hide)continue;const go=n.go;card(o,n.x,WD.heightAt(n.x,n.z)-ft+(n.hop?Math.abs(Math.sin(time*7))*.25:0),n.z,n.n+'_'+n.dir+(go?2+(time*6|0)%4:blink(n.x)))}
  const vil=WD===VILLAGE;if(vil){card(o,16.75,0,20.7,'cat'+blink(1.1));card(o,33.6,0,14.6,'cat'+blink(.4),0,1);card(o,CF[0],.2,CF[1]+.04,'fire'+((calm?0:time*9|0)%4));}
  const bit=(x,y,z,s,c)=>quad(o,[[x,y,z],[x,y,z],[x,y+s*2,z],[x,y+s*2,z]],c,R.dot,4,[1,1,1,1],[0,0,1,1],[-s,s,s,-s]);
  const nt=S.time==='night',t=calm?2:time;
  // season in the air: petals, fireflies or pollen, leaves, snow
  const se=S.season,lum=env.sun.map((v,i)=>v*.2+env.sky[i]*.75),C={spring:[[1,.62,.7],[1,.82,.86]],autumn:[[.85,.25,.14],[.95,.6,.2]],winter:[[1,1,1],[.85,.9,1]]}[se],N={spring:90,summer:46,autumn:60,winter:190}[se];
  for(const p of parts){if(p.i>=N)break;
    if(se==='summer'){if(nt||S.time==='dusk'){const g=Math.max(0,Math.sin(t*1.7*p.s+p.p*4))*2.8;if(g>.15)bit(p.x+Math.sin(t*.4+p.p)*1.2,.4+p.y*.6+Math.sin(t*.7+p.p*3)*.3,p.z+Math.cos(t*.3+p.p)*.8,.032,[g*.7,g,g*.22])}
      else bit(p.x+Math.sin(t*.3+p.p)*1.5,.5+p.y+Math.sin(t*.5+p.p*3)*.4,p.z,.022,lum.map(v=>v*.9));continue}
    const w=se==='winter',v=(w?.75:.42)*(.6+p.s*.5),y=7-((t*v+p.p*1.7)%7.4),sway=w?.35:.9,X=p.x+Math.sin(t*(w?.6:1.1)+p.p*2)*sway+(7-y)*(w?.1:.4),q=w?(p.i%4?.022:.038):.04;
    bit(X,WD.heightAt(Math.max(0,Math.min(WD.W-1,X)),p.z)+Math.max(.02,y),p.z,q*(w?1:.55+.45*Math.abs(Math.sin(t*3+p.p*5))),C[p.i&1].map((k,i)=>k*lum[i]))}
  if(vil)for(let i=0;i<16;i++){const a=(t*.8+i/16*3)%3;bit(CF[0]+Math.sin(i*9+a*3)*.16*(1+a),.8+a*1.1,CF[1]+.1,.026*(1.2-a*.25),[4*(1-a/3)+.4,1.3*(1-a/3)+.1,.15])}
  if(vil)for(let i=0;i<12;i++){const a=(t*1.5+i/12)%1;bit(FX+.95-a*.08+(i%3-1)*.015,1.32-a*a*.7,FZ+.6,.024,env.sky.map((v,j)=>v*1.1+env.sun[j]*.15))}
  ENG.onActors&&ENG.onActors(o,bit);
  const d=new Float32Array(o);DN=d.length/ST;gl.bindBuffer(gl.ARRAY_BUFFER,dyn.b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW)}
const drawAll=()=>{gl.bindVertexArray(WD.a);gl.drawArrays(gl.TRIANGLES,0,WD.count);gl.bindVertexArray(dyn.a);gl.drawArrays(gl.TRIANGLES,0,DN)};
const project=(x,y,z)=>{const m=M.VP;if(!m)return[0,0,1];const w=m[3]*x+m[7]*y+m[11]*z+m[15];return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*cv.clientWidth,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*cv.clientHeight,w]};
function render(){
  if(!size())return;const f=S.on,fov=.44,asp=RW/RH,hh=Math.max(12,Math.min(17,8.6/asp)),dist=hh/2/Math.tan(fov/2),ti=S.tilt*Math.PI/180,sw=(calm?0:Math.sin(time*.22)*1.6),yw=(S.turn+sw)*Math.PI/180;
  const eye=[cam[0]+Math.sin(yw)*Math.cos(ti)*dist,cam[1]+Math.sin(ti)*dist,cam[2]+Math.cos(yw)*Math.cos(ti)*dist],NR=5,FR=90,VP=mul(persp(fov,asp,NR,FR),look(eye,cam)),IVP=inv(VP);M={eye,VP,IVP};ENG.VP=VP;const hp=project(hero.x,hero.y+.75,hero.z),see=[hp[0]/cv.clientWidth*RW,RH-hp[1]/cv.clientHeight*RH,hero.z,RH/hh*1.35];
  const L=env.L,c0=cam.map((v,i)=>v-(i===2?2:0)),LV=look(c0.map((v,i)=>v+L[i]*40),c0),SZ=19,q=2*SZ/2048;LV[12]=Math.round(LV[12]/q)*q;LV[13]=Math.round(LV[13]/q)*q;const LVP=mul(ortho(SZ,5,80),LV);
  // Offset matches polygon slope in the shadow pass
  const right=[Math.cos(yw*.6),0,-Math.sin(yw*.6)],lr=n3([L[2],0,-L[0]]),li=lights();actors();
  const base={uSee:see,uT:time,uWL:WL,uWind:calm?0:1,uA:[tA,0],uPad:SEAS[S.season].pad,uFleck:SEAS[S.season].fleck};
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const hd=S.style>0;
  if(hd){
    if(f.fS||f.fG){gl.bindFramebuffer(gl.FRAMEBUFFER,SMAP.f);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);use(P.sh,{...base,uVP:LVP,uRight:lr[0]<0?lr.map(v=>-v):lr,uMir:0});drawAll();gl.disable(gl.POLYGON_OFFSET_FILL)}
    const u={...base,...li,uVP:VP,uRight:right,uFlat:0,uSh:[SMAP.d,2],uNm:[tN,1],uLVP:LVP,uL:L,uSunC:env.sun,uSky:env.sky,uGnd:env.gnd,uFogC:env.fog,uCam:eye,uLamp:env.lamp*(S.lit&&WD===VILLAGE?0:1),uFogS:dist+3,uFogD:env.fd,uMist:env.mist,...f};
    const clr=()=>{gl.clearColor(...env.fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)};
    if(f.fR&&WD===VILLAGE){gl.bindFramebuffer(gl.FRAMEBUFFER,T.rf.f);gl.viewport(0,0,T.rf.w,T.rf.h);clr();use(P.sc,{...u,uMir:1,uRf:[tA,3],uRfOn:0,uRes:[T.rf.w,T.rf.h]});drawAll()}
    gl.bindFramebuffer(gl.FRAMEBUFFER,T.sc.f);gl.viewport(0,0,RW,RH);clr();use(P.sc,{...u,uMir:0,uRf:[T.rf.t,3],uRfOn:WD===VILLAGE?f.fR:0,uRes:[RW,RH]});drawAll();
  }
  const cut=hd?(S.lab?S.cut:0):1.01;
  if(cut>0){gl.bindFramebuffer(gl.FRAMEBUFFER,T.raw.f);gl.viewport(0,0,RW,RH);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,Math.min(RW,Math.ceil(RW*cut)+1),RH);gl.clearColor(.02,.06,.04,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    use(P.sc,{...base,uVP:VP,uRight:right,uMir:0,uFlat:1,uCam:eye,uSh:[SMAP.d,2],uNm:[tN,1],uRf:[tA,3]});drawAll();gl.disable(gl.SCISSOR_TEST)}
  gl.disable(gl.DEPTH_TEST);const lens={uNear:NR,uFar:FR,uFocus:Math.hypot(eye[0]-hero.x,eye[1]-hero.y-.7,eye[2]-hero.z),uAp:2.7*S.blur};
  if(hd){
    let src=T.sc;
    if(f.fG||f.fL){pass(T.vol,P.vol,{...li,uD:[T.sc.d,0],uSh:[SMAP.d,2],uLVP:LVP,uL:L,uT:time,uIVP:IVP,uCam:eye,uSunC:env.sun,uShaft:env.shaft,uHalo:.02,fG:f.fG,fL:f.fL});pass(T.c2,P.comb,{uC:[T.sc.t,0],uV:[T.vol.t,1],uPx:[1/T.vol.w,1/T.vol.h]});src=T.c2}
    if(f.fD||f.fB)pass(T.hf,P.half,{uC:[src.t,0],uD:[T.sc.d,1],...lens});
    if(f.fD)pass(T.df,P.dof,{uC:[T.hf.t,0],uPx:[1/T.hf.w,1/T.hf.h],uRad:T.hf.h*.021*Math.min(1.5,.5+S.blur*.5)});
    if(f.fB){let s=T.hf;T.bl.forEach((b,i)=>{pass(b,P.down,{uC:[s.t,0],uPx:[.5/s.w*2,.5/s.h*2],uTh:i?0:1.25});s=b});
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=3;i>=0;i--){const s2=i===3?T.bl[4]:T.bl[i+1];pass(T.bl[i],P.up,{uC:[s2.t,0],uPx:[1/s2.w,1/s2.h]})}gl.disable(gl.BLEND)}
    pass(null,P.fin,{uC:[src.t,0],uB:[T.df.t,1],uBl:[T.bl[0].t,2],uD:[T.sc.d,3],uRaw:[T.raw.t,4],uRes:[RW,RH],uCut:cut,uBloom:.2*S.glow,uT:calm?0:time,uExp:env.exp,uSat:env.sat,uLo:env.lo,uHi:env.hi,uDpr:RW/cv.clientWidth,uStyle:S.style,...f,...lens});
  }else pass(null,P.fin,{uC:[T.raw.t,0],uB:[T.raw.t,1],uBl:[T.raw.t,2],uD:[T.raw.d,3],uRaw:[T.raw.t,4],uRes:[RW,RH],uCut:2,uStyle:1});
}
// pointer: walk to the ground point under the finger
const ground=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=1-(e.clientY-b.top)/b.height*2,m=M.IVP,u=z=>{const o=[0,1,2,3].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r]);return o.slice(0,3).map(v=>v/o[3])},a=u(-1),c=u(1),t=(a[1]-hero.y)/(a[1]-c[1]);return[a[0]+(c[0]-a[0])*t,a[2]+(c[2]-a[2])*t]};
// Upper part: walk to the finger. On the circle: steer. Lower part: a tap walks there, a slide brings the circle to the thumb.
let down=0,low=null;const aim=e=>{if(ENG.busy)return;const g=ground(e);go(...g)};
cv.addEventListener('pointerdown',e=>{if(ENG.busy||stick.id!==null||low||down||e.button>0)return;cv.setPointerCapture(e.pointerId);const b=cv.getBoundingClientRect(),x=e.clientX,y=e.clientY,cx=b.left+REST[0],cy=b.bottom-REST[1];
  if(Math.hypot(x-cx,y-cy)<68){holdStick(e.pointerId,cx,cy);pullStick(x,y)}else if(y>b.top+b.height*.6)low={id:e.pointerId,x,y};else{down=performance.now();aim(e)}});
cv.addEventListener('pointermove',e=>{if(stick.id===e.pointerId)return pullStick(e.clientX,e.clientY);if(low&&low.id===e.pointerId){if(!ENG.busy&&Math.hypot(e.clientX-low.x,e.clientY-low.y)>10){holdStick(low.id,low.x,low.y);low=null;pullStick(e.clientX,e.clientY)}return}const n=performance.now();if(down&&n-down>140){down=n;aim(e)}});
for(const k of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(k,e=>{if(stick.id===e.pointerId)dropStick();else if(low&&low.id===e.pointerId){low=null;if(k==='pointerup')aim(e)}else if(stick.id===null)down=0});
const kn=e=>e.key.length===1?e.key.toLowerCase():e.key;
addEventListener('keydown',e=>{if(e.target.matches('input,#cut')||e.ctrlKey||e.metaKey||ENG.busy)return;const k=kn(e);if(/^(Arrow.*|[wasd])$/.test(k)){keys[k]=1;e.preventDefault()}});addEventListener('keyup',e=>delete keys[kn(e)]);addEventListener('blur',()=>{dropStick();for(const k in keys)delete keys[k]});
// divider
const cut=$('cut');const setCut=v=>{S.cut=Math.max(0,Math.min(1,v));ui()};let cd=false;
cut.addEventListener('pointerdown',e=>{cd=true;cut.setPointerCapture(e.pointerId)});cut.addEventListener('pointermove',e=>{if(!cd)return;const b=cv.getBoundingClientRect();setCut((e.clientX-b.left)/b.width)});for(const k of['pointerup','pointercancel'])cut.addEventListener(k,()=>cd=false);
cut.addEventListener('keydown',e=>{const d={ArrowLeft:-.04,ArrowRight:.04,Home:-1,End:1}[e.key];if(d){setCut(S.cut+d);e.preventDefault()}});
// panel
$('styles').innerHTML=STY.map((s,i)=>`<button data-v="${i}">${s}</button>`).join('');$('seasons').innerHTML=Object.entries(SEAS).map(([k,t])=>`<button data-v="${k}">${t.n}</button>`).join('');$('times').innerHTML=Object.entries(TIM).map(([k,t])=>`<button data-v="${k}">${t.n}</button>`).join('');
$('layers').innerHTML=LAY.map(([k,n,d])=>`<label for="${k}"><input type="checkbox" id="${k}"><span><b>${n}</b><small>${d}</small></span></label>`).join('');
const ENG=window.ENG={S,hero,VILLAGE,busy:true,shift:0,go,route,ui:()=>ui(),project,card,calm,time:()=>time,get world(){return WD},
  setLook(o){Object.assign(S,o);season_();ui()},
  enter(w,x,z,dir){WD=w;hero.x=x;hero.z=z;hero.y=w.heightAt(x,z);hero.path=[];hero.cb=null;hero.dir=dir||'s';cam=camGoal();env=goal()},
  build(fn){V.length=0;fn();const m=new Float32Array(V),v=vao(m,gl.STATIC_DRAW);return{a:v.a,b:v.b,count:m.length/ST}},free(w){gl.deleteVertexArray(w.a);gl.deleteBuffer(w.b)}};
function ui(){for(const[id,k]of[['styles','style'],['seasons','season'],['times','time']])for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.v==S[k]);
  for(const[k]of LAY)$(k).checked=!!S.on[k];$('layers').className=S.style?'':'off';for(const k of['blur','glow','tilt','turn'])$(k).value=S[k];
  const s=S.style>0&&S.lab,p=Math.max(.012,Math.min(.988,S.cut))*100+'%';for(const i of['cut','tagL','tagR']){$(i).style.display=s?'':'none';$(i).style.left=p}$('tagL').style.visibility=S.cut<.22?'hidden':'';$('tagR').style.visibility=S.cut>.8?'hidden':'';$('tagR').textContent=STY[S.style];cut.setAttribute('aria-valuenow',Math.round(S.cut*100))}
let bt=0;const stop=()=>{clearInterval(bt);bt=0;$('build').textContent='Build it up'};
$('styles').onclick=e=>{const b=e.target.closest('button');if(b){stop();S.style=+b.dataset.v;ui()}};$('seasons').onclick=e=>{const b=e.target.closest('button');if(b){S.season=b.dataset.v;ui();setTimeout(season_,30)}};$('times').onclick=e=>{const b=e.target.closest('button');if(b){S.time=b.dataset.v;ui()}};
$('layers').onchange=e=>{stop();S.on[e.target.id]=e.target.checked?1:0;if(!S.style)S.style=1;ui()};for(const k of['blur','glow','tilt','turn'])$(k).oninput=e=>S[k]=+e.target.value;
$('build').onclick=()=>{if(bt){for(const[k]of LAY)S.on[k]=1;stop();ui();return}S.style=1;S.cut=0;for(const[k]of LAY)S.on[k]=0;let i=0;$('build').textContent='Skip to end';ui();
  const show=()=>{$('tagR').textContent=i?LAY[i-1][1]:'Base geometry and sun'};show();bt=setInterval(()=>{S.on[LAY[i++][0]]=1;ui();show();if(i===LAY.length)stop()},1500)};
// loop with adaptive resolution
let last=0,acc=0,fr=0,slow=0;
const tick=t=>{const dt=Math.min(.05,(t-last)/1000||.016);acc+=(t-last)||16;last=t;fr++;time+=dt;step(dt);render();
  if(acc>1000){const fps=fr*1000/acc;$('fps').textContent=Math.round(fps)+' fps';if(acc<4000&&fps<40&&++slow>1&&scale>.45){scale*=.82;slow=0}else if(fps>=40)slow=0;acc=fr=0}if(!window.__hold)requestAnimationFrame(tick)};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();window.__hold=1;fail('The graphics context was lost. Reload the page to restart the scene.')});
const start=d=>{if(d&&d.on)S={...S,...d};hero.x=S.hero[0];hero.z=S.hero[1];hero.y=heightAt(hero.x,hero.z);cam=[hero.x,hero.y*.7+.8,hero.z-.6];env=goal();season_();ui();
  window.__lab={S,hero,ui,frame(o={}){Object.assign(S,o);season_();if(o.at){hero.x=o.at[0];hero.z=o.at[1];hero.y=heightAt(...o.at)}for(let i=0;i<90;i++)step(.05);ui();render();return cv.toDataURL('image/jpeg',.92)}};
window.GAME&&GAME.boot();render();requestAnimationFrame(tick)};
window.startEngine=start;
}}
