/* ---------- How to play: three short pages with small moving pictures. ----------
   Shown once after the first setup, and again from the help note. Page 3 is written in quests/course.json under "town". */
const makeTutorial=({$,modal,rich,esc,pic,ico,speak,hush,sfx,save,profile})=>{
  const HAND=['...##.......','..#oo#......','..#oo#......','..#oo###....','..#oo#oo##..','..#oo#oo#o#.','##oooooooo#.','#ooooooooo#.','#ooooooooo#.','.#oooooooo#.','..#oooooo#..','..########..'];
  const TAU=Math.PI*2,W=640,ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t),clamp=v=>Math.max(0,Math.min(1,v));
  const hand=(c,x,y,press)=>{const k=6,s=press?.92:1;c.save();c.translate(x,y);c.scale(s,s);HAND.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.'){c.fillStyle=q==='#'?'#2c2a36':'#fff6ea';c.fillRect((i-4)*k,j*k,k+.5,k+.5)}}));c.restore()};
  const ring=(c,x,y,p)=>{if(p<=0||p>=1)return;c.strokeStyle=`rgba(246,201,94,${1-p})`;c.lineWidth=7;c.beginPath();c.ellipse(x,y,12+p*44,(12+p*44)*.6,0,0,TAU);c.stroke()};
  const spr=(c,n,x,feet)=>{const r=R[n];if(!r)return;c.imageSmoothingEnabled=false;c.fillStyle='#26253a44';c.beginPath();c.ellipse(x,feet-3,30,9,0,0,TAU);c.fill();c.drawImage(atlas.canvas,r.x,r.y,r.w,r.h,x-r.w,feet-r.h*2,r.w*2,r.h*2)};
  const ground=(c,h)=>{c.fillStyle='#7fae7c';c.fillRect(0,0,W,h);c.fillStyle='#6b9a6c';for(let i=0;i<22;i++)c.fillRect((i*97)%W,(i*53)%h,12,4);const s=R.stone;c.imageSmoothingEnabled=false;for(let x=0;x<W;x+=64)c.drawImage(atlas.canvas,s.x,s.y,s.w,s.h,x,h-84,64,64)};
  const walk=(d,t,on)=>'hero_'+d+(on?2+(t*8|0)%4:0);
  const SCENES={
    // the finger taps the ground, the hero follows; then the same on the other side
    tap(c,h,t){ground(c,h);const T=3.4,half=t%(2*T)<T,u=t%T,a=half?130:510,b=half?510:130,p=ease(clamp((u-.9)/1.7)),x=a+(b-a)*p,go=p>0&&p<1,feet=h-34;
      ring(c,b,feet,(u-.6)/.8);spr(c,walk(half?'e':'w',t,go),x,feet);if(u<1.5)hand(c,b,feet-4+(u<.6?(.6-u)*70:0),u>.5&&u<.75)},
    // the finger slides the circle, the hero walks the same way
    slide(c,h,t){ground(c,h);const v=Math.sin(t*1.5),k=Math.max(-1,Math.min(1,v*1.7)),x=430-Math.cos(t*1.5)*120,X=130,Y=h/2-18,feet=h-34;
      c.fillStyle='#26253a70';c.strokeStyle='#fdeee2';c.lineWidth=6;c.beginPath();c.arc(X,Y,78,0,TAU);c.fill();c.stroke();c.fillStyle='#fdeee2e0';c.beginPath();c.arc(X+k*44,Y,34,0,TAU);c.fill();
      hand(c,X+k*44,Y-4,1);spr(c,walk(v>0?'e':'w',t,Math.abs(v)>.12),x,feet)},
    // tap the bubble: the hero walks over and they talk
    icon(c,h,t){ground(c,h);const T=5.4,u=t%T,p=ease(clamp((u-1.1)/1.5)),x=110+270*p,feet=h-34,X=500,Y=h-222,talk=u>2.8;
      spr(c,'miko_'+(talk?'w':'s')+'0',X,feet);spr(c,walk('e',t,p>0&&p<1),x,feet);
      if(!talk){const by=Y+Math.sin(t*4)*4;c.fillStyle='#2c2a36';c.fillRect(X-46,by-46,92,84);c.beginPath();c.moveTo(X-14,by+36);c.lineTo(X+14,by+36);c.lineTo(X,by+52);c.fill();c.fillStyle='#f6c95e';c.fillRect(X-40,by-40,80,72);const q=DATA.sprites.ui.i_talk;c.drawImage(q[4]?DATA.lab:DATA.ui,q[0],q[1],q[2],q[3],X-32,by-36,64,64);ring(c,X,by,(u-.7)/.7);if(u<1.5)hand(c,X+6,by+8+(u<.7?(.7-u)*70:0),u>.6&&u<.85)}
      else{c.fillStyle='#2c2a36';c.fillRect(X-130,12,230,76);c.fillStyle='#fdeee2';c.fillRect(X-124,18,218,64);c.fillStyle='#2c2a36';c.beginPath();c.moveTo(X-20,86);c.lineTo(X+8,86);c.lineTo(X-6,104);c.fill();c.font='700 38px "Alegreya Sans",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Hello!',X-15,51)}}};
  const pages=()=>{const t=DATA.course.town;return[
    {title:'How to move',say:'Tap the ground to walk there. Or slide the circle to walk any way you like.',html:`<figure><canvas data-s="tap" width="640" height="230"></canvas><figcaption>${rich('*Tap* the ground to walk there.')}</figcaption></figure><figure><canvas data-s="slide" width="640" height="230"></canvas><figcaption>${rich('Or *slide the circle* to walk.')}</figcaption></figure>`},
    {title:'How to do things',say:'See a picture bubble? Tap it! You will walk there and start. A gold bubble is your next job.',html:`<figure><canvas data-s="icon" width="640" height="310"></canvas><figcaption>${rich('See a *bubble*? *Tap it!*')}</figcaption></figure><div class="keys"><div><i class="gold">${ico('talk')}</i><span>${rich('*Gold* is your next job')}</span></div><div><i>${ico('talk')}</i><span>Talk to a friend</span></div><div><i>${pic('w_board')}</i><span>Pick a new subject</span></div></div>`},
    {title:t.title,say:t.text+' '+t.people.map(p=>`${p.name}. ${p.text}`).join(' '),html:`<p>${rich(t.text)}</p><ul class="town">${t.people.map(p=>`<li>${pic(p.face)}<span><b>${esc(p.name)}</b>${rich(p.text)}</span></li>`).join('')}</ul>`}]};
  let raf=0;
  return function tutorial(done){const all=pages();let i=0;const t0=performance.now(),stop=()=>{cancelAnimationFrame(raf);hush()};
    const end=()=>{stop();profile().tut=1;save();done()};
    const draw=()=>{const cs=$('box').querySelectorAll('canvas[data-s]');const t=ENG.calm?.62:(performance.now()-t0)/1000;cs.forEach(cv=>{const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);SCENES[cv.dataset.s](c,cv.height,t)});if(cs.length&&!ENG.calm)raf=requestAnimationFrame(draw)};
    const show=()=>{stop();const p=all[i],last=i===all.length-1;
      modal(`<h2>${esc(p.title)}</h2>${p.html}<div class="tnav"><button class="btn alt" id="tb">${i?'Back':'Skip'}</button><span class="dots" role="img" aria-label="Page ${i+1} of ${all.length}">${all.map((_,k)=>`<i class="${k===i?'now':k<i?'on':''}"></i>`).join('')}</span><button class="btn" id="tn">${last?(profile().tut?'Done':"Let's play!"):'Next'}</button></div>`,'tut');
      $('tb').onclick=()=>{sfx.tap();if(i){i--;show()}else end()};$('tn').onclick=()=>{if(last){sfx.win();end()}else{sfx.pick();i++;show()}};speak(p.say);draw()};
    show()}};
