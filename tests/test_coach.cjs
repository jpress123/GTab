const {test}=require('node:test'),assert=require('node:assert/strict');
require('../coach.js');require('../session-data.js');require('../phrase-bank.js');require('../weekly-path.js');
const {review,lesson,timing,summarize,read}=GTabCoach;
const now=Date.now();
function row(i,overrides={}){
 const changes=[{bar:2,from:'F',to:'C',hit:true,beat:'on'}];
 return {at:now-86400000*Math.floor(i/2)-i,weekMission:0,completed:true,seconds:10,curriculum:'ambient-v1',score:100,coverage:100,
   settings:{mode:'play',progression:'Am/F/C/G',preset:'minor',key:9,shape:'E',help:'memory',tempo:55,recall:i%2===0,changes:JSON.stringify(changes),...overrides}};
}
test('only clear attacks can establish timing and faster tempos narrow tolerance',()=>{
 assert.equal(timing(undefined,55),'unknown');assert.equal(timing(-220,55),'early');
 assert.equal(timing(135,55),'on');assert.equal(timing(135,110),'late');
 assert.deepEqual(summarize([{bar:0,chord:'Am'},{bar:1,chord:'F'},{bar:2,chord:'C'}],['hit','hit','unclear'],[30,255],60),[{bar:1,from:'Am',to:'F',hit:true,beat:'late'}]);
});
test('mastery needs separate days, rhythm, pitch and unassisted recall',()=>{
 const rows=Array.from({length:6},(_,i)=>row(i));
 assert.equal(review(rows,0).mastered,true);
 for(const overrides of [{help:'hint'},{help:'with'},{recall:false},{changes:'[]'},{changes:row(0).settings.changes.replace('on','unknown')}]){
   assert.equal(review(rows.map((_,i)=>row(i,overrides)),0).mastered,false);
 }
 assert.equal(review(rows.map(r=>({...r,at:now})),0).mastered,false);
 assert.equal(review(rows,1).mastered,false);
});
test('recommends the missed change in the same key, with a slower matching Library exercise',()=>{
 const bad=row(0,{changes:row(0).settings.changes.replace('true','false')});
 const saved=SessionData.validateSession(bad);
 const w=review([saved],0).weak,cfg=lesson(w);
 assert.equal(cfg.tempo,50);assert.equal(cfg.bar,2);assert.equal(cfg.key,9);
 assert.equal(PhraseBank.phraseFor(cfg.phraseId).style,'Enclosures');
 const events=AmbientLessonModel.changeLoop(AmbientLessonModel.events(cfg.rhythm,0,false,cfg),cfg.bar);
 assert.equal(events[0].chord,'F');assert.equal(events.at(-1).chord,'C');
 assert.equal(review([saved],0,now-1000).weak,null);
 assert.equal(review([saved],0,now+1,'Dm/G/C').weak,null);
 assert.deepEqual(read(row(0,{changes:'bad'})),[]);
});
test('the weekly cell is written at the selected change, not just the first bar',()=>{
 const cfg={gesture:1,gestureDay:2,key:9,preset:'minor',shape:'E',phraseId:'triads-1',focusBar:2};
 const notes=AmbientLessonModel.melody('lyrical',0,cfg);
 const landing=notes.find(n=>n.step===16);
 assert.deepEqual(notes.filter(n=>n.step>=14&&n.step<16).map(n=>n.midi),[landing.midi+1,landing.midi-1]);
});
test('three secure takes move the focus forward and a missed landing gets priority',()=>{
 const chords=AmbientLessonModel.harmony({preset:'minor',key:9});
 const report={secure:new Map([[1,3]])};
 assert.equal(GTabCoach.nextChange(report,chords),2);
 assert.equal(GTabCoach.nextChange({...report,weak:{bar:3}},chords),3);
 assert.equal(GTabCoach.nextChange(report,AmbientLessonModel.harmony({preset:'blues'})),4);
});
test('all four levels stay in position for every weekly change',()=>{
 for(const preset of ['minor','classic','andalusian','blues','neoclassical','sevenths'])
 for(let level=1;level<=4;level++){
   const cfg={preset,level,shape:['E','A','D','E'][level-1],phraseId:'triads-1',gesture:1,key:9};
   const chords=AmbientLessonModel.harmony(cfg),lo=AmbientLessonModel.settings(cfg).position;
   for(let b=1;b<chords.length;b++)for(let day=0;day<6;day++){
     const n=AmbientLessonModel.melody('lyrical',0,{...cfg,focusBar:b,gestureDay:day});
     assert.ok(n.every(x=>x.fret>=lo&&x.fret<lo+5&&Number.isFinite(x.midi)));
   }
 }
});
