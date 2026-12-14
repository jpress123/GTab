// Aggregate only clear, independent sound checks. No audio is stored here.
(function(root){
 function timing(ms,bpm){
   if(!Number.isFinite(ms))return 'unknown';
   const window=Math.max(105,Math.min(200,9000/bpm));
   return ms < -window?'early':ms>window?'late':'on';
 }
 function summarize(events,results,times,tempo){
   const changes=[];
   for(const e of events){
     if(!e.bar||!['hit','adjust'].includes(results[e.bar]))continue;
     const from=events.find(x=>x.bar===e.bar-1)?.chord||e.from;
     if(!from||from===e.chord)continue;
     const hit=results[e.bar]==='hit';
     changes.push({bar:e.bar,from,to:e.chord,hit,beat:timing(times[e.bar],tempo)});
   }
   return changes;
 }
 function read(s){
   try{
     const data=JSON.parse(s.settings?.changes||'[]');
     if(!Array.isArray(data))return [];
     return data.filter(x=>x&&Number.isInteger(x.bar)&&x.bar>0&&typeof x.hit==='boolean'&&
       [x.from,x.to].every(c=>typeof c==='string'&&/^[A-G][♯♭a-z0-9#]*$/.test(c))&&['early','late','on','unknown'].includes(x.beat));
   }catch{return [];}
 }
 function review(rows,mission,until=Date.now()+1,route){
   const pool=rows.filter(s=>s.curriculum==='ambient-v1'&&s.weekMission===mission&&s.completed&&s.at<until&&
     s.at>=until-14*86400000&&s.settings?.mode==='play'&&(!route||s.settings.progression===route)&&s.settings.help!=='with');
   const groups=new Map(),days=new Set(),secure=new Map();
   let reliable=0,recall=0;
   for(const s of pool.slice(-80)){
     const changes=read(s);
     if(s.coverage===100&&s.score===100&&s.settings.help==='memory'&&changes.length&&changes.every(c=>c.hit&&c.beat==='on')){
       for(const c of changes)secure.set(c.bar,(secure.get(c.bar)||0)+1);
       reliable++;days.add(new Date(s.at).toDateString());
       if(s.settings.recall)recall++;
     }
     for(const c of changes){
       const key=[s.settings.progression,c.bar,c.from,c.to].join('/');
       const group=groups.get(key)||[];
       group.push({...c,settings:s.settings});groups.set(key,group.slice(-6));
     }
   }
   let weak=null;
   for(const g of groups.values()){
     const failures=g.filter(c=>!c.hit||['early','late'].includes(c.beat));
     const weight=failures.length/(g.length+1);
     if(!failures.length||weight<=(weak?.weight||0))continue;
     const last=failures.at(-1);
     weak={...last,weight,issue:!last.hit?'pitch':last.beat};
   }
   return {weak,secure,reliable,recall,days:days.size,mastered:days.size>=3&&reliable>=6&&recall>=2&&!weak};
 }
 function nextChange(report,chords){
   const changes=chords.map((c,i)=>i&&c.name!==chords[i-1].name?i:0).filter(Boolean);
   if(changes.includes(report.weak?.bar))return report.weak.bar;
   return changes.find(i=>(report.secure.get(i)||0)<3)||changes[0];
 }
 function suggestion(w){
   if(!w)return '';
   return w.from+' → '+w.to+' · '+({pitch:'Sing the landing first.',early:'Wait for beat one.',late:'Prepare the fret on four.'})[w.issue];
 }
 function lesson(w){
   const s=w.settings;
   return {key:s.key,preset:s.preset,mode:s.tonality,shape:s.shape,phraseId:w.issue==='pitch'?'enclosures-1':'triads-1',
     tempo:Math.max(30,s.tempo-5),rhythm:w.issue==='pitch'?'lyrical':'quarters',bar:w.bar,goal:suggestion(w),octaves:1};
 }
 root.GTabCoach={timing,summarize,read,review,suggestion,lesson,nextChange};
})(typeof window==='undefined'?globalThis:window);
