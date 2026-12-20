/* Weekly, evidence-labelled progression path. Rewards never imply measured musicianship. */
(function(root){
const ladder=[
 {preset:'minor',family:'rock',key:9,chords:['Am','F','C','G'],name:'Hear the next third',cue:'Sing C → A → E → B before each chord arrives.'},
 {preset:'classic',family:'other',key:0,chords:['C','F','G','C'],name:'Keep the motif, change the ending',cue:'One rhythm. A new destination at each change.'},
 {preset:'blues',family:'rock',key:9,chords:['A7','D7','A7','E7','D7','A7'],name:'Hear the 12-bar turn',cue:'Save your answer for the IV chord and turnaround.'},
 {preset:'andalusian',family:'andalusian',key:9,chords:['Am','G','F','E'],name:'Anticipate the dominant',cue:'Hear G♯ arriving over E, then resolve to A.'},
 {preset:'neoclassical',family:'neoclassical',key:9,chords:['Am','Dm','E','Am'],name:'Build tension, release it',cue:'Short sequence → dominant tension → tonic landing.'},
 {preset:'sevenths',family:'jazz',key:0,chords:['Dm7','G7','Cmaj7'],name:'Connect the ii–V–I',cue:'Hear the guide tones pull toward the next chord.'}
];
const forms=['E','D','C','A','G','E'];
function mission(index){index=Math.max(0,Math.min(23,Number(index)||0));return {...ladder[index%6],index,level:Math.floor(index/6)+1,caged:forms[index%6],tempo:65+(index%6)*5};}
function evidence(history,index){
 const guided=history.filter(s=>s.curriculum==='ambient-v1'&&s.weekMission===index&&s.completed&&['play','improvise'].includes(s.settings?.mode));
 const mastered=root.GTabCoach?.review(guided,index).mastered;
 const days=new Set(guided.map(s=>new Date(s.at).toDateString()));
 const sessions=[...new Map(history.filter(s=>s.curriculum==='bridges-v2'&&s.weekMission===index&&s.completed&&s.seconds>=(s.targetSeconds===3600?3600:1800)).map(s=>[s.id,s])).values()];return {days:days.size,timed:sessions.length,mastered,sessions:[...sessions,...guided],ready:days.size>=3||sessions.length>=3&&sessions.some(s=>s.sessionKind==='morning')&&sessions.some(s=>s.sessionKind==='evening'),passed:!!mastered||[...sessions,...guided].some(s=>s.bridgePassed===true)};}
function unlocked(history){let i=0;while(i<23){const e=evidence(history,i);if(!e.ready||!e.passed)break;i++;}return i;}
function xp(history){const complete=[...new Map(history.filter(s=>s.curriculum==='bridges-v2'&&s.completed&&s.seconds>=(s.targetSeconds===3600?3600:1800)).map(s=>[s.id,s])).values()];return complete.length*100+Array.from({length:24},(_,i)=>evidence(history,i)).filter(e=>e.ready&&e.passed).length*200;}
function bridgeDemo(){
 const notes=[{string:'B',fret:5,midi:64},{string:'G',fret:5,midi:60},{string:'D',fret:7,midi:57},{string:'e',fret:5,midi:69},{string:'D',fret:10,midi:60}];
 const events=[];
 for(const phase of ['listen','sing','play']){
  for(let step=0;step<8;step++)events.push({phase,chord:'Am',step,note:notes[[4,0,3,0,3,0,1,2][step]],rest:[1,5].includes(step)});
  for(let step=0;step<8;step++)events.push({phase,chord:'F',step,note:notes[2],rest:step!==0});
 }
 return {notes,events,target:notes[2]};
}
function dayPreview(m,day,transition){
 const type=['triads','arpeggios','arpeggios','pentatonic','pentatonic','pentatonic','scales'][day];
 if(!type)throw Error('Invalid practice day');
 const plan=RoutineModel.build(m.key,m.preset,[type],1,{caged:m.caged,mode:'together',phrasing:true,transition});
 // Repeat the first landing so the final anticipation audibly resolves.
 plan.events.push({...plan.events[0],finalLanding:true});
 return {...plan,type,day};
}
function previewPractice(m,day,transition){
 const plan=dayPreview(m,day,transition);
 const phrase=plan.events.slice(0,-1),landing=plan.events.at(-1);
 const passage=[...phrase,...Array.from({length:8},(_,step)=>({...landing,step,rest:step!==0,finalLanding:true}))];
 return {...plan,events:['listen','sing','play'].flatMap(phase=>passage.map(e=>({...e,phase})))};
}
// Calendar days are local. UTC ordinals keep a seven-day week across clock changes.
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ordinal=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
function localDay(key){
 if(typeof key!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(key))return null;
 const d=new Date(key+'T12:00:00');
 return dateKey(d)===key?d:null;
}
function shiftDay(date,offset){
 const d=new Date(date);d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return d;
}
function calendar(anchor,now=new Date()){
 const origin=localDay(anchor)||localDay('2026-11-15');
 const elapsed=Math.max(0,ordinal(now)-ordinal(origin));
 const day=elapsed%7,start=shiftDay(origin,elapsed-day);
 return {start:dateKey(start),day,dates:Array.from({length:7},(_,i)=>shiftDay(start,i))};
}
function weekRows(rows,dates){
 const from=ordinal(dates[0]);
 return rows.filter(s=>{const age=ordinal(new Date(s.at))-from;return age>=0&&age<7;});
}
root.WeeklyModel={calendar,dateKey,weekRows,mission,evidence,unlocked,xp,bridgeDemo,dayPreview,previewPractice};
if(typeof document==='undefined')return;
let stopDemo=()=>{};
function mountDemo(host){
 stopDemo();
 const box=document.createElement('details');box.className='bridge-demo';
 box.innerHTML=`<summary>▶ Hear it: Am → F · sing, then play</summary><div class="demo-body"><p class="demo-route"><strong>Am</strong> → <strong>F</strong> <span>A = third of F</span></p><p id="demo-cue" role="status">Listen → sing → play · 45 BPM · 32 seconds</p><div class="pattern-scroll demo-neck"></div><div class="demo-beats">${['1','&','2','&','3','&','4','&'].map((b,i)=>`<span data-demo-beat="${i}">${b}</span>`).join('')}</div><p class="notation-help">Gold ring: sing A before F arrives. D string, fret 7. Land again on beat 1, then breathe.</p><button class="bak-btn" id="demo-start">Listen, sing & play</button> <button class="bak-btn red" id="demo-stop" disabled>Stop</button></div>`;
 host.append(box);
 const demo=bridgeDemo(),model={events:demo.notes.map((n,i)=>({index:i,notes:[n]}))};
 box.querySelector('.demo-neck').innerHTML=PracticePatterns.board(model,5);
 const target=box.querySelector('[data-pattern-events="2"]');target.classList.add('demo-target');target.querySelector('title').textContent='Target A: third of F. D string, fret 7. Sing before the chord changes.';
 const start=box.querySelector('#demo-start'),stop=box.querySelector('#demo-stop'),cue=box.querySelector('#demo-cue');
 let voice,request=0;
 const runner=new PracticePatterns.Runner({clock:()=>Tone.now()*1000,play(e,d){
  if(!box.isConnected){stopDemo();return;}
  if(e.step===0)(e.chord==='Am'?[45,52,57,60]:[41,48,53,57]).forEach((m,i)=>voice.triggerAttackRelease(Tone.Frequency(m,'midi').toNote(),d*7,Tone.now()+i*.012,.24));
  if(e.phase==='listen'&&!e.rest)voice.triggerAttackRelease(Tone.Frequency(e.note.midi,'midi').toNote(),d*(e.chord==='F'?3:.8),Tone.now()+.025,.85);
 },onStep(i){const e=demo.events[i];cue.textContent=({listen:'LISTEN · hear the melody',sing:'SING · your voice, guitar resting',play:'PLAY · repeat your sung phrase'})[e.phase]+' · '+e.chord+(e.chord==='F'?' · land on A, breathe':' · hear A coming');box.querySelectorAll('[data-demo-beat]').forEach(n=>n.classList.toggle('current',+n.dataset.demoBeat===e.step));box.querySelectorAll('[data-pattern-events]').forEach(n=>n.classList.toggle('current',!e.rest&&demo.notes[+n.dataset.patternEvents].midi===e.note.midi));},onFinish(){stopDemo();cue.textContent='Nice work. Repeat with the same notes and a new rhythm.';start.textContent='Repeat demo';}});
 stopDemo=()=>{request++;runner.stop();voice?.dispose();voice=null;start.disabled=false;stop.disabled=true;box.querySelectorAll('.current').forEach(n=>n.classList.remove('current'));};
 stop.onclick=()=>{stopDemo();cue.textContent='Stopped · ready when you are.';};
 start.onclick=async()=>{
  if(root.DailyPractice?.active){cue.textContent='Finish your current session before starting this short demo.';return;}
  root.stopLicks?.();root.stopProgression?.();root.stopRoutine?.();root.stopMetronome?.();if(typeof audioTrack!=='undefined')audioTrack.pause();
  stopDemo();const id=++request;start.disabled=true;stop.disabled=false;cue.textContent='Loading guitar…';
  try{await ensureTone();if(id!==request)return;voice=StudioSound.voice('guitar');runner.start(demo.events,{bpm:45});}catch(error){stopDemo();cue.textContent='Could not start audio. Tap to retry. '+error.message;}
 };
 box.addEventListener('toggle',()=>{if(!box.open)stopDemo();});
}
// Stop the example before another player or navigation can take over.
document.addEventListener('click',e=>{if(!e.target.closest('.bridge-demo')&&e.target.closest('button, a'))stopDemo();},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDemo();});
// Audio remains in this browser's IndexedDB; JSON practice backups exclude recordings.
let closeWeeklyTake=()=>{};
function mountWeeklyHabits(host,m,weekStart,finalDay="Saturday"){
 closeWeeklyTake();
 const lessonTempo=m.tempo;
 const box=document.createElement('details');box.className='weekly-habits performance-review';
 box.innerHTML='<summary>'+finalDay+' performance</summary><p>Play the full progression. Leave a breath before your answer.</p><button class="bak-btn" data-take-start>Record 30 seconds</button> <button class="bak-btn" data-take-stop disabled>Stop & save</button><p role="status" data-take-status></p><div data-take-list></div>';
 host.append(box);
 const start=box.querySelector('[data-take-start]'),stop=box.querySelector('[data-take-stop]'),status=box.querySelector('[data-take-status]'),list=box.querySelector('[data-take-list]');
 let recorder,stream,timer,ticker,pending=false,disposed=false,generation=0,urls=[];
 const db=new Promise((resolve,reject)=>{const req=indexedDB.open('gtab-weekly-audio',1);req.onupgradeneeded=()=>req.result.createObjectStore('takes',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 const read=async()=>{const d=await db;return new Promise((resolve,reject)=>{const r=d.transaction('takes').objectStore('takes').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});};
 const save=async take=>{const d=await db;return new Promise((resolve,reject)=>{const t=d.transaction('takes','readwrite');t.objectStore('takes').put(take);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});};
 function show(take,label){const url=URL.createObjectURL(take.blob);urls.push(url);const row=document.createElement('div'),title=document.createElement('p'),audio=document.createElement('audio'),link=document.createElement('a');title.textContent=label+' · '+new Date(take.at).toLocaleDateString()+' · '+take.tempo+' BPM';audio.controls=true;audio.src=url;audio.preload='metadata';audio.setAttribute('aria-label',label);link.href=url;link.download='GTab-week-'+(take.week+1)+'-'+take.at+(take.blob.type.includes('mp4')?'.m4a':'.webm');link.textContent='Download take';row.append(title,audio,link);list.append(row);
   if(!root.OfflineAudioContext||!take.blob.arrayBuffer)return;
   // Decode locally only when the player asks to compare recordings.
   const draw=async()=>{
     if(!box.open||!row.isConnected)return;
     box.removeEventListener('toggle',draw);
     try{
       const ctx=new OfflineAudioContext(1,1,22050);
       const buffer=await ctx.decodeAudioData(await take.blob.arrayBuffer());
       if(disposed||!row.isConnected)return;
       const samples=buffer.getChannelData(0),canvas=document.createElement('canvas');
       canvas.width=640;canvas.height=56;canvas.style.cssText='display:block;width:100%;max-width:640px;height:44px';
       canvas.setAttribute('aria-hidden','true');
       const pen=canvas.getContext('2d');pen.fillStyle='#946837';
       for(let i=0;i<320;i++){
         let peak=0;
         for(let j=Math.floor(i*samples.length/320);j<(i+1)*samples.length/320;j++)peak=Math.max(peak,Math.abs(samples[j]));
         const half=Math.max(.5,27*Math.sqrt(peak));pen.fillRect(i*2,28-half,1.5,2*half);
       }
       audio.before(canvas);
     }catch{}
   };
   if(box.open)draw();else box.addEventListener('toggle',draw);
 }
 async function render(){const all=await read();if(disposed)return;urls.forEach(URL.revokeObjectURL);urls=[];list.replaceChildren();const current=all.filter(t=>t.at>=new Date((weekStart||'1970-01-01')+'T00:00:00').getTime()).sort((a,b)=>a.at-b.at);if(current.length)show(current[0],'First take this week');if(current.length>1)show(current.at(-1),'Latest take this week');const prev=all.filter(t=>t.at<new Date((weekStart||'1970-01-01')+'T00:00:00').getTime()).sort((a,b)=>a.at-b.at).at(-1);if(prev)show(prev,'Previous take');}
 function release(){clearTimeout(timer);clearInterval(ticker);stream?.getTracks().forEach(t=>t.stop());stream=null;}
 function finish(){generation++;if(recorder?.state==='recording'){recorder.stop();release();stop.disabled=true;status.textContent='Saving your take…';}}
 closeWeeklyTake=()=>{disposed=true;finish();release();urls.forEach(URL.revokeObjectURL);};
 root.stopWeeklyRecording=finish;
 stop.onclick=finish;
 start.onclick=async()=>{
  if(pending||recorder?.state==='recording')return;
  if(root.DailyPractice?.active){status.textContent='Finish your session first, then record your weekly take.';return;}
  if(!navigator.mediaDevices?.getUserMedia||!root.MediaRecorder){status.textContent='Recording needs a supported browser on HTTPS or localhost.';return;}
  pending=true;const attempt=++generation;start.disabled=true;status.textContent='Allow microphone access to record your take.';
  try{await db;root.stopRoutine?.();root.stopLicks?.();root.stopProgression?.();root.PlayingCoach?.close();stream=await navigator.mediaDevices.getUserMedia({audio:true});if(disposed||attempt!==generation){release();start.disabled=false;status.textContent='Recording cancelled.';return;}
   const chunks=[],mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   recorder.onstop=async()=>{release();const blob=new Blob(chunks,{type:recorder.mimeType||chunks[0]?.type||'audio/webm'});try{if(!blob.size)throw Error('No audio captured');await save({id:crypto.randomUUID(),at:Date.now(),week:m.index,tempo:lessonTempo,blob});status.textContent='Saved. Listen for the arrival, rhythm and breathing space.';await render();}catch(e){status.textContent='Could not save in this browser. Download this take now.';if(blob.size&&!disposed)show({blob,at:Date.now(),week:m.index,tempo:lessonTempo},'Unsaved take');}finally{start.disabled=false;}};
   recorder.onerror=()=>{finish();release();status.textContent='Recording interrupted. Check microphone access and try again.';};recorder.start();stop.disabled=false;let seconds=0;status.textContent='Recording · 0 / 30 seconds · sing, then play';ticker=setInterval(()=>{seconds++;status.textContent='Recording · '+seconds+' / 30 seconds · sing, then play';},1000);timer=setTimeout(finish,30000);
  }catch(e){release();start.disabled=false;status.textContent='Could not start recording. Check microphone permission and browser storage, then retry.';}finally{pending=false;}
 };
 render().catch(()=>{status.textContent='Browser storage unavailable. Enable site storage to save recordings.';});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)root.stopWeeklyRecording?.();});
document.addEventListener('click',e=>{if(!e.target.closest('.weekly-habits')&&e.target.closest('button,a'))root.stopWeeklyRecording?.();},true);
let stopDayPreview=()=>{};
function mountDayPreview(host,m){
 stopDayPreview();
 const panel=document.createElement('section');panel.id='day-preview';panel.className='day-preview';panel.hidden=true;
 panel.innerHTML='<h3 data-preview-title></h3><p data-preview-plan class="notation-help"></p><div data-preview-road class="chord-road"></div><p data-preview-cue role="status"></p><div data-preview-board class="pattern-scroll demo-neck"></div><p class="notation-help">Gold ring = next chord’s target. Same rhythm and breathing spaces; new melodic colours.</p><div class="preview-controls"><label>Speed <output data-preview-bpm>45 BPM</output><input data-preview-speed aria-label="Preview speed" type="range" min="30" max="100" step="5" value="45"></label><label>Loop<select data-preview-section aria-label="Preview chord change"></select></label><label>Repeats<select data-preview-repeats aria-label="Preview repeats"><option value="1">1</option><option value="2" selected>2</option><option value="4">4</option><option value="8">8</option></select></label></div><p class="notation-help">Each repeat: listen → sing → play. Singing and playing turns have backing only.</p><button class="bak-btn" data-preview-play>Start listen → sing → play</button> <button class="bak-btn red" data-preview-stop disabled>Stop</button> <button class="bak-btn small" data-preview-close>Close preview</button>';
 host.querySelector('.week-schedule').after(panel);
 const play=panel.querySelector('[data-preview-play]'),stop=panel.querySelector('[data-preview-stop]'),cue=panel.querySelector('[data-preview-cue]'),board=panel.querySelector('[data-preview-board]');
 const speed=panel.querySelector('[data-preview-speed]'),section=panel.querySelector('[data-preview-section]'),repeats=panel.querySelector('[data-preview-repeats]');
 let plan,voice,token=0,active,selectedDay=0;
 function draw(group){active=group;board.innerHTML=PracticePatterns.board(group.model,group.chord.pc);board.querySelectorAll('[data-pattern-events]').forEach(n=>{if(n.dataset.patternEvents.split(',').includes('7'))n.classList.add('demo-target');});}
 const runner=new PracticePatterns.Runner({play(e,d){if(!panel.isConnected){stopDayPreview();return;}if(active!==e.group)draw(e.group);if(e.step===0){const chord=GuitarNotation.midi(e.group.chord.name);(chord.length?chord:e.group.chord.tones.map(pc=>48+pc)).forEach((n,i)=>voice.triggerAttackRelease(Tone.Frequency(n,'midi').toNote(),e.finalLanding?d*2:d*7,Tone.now()+i*.012,.24));}if(!e.rest&&e.phase==='listen')voice.triggerAttackRelease(Tone.Frequency(e.notes[0].midi,'midi').toNote(),d*.85,Tone.now()+.025,.85);},onStep(i,repeat,total){const e=plan.events[i];cue.textContent=({listen:'LISTEN',sing:'SING · guitar resting',play:'PLAY · your turn'})[e.phase]+' · '+repeat+'/'+total+' · '+e.group.chord.name+' → '+e.group.destination.chord+' · aim for '+PracticePatterns.noteName(e.group.destination.note.midi)+(e.finalLanding?' · breathe':e.step===7?' · anticipate now':e.step===0?' · land on beat 1':' · sing the destination');board.querySelectorAll('[data-pattern-events]').forEach(n=>n.classList.toggle('current',!e.rest&&n.dataset.patternEvents.split(',').includes(String(e.step))));},onFinish(){stopDayPreview();cue.textContent='Complete · sing that ending, then try another day to hear the change.';}});
 stopDayPreview=()=>{token++;runner.stop();voice?.dispose();voice=null;play.disabled=false;stop.disabled=true;section.disabled=false;repeats.disabled=false;board.querySelectorAll('.current').forEach(n=>n.classList.remove('current'));};
 host.querySelectorAll('[data-preview-day]').forEach(button=>button.onclick=()=>{stopDayPreview();const day=+button.dataset.previewDay;selectedDay=day;plan=previewPractice(m,day);section.innerHTML='<option value="all">Whole progression</option>'+plan.chords.map((c,i)=>`<option value="${i}">${i+1}: ${c.name} → ${plan.chords[(i+1)%plan.chords.length].name}</option>`).join('');panel.hidden=false;host.querySelectorAll('[data-preview-day]').forEach(b=>b.setAttribute('aria-expanded',String(b===button)));panel.querySelector('[data-preview-title]').textContent=['Sunday · Triads','Monday · Seventh arpeggios','Tuesday · Seventh arpeggios','Wednesday · Pentatonics','Thursday · Pentatonics','Friday · Keystone pentatonics','Saturday · Performance & review'][day];panel.querySelector('[data-preview-plan]').textContent=(day===6?'60 min integration practice + 60 min performance, recording and review. Bring the week’s vocabulary into one melodic performance.':'30 min morning + 30 min evening.')+' Preview: '+m.caged+' area. '+['Keep the three chord tones clear.','Add seventh colour to the same rhythmic idea.','Connect thirds and sevenths into the next chord.','Use pentatonic colours around the landing.','Keep the pentatonic idea; sing a new ending.','Keep the phrase short and vary its ending.','Make it sing; finish with your weekly recording.'][day];panel.querySelector('[data-preview-road]').textContent=plan.chords.map(c=>c.name).join(' → ');cue.textContent='Preview only · no practice time or rewards recorded.';draw(plan.groups[0]);});
 play.onclick=async()=>{if(root.DailyPractice?.active){cue.textContent='Finish your saved practice session before listening to a preview.';return;}stopDayPreview();root.stopLicks?.();root.stopRoutine?.();root.stopProgression?.();root.stopMetronome?.();if(typeof audioTrack!=='undefined')audioTrack.pause();plan=previewPractice(m,selectedDay,section.value==='all'?undefined:+section.value);const id=++token;play.disabled=true;stop.disabled=false;section.disabled=true;repeats.disabled=true;cue.textContent='Loading guitar…';try{await ensureTone();if(id!==token)return;voice=StudioSound.voice('guitar');active=null;runner.start(plan.events,{bpm:60,speed:+speed.value/60*100,repetitions:+repeats.value});}catch(e){stopDayPreview();cue.textContent='Could not start audio. Tap to retry.';}};
 speed.oninput=()=>{panel.querySelector('[data-preview-bpm]').textContent=speed.value+' BPM';runner.setSpeed(+speed.value/60*100);};
 section.onchange=()=>{stopDayPreview();plan=previewPractice(m,selectedDay,section.value==='all'?undefined:+section.value);draw(plan.events[0].group);cue.textContent='Ready · listen → sing → play';};
 stop.onclick=()=>{stopDayPreview();cue.textContent='Stopped · ready to hear again.';};
 panel.querySelector('[data-preview-close]').onclick=()=>{stopDayPreview();panel.hidden=true;host.querySelectorAll('[data-preview-day]').forEach(b=>b.setAttribute('aria-expanded','false'));};
}
document.addEventListener('click',e=>{if(!e.target.closest('.day-preview')&&e.target.closest('button,a'))stopDayPreview();},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDayPreview();});
let stopWeekSample=()=>{};
function mountWeekPhrase(node,m,week){
 const start=week.dates[0];
 stopWeekSample();
 const box=document.createElement('section');
 box.className='weekly-habits day-study';
 box.innerHTML=`<div class="study-brief"><h2>Week ${m.index+1}</h2><h3 data-week-name></h3><p data-assignment></p><p data-musical-cue></p><div class="study-actions">
 <button class="bak-btn" data-open>${StudioUI.icon("play")}Practice</button> <button data-hear>Listen</button>
 <button class="bak-btn" data-draw hidden>Next test</button></div><output data-status></output></div><div data-map></div>`;
 node.prepend(box);
 const get=q=>box.querySelector(q), buttons=[...node.querySelectorAll('[data-preview-day]')];
 const cues=AmbientLessonModel.gestureCues;
 const midnight=new Date();midnight.setHours(0,0,0,0);
 const ambientPath=[
   ['minor',9,'Hold A across Am and F.'],
   ['air',4,'Sing the ninth F♯ over Em, then resolve to G.'],
   ['minor',11,'Bend F♯ up to G as the chord turns.'],
   ['space',9,'Ask over Am7. Answer after a breath on Dm7.'],
   ['dusk',4,'Sustain E as Em moves to D.'],
   ['blues',9,'Let C rise to C♯ over A7.'],
   ['sevenths',0,'Sing C over Dm7 down to B on G7.'],
   ['horizon',9,'Let the ninth float over the drone.']
 ];
 const path=document.createElement('details');path.className='weekly-mission';
 path.innerHTML='<summary>Lyrical rock · eight studies</summary>';
 ambientPath.forEach(([preset,key,goal],i)=>{
   const button=document.createElement('button');button.className='bak-btn';button.textContent=(i+1)+' · '+goal;
   button.onclick=()=>{
     if(root.DailyPractice.active)return;
     const study={preset,key,shape:'E',tempo:50,trackId:preset==='sevenths'?9:preset==='blues'?6:0,phraseId:'triads-1',study:i,goal};
     root.AmbientLesson.configure(study);document.getElementById('lesson-home').hidden=false;
     document.getElementById('custom-lesson').hidden=true;document.getElementById('nav-practice').click();
   };
   path.append(button);
 });
 node.append(path);
 const plan=weekPlan(week.start,m.index);
 let day=week.day;
 let trial=-1,cfg,events,runner,voice,bass,generation=0,playing=false;
 function stop(){
   generation++;playing=false;runner?.stop();voice?.dispose();bass?.dispose();voice=bass=null;
   get('[data-hear]').textContent='Listen';
 }
 stopWeekSample=stop;
 function select(index){
   stop();day=index;
   trial=index===6?(trial<0?Math.floor(Math.random()*6):(trial+1+Math.floor(Math.random()*5))%6):index;
   const shape=plan?.shape||['E','A','D','E'][m.level-1],key=plan?.key??m.key;
   cfg={gestureDay:trial,gesture:1,preset:m.preset,key,weeklyKey:m.key,shape,width:5,octaves:1,tempo:45,rhythm:'lyrical',
     mission:m.index,level:m.level,phraseId:m.preset==='blues'?'blues-1':m.preset==='sevenths'?'harris-1':'triads-'+(1+m.index%5)};
   if(plan)Object.assign(cfg,plan,{shape,customWeek:true,weeklyKey:key,gesture:1,gestureDay:trial});
   const route=AmbientLessonModel.harmony(cfg).map(c=>c.name).join('/');
   const report=GTabCoach.review(history(),m.index,+midnight,route);
   const weak=report.weak;
   const changes=AmbientLessonModel.harmony(cfg);
   cfg.focusBar=GTabCoach.nextChange(report,changes);
   if(day===6){
     const choices=changes.map((c,i)=>i&&c.name!==changes[i-1].name?i:0).filter(Boolean);
     cfg.focusBar=choices[Math.floor(Math.random()*choices.length)];
   }
   if(weak&&day!==6&&weak.bar===cfg.focusBar){
     cfg.tempo=Math.max(30,Math.min(cfg.tempo,weak.settings.tempo-5));
     cfg.goal=GTabCoach.suggestion(weak);
   }
   if(day===6){cfg.scaleDay=true;cfg.goal='Answer the landing with a scale turn. Then try the recall test.';}
   const full=AmbientLessonModel.events(cfg.rhythm,0,false,cfg);
   events=AmbientLessonModel.changeLoop(full,cfg.focusBar);
   if(!events.length)events=full;
   const date=new Date(start);date.setDate(date.getDate()+day);
   const lo=AmbientLessonModel.settings(cfg).position;
   get('[data-assignment]').textContent=date.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})+' · '+(day===6?'Exam · ':'')+['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][key]+' · '+shape+' shape · frets '+lo+'–'+(lo+4);
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===day)));
   get('[data-draw]').hidden=day!==6;get('[data-status]').textContent='';
   const notes=events.filter(e=>e.note);
   get('[data-week-name]').textContent=day===6?'Weekly recall':PerformanceView.titles[trial]||'Weekly phrase';
   const landing=events.find(e=>e.loopLanding)||notes[0];
      if(!plan&&trial===0&&m.level>1&&!cfg.goal)cfg.goal=['','','Sing the seventh into the triad.','Answer the fifth with a pentatonic turn.','Lean on the ninth before the third.'][m.level];
   get('[data-musical-cue]').textContent=cfg.goal||(cfg.customWeek&&trial===0?'Sing your Mixing Board phrase.':cues[trial])+' Sing '+PracticePatterns.noteName((landing.landingNote||landing.note).midi)+' as '+events[0].chord+' moves to '+landing.chord+'.';
   const dots=new Map(notes.map(e=>[e.note.string+e.note.fret,e.note]));
   const strings=['e','B','G','D','A','E'];
   const x=f=>72+(f-lo)*70,y=i=>24+i*22;
   const rows=strings.map((s,i)=>`<text x="12" y="${y(i)+5}">${s}</text><path d="M36 ${y(i)}H388"/>`).join('');
   const frets=Array.from({length:5},(_,i)=>`<path d="M${x(lo+i)-35} 15v130"/><text x="${x(lo+i)}" y="165">${lo+i}</text>`).join('');
   const markers=[...dots].map(([id,n])=>`<g data-point="${id}"><circle cx="${x(n.fret)}" cy="${y(strings.indexOf(n.string))}" r="9"/><text x="${x(n.fret)}" y="${y(strings.indexOf(n.string))+3.5}">${PracticePatterns.noteName(n.midi)}</text></g>`).join('');
   get('[data-map]').innerHTML=`<strong data-chords></strong><svg viewBox="0 0 405 176" role="img" aria-label="Daily phrase fretboard"><rect x="36" y="14" width="352" height="132" rx="5"/>${rows+frets+markers}</svg>`;
   get('[data-chords]').textContent=events[0].chord+' → '+landing.chord;
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));get('[data-draw]').onclick=()=>select(6);
 root.WeeklyPractice.loadToday=()=>{
   if(root.DailyPractice?.active){get('[data-status]').textContent='Finish your timed session first.';return;}
   stop();root.AmbientLesson.configure(cfg);
   const last=history().filter(s=>s.weekMission===m.index&&s.at<+midnight&&s.at>=+midnight-86400000*1.05&&s.settings?.progression===AmbientLessonModel.harmony(cfg).map(c=>c.name).join('/')&&s.settings.mode==='play').at(-1);
   const previous=day===6?{...cfg,scaleDay:false,goal:undefined}:day>0?{...cfg,gestureDay:day-1,focusBar:last?.settings.focusBar||null}:null;
   root.AmbientLesson.offerRecall(previous,cfg,day===6);
 };
 get('[data-open]').onclick=()=>{
   root.WeeklyPractice.loadToday();
   if(root.DailyPractice?.active)return;
   document.getElementById('lesson-home').hidden=false;document.getElementById('custom-lesson').hidden=true;
   document.getElementById('nav-practice').click();
 };
 get('[data-hear]').onclick=async()=>{
   if(playing){stop();return;}stop();playing=true;const ticket=generation;
   get('[data-hear]').textContent='Stop';
   try{await ensureTone();if(ticket!==generation)return;
     voice=StudioSound.voice('guitar');bass=StudioSound.voice('bass');
     runner=new PracticePatterns.Runner({play(e,d){
       PhraseBank.accompany(PhraseBank.tracks[PhraseBank.recommended(cfg)],e,d,voice,bass);
       if(e.note)StudioSound.lead(voice,e.note,d,cfg.expression,cfg.study,cfg.gestureDay);
       get('[data-chords]').textContent=e.chord;
       box.querySelectorAll('[data-point]').forEach(g=>g.classList.toggle('active',!!e.held&&g.dataset.point===e.held.string+e.held.fret));
     },onFinish:()=>{stop();get('[data-chords]').textContent=events[0].chord+' → '+events[events.length-1].chord;}});
     runner.start(events,{bpm:cfg.tempo});
   }catch{if(ticket===generation){stop();get('[data-status]').textContent='Audio unavailable. Tap Listen to retry.';}}
 };
 select(day);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWeekSample();});
