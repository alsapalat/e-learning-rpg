// Run "node tools/check.js" before pushing. The deploy runs it too and stops if a quest is broken.
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const {CODE_ART,checkQuest,PLACE_NAMES,STEP_TYPES}=require('../js/check.js');
let bad=0;const say=m=>{bad++;console.error('  '+m)};
try{
  const {sprites,ui}=read('assets/sprites.json');const course=read('quests/course.json'),labs={circuit:require('../js/labs/circuit.js'),forces:require('../js/labs/forces.js')};for(const n of CODE_ART){sprites[n]=sprites[n]||1;ui[n]=ui[n]||1}const ids=new Set();
  const list=read('quests/index.json');
  for(const f of list){console.log(f);const q=read('quests/'+f);checkQuest(q,{pics:sprites,places:PLACE_NAMES,types:STEP_TYPES,labs}).forEach(say);
    if(ids.has(q.id))say('two quests share the id '+q.id);
    for(const r of q.requires||[])if(!ids.has(r))say(`requires "${r}", which is not listed before it in index.json`);
    for(const n in q.cast||{})if(!ui['face_'+(q.cast[n].sprite||n)]&&!ui[n+'0'])say('no portrait for '+n);
    for(const n in q.items||{})if(!ui['i_'+n])say('no menu picture for '+n);for(const k in q.stamps)if(q.stamps[k][2]&&!ui[q.stamps[k][2]])say('no stamp picture '+q.stamps[k][2]);const given=new Set(q.steps.map(s=>s.star));if(q.secret)given.add('secret');for(const k in q.stars)if(!given.has(k))say(`the star "${k}" can never be earned`);const st=new Set(q.steps.flatMap(s=>[s.stamp,...(s.jobs||[]).map(j=>j.stamp)]));for(const k in q.stamps)if(!st.has(k))say(`the stamp "${k}" can never be earned`);ids.add(q.id)}
  for(const m of course.modules)for(const q of m.quests)if(!ids.has(q))say(`module ${m.id} lists an unknown quest: ${q}`);
  for(const f of fs.readdirSync(path.join(root,'quests')))if(!['index.json','course.json',...list].includes(f))console.warn('  note: '+f+' is not listed in index.json, so it will not load');
}catch(e){say(e.message)}
console.log(bad?`${bad} problem(s) found`:'All good');process.exit(bad?1:0);
