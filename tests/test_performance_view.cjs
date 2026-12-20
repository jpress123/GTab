const {test}=require('node:test'),assert=require('node:assert/strict');
require('../performance-view.js');require('../phrase-bank.js');require('../weekly-path.js');
const {plan,envelope}=PerformanceView;
const note={midi:65,string:'B',fret:6,step:8,length:2};
test('Friday bend from E to F and optional whole-step bend use the physical starting fret',()=>{
 for(const [style,start] of [['Lyrical',5],['Full bends',4]]){
   const fx=plan(note,style,5);
   assert.equal(note.fret+fx.shift,start);
   assert.equal(envelope(fx,1,0).pitch,start-6);
   assert.equal(envelope(fx,1,.25).pitch,0);
 }
 assert.equal(envelope(plan(note,'Bend & release'),1,.98).pitch,-1);
 assert.equal(plan({...note,fret:0},'Full bends').shift,0);
});
test('weekly legato, slide, double stops and vibrato use playable intervals',()=>{
 const n={...note,step:2,length:4};
 assert.equal(plan(n,'Lyrical',1).shift,-1);
 assert.equal(plan(n,'Lyrical',2).shift,1);
 assert.equal(plan(note,'Lyrical',3).shift,-2);
 assert.deepEqual(plan({...n,step:0},'Lyrical',4).second,{string:'e',fret:6,midi:70});
 const fx=plan(n,'Vibrato');
 for(let i=0;i<200;i++)assert.ok(Math.abs(envelope(fx,2,i/100).pitch)<=.18);
 assert.equal(plan(n,'Clean').vibrato,false);
});
test('scale answer keeps the exact exam landing, with space and a return to the target',()=>{
 for(let key=0;key<12;key++)for(let gestureDay=0;gestureDay<6;gestureDay++){
   const cfg={key,gestureDay,gesture:1,focusBar:1,shape:'E',phraseId:'triads-1',preset:'minor'};
   const events=scaleDay=>AmbientLessonModel.changeLoop(AmbientLessonModel.events('lyrical',0,false,{...cfg,scaleDay}),1);
   const exam=events(false),lesson=events(true);
   assert.equal(lesson[8].note.midi,exam[8].note.midi);
   assert.equal(lesson[13].note.midi,exam[8].note.midi);
   assert.ok(!lesson[15].held);
   assert.deepEqual(lesson.slice(0,8).map(e=>e.note),exam.slice(0,8).map(e=>e.note));
 }
});