document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.day-study'))stopWeekSample();},true);

const pathKey='gtab-weekly-path';
let chosen=null,anchor=null,carried=null,datesAt=0;
try{
 const saved=JSON.parse(localStorage.getItem(pathKey));
 if(Number.isInteger(saved?.index)&&saved.index>=0&&saved.index<24){
   chosen=saved.index;
   if(Number.isSafeInteger(saved.datesAt))datesAt=saved.datesAt;
   if(localDay(saved.anchor))anchor=saved.anchor;
   if(localDay(saved.carried?.start))carried=saved.carried;
 }
}catch{}
function history(){return root.PracticeHistory?.sessions||[];}
function current(){
 const rows=history(),available=unlocked(rows);
 if(chosen===null)chosen=Math.max(0,...rows.filter(s=>s.curriculum==='bridges-v2').map(s=>s.weekMission||0));
 chosen=Math.min(chosen,available);
 return mission(chosen);
}
function persist(nextAnchor=anchor,nextPlan=carried,edited=datesAt){
 const start=calendar(nextAnchor).start;
 if(nextPlan?.start!==start||nextPlan?.plan?.mission!==chosen)nextPlan=null;
 localStorage.setItem(pathKey,JSON.stringify({index:chosen,start,calendar:'sun-2026-11-15',anchor:nextAnchor,carried:nextPlan,datesAt:edited}));
 anchor=nextAnchor;carried=nextPlan;datesAt=edited;
}
function weekPlan(start,index){
 if(carried?.start===start&&carried.plan?.mission===index)return carried.plan;
 try{
   const plan=JSON.parse(localStorage.getItem('gtab-plan-'+start));
   return plan?.mission===index?plan:null;
 }catch{return null;}
}
function savePlan(draft){
 const plan={...draft,mission:current().index};
 localStorage.setItem('gtab-plan-'+calendar(anchor).start,JSON.stringify(plan));
 if(carried)persist(anchor,null);
}
function refresh(){root.PracticeHistory?.refresh();}
function dateControls(node,week){
 const trigger=node.querySelector('[data-reset-dates]');
 const dialog=document.createElement('dialog');
 dialog.className='date-dialog';dialog.setAttribute('aria-labelledby','date-title');
 dialog.innerHTML=`<form>
   <div class="dialog-top"><h2 id="date-title">Reset dates</h2><button type="button" data-close aria-label="Cancel">${StudioUI.icon('close')}</button></div>
   <p>Move this week’s phrase. Your history, recordings and XP stay saved.</p>
   <label for="practice-start">First day of practice</label>
   <div class="date-line"><input id="practice-start" type="date" required><button type="button" data-today-start>Today</button></div>
   <output data-dates></output>
   <p data-error role="alert"></p>
   <div class="date-line"><button type="button" data-sundays>Use Sundays</button><button class="primary" type="submit">Apply dates</button></div>
 </form>`;
 node.append(dialog);
 const get=q=>dialog.querySelector(q),input=get('input'),error=get('[data-error]');
 const format=d=>d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
 function preview(){
   error.textContent='';
   const dates=calendar(input.value).dates;
   get('[data-dates]').textContent=localDay(input.value)?'Triads '+format(dates[0])+' → Performance '+format(dates[6]):'';
 }
 trigger.onclick=()=>{
   input.value=dateKey(new Date());preview();dialog.showModal();
 };
 input.oninput=preview;
 get('[data-close]').onclick=()=>dialog.close();
 get('[data-today-start]').onclick=()=>{input.value=dateKey(new Date());preview();};
 get('[data-sundays]').onclick=()=>{input.value=calendar(null).start;preview();};
 get('form').onsubmit=event=>{
   event.preventDefault();
   if(root.DailyPractice?.active||node.querySelector('[data-take-start]')?.disabled){
     error.textContent='Finish your timed session or recording first.';return;
   }
   if(!localDay(input.value)){error.textContent='Choose a start date.';return;}
   const next=input.value===calendar(null).start?null:input.value;
   const start=calendar(next).start,plan=weekPlan(week.start,chosen);
   try{persist(next,plan?{start,plan}:null,Math.max(Date.now(),datesAt+1));root.DeviceSync?.changed();}
   catch{error.textContent='Could not save dates. Check browser storage.';return;}
   dialog.close();refresh();root.WeeklyPractice.loadToday();
   const control=document.querySelector('[data-reset-dates]');
   control?.focus({preventScroll:true});
 };
}
root.WeeklyPractice={current,savePlan,
 syncState(){return {index:current().index,anchor,datesAt};},
 applySchedule(next){
   const old=chosen,plan=weekPlan(calendar(anchor).start,old);
   const start=calendar(next.anchor).start;
   chosen=Math.min(next.index,unlocked(history()));
   try{persist(next.anchor,plan&&old===chosen?{start,plan}:null,next.datesAt);}
   catch(e){chosen=old;throw e;}
 },get start(){return calendar(anchor).start;},schedule:date=>calendar(anchor,date),
mount(host){
 const m=current(),rows=history(),e=evidence(rows,m.index),week=calendar(anchor);
 const started=week.start,start=week.dates[0],end=week.dates[6],next=shiftDay(start,7);
 const finalDay=end.toLocaleDateString('en-US',{weekday:'long'});
 const canAdvance=e.ready&&e.passed&&m.index<23;
 const road=m.level===2?RoutineModel.build(m.key,m.preset,['arpeggios'],1).chords.map(c=>c.name):m.chords;const cue=m.level===2?'Sing the next third or seventh. Small steps, clear arrivals.':m.cue;const node=document.createElement('section');node.className='weekly-map';node.innerHTML=`<div class="weekly-heading"><div>${StudioUI.icon("calendar")}<span class="eyebrow">${start.toLocaleDateString(undefined,{month:'short',day:'numeric'})}–${end.toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></div><button data-reset-dates aria-haspopup="dialog">Reset dates</button><span class="xp-medal" aria-label="${xp(rows)} experience points">★ ${xp(rows)} XP</span></div><ol class="week-schedule">${week.dates.map((d,i)=>{const day=d.toLocaleDateString('en-US',{weekday:'short'});return `<li class="${dateKey(d)===dateKey(new Date())?'active':''}"><button type="button" data-preview-day="${i}" aria-pressed="false"><strong>${day} ${d.getDate()}</strong><span>${['Triads','Sevenths','Enclose','Pickup','Space','Keystone','Recall'][i]}</span><small>${i===6?'60 + 60 min':'30 + 30 min'}</small></button></li>`;}).join('')}</ol><details class="weekly-mission"><summary>Week progress</summary><span class="eyebrow">${m.caged} AREA · ${m.tempo} BPM</span><h2>${m.name}</h2><div class="chord-road">${road.map((c,i)=>`<span>${c}</span>${i<road.length-1?'<b aria-hidden="true">→</b>':''}`).join('')}</div><p>${cue}</p><div class="week-progress" aria-label="${e.sessions.length} of 3 sessions completed">${[0,1,2].map(i=>`<span class="${i<e.sessions.length?'earned':''}">${i<e.sessions.length?'✓':'○'}</span>`).join('')}<small>${Math.min(3,e.sessions.length)}/3 sessions · morning + evening</small></div><button class="bak-btn small" id="weekly-check" ${e.ready&&!e.passed?'':'disabled'}>${e.passed?'★ Bridge badge earned':'Review weekly performance'}</button>${e.passed?`<button class="bak-btn small" id="weekly-next" ${canAdvance?'':'disabled'}>${m.index===23?'Path complete':canAdvance?'Start next week →':'Next opens '+next.toLocaleDateString(undefined,{month:'short',day:'numeric'})}</button>`:''}<div id="weekly-assessment" hidden><p>During my weekly test I…</p><label><input type="checkbox" id="bridge-review"> played the phrase in the assigned key and position</label><label><input type="checkbox" id="bridge-sing"> sang the destination before the change</label><label><input type="checkbox" id="bridge-land"> anticipated it, then landed on beat 1</label><label><input type="checkbox" id="bridge-space"> repeated a motif and left breathing space</label><button class="bak-btn small" id="bridge-claim">Confirm my successful take</button><p id="bridge-result" role="status">Self-assessed skill badge · not a microphone grade.</p></div></details>`;host.append(node);mountWeekPhrase(node,m,week);dateControls(node,week);
 mountWeeklyHabits(node,m,started,finalDay);
 const recent=weekRows(rows,week.dates);
 const played=recent.filter(s=>s.settings?.mode==='play');
 const measured=played.filter(s=>s.score!=null);
 const clean=measured.filter(s=>s.score===100&&s.coverage===100&&s.settings.help==='memory'&&GTabCoach.read(s).some(c=>c.hit)&&GTabCoach.read(s).every(c=>c.beat==='on'));
 const stats=document.createElement('div');stats.className='weekly-results';
 const total=field=>measured.reduce((sum,s)=>sum+(s.settings[field]||0),0);
 const independent=played.filter(s=>s.settings.help==='memory').length;
 stats.innerHTML='<span>Landings <b>'+(total('attempts')?total('hits')+' / '+total('attempts'):'—')+'</b></span><span>Clean tempo <b>'+(clean.length?Math.max(...clean.map(s=>s.settings.tempo))+' BPM':'—')+'</b></span><span>Unaided turns <b>'+independent+'</b></span>';
 node.querySelector('.week-schedule').after(stats);
 const last=measured.at(-1);
 if(last&&last.score<70){
   const revisit=document.createElement('button');revisit.className='bak-btn';
   revisit.textContent='Retry last change · 5 BPM slower';
   revisit.onclick=()=>{if(root.DailyPractice.active)return;node.closest('#progress-dashboard').querySelector('[data-open]').click();document.querySelector('[data-slower]').click();};
   revisit.textContent='Slow down today’s change';stats.after(revisit);
 }
 node.querySelectorAll('[data-preview-day]').forEach((button,i)=>{
   if(recent.some(s=>s.completed&&dateKey(new Date(s.at))===dateKey(week.dates[i])))button.querySelector('small').textContent='✓ Practiced';
 });
 const awards=[clean.length&&'Voice leading',clean.some(s=>s.settings.help==='memory')&&'From memory',recent.some(s=>s.settings?.mode==='improvise')&&'Improviser',e.passed&&'Weekly performance'].filter(Boolean);
 const progress=node.querySelector('#weekly-check').closest('details');
 const meter=progress.querySelector('.week-progress');
 const coach=GTabCoach.review(rows,m.index);
 const units=Math.min(3,Math.max(e.days,e.timed));
 meter.querySelectorAll('span').forEach((n,i)=>{n.classList.toggle('earned',i<units);n.textContent=i<units?'✓':'○';});
 meter.setAttribute('aria-label',units+' of 3 practice days or timed sessions');
 meter.querySelector('small').textContent=e.days+' guided days · '+e.timed+' timed sessions';
 const feedback=document.createElement('p');
 feedback.textContent=coach.mastered?'Ready to advance · clean recall across three days.':(GTabCoach.suggestion(coach.weak)||'Play six clean turns across three days, including two recalls.')+' '+coach.reliable+' clean · '+coach.recall+' recalls';
 meter.after(feedback);
 progress.querySelector('summary').textContent='Week progress · '+awards.length+' badges';
 const badges=document.createElement('p');badges.textContent=awards.length?awards.map(a=>'★ '+a).join('   '):'Play on three days, then review your performance.';
 progress.prepend(badges);progress.prepend(progress.querySelector('summary'));
 if(e.ready)progress.open=true;

 document.getElementById('weekly-check').onclick=()=>document.getElementById('weekly-assessment').hidden=false;
 document.getElementById('bridge-claim').onclick=()=>{if(!['bridge-review','bridge-sing','bridge-land','bridge-space'].every(id=>document.getElementById(id).checked)){document.getElementById('bridge-result').textContent='Complete the test, then check the skills you demonstrated. Repeat this week’s focus if needed; your rewards stay earned.';return;}const fresh=evidence(history(),m.index);if(!fresh.ready||fresh.passed)return;root.PracticeHistory.passBridge(fresh.sessions.at(-1).id);};
 if(document.getElementById('weekly-next'))document.getElementById('weekly-next').onclick=()=>{if(!canAdvance||root.DailyPractice?.active)return;chosen++;refresh();root.WeeklyPractice.loadToday();root.DeviceSync?.changed();};
 try{persist();}catch{}
 }};
})(typeof window==='undefined'?globalThis:window);

