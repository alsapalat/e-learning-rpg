/* Check a module before it runs: every picture, person and stamp exists, and the bag can really supply each step. */
function checkQuest(q,{pics,places,types}){const e=[],bag={};for(const k of['id','title','home','after','items','cast','stamps','stars','steps'])if(!q[k])e.push(`${q.id||'quest'}: missing "${k}"`);if(e.length)return e;for(const n in q.cast)if(!pics[(q.cast[n].sprite||n)+'_s0']&&!pics[(q.cast[n].sprite||n)+'0'])e.push(`${q.id}: no sprite for ${n}`);const _=0,need=(k,n,w)=>{if((bag[k]||0)<n)e.push(`${w}: needs ${n} ${k}, has ${bag[k]||0}`);bag[k]=(bag[k]||0)-n},put=(k,n=1)=>{if(!q.items[k])e.push('unknown item '+k);if(!pics['i_'+k])e.push('no picture for '+k);bag[k]=(bag[k]||0)+n},who=(n,w)=>{if(!q.cast[n])e.push(`${w}: nobody called ${n}`)},pl=(n,w)=>{if(!places[n])e.push(`${w}: no place called ${n}`)};
  for(const s of q.steps){const w=q.id+'/'+s.id;if(!types[s.type]){e.push(`${w}: unknown step type ${s.type}`);continue}if(s.who)who(s.who,w);if(s.stamp&&!q.stamps[s.stamp])e.push(`${w}: no stamp ${s.stamp}`);for(const l of[...(s.lines||[]),...(s.end||[]),...(s.endSecret||[])])who(l[0],w);
    if(s.type==='explore'){if(Object.keys(s.gather).length>4+(s.guard?1:0))e.push(w+': gather at most 4 kinds, plus one guarded');for(const k in s.gather)put(k,s.gather[k])}
    if(s.type==='catch'){pl(s.at,w);for(const k in s.give)put(k,s.give[k])}
    if(s.type==='craft')for(const n of s.recipes){const c=q.recipes[n];if(!c){e.push(w+': no recipe '+n);continue}c.grid.filter(Boolean).forEach(k=>need(k,1,w));put(n)}
    if(s.type==='cook')for(const j of s.jobs){pl(j.at,w);need(j.in,1,w);put(j.out)}
    if(s.consume)need(s.consume,1,w)}return e}
const PLACE_NAMES={gate:1,well:1,table:1,board:1,pan:1,kettle:1},STEP_TYPES={talk:1,explore:1,catch:1,craft:1,cook:1,wait:1,order:1};
if(typeof module!=='undefined')module.exports={checkQuest,PLACE_NAMES,STEP_TYPES};
