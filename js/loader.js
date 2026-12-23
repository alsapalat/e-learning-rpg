/* ---------- Loader. Nothing can be played until every step here has finished. ----------
   1 fetch data, pictures and fonts   2 load scripts   3 paint the world   4 build shaders   5 draw the first frame */
const DATA={};
const LOADER=(()=>{
  const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let shown=0,dead=0;
  const set=(p,t)=>{if(dead)return;shown=Math.max(shown,p);const n=Math.round(shown*100);$('lbar').firstElementChild.style.width=n+'%';$('lbar').setAttribute('aria-valuenow',n);$('lpct').textContent=n+'%';if(t)$('ltext').textContent=t};
  const fail=m=>{dead=1;$('load').classList.remove('gone');$('load').hidden=false;$('lpct').textContent='';$('ltext').textContent=m;$('lretry').hidden=false;$('lretry').onclick=()=>location.reload()};
  // each download is tried three times before giving up
  const get=async u=>{for(let n=0;;n++)try{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(u+' '+r.status);return r}catch(e){if(n>1)throw e;await new Promise(r=>setTimeout(r,500*(n+1)))}};
  const json=async u=>(await get(u)).json();
  const image=async u=>{const b=URL.createObjectURL(await(await get(u)).blob());return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{URL.revokeObjectURL(b);ok(i)};i.onerror=()=>no(Error(u));i.src=b})};
  const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(Error(u));document.body.append(s)});
  const rest=()=>new Promise(r=>setTimeout(r,20));
  // the hero walks along the bar once her pictures arrive
  function walk(){const c=$('walk').getContext('2d');c.imageSmoothingEnabled=false;const S=DATA.sprites.sprites;const f=t=>{if($('load').hidden)return;c.clearRect(0,0,210,60);const n=dead?1:calm?0:2+(t/125|0)%4,[x,y,w,h]=S['hero_e'+n];c.drawImage(DATA.sheet,x,y,w,h,Math.round(shown*162),0,w,h);if(!dead)requestAnimationFrame(f)};requestAnimationFrame(f)}
  async function run(){
    try{
      // 1. downloads: 0 to 45%
      const list=await json('quests/index.json');let n=0;const all=[],total=list.length+8,add=(p,then)=>all.push(p.then(v=>{then&&then(v);n++;set(.45*n/total,'Packing ingredients…')}));
      DATA.quests=[];
      const pic=json('assets/sprites.json').then(v=>DATA.sprites=v),sheet=image('assets/sprites.png').then(v=>DATA.sheet=v);
      add(pic);add(sheet);add(image('assets/ui.png'),v=>DATA.ui=v);add(image('assets/lab.png'),v=>DATA.lab=v);add(json('quests/course.json'),v=>DATA.course=v);
      Promise.all([pic,sheet]).then(walk,()=>{});
      list.forEach((f,i)=>add(json('quests/'+f),v=>DATA.quests[i]=v));
      for(const f of['600 20px "Pixelify Sans"','400 20px "Alegreya Sans"','700 20px "Alegreya Sans"'])add(Promise.race([document.fonts.load(f),new Promise(r=>setTimeout(r,4000))]).catch(()=>{})); // text still shows without them
      await Promise.all(all);
      // 2. scripts, in order: to 60%
      const js=['art','world','shaders','labs/circuit','labs/forces'];for(let i=0;i<js.length;i++){await script(`js/${js[i]}.js`);set(.45+.05*(i+1),'Unrolling the map…')}
      // 3. paint: to 85%
      await paintAll(p=>set(.6+.25*p,'Painting the village…'));
      // 4. shaders and game code: to 95%
      set(.86,'Lighting the lanterns…');await rest();await script('js/engine.js');if(dead)return;
      set(.92,'Waking the villagers…');await rest();await script('js/check.js');await script('js/tutorial.js');await script('js/game.js');
      // 5. first frame, drawn behind this screen so play starts smoothly
      set(.96,'Warming the kettle…');await rest();startEngine();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      set(1,'Ready!');await new Promise(r=>setTimeout(r,350));if(dead)return;
      $('load').classList.add('gone');setTimeout(()=>$('load').hidden=true,520);
    }catch(e){console.error(e);if(!dead)fail(location.protocol==='file:'?'Open this through a web server, not as a file. See README.md.':'Something did not load. Check your internet and try again.')}
  }
  addEventListener('DOMContentLoaded',run);
  return{fail,set};
})();