/* One deliberately composed phrase; the expanded studio remains optional. */
(function(root){
 const strings=['e','B','G','D','A','E'],open=[64,59,55,50,45,40],names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
 const recipes={
   air:[[0,'m'],[8,'maj7'],[3,''],[10,'']],
   space:[[0,'m7'],[5,'m7']],
   dusk:[[0,'m'],[10,''],[8,'maj7']],
   horizon:[[0,'m9'],[8,'maj7'],[3,'maj7'],[10,'sus4']],
   neoclassical:[[0,'m'],[5,'m'],[7,''],[0,'m']],minor:[[0,'m'],[8,''],[3,''],[10,'']],classic:[[0,''],[5,''],[7,''],[0,'']],andalusian:[[0,'m'],[10,''],[8,''],[7,'']],sevenths:[[2,'m7'],[7,'7'],[0,'maj7']],blues:[[0,'7'],[0,'7'],[0,'7'],[0,'7'],[5,'7'],[5,'7'],[0,'7'],[0,'7'],[7,'7'],[5,'7'],[0,'7'],[7,'7']]};
 const shapes=['E','A','D'];
 function settings(value={}){
   const key=Number.isInteger(+value.key)&&+value.key>=0&&+value.key<12?+value.key:9;
   const shape=shapes.includes(value.shape)?value.shape:null;
   const position=shape?(key-({E:4,A:9,D:2}[shape])+12)%12:Math.max(1,Math.min(7,+value.position||4));
   return {key,shape,position,width:[3,4,5].includes(+value.width)?+value.width:5,
     scaleDay:!!value.scaleDay,level:value.level,focusBar:value.focusBar,expression:value.expression,customWeek:!!value.customWeek,study:value.study,goal:value.goal,gestureDay:Number.isInteger(value.gestureDay)?value.gestureDay:null,gesture:value.gesture||0,weeklyKey:value.weeklyKey,mode:value.mode,passing:!!value.passing,trackId:value.trackId,
     preset:recipes[value.preset]?value.preset:'minor',octaves:[2,3].includes(+value.octaves)?+value.octaves:1,
     ...(value.phraseId?{phraseId:root.PhraseBank.phraseFor(value.phraseId).id}:{})};
 }
 function registerConfig(value,register){
   if(!value.shape)return value;
   return settings({...value,shape:shapes[(shapes.indexOf(value.shape)+register)%3]});
 }
 const alternate={minor:[[0,''],[9,'m'],[5,''],[7,'']],classic:[[0,'m'],[5,'m'],[7,''],[0,'m']],andalusian:[[0,''],[11,'dim'],[9,'m'],[7,'']],sevenths:[[2,'m7b5'],[7,'7'],[0,'m7']],blues:recipes.blues.map(([n])=>[n,'m7'])};
 function progression(c){
   const song=c.phraseId&&root.PhraseBank.phraseFor(c.phraseId).song;
   if(song)return song.bars.map(([pc,quality])=>[(pc-song.key+12)%12,quality]);
   const native=['minor','andalusian','neoclassical'].includes(c.preset)?'minor':'major';return c.mode&&c.mode!==native?(alternate[c.preset]||recipes[c.preset]):recipes[c.preset];}
 function harmony(value={}){const c=settings(value);return progression(c).map(([offset,quality],i)=>{const pc=(c.key+offset)%12,third=(quality.startsWith('m')&&!quality.startsWith('maj')||quality==='dim')?3:4;let target=pc+(i===0&&c.preset==='minor'?0:third);while(target<55)target+=12;while(target>66)target-=12;return {name:names[pc]+quality,pc,target,voicing:[36+pc,48+(pc+(quality==='sus4'?5:third))%12,48+(pc+(quality.includes('b5')||quality==='dim'?6:7))%12,...(quality.includes('7')?[48+(pc+(quality==='maj7'?11:10))%12]:quality==='m9'?[48+(pc+10)%12,60+(pc+2)%12]:[])]};});}
 function place(notes,maxStart=19){let best;for(let lo=0;lo<=maxStart;lo++){let previous=null,cost=Math.abs(lo-5)*.5;const mapped=[];for(const n of notes){const candidates=open.map((m,i)=>({string:strings[i],si:i,fret:n.midi-m})).filter(p=>p.fret>=lo&&p.fret<=lo+4&&p.fret<=24);if(!candidates.length){cost=Infinity;break;}candidates.sort((a,b)=>move(a)-move(b));const pos=candidates[0];cost+=move(pos);mapped.push({...n,string:pos.string,fret:pos.fret});previous=pos;function move(p){return previous?Math.abs(p.fret-previous.fret)+Math.abs(p.si-previous.si)*1.5:Math.abs(p.fret-(lo+2))*.2;}}if(!best||cost<best.cost)best={cost,notes:mapped,lo};}if(!Number.isFinite(best?.cost))throw new Error('No compact fingering available');return best;}
 const gestureCues=['Sing the triad into the next chord.','Color the opening with the seventh.','Surround the landing from above and below.','Answer with a pentatonic pickup.','Leave a breath before the pickup.','Keystone pentatonics · sing the minor third.'];
 function canStudyGesture(c){return (Number.isInteger(c.gestureDay)||['minor','blues'].includes(c.preset))&&!root.PhraseBank.phraseFor(c.phraseId).song;}
 function melody(rhythm='mixed',variation=0,value={}){
   const c=settings(value),chords=harmony(c);
   if(c.scaleDay&&chords[c.focusBar]){
     const base=melody(rhythm,variation,{...c,scaleDay:false}),start=c.focusBar*8;
     const landing=base.find(n=>n.step===start);
     if(!landing)return base;
     const minor=c.mode?c.mode==='minor':['minor','andalusian','neoclassical'].includes(c.preset);
     const scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
     const pool=[];
     open.forEach((m,i)=>{for(let fret=c.position;fret<c.position+c.width;fret++){
       if(scale.includes((m+fret-c.key)%12))pool.push({string:strings[i],fret,midi:m+fret});
     }});
     const neighbor=sign=>pool.filter(n=>sign*(n.midi-landing.midi)>0).sort((a,b)=>sign*(a.midi-b.midi))[0];
     const up=neighbor(1),down=neighbor(-1);
     const answer=[landing,up||down,down||up,landing].map((n,i)=>({...n,step:start+[0,3,4,5][i],length:[2,1,1,2][i],gesture:true}));
     return [...base.filter(n=>n.step<start),...answer,...base.filter(n=>n.step>=start+8)];
   }
   if(c.phraseId){
   const base=Number.isInteger(c.weeklyKey)?harmony({...c,key:c.weeklyKey}):chords;
   const notes=root.PhraseBank.compose(c,base,rhythm,variation);
   if(Number.isInteger(c.study)){
     // Short calls, silence and a sustained answer across the barline.
     const lines=[[0,3,7,0,0],[0,7,3,2,3],[3,7,10,7,8],[0,3,7,10,5],
       [7,3,2,0,0],[0,3,4,7,4],[5,9,2,0,-1],[0,7,10,14,12]];
     const source=lines[c.study];
     if(source){
       const pitches=[];
       open.forEach((m,i)=>{for(let f=c.position;f<c.position+c.width;f++)pitches.push({midi:m+f,string:strings[i],fret:f});});
       const base=48+c.key+(c.position>8?12:0);
       const call=source.map((offset,i)=>{
         const target=base+offset;
         const pos=pitches.filter(p=>(p.midi-target)%12===0).sort((a,b)=>Math.abs(a.midi-target)-Math.abs(b.midi-target))[0];
         return {...pos,step:[0,2,4,6,8][i],length:[2,1,2,2,5][i]};
       });
       if(c.study===0||c.study===4){call.pop();call[3].length=7;}
       if(c.study===3)call[4].step=10;
       return [...call,...notes.filter(n=>n.step>=16)];
     }
   }
   if(!c.gesture||!canStudyGesture(c))return notes;
   const next=chords[c.focusBar]&&c.focusBar>0?c.focusBar:chords.findIndex((ch,i)=>i>0&&ch.name!==chords[i-1].name);
   if(next<1)return notes;
   const boundary=next*8,pc=chords[next-1].pc;
   const target=notes.find(n=>n.step>=boundary).midi;
   const day=c.gestureDay;
   const source=chords[next-1],third=/m(?!aj)/.test(source.name)?3:4;
   const seventh=source.name.includes('maj7')?11:10;
   const approach=(target-pc+120)%12;
   const line=[
     [third,0,7], [seventh,third,0,7], [seventh,third,approach+1,approach-1],
     [7,third,5,7], [7,third,5,7], [7,3,5,7]
   ];
   // Keep the same landing while widening the vocabulary at each new level.
   if(c.level>=2)line[0]=[seventh,third,7];
   if(c.level>=3){line[0]=[7,third,5];line[1]=[seventh,7,third,5];}
   if(c.level>=4){line[0]=[2,third,7];line[1]=[seventh,2,third,7];line[3]=line[4]=[7,2,third,5];}
   const degrees=line[day]|| (c.gesture===1?[5,6,5,7]:[7,6,5,7]);
   const steps=day===0?[0,2,6]:day===2?[0,2,6,7]:day===5?[0,3,5,7]:[0,3,4,6];
   const lengths=steps.map((step,i)=>(steps[i+1]??8)-step);
   if(day===4||day===5)lengths[0]=2;
   // Choose one octave for the cell so the blue note stays a half-step neighbor.
   const positions=new Map();
   open.forEach((pitch,i)=>{for(let f=c.position;f<c.position+c.width;f++)positions.set(pitch+f,{string:strings[i],fret:f});});
   if(c.customWeek&&Number.isInteger(day)&&day<5){
     const start=boundary-8,original=notes.filter(n=>n.step>=start&&n.step<boundary);
     const replace=(step,length,pitch)=>{
       const midi=[...positions.keys()].filter(m=>(m-pitch)%12===0).sort((a,b)=>Math.abs(a-pitch)-Math.abs(b-pitch))[0];
       return {midi,...positions.get(midi),step,length};
     };
     let call=original;
     if(day===1)call=[replace(start,original[0].length,pc+seventh+12*Math.round((original[0].midi-pc-seventh)/12)),...original.slice(1)];
     if(day>=2){
       const cut=boundary-(day===4?3:2);
       call=original.filter(n=>n.step<cut).map(n=>({...n,length:Math.min(n.length,cut-n.step)}));
       const root=pc+12*Math.round((target-pc-7)/12);
       call.push(replace(boundary-2,1,day===2?target+1:root+5),replace(boundary-1,1,day===2?target-1:root+7));
     }
     return [...notes.filter(n=>n.step<start),...call.map(n=>({...n,gesture:true})),...notes.filter(n=>n.step>=boundary)];
   }
   const roots=Array.from(positions.keys()).map(m=>m-degrees[0]).filter(m=>(m-pc)%12===0&&degrees.every(d=>positions.has(m+d)));
   if(!roots.length&&Number.isInteger(day)){
     // A narrow position can split the lick across octaves. Keep its interval identities.
     const choices=degrees.map(d=>[...positions.keys()].filter(m=>(m-pc-d)%12===0).sort((a,b)=>Math.abs(a-(day===2&&d===approach+1?target+1:target))-Math.abs(b-(day===2&&d===approach+1?target+1:target))));
     if(choices.every(p=>p.length)){
       const cell=choices.map(([midi],i)=>({midi,...positions.get(midi),step:boundary-8+steps[i],length:lengths[i],gesture:true}));
       return [...notes.filter(n=>n.step<boundary-8),...cell,...notes.filter(n=>n.step>=boundary)];
     }
   }
   if(!roots.length)return notes;
   const anchor=roots.sort((a,b)=>Math.abs(a+degrees.at(-1)-target)-Math.abs(b+degrees.at(-1)-target))[0];
   const cell=degrees.map((d,i)=>({midi:anchor+d,...positions.get(anchor+d),step:boundary-8+steps[i],length:lengths[i],gesture:true}));
   return [...notes.filter(n=>n.step<boundary-8),...cell,...notes.filter(n=>n.step>=boundary)];
 }const raw=chords.flatMap((ch,bar)=>{const target=chords[(bar+1)%chords.length].target;const base=bar<=variation?[ch.target,target+1,target-1]:[ch.target,ch.target+3,target+1];if(rhythm==='call'){const fifth=ch.target+3,answer=bar%2===1;return [{step:bar*8,midi:ch.target,length:answer?4:2},{step:bar*8+(answer?4:2),midi:fifth,length:answer?1:2},{step:bar*8+6,midi:base[1],length:1},{step:bar*8+7,midi:base[2],length:1}];}const pitches=rhythm==='quarter'?[base[0],ch.target+2,base[1],base[2]]:base;const lengths=rhythm==='surround'?[6,1,1]:rhythm==='half'?[4,2,2]:rhythm==='quarter'?[2,2,2,2]:[2,2,4];let offset=0;return pitches.map((midi,i)=>{const n={step:bar*8+offset,midi,length:lengths[i]};offset+=lengths[i];return n;});});return place(raw,c.octaves===2?7:19).notes;}
 const theoryLessons={
  "voiceLeading": {
    "title": "2 notes through the form",
    "url": "https://jenslarsen.thinkific.com/courses/take/the-jazz-guitar-roadmap/lessons/12930350-2-notes-through-the-form"
  },
  "blues": {
    "title": "G Blues Etude with Dominant 7 Arpeggios Track (1:12)",
    "url": "https://workingclassguitar.com/courses/arpeggio-handbook-for-blues-guitar/lectures/42638619"
  },
  "enclosures": {
    "title": "Examples of Chromatic Enclosures on Other Chords",
    "url": "https://jenslarsen.thinkific.com/courses/take/the-jazz-guitar-roadmap/lessons/13126361-examples-of-chromatic-enclosures-on-other-chords"
  },
  "arpeggios": {
    "title": "Arpeggio Lick Examples",
    "url": "https://jenslarsen.thinkific.com/courses/take/the-jazz-guitar-roadmap/lessons/12706581-arpeggio-lick-examples"
  }
};
 function lessonForChange(cfg){
   const style=root.PhraseBank.phraseFor(cfg.phraseId).style;
   if(cfg.preset==='blues')return theoryLessons.blues;
   if(['Harris','Enclosures'].includes(style))return theoryLessons.enclosures;
   if(['neoclassical','andalusian'].includes(cfg.preset))return theoryLessons.arpeggios;
   return theoryLessons.voiceLeading;
 }
 function theoryCue(chords,notes){
   const bar=chords.findIndex((ch,i)=>i>0&&ch.name!==chords[i-1].name);
   if(bar<1)return 'Sing the root against the backing and listen for how each phrase returns to it.';
   const boundary=bar*8, before=notes.filter(n=>n.step<boundary).pop();
   const landing=notes.find(n=>n.step<=boundary&&n.step+n.length>boundary)||notes.find(n=>n.step>=boundary&&n.step<boundary+8);
   if(!landing)return 'Listen to the space as '+chords[bar-1].name+' changes to '+chords[bar].name+'.';
   const ch=chords[bar],note=names[landing.midi%12];
   const degrees=['root','flat ninth','ninth','minor third','major third','fourth','tritone','fifth','flat sixth','sixth','minor seventh','major seventh'];
   let cue=chords[bar-1].name+' → '+ch.name+' · '+note+' is the '+degrees[(landing.midi-ch.pc+12)%12]+' over '+ch.name+'. ';
   if(!before)return cue+'Sing that note before you play it.';
   const move=landing.midi-before.midi;
   if(!move)return cue+'Sing '+note+' across the change and listen to how its color shifts.';
   return cue+'Sing '+names[before.midi%12]+' '+(move>0?'up':'down')+' to '+note+(Math.abs(move)===1?' by a half step':Math.abs(move)===2?' by a whole step':'')+', then play it.';
 }
 function lessonEvents(rhythm='mixed',variation=0,countIn=true,value={},octave=0){const c=settings(value),chords=harmony(c),notes=melody(rhythm,variation,registerConfig(c,octave)).map(n=>({...n,midi:n.midi+(c.shape?0:octave*12),fret:n.fret+(c.shape?0:octave*12)}));return [...(countIn?Array.from({length:8},(_,step)=>({countIn:true,step})):[]),...Array.from({length:chords.length*8},(_,step)=>{const bar=Math.floor(step/8),ch=chords[bar],target=notes.find(n=>n.step>=((bar+1)%chords.length)*8)||notes[0];return {step,bar,chord:ch.name,pc:ch.pc,voicing:ch.voicing,target,note:notes.find(n=>n.step===step),held:notes.find(n=>step>=n.step&&step<n.step+n.length)};})];}
 function changeLoop(events,bar){
   const bars=events.filter(e=>!e.countIn);
   const index=bar?bar*8:bars.findIndex((e,i)=>i>0&&e.chord!==bars[i-1].chord);
   if(index<0||index>=bars.length)return [];
   const arrival=bars[index],end=arrival.step+8;
   const before=bars.slice(0,index).filter(e=>e.note).pop()?.note;
   const landing=arrival.held||bars.slice(index,index+8).find(e=>e.note)?.note;
   if(!landing)return [];
   const start=arrival.step-8;
   return events.filter(e=>e.countIn||(e.step>=start&&e.step<end)).map(e=>{
     if(e.countIn)return e;
     const held=(e.step<arrival.step&&bar)||e.held?.gesture||e.held?.step===landing.step||before&&e.held?.step===before.step?e.held:null;
     const note=e.note&&held?e.note:e.step===start&&held?{...held,length:held.step+held.length-start}:null;
     return {...e,note,held,target:landing,loopLanding:e.step===Math.max(arrival.step,landing.step),landingNote:landing};
   });
 }
 const phrase=melody(),variationNames=harmony().map((c,i,a)=>c.name+' → '+a[(i+1)%a.length].name+' enclosure');
 root.AmbientLessonModel={phrase,melody,events:lessonEvents,variationNames,harmony,settings,theoryCue,changeLoop,gestureCues};
 if(typeof document==='undefined')return;
 let cleanup=()=>{};
 const bank=root.PhraseBank;
 let config=settings({phraseId:bank.phrases[0].id,shape:'E',octaves:1}),octave=0,lowFret=5;
 function staff(notes,width,chords){
   let svg='<svg viewBox="0 0 '+width+' 164" style="width:'+width+'px!important" aria-label="Guitar treble staff, written an octave above sounding pitch">';
   for(let y=60;y<=100;y+=10)svg+='<path d="M4 '+y+'H'+(width-10)+'" stroke="#ad9675"/>';
   svg+='<text x="1" y="96" fill="#fff1db" font-size="45">𝄞</text>';
   const accidentals=new Map();
   chords.forEach((c,i)=>{
     const x=28+i*400;
     svg+='<path d="M'+x+' 60v40" stroke="#dfc09b"/>';
   });
   for(const n of notes){
     const pc=n.midi%12,letter=[0,0,1,2,2,3,3,4,5,5,6,6][pc];
     const x=45+n.step*50,y=110-5*((Math.floor(n.midi/12)-4)*7+letter);
     const up=y>80,stem=up?-29:29,side=up?6:-6;
     const label=names[pc],key=Math.floor(n.step/8)+'/'+y;
     const accidental=label.slice(1)||'♮',prev=accidentals.get(key)||'♮';
     accidentals.set(key,accidental);
     svg+='<g data-ambient-tab="'+n.step+'" tabindex="0" role="button" aria-label="'+label+' fret '+n.fret+'" fill="#ffe9c0">';
     for(let i=110;i<=y;i+=10)svg+='<path d="M'+(x-10)+' '+i+'h20" stroke="#ad9675"/>';
     for(let i=50;i>=y;i-=10)svg+='<path d="M'+(x-10)+' '+i+'h20" stroke="#ad9675"/>';
     if(accidental!==prev)svg+='<text x="'+(x-20)+'" y="'+(y+6)+'" font-size="19">'+accidental+'</text>';
     svg+='<rect class="score-touch" x="'+(x-23)+'" y="8" width="46" height="154"/>';
     svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="6" ry="4" stroke="currentColor" '+(n.length>=4?'fill="#2a211c"':'')+'/>';
     if(n.length<8)svg+='<path d="M'+(x+side)+' '+y+'v'+stem+(n.length===1?'q12 '+(up?6:-6)+' 6 '+(up?16:-16):'')+'" fill="none" stroke="currentColor" stroke-width="1.8"/>';
     if([3,6].includes(n.length))svg+='<circle cx="'+(x+12)+'" cy="'+(y-3)+'" r="2"/>';
     svg+='<text x="'+x+'" y="157" text-anchor="middle" font-size="14">'+label+'</text></g>';
   }
   return svg+'</svg>';
 }
 function tab(rhythm='surround',bar=0,variation=0,value=config,register=octave,includeStaff=false,expression='Lyrical'){const chords=harmony(value),notes=melody(rhythm,variation,registerConfig(value,register)).map(n=>({...n,fret:n.fret+(value.shape?0:register*12)})),width=chords.length*400+60;let svg='<svg viewBox="0 0 '+width+' 220" style="width:'+width+'px!important" role="img" aria-label="Continuous transposed phrase tablature">';
 strings.forEach((s,i)=>{svg+=`<text x="8" y="${58+i*24}" fill="#d5cfe5" font-size="15">${s}</text><line x1="30" x2="${width-10}" y1="${53+i*24}" y2="${53+i*24}" stroke="#9b8dad"/>`;});
 chords.forEach((c,i)=>{svg+=`<text x="${45+i*400}" y="22" fill="white" font-size="20">${c.name}</text>`;for(let beat=0;beat<4;beat++)svg+=`<text x="${45+i*400+beat*100}" y="215" fill="#d5cfe5">${beat+1}</text>`;});
 notes.forEach(n=>{const px=45+n.step*50,py=53+strings.indexOf(n.string)*24;svg+=`<g data-ambient-tab="${n.step}" tabindex="0" role="button" aria-label="${names[n.midi%12]} fret ${n.fret}"><title>${names[n.midi%12]} · ${n.length} eighths</title><rect class="score-touch" x="${px-23}" y="27" width="${n.length*50-3}" height="168"/><text x="${px+18}" y="36" text-anchor="middle" font-size="12" fill="#f5c474">${StudioSound.technique(n,expression,value.study,value.gestureDay)}</text><rect x="${px-12}" y="${py-14}" width="24" height="28" rx="5" fill="#302044"/><text x="${px}" y="${py+7}" text-anchor="middle" fill="white" font-size="22">${n.fret}</text><line x1="${px+13}" x2="${px+n.length*50-15}" y1="${py}" y2="${py}" stroke="#d3c6e6" stroke-width="3"/></g>`;});return (includeStaff?staff(notes,width,chords):'')+svg+'</svg>';}
 root.AmbientLesson={score:()=>tab('lyrical',0,0,config,0),mount(host){cleanup();const panel=document.createElement('section');panel.className='ambient-lesson';panel.innerHTML=`<span hidden data-variation></span><div class="ambient-controls"><button class="bak-btn" data-mode="listen">Listen</button><button class="bak-btn" data-mode="sing" aria-pressed="false" title="Sing from memory over the backing.">Sing</button><button class="bak-btn" data-mode="play" aria-pressed="false" title="Listen for target notes with your microphone. Use headphones. Tap again to stop.">Play</button><button data-hint hidden aria-pressed="false">Hint</button><div class="ambient-tempo"><button data-less aria-label="Fewer repetitions">−</button><output data-reps></output><button data-more aria-label="More repetitions">+</button></div><div class="ambient-tempo"><button data-slower aria-label="Decrease BPM">−</button><output data-bpm>45 BPM</output><button data-faster aria-label="Increase BPM">+</button><input type="hidden" data-speed value="45"></div></div><div class="ambient-settings"><label>Key <select data-key aria-label="Practice key">${names.map((n,i)=>`<option value="${i}" ${i===config.key?'selected':''}>${n}</option>`).join('')}</select></label><label>Phrasing <select data-style>${['Triads','Blues','Harris','Enclosures','Licks','Jazz standards'].map(s=>`<option>${s}</option>`).join('')}</select></label><label>Rhythm <select data-rhythm aria-label="Note pattern"><option value="lyrical">Long pickup</option><option value="mixed">Quarter · quarter · half</option><option value="half">Half · quarter · quarter</option><option value="quarters">Quarter notes</option><option value="pickup">Beat-four pickup</option><option value="spacious">Long opening</option></select></label><label>Play-along <select data-turn><option value="memory">From memory</option><option value="with">Play with me</option><option value="respond">Listen &amp; respond</option></select></label></div><details class="ambient-method"><summary>Practice setup</summary><button class="bak-btn" data-spin title="Next phrase in this style">Spin</button><label>Position <select data-position>${shapes.map(n=>`<option>${n}</option>`).join('')}</select></label> <label>Reach <select data-width><option value="3">3 frets</option><option value="4">4 frets</option><option value="5">5 frets</option></select></label> <label>Registers <select data-registers><option value="1">1 octave</option><option value="2">2 octaves</option><option value="3">3 octaves · E/A/D</option></select></label> <label>Lead <select data-expression><option>Lyrical</option><option>Clean</option><option>Bends</option><option>Slides</option><option>Vibrato</option><option>Full bends</option><option>Bend &amp; release</option><option>Hammer-ons</option><option>Pull-offs</option><option>Double stops</option></select></label> <label><input type="checkbox" data-mic checked> Check target notes</label><p>Sing the first two bars from memory, then answer on guitar. Each repetition uses the same phrase.</p></details><div class="ambient-stage"><div class="ambient-chart"><button data-pause aria-label="Pause playback" title="Pause or resume">Ⅱ</button><div class="ambient-road" aria-label="Chord progression">${harmony(config).map((c,i)=>`<span data-chord="${i}" class="${i===0?'active':''}">${c.name}</span>`).join('')}</div><button data-repeat aria-label="Repeat phrase" title="Restart this phrase">↻</button></div><p data-phrase-turn></p><p data-cue role="status"></p><div class="ambient-neck"></div><div class="ambient-beats" aria-label="Four beat count">${[1,2,3,4].map(b=>`<span data-ambient-beat="${b}">${b}</span>`).join('')}</div><div data-landing-summary class="landing-summary" role="status" hidden></div><div class="ambient-tab ambient-scroll">${tab()}</div></div>`;host.append(panel);
 panel.insertAdjacentHTML('beforeend','<details class="ambient-method"><summary>Theory</summary><p data-theory></p><button type="button" class="bak-btn" data-change-loop aria-pressed="false">Loop change</button> <button type="button" class="bak-btn" data-gesture>Try blues gesture</button> <a data-theory-lesson target="_blank" rel="noopener"></a></details>');
 const setup=panel.querySelector('.ambient-method');
 setup.append(panel.querySelector('.ambient-settings'));
 const check=document.createElement('details');
 check.innerHTML='<summary>Device check</summary><p data-offline>Checking offline files…</p><button data-sound>Hear A</button> <button data-input>Test microphone</button> <output data-test role="status"></output><p>Use headphones. Timing is estimated from the note attack. Play with me and short note loops are unscored.</p>';
 setup.append(check);
 const device=check.querySelector('[data-test]');
 check.ontoggle=async()=>{
   if(!check.open){cancelTest();return;}
   const label=check.querySelector('[data-offline]');
   if(document.documentElement.hasAttribute('data-local-app')){
     label.textContent='Mac app · lessons and samples installed locally.';
     return;
   }
   label.textContent='Checking offline files…';
   try{
     const ok=await Promise.race([new Promise((resolve,reject)=>{
       if(!navigator.serviceWorker)return reject();
       navigator.serviceWorker.ready.then(r=>{
         const channel=new MessageChannel();
         channel.port1.onmessage=e=>{channel.port1.close();resolve(e.data);};
         r.active.postMessage('verify-practice',[channel.port2]);
       }).catch(reject);
     }),new Promise(resolve=>setTimeout(()=>resolve(false),7500))]);
     label.textContent=ok?'Offline practice ready · app and samples saved':'Offline files incomplete · reconnect and reload.';
   }catch{label.textContent='Offline storage unavailable in this browser.';}
 };
 let tester,testTimer;
 function cancelTest(){clearTimeout(testTimer);tester?.stop();tester=null;check.querySelector('[data-input]').textContent='Test microphone';}
 check.querySelector('[data-sound]').onclick=async()=>{
   stop();const id=token;
   try{await ensureTone();if(id!==token)return;voice=StudioSound.voice('guitar');StudioSound.lead(voice,{step:8,midi:57,length:4},.45,$('[data-expression]').value);device.textContent='A3 · G string, fret 2';}
   catch{device.textContent='Audio unavailable. Reload online.';}
 };
 check.querySelector('[data-input]').onclick=async()=>{
   if(tester){cancelTest();device.textContent='Stopped';return;}
   stop();const id=token;device.textContent='Mute your strings…';
   tester=new LandingFeedback.Listener((text,kind,meta)=>{
     device.textContent=text;
     if(meta||kind==='unclear')cancelTest();
   });
   check.querySelector('[data-input]').textContent='Stop test';
   try{
     if(!await tester.start()||id!==token||!tester)return;
     tester.expect(45,'Pluck open A',3,{test:true});
     device.textContent='Pluck open A and let it ring';
     testTimer=setTimeout(()=>{if(tester){cancelTest();device.textContent='No clear signal. Try again.';}},4000);
   }catch{if(id===token){cancelTest();device.textContent='Check microphone permission and background noise.';}}
 };
 const recallBox=document.createElement('div');recallBox.className='solo-recall';recallBox.hidden=true;
 recallBox.innerHTML='<button data-recall></button> <button data-today>Today’s phrase</button>';panel.prepend(recallBox);
 let timing=[],allSecure=true,looping=false,selectedBar=null,weekIndex,usedHint=false,wake,previousNote;
 const stage=panel.querySelector('.ambient-stage');
 const view=PerformanceView.layout(panel),{x,y}=view;
 const toolbar=document.createElement('div');toolbar.className='lesson-tools';
 toolbar.innerHTML='<button data-range>Full phrase</button><button data-jam>Improvise</button><button data-focus>Focus</button><button data-notation aria-pressed="false">Edit loop</button><button data-adapt hidden></button>';
 stage.after(toolbar);
 const rail=document.createElement('div');rail.className='pulse-rail';
 rail.innerHTML=Array.from({length:8},(_,i)=>'<span>'+(i%2?'&':i/2+1)+'</span>').join('')+'<i></i>';
 stage.querySelector('.ambient-beats').replaceWith(rail);
 const scroll=stage.querySelector('.ambient-scroll');scroll.hidden=true;
 const scoreTools=document.createElement('div');scoreTools.className='lesson-tools score-tools';scoreTools.hidden=true;
 scoreTools.innerHTML='<button data-staff aria-pressed="false">Staff</button><button data-ab>Loop notes</button><output aria-live="polite">Tap a note to hear it</output>';
 scroll.before(scoreTools);
 let showStaff=false,marking=false,range=null;
 const scoreMessage=scoreTools.querySelector('output');
 function resetRange(){
   marking=false;range=null;
   scoreTools.querySelector('[data-ab]').textContent='Loop notes';scoreMessage.textContent='Tap a note to hear it';
 }
 scoreTools.querySelector('[data-ab]').onclick=()=>{
   stop();const was=marking||range;resetRange();
   if(!was){marking=true;scoreTools.querySelector('[data-ab]').textContent='Cancel';scoreMessage.textContent='Tap the first note';}
   redraw();
 };
 scoreTools.querySelector('[data-staff]').onclick=e=>{
   showStaff=!showStaff;e.currentTarget.setAttribute('aria-pressed',String(showStaff));redraw();
 };
 scroll.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}};

 setup.append(Object.assign(document.createElement('p'),{textContent:'Space pauses · Enter repeats · arrow keys adjust tempo.'}));
 scroll.onclick=async event=>{
   const mark=event.target.closest('[data-ambient-tab]');if(!mark)return;
   const note=melody(rhythm.value,variation,registerConfig(config,octave)).find(n=>n.step===+mark.dataset.ambientTab);
   if(!note)return;
   if(marking){
     if(!range){range={start:note.step};mark.classList.add('active');scoreMessage.textContent='Tap the last note';return;}
     const notes=melody(rhythm.value,variation,registerConfig(config,octave));
     const last=notes.find(n=>n.step===Math.max(range.start,note.step));
     range={start:Math.min(range.start,note.step),end:last.step+last.length};
     marking=false;scoreTools.querySelector('[data-ab]').textContent='Clear loop';scoreMessage.textContent='Selected notes · unscored';
     checking=false;looping=false;selectedBar=null;begin('listen');return;
   }
   stop();const ticket=token;
   try{await ensureTone();await StudioSound.load();if(ticket!==token)return;
     voice=StudioSound.voice('guitar');StudioSound.lead(voice,note,.48,$('[data-expression]').value,config.study,config.gestureDay);
     scroll.querySelectorAll('.active').forEach(n=>n.classList.remove('active'));
     mark.classList.add('active');
     cue.textContent=PracticePatterns.noteName(note.midi)+' · fret '+note.fret;
   }catch{cue.textContent='Tap again to load guitar audio.';}
 };
 const customLoop=events=>changeLoop(events,selectedBar);
 function chooseBar(bar){
   const next=mode;
   stop();resetRange();checking=false;selectedBar=bar;looping=bar!==null;redraw();
   if(next)begin(next);
 }
 toolbar.querySelector('[data-range]').onclick=()=>chooseBar(looping?null:Math.max(1,harmony(config).findIndex((c,i,a)=>i&&c.name!==a[i-1].name)));
 toolbar.querySelector('[data-jam]').onclick=()=>mode==='improvise'?stop():begin('improvise');
 toolbar.querySelector('[data-notation]').onclick=e=>{scroll.hidden=!scroll.hidden;scoreTools.hidden=scroll.hidden;panel.classList.toggle('reading-score',!scroll.hidden);e.currentTarget.setAttribute('aria-pressed',String(!scroll.hidden));};
 toolbar.querySelector('[data-focus]').onclick=async()=>{
   const active=document.body.classList.toggle('practice-focus');
   toolbar.querySelector('[data-focus]').innerHTML=StudioUI.icon('focus')+(active?'Exit focus':'Focus');
   try{if(active)await panel.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen();}catch{}
 };
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement){document.body.classList.remove('practice-focus');toolbar.querySelector('[data-focus]').innerHTML=StudioUI.icon('focus')+'Focus';}});
 document.addEventListener('keydown',e=>{
   if(!panel.offsetWidth||e.target.closest('input,select,textarea,button,summary,a')||e.metaKey||e.ctrlKey||e.altKey)return;
   const controls={' ':'pause',Enter:'repeat',ArrowRight:'faster',ArrowLeft:'slower',Escape:'focus'};
   if(panel.querySelector('dialog[open]')||!controls[e.key]||e.key==='Escape'&&!document.body.classList.contains('practice-focus'))return;
   e.preventDefault();panel.querySelector('[data-'+controls[e.key]+']').click();
 });

 const micNotice=StudioUI.lesson(panel,setup);
 panel.querySelector('.setup-dialog').addEventListener('close',cancelTest);
 panel.querySelector('[data-no-mic]').onclick=()=>{
   panel.querySelector('[data-mic]').checked=false;
   begin('play');
 };
 let assignment=null,recall=null,exam=false,checking=false,hint=false,attempts=0,hits=0;
 root.AmbientLesson.offerRecall=(previous,today,isExam)=>{
   assignment=today;recall=previous;exam=isExam;recallBox.hidden=!previous;
   recallBox.querySelector('[data-recall]').textContent=isExam?'Start weekly test':'Recall yesterday · 1 min';
   recallBox.querySelector('[data-today]').hidden=true;
 };
 recallBox.querySelector('[data-recall]').onclick=()=>{
   if(!recall)return;resetRange();weekIndex=assignment.mission;
   looping=false;selectedBar=recall.focusBar??null;config=settings(recall);variation=0;checking=true;
   recallBox.querySelector('[data-today]').hidden=false;
   begin('play');
 };
 recallBox.querySelector('[data-today]').onclick=()=>root.AmbientLesson.configure(assignment);
 panel.querySelector('[data-hint]').onclick=()=>{hint=!hint;usedHint=true;paint();view.reveal(!hint);};

 const $=q=>panel.querySelector(q),speed=$('[data-speed]'),rhythm=$('[data-rhythm]'),cue=$('[data-cue]');let mode=null,variation=0,voice,click,token=0,paused=false,bass,repeats=4,round=1,results=[],firstPass=true;const listener=new root.LandingFeedback.Listener((text,kind,meta,attackMs)=>{cue.textContent=text;cue.dataset.feedback=kind;if(!meta)return;results[meta.bar]=kind;timing[meta.bar]=attackMs;if(kind==='hit'){const hit=$('[data-landing-hit]');hit.setAttribute('cx',x(meta.fret));hit.setAttribute('cy',y(meta.string));hit.setAttribute('visibility','visible');}});function redraw(){const current=registerConfig(config,octave),ns=melody(rhythm.value,variation,current);$('[data-theory]').textContent=theoryCue(harmony(config),ns);
 const toggle=$('[data-change-loop]');
 toggle.disabled=checking||!customLoop(lessonEvents(rhythm.value,variation,false,config,octave)).length;
 if(toggle.disabled)looping=false;
 toggle.textContent=looping?'Full phrase':'Loop change';toggle.setAttribute('aria-pressed',String(looping));
 const lesson=lessonForChange(config),link=$('[data-theory-lesson]');
 const gesture=$('[data-gesture]');
 gesture.hidden=checking||Number.isInteger(config.gestureDay)||!canStudyGesture(config);
 gesture.textContent=['Try blues gesture','Vary the opening','Restore phrase'][config.gesture];
 if(Number.isInteger(config.gestureDay)&&config.gestureDay!==5){
   const teaching=config.gestureDay===2?theoryLessons.enclosures:config.gestureDay===1?theoryLessons.arpeggios:lesson;
   link.href=teaching.url;link.textContent='Library lesson · '+teaching.title;
 }else if(config.gesture&&ns.some(n=>n.gesture)){
   const cell=ns.filter(n=>n.gesture);
   $('[data-theory]').textContent=cell.map(n=>names[n.midi%12]).join(' → ')+(config.gestureDay===5?'. Sing the minor pentatonic shape, then land with the chord. ':'. Touch the flat fifth briefly, then sing the landing. ')+$('[data-theory]').textContent;
   link.href='https://www.andrefludd.com/llgty-1#block-1794591816306';link.textContent='Library lesson · André Fludd’s Classic Minor';
 }else{link.href=lesson.url;link.textContent='Library lesson · '+lesson.title;}
 lowFret=current.position;scroll.innerHTML=tab(rhythm.value,0,variation,config,octave,showStaff,$('[data-expression]').value);
 if(range)scroll.querySelectorAll('[data-ambient-tab]').forEach(n=>n.classList.toggle('in-range',+n.dataset.ambientTab>=range.start&&+n.dataset.ambientTab<range.end));const chords=harmony(config);
 const boundary=selectedBar||chords.findIndex((c,i)=>i&&c.name!==chords[i-1].name);
 const road=$('.ambient-road');road.replaceChildren();
 chords.forEach((ch,i)=>{
   if(looping&&i!==boundary&&i!==boundary-1)return;
   const b=document.createElement('button');b.dataset.chord=i;b.textContent=ch.name;
   b.classList.toggle('active',i===(looping?boundary-1:0));
   b.setAttribute('aria-current',String(b.classList.contains('active')));
   b.onclick=()=>chooseBar(looping?null:i||1);
   b.title=looping?'Return to full phrase':'Loop into '+chords[i||1].name;
   road.append(b);
 });
 road.style.gridTemplateColumns='repeat('+Math.min(4,road.children.length)+',minmax(0,1fr))';
 $('[data-range]').innerHTML=StudioUI.icon('repeat')+(looping?'Full phrase':'Loop change');
 $('[data-range]').disabled=toggle.disabled;
 $('[data-theory]').textContent=selectedBar?theoryCue(chords.slice(selectedBar-1,selectedBar+1),ns.map(n=>({...n,step:n.step-(selectedBar-1)*8}))):$('[data-theory]').textContent;
 view.prepare(current,sessionEvents(false),$('[data-expression]').value,lowFret);$('[data-key]').value=config.key;paint();}
 function usesRecall(){return mode==='improvise'||mode==='play'&&(checking||$('[data-turn]').value!=='with');}
 function paint(){const memory=usesRecall();
 panel.dataset.turn=mode||'idle';panel.classList.toggle('guided-hint',hint);
 $('[data-jam]').setAttribute('aria-pressed',String(mode==='improvise'));panel.classList.toggle('memory-play',memory&&!hint);
 $('[data-hint]').hidden=!memory;$('[data-hint]').setAttribute('aria-pressed',String(hint));
 panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));const selected=bank.phraseFor(config.phraseId);
 const family=bank.phrases.filter(p=>p.style===selected.style);
 const active=family[(family.indexOf(selected)+variation)%family.length];
 $('[data-variation]').textContent=active.name+(mode?' · '+round+'/'+repeats:'');
 $('[data-reps]').textContent=mode?round+' / '+repeats:repeats+(repeats===1?' rep':' reps');
 $('[data-style]').value=selected.style;rhythm.disabled=!!selected.song;if(!mode)$('[data-phrase-turn]').textContent=config.goal||(config.customWeek&&config.gestureDay===0?'Sing your Mixing Board phrase.':gestureCues[config.gestureDay])||selected.song?.name||'';
 $('[data-position]').value=config.shape;
 $('[data-registers]').value=config.octaves;
 $('[data-width]').value=config.width;
 $('[data-pause]').innerHTML=StudioUI.icon(paused?'play':'pause');
 $('[data-pause]').disabled=!mode;
 $('[data-pause]').title=paused?'Resume playback':'Pause playback';
 $('[data-less]').disabled=repeats===1;$('[data-more]').disabled=repeats===32;
 $('[data-faster]').disabled=+speed.value>=120;$('[data-slower]').disabled=+speed.value<=30;
 $('[data-pause]').setAttribute('aria-label',paused?'Resume playback':'Pause playback');}
 function stop(){micNotice.hidden=true;view.halt();cancelTest();wake?.release();wake=null;previousNote=null;rail.getAnimations({subtree:true}).forEach(a=>a.cancel());rail.querySelector('i').style.left='0';rail.querySelector('.current')?.classList.remove('current');panel.classList.remove('recalling');token++;listener.stop();runner.stop();voice?.dispose();bass?.dispose();click?.dispose();voice=bass=click=null;mode=null;paused=false;view.reveal(false);$('[data-landing-hit]').setAttribute('visibility','hidden');paint();cue.textContent='';}
 function visual(e,d){panel.classList.toggle('recalling',e.turn==='Answer');$('[data-phrase-turn]').textContent=e.countIn?'Count in':e.turn|| (mode==='play'?(!checking&&$('[data-turn]').value==='with'?'Play with me':$('[data-mic]').checked?'Play from memory':'Play without scoring'):mode==='listen'?'Listen':'Sing from memory');const beat=e.step%8;
 rail.querySelectorAll('span').forEach((n,i)=>n.classList.toggle('current',i===beat));
 const cursor=rail.querySelector('i');
 cursor.getAnimations().forEach(a=>a.cancel());
 cursor.style.left=beat*12.5+'%';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)cursor.animate([{left:beat*12.5+'%'},{left:(beat+1)*12.5+'%'}],{duration:30000/+speed.value,fill:'forwards'});
 if(e.turn==='Listen')panel.classList.remove('memory-play');
 if(e.turn==='Answer')panel.classList.toggle('memory-play',!hint);
 if(mode==='improvise'&&!e.countIn)$('[data-phrase-turn]').textContent=['Keep the ending. Invent the beginning.','Keep the notes. Change the rhythm.','Leave two beats of space.','Answer with fewer notes.'][(round-1)%4];
 if(e.countIn){cue.textContent=String(Math.floor(e.step/2)+1);return;}if(mode!=='play'||e.step===0&&cue.textContent==='4')cue.textContent='';panel.querySelectorAll('[data-chord]').forEach(n=>{n.classList.toggle('active',+n.dataset.chord===e.bar);n.setAttribute('aria-current',+n.dataset.chord===e.bar?'true':'false');});
 view.display(e,d,(mode==='sing'||usesRecall()&&e.turn!=='Listen')&&!hint);
 panel.querySelectorAll('[data-ambient-tab]').forEach(n=>n.classList.toggle('active',e.held?.step===+n.dataset.ambientTab));$('.ambient-scroll').scrollLeft=Math.max(0,e.step*50-100);}
 const runner=new PracticePatterns.Runner({clock:()=>Tone.now()*1000,play(e,d){if(!panel.isConnected){stop();return;}const ticket=token;Tone.Draw.schedule(()=>{if(ticket===token&&!paused)visual(e,d);},Tone.now()+.018);if(e.step%2===0)click.triggerAttackRelease('C5',.025,Tone.now(),e.countIn?.3:.06);if(e.countIn)return;const scored=(looping||checking&&Number.isInteger(config.gestureDay))?(e.loopLanding&&e.landingNote):(e.step%8===0&&e.note);if(mode==='play'&&e.turn!=='Listen'&&scored&&(checking||$('[data-turn]').value!=='with'))listener.expect(scored.midi,e.chord+' → '+PracticePatterns.noteName(scored.midi),d*Math.min(scored.length,8-e.step%8),{bar:e.bar,fret:scored.fret,string:scored.string},1000*(Tone.now()-Tone.immediate()));const track=bank.tracks[config.trackId]||bank.tracks[bank.recommended(config)];
 bank.accompany(track,e,d,voice,bass);
 if(e.note&&(mode==='listen'||e.turn==='Listen'||mode==='play'&&!checking&&$('[data-turn]').value==='with'))StudioSound.lead(voice,e.note,d,$('[data-expression]').value,config.study,config.gestureDay);},onFinish(){
   if(!mode)return;
   const events=sessionEvents(false);
   const targets=events.filter(e=>e.turn!=='Listen'&&(looping||checking?e.loopLanding:e.note&&e.step%8===0));
   const clear=targets.filter(e=>['hit','adjust'].includes(results[e.bar]));
   const correct=clear.filter(e=>results[e.bar]==='hit').length;
   hits+=correct;attempts+=clear.length;
   const summary=$('[data-landing-summary]');
   const chords=harmony(config);
   const changes=GTabCoach.summarize(targets.map(e=>({...e,from:chords[e.bar-1]?.name})),results,timing,+speed.value);
   const help=mode!=='play'?'guided':!checking&&$('[data-turn]').value==='with'?'with':usedHint?'hint':checking?'memory':$('[data-turn]').value;
   allSecure=allSecure&&help==='memory'&&correct===targets.length&&changes.length>0&&changes.every(c=>c.beat==='on');
   if(!range?.end&&mode==='play'&&$('[data-mic]').checked&&help!=='with'){
     summary.hidden=false;summary.replaceChildren();
     for(const e of targets){
       const chip=document.createElement('button');
       const status=results[e.bar]||'unclear';
       chip.textContent=e.chord+' '+(status==='hit'?'✓':status==='adjust'?'↻':'?');
       const beat=GTabCoach.timing(timing[e.bar],+speed.value);
       if(status==='hit'&&beat!=='unknown')chip.textContent+=' · '+(beat==='on'?'on beat':beat);
       chip.dataset.result=status;chip.disabled=!e.bar||checking;
       chip.onclick=()=>chooseBar(e.bar);summary.append(chip);
     }
     summary.append(attempts?hits+' / '+attempts+' clear targets':'No clear pitch yet');
   }
   const duration=Math.round(events.length*30/+speed.value);
   root.PracticeHistory?.add({id:crypto.randomUUID(),at:Date.now(),seconds:duration,completed:true,curriculum:'ambient-v1',weekMission:range?.end?undefined:weekIndex,
     exercise:mode+' · '+events.filter(e=>e.step%8===0).map(e=>e.chord).join('–'),
     score:clear.length?Math.round(100*correct/clear.length):null,coverage:targets.length?Math.round(100*clear.length/targets.length):null,
     settings:{mode,tempo:+speed.value,help,hits:correct,attempts:clear.length,recall:checking,
       focusBar:selectedBar||config.focusBar||0,key:config.key,shape:registerConfig(config,octave).shape,preset:config.preset,tonality:config.mode,
       progression:chords.map(c=>c.name).join('/'),phraseId:config.phraseId,rhythm:rhythm.value,changes:JSON.stringify(changes)}});
   results=[];timing=[];firstPass=false;
   const limit=checking?Math.max(1,Math.floor((60*+speed.value/30-8)/16)):repeats;
   if(round>=limit){
     const finished=mode;stop();
     cue.textContent=checking?'Recall complete':({listen:'Next · Sing',sing:'Next · Play',play:'Next · Improvise',improvise:'Set complete'})[finished];
     if(attempts>=3&&finished==='play'&&!checking){
       const delta=allSecure?5:hits*2<attempts||changes.some(c=>c.beat==='late')?-5:0;
       const adapt=$('[data-adapt]');adapt.hidden=!delta||+speed.value+delta>120||+speed.value+delta<30;
       adapt.textContent='Try '+(+speed.value+delta)+' BPM';adapt.onclick=()=>{tempo(delta);begin('play');};
     }
     return;
   }
   round++;if(!looping&&!range)octave=(octave+1)%config.octaves;
   redraw();runner.start(sessionEvents(false),{bpm:+speed.value});
 }});
 function sessionEvents(countIn){
   const events=lessonEvents(rhythm.value,variation,countIn,config,octave);
   if(range?.end)return bank.turns(events.filter(e=>e.countIn||e.step>=range.start&&e.step<range.end),mode==='play'&&$('[data-turn]').value==='respond');
   if(looping)return bank.turns(customLoop(events),mode==='play'&&$('[data-turn]').value==='respond');
   if(checking&&Number.isInteger(config.gestureDay))return customLoop(events);
   if(checking)return events.filter(e=>e.countIn||e.bar<2);
   return bank.turns(events,mode==='play'&&$('[data-turn]').value==='respond');
 }
 async function begin(next){stop();if(marking)resetRange();usedHint=false;timing=[];allSecure=true;$('[data-adapt]').hidden=true;hint=false;attempts=0;hits=0;round=1;octave=0;results=[];firstPass=true;$('[data-landing-summary]').hidden=true;if(root.DailyPractice?.active){cue.textContent='Finish your timed session on Dashboard first.';return;}root.stopLicks?.();root.stopProgression?.();root.stopRoutine?.();root.stopMetronome?.();if(typeof audioTrack!=='undefined')audioTrack.pause();mode=next;lastTurn=next;paint();const id=++token;cue.dataset.feedback='';cue.textContent='Loading…';redraw();$('.ambient-scroll').scrollLeft=0;try{if(!range?.end&&next==='play'&&$('[data-mic]').checked&&(checking||$('[data-turn]').value!=='with')){cue.textContent='Use headphones · requesting microphone…';const [,ready]=await Promise.all([ensureTone(),listener.start().catch(error=>{
   if(error.name==='NotAllowedError'||error.name==='SecurityError')throw new Error('mic-blocked');
   throw error;
 })]);if(!ready||id!==token)return;}else await ensureTone();await StudioSound.load();if(id!==token)return;navigator.wakeLock?.request('screen').then(lock=>{if(id===token)wake=lock;else lock.release();}).catch(()=>{});
 voice=StudioSound.voice('guitar');bass=StudioSound.voice('bass');click=new Tone.Synth({oscillator:{type:'sine'},envelope:{attack:.001,decay:.02,sustain:0,release:.01}}).toDestination();runner.start(sessionEvents(true),{bpm:+speed.value});if(paused)runner.pause();}catch(e){if(id!==token)return;stop();
 if(e.message==='mic-blocked'){micNotice.hidden=false;return;}
 cue.textContent=next==='play'?(e.message||'Microphone unavailable. Try Play again.'):'Audio unavailable. Tap to retry.';cue.dataset.feedback='unclear';}}
 panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(checking&&assignment)root.AmbientLesson.configure(assignment);return mode===b.dataset.mode?stop():begin(b.dataset.mode);});$('[data-spin]').onclick=()=>{resetRange();const next=mode||'listen';const current=bank.phraseFor(config.phraseId);
 if(current.song){const tunes=bank.phrases.filter(p=>p.song);config.phraseId=tunes[(tunes.indexOf(current)+1)%tunes.length].id;variation=0;begin(next);return;}
 variation=(variation+1)%bank.phrases.filter(p=>p.style===bank.phraseFor(config.phraseId).style).length;octave=0;begin(next);};rhythm.onchange=()=>{resetRange();if(mode)begin(mode);else redraw();};function tempo(delta){speed.value=Math.max(30,Math.min(120,+speed.value+delta));$('[data-bpm]').textContent=speed.value+' BPM';runner.bpm=+speed.value;runner.setSpeed(100);paint();}$('[data-slower]').onclick=()=>tempo(-5);$('[data-faster]').onclick=()=>tempo(5);
 $('[data-key]').onchange=()=>{const next=mode;config=settings({...config,key:+$('[data-key]').value});octave=0;if(next)begin(next);else redraw();};
 $('[data-pause]').onclick=()=>{if(!mode)return;if(paused){paused=false;runner.resume();}else{paused=true;view.halt();rail.getAnimations({subtree:true}).forEach(a=>a.pause());listener.suspend();runner.pause();voice?.releaseAll?.();}paint();};let lastTurn='listen';$('[data-repeat]').onclick=()=>begin(mode||lastTurn);
 root.AmbientLesson.busy=()=>!!mode;
 root.AmbientLesson.notes=()=>melody(rhythm.value,variation,config);
 root.AmbientLesson.chords=()=>harmony(config);
 root.AmbientLesson.score=()=>tab(rhythm.value,0,variation,config,0);
 $('[data-gesture]').onclick=()=>{
   config.gesture=(config.gesture+1)%3;looping=!!config.gesture;
   if(looping)begin('listen');else{stop();redraw();}
 };
 $('[data-change-loop]').onclick=()=>{
   resetRange();if(looping){stop();looping=false;redraw();cue.textContent='Full phrase';}
   else{looping=true;begin('listen');}
 };
 function changeSetup(){stop();resetRange();variation=0;octave=0;redraw();}
 $('[data-style]').onchange=()=>{config.phraseId=bank.phrases.find(p=>p.style===$('[data-style]').value).id;changeSetup();};
 $('[data-position]').onchange=()=>{config=settings({...config,shape:$('[data-position]').value});changeSetup();};
 $('[data-width]').onchange=()=>{config.width=+$('[data-width]').value;changeSetup();};
 $('[data-registers]').onchange=()=>{config.octaves=+$('[data-registers]').value;changeSetup();};
 $('[data-expression]').onchange=changeSetup;
 $('[data-turn]').onchange=()=>{changeSetup();$('[data-mic]').disabled=$('[data-turn]').value==='with';};
 $('[data-mic]').onchange=changeSetup;
 $('[data-less]').onclick=()=>{repeats=Math.max(1,repeats-1);paint();};
 $('[data-more]').onclick=()=>{repeats=Math.min(32,repeats+1);paint();};
 root.AmbientLesson.configure=value=>{
   stop();resetRange();selectedBar=value.focusBar??value.bar??null;weekIndex=value.mission;looping=!!selectedBar||Number.isInteger(value.gestureDay);
   $('[data-expression]').value=value.expression||'Lyrical';checking=false;recallBox.hidden=true;lastTurn='listen';config=settings({...value,shape:value.shape||'E',phraseId:value.phraseId||(value.preset==='blues'?'blues-1':'triads-1')});
   octave=0;variation=0;rhythm.value=value.rhythm in bank.rhythms?value.rhythm:'lyrical';
   speed.value=Math.max(30,Math.min(120,+value.tempo||45));tempo(0);redraw();
 };redraw();paint();cleanup=stop;root.AmbientLesson.stop=stop;
 }};
 window.addEventListener('pagehide',()=>root.AmbientLesson.stop?.());document.addEventListener('visibilitychange',()=>{if(document.hidden)root.AmbientLesson.stop?.();});document.addEventListener('click',e=>{if(!e.target.closest('.ambient-lesson')&&e.target.closest('button,a,summary'))root.AmbientLesson.stop?.();},true);
})(typeof window==='undefined'?globalThis:window);
