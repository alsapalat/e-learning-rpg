// Run "node tools/check.js" before pushing. The deploy runs it too and stops if a quest is broken.
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const {checkQuest,PLACE_NAMES,STEP_TYPES}=require('../js/check.js');
let bad=0;const say=m=>{bad++;console.error('  '+m)};
try{
  const {sprites,ui}=read('assets/sprites.json');read('quests/course.json');const ids=new Set();
  const list=read('quests/index.json');
  for(const f of list){console.log(f);const q=read('quests/'+f);checkQuest(q,{pics:sprites,places:PLACE_NAMES,types:STEP_TYPES}).forEach(say);
    if(ids.has(q.id))say('two quests share the id '+q.id);
    for(const r of q.requires||[])if(!ids.has(r))say(`requires "${r}", which is not listed before it in index.json`);
    for(const n in q.cast||{})if(!ui['face_'+(q.cast[n].sprite||n)])say('no portrait for '+n);
    for(const n in q.items||{})if(!ui['i_'+n])say('no menu picture for '+n);ids.add(q.id)}
  for(const f of fs.readdirSync(path.join(root,'quests')))if(!['index.json','course.json',...list].includes(f))console.warn('  note: '+f+' is not listed in index.json, so it will not load');
}catch(e){say(e.message)}
console.log(bad?`${bad} problem(s) found`:'All good');process.exit(bad?1:0);
