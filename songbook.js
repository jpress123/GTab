/* One song, one section, one self-assessed task at a time. */
(function(root){
'use strict';
const M=SongStudy,cover=SongArt.cover,icon=StudioUI.icon,total=M.stepNames.length;
const byId=id=>document.getElementById(id);
const storage={
 get(k){try{return localStorage.getItem('gtab-song-'+k);}catch{return null;}},
 set(k,v){try{localStorage.setItem('gtab-song-'+k,v);}catch{}}
};
let host,song,step,index,landing,high,started,releaseRecording,voice,token=0,elapsed=0;
const arrow='<svg class="next-icon" aria-hidden="true" viewBox="0 0 20 20"><path d="m7 4 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const getProgress=s=>M.progress(PracticeHistory.sessions,s.id);
function recent(){
 const last=PracticeHistory.sessions.filter(r=>r.curriculum==='song-v1').at(-1);
 return M.find(storage.get('selection'))||M.find(last?.settings.songId)||M.songs[0];
}
function action(p,chosen){return p.count===total?'Review study':p.count||chosen?'Continue study':'Start study';}
function selectedStudy(s){return M.inKey(s.id,storage.get(s.id+'-key'));}
function info(s){return s.style+' · '+selectedStudy(s).key;}
function openButtons(parent){
 parent.querySelectorAll('[data-song]').forEach(b=>b.onclick=()=>openStudy(M.find(b.dataset.song)));
}
function home(){
 leave();
 const s=recent(),p=getProgress(s),chosen=storage.get('selection')===s.id;
 host.innerHTML='<section class="song-home"><div class="song-hero"><div class="hero-copy">'+
   '<div class="song-label">'+(p.count===total?'Study complete':chosen||p.count?'Your current song':'Suggested first song')+'</div>'+
   '<h1>'+s.title+'</h1><p>'+info(s)+' · '+s.section+'</p>'+
   '<button class="song-go" data-song="'+s.id+'">'+action(p,chosen)+arrow+'</button>'+
   (p.count?'<span class="song-tally">'+p.count+' / '+total+' done</span>':'')+'</div>'+
   '<div class="song-album" aria-hidden="true"><div class="vinyl"></div>'+cover(s)+'</div></div>'+
   '<h2>More songs</h2><div class="song-grid">'+M.songs.filter(t=>t!==s).map(t=>{
     const n=getProgress(t).count;
     return '<button class="song-tile" data-song="'+t.id+'">'+cover(t)+'<span><b>'+t.title+'</b><small>'+info(t)+'</small></span>'+
       (n?'<em>'+(n===total?'✓':n+'/'+total)+'</em>':arrow)+'</button>';
   }).join('')+'</div></section>';
 openButtons(host);host.scrollTop=0;
}
function refresh(){
 const dash=byId('song-progress');
 if(!dash)return;
 const s=recent(),p=getProgress(s);
 dash.innerHTML='<div class="song-status">'+cover(s)+'<div><h2>'+s.title+'</h2><p>'+p.count+' of '+total+' steps complete</p>'+
  '<progress aria-label="Study progress" value="'+p.count+'" max="'+total+'"></progress></div>'+
  '<button class="song-go" data-song="'+s.id+'">'+action(p,storage.get('selection')===s.id)+arrow+'</button></div>';
 openButtons(dash);
 if(!host)return;
 if(host.querySelector('.song-home')&&host.classList.contains('active'))home();
 if(song)updateCount();
}
function silence(){
 token++;
 voice?.dispose();voice=null;
}
function leave(){
 silence();releaseRecording?.();releaseRecording=null;song=null;
 if(host)host.replaceChildren();
}
async function audition(notes,spread=false){
 silence();
 const task=token;
 try{
   await ensureTone();
   if(task!==token)return;
   voice=StudioSound.voice('guitar');
   const time=Tone.now()+.02;
   notes.forEach((n,i)=>voice.triggerAttackRelease(Tone.Frequency(n.midi,'midi').toNote(),spread ? .8 : 1.6,time+i*(spread ? .52 : .012),notes.length===1 ? .85 : .64));
 }catch{if(task===token)showToast('Could not start the guitar. Tap the chord to try again.');}
}
function openStudy(target){
 leave();showScreen('song-screen');song=selectedStudy(target);
 storage.set('selection',song.id);
 host.innerHTML='<section class="song-lesson"><header class="study-heading">'+
   '<button id="change-song" aria-label="Back to songbook">'+arrow+'</button>'+cover(song)+
   '<div><h1>'+song.title+'</h1><p>'+song.section+'</p></div>'+
   '<select id="study-key" aria-label="Song key"></select>'+
   '<button id="view-checklist" aria-haspopup="dialog"></button></header>'+
   '<section class="study-card"><div id="study-task"></div><div id="song-reference"></div>'+
   '<footer id="study-controls"></footer></section>'+
   '<dialog id="study-list" aria-labelledby="study-list-title"></dialog></section>';
 byId('change-song').onclick=home;byId('view-checklist').onclick=checklist;
 const selector=byId('study-key');
 for(const key of M.keyOptions(song))selector.add(new Option(key,key,false,key===song.key));
 selector.onchange=()=>{
   silence();
   song=M.inKey(song.id,selector.value);
   storage.set(song.id+'-key',song.key);
   renderTask();
 };
 releaseRecording=SongRecording.mount(byId('song-reference'),song);
 const progress=getProgress(song),pos=Number(storage.get(song.id+'-step')??-1);
 high=storage.get(song.id+'-upper')==='true';
 begin(Number.isInteger(pos)&&pos>=0&&pos<total&&!progress.completed.has(pos)?pos:progress.next);
 refresh();
}
function updateCount(){
 const p=getProgress(song);
 byId('view-checklist').innerHTML='Checklist <span>'+p.count+'/'+total+'</span>';
}
function checklist(){
 const el=byId('study-list'),p=getProgress(song);
 el.innerHTML='<div><h2 id="study-list-title">'+song.title+'</h2><button aria-label="Close checklist">'+icon('close')+'</button></div>'+
 M.phases.map((phase,i)=>'<section><h3 class="song-label">'+phase+'</h3>'+
   M.stepNames.slice(3*i,3*i+3).map((title,j)=>{
     const n=3*i+j;
     return '<button data-jump="'+n+'" '+(n===step?'aria-current="step"':'')+'><span class="'+(p.completed.has(n)?'done':'')+'">'+
       (p.completed.has(n)?'<span aria-label="Completed">✓</span>':n+1)+'</span>'+title+'</button>';
   }).join('')+'</section>').join('');
 el.querySelector('button').onclick=()=>el.close();
 el.querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>{el.close();begin(+btn.dataset.jump);});
 el.showModal();
}
function begin(n){
 silence();
 step=n;elapsed=0;landing=false;index=n===7&&song.id==='autumn'?1:0;started=performance.now();
 storage.set(song.id+'-step',n);renderTask();updateCount();host.scrollTop=0;
}
function board(shape,target){
 const low=Math.min(...shape.map(n=>n.fret)),max=Math.max(...shape.map(n=>n.fret));
 const first=Math.max(1,Math.floor((low+max)/2)-2);
 const frets=Array.from({length:5},(_,i)=>first+i);
 return '<div class="song-neck"><div class="fret-guide"><i></i>'+frets.map(f=>'<i>'+f+'</i>').join('')+'</div>'+
 shape.slice().reverse().map(n=>'<div class="song-string"><b>'+n.string+'</b>'+frets.map(f=>
   '<i>'+(n.fret===f?'<button '+(n===target?'class="target-note" ':'')+'data-midi="'+n.midi+'" aria-label="Play '+n.name+', '+n.string+' string, fret '+f+', interval '+n.role+'">'+n.name+'<small>'+n.role+'</small></button>':'')+'</i>'
 ).join('')+'</div>').join('')+'</div>';
}
function extras(task){
 const {c,b,from,to,shape}=task;
 function note(label,midi){return '<button data-midi="'+midi+'">'+icon('play')+label+'</button>';}
 if(step===4)return '<span>'+c.name+' &nbsp; '+c.formula.map(d=>M.degree[d]).join(' · ')+' &nbsp; / &nbsp; '+c.tones.join(' · ')+'</span>';
 if(step===5||step===8){
   const name=step===5?song.hold:c.color;
   const pitch=M.pc(name),root=step===5?60:shape[1].midi-5;
   return note(name+' · '+M.interval(c,pitch)+' on '+c.name,root+(pitch-root%12+12)%12);
 }
 if(step===6)return '<button id="pick-chord">'+icon('play')+'Hear arpeggio</button>';
 if(step===7)return [[from,c],[to,b]].map(([n,ch],i)=>'<button data-land="'+i+'" aria-pressed="'+(landing===!!i)+'">'+icon('play')+n.name+' on '+ch.name+' · '+n.string+n.fret+'</button>').join(' → ');
 if(step===11)return '<button data-song="'+song.transfer+'">Try '+M.find(song.transfer).title+arrow+'</button>';
 return '';
}
function renderTask(){
 const t=M.prompt(song,step,index,high),extra=extras(t),box=byId('study-task');
 const active=step===7&&landing?t.next:t.index;
 const shape=step===7&&landing?M.voicings(song,high)[t.next]:t.shape;
 const target=step===7?shape.find(n=>n.midi===(landing?t.to:t.from).midi):null;
 box.innerHTML='<div class="task-copy" aria-live="polite"><div class="song-label">'+t.phase+' &nbsp; · &nbsp; Step '+(step+1)+' of '+total+'</div>'+
   (step?'<h2>'+t.title+'</h2>':'')+(t.text?'<p>'+t.text+'</p>':'')+'</div>'+
   '<div class="chord-row" aria-label="Tap a chord to hear it">'+song.chords.map((ch,i)=>
     '<button data-chord="'+i+'" aria-pressed="'+(active===i)+'">'+icon('play')+'<b>'+ch.name+'</b><small>'+ch.number+'</small></button>').join('')+'</div>'+
   '<div class="neck-heading"><b>'+song.chords[active].name+' <span>· Tap to hear each note</span></b><button id="shift-neck">'+(high?'Lower position':'Higher position')+'</button></div>'+
   board(shape,target)+(extra?'<div class="task-extra">'+extra+'</div>':'');
 box.querySelectorAll('[data-chord]').forEach(btn=>btn.onclick=()=>{
   const choice=+btn.dataset.chord;
   index=M.prompt(song,step,choice,high).index;
   landing=index!==choice;
   audition(M.voicings(song,high)[choice]);
   renderTask();
   box.querySelector('[data-chord="'+choice+'"]').focus({preventScroll:true});
 });
 box.querySelectorAll('[data-land]').forEach(btn=>btn.onclick=()=>{
   landing=btn.dataset.land==='1';audition([landing?t.to:t.from]);renderTask();
   box.querySelector('[data-land="'+Number(landing)+'"]').focus({preventScroll:true});
 });
 box.querySelectorAll('[data-midi]').forEach(btn=>btn.onclick=()=>audition([{midi:+btn.dataset.midi}]));
 byId('shift-neck').onclick=()=>{silence();high=!high;storage.set(song.id+'-upper',high);renderTask();byId('shift-neck').focus({preventScroll:true});};
 if(byId('pick-chord'))byId('pick-chord').onclick=()=>audition(t.shape,true);
 openButtons(box);
 const done=getProgress(song).completed.has(step);
 byId('study-controls').innerHTML='<button id="step-back">'+(step?'Previous':'Songbook')+'</button>'+
   (done?'<button id="undo-step">Reopen step</button>':'')+
   '<button class="song-go" id="step-done">'+(done?'Next':step===total-1?'Mark done':'Done & next')+arrow+'</button>';
 byId('step-back').onclick=()=>step?begin(step-1):home();
 if(done)byId('undo-step').onclick=()=>{saveStep(false);begin(step);};
 byId('step-done').onclick=()=>{
   if(!getProgress(song).completed.has(step))saveStep(true);
   const p=getProgress(song);
   if(p.count===total&&(step===total-1||!done))return finish();
   const next=M.stepNames.findIndex((_,n)=>n>step&&!p.completed.has(n));
   begin(done&&step<total-1?step+1:next<0?p.next:next);
 };
}
function saveStep(completed){
 const at=Date.now();
 PracticeHistory.add({id:crypto.randomUUID?.()||'song-'+at+'-'+song.id+'-'+step,at,curriculum:'song-v1',seconds:completed?Math.min(86400,Math.round((elapsed+performance.now()-started)/1000)):0,
   completed,exercise:song.title+' · '+M.stepNames[step],settings:{songId:song.id,studyStep:step,mode:'song-study',key:song.key}});
}
function finish(){
 silence();releaseRecording?.();releaseRecording=null;
 const target=M.find(song.transfer);
 host.innerHTML='<section class="study-finish">'+cover(song)+'<div class="song-label">12 of 12 steps complete</div><h1>'+song.title+
   '</h1><p>'+song.idea+'</p><button class="song-go" data-song="'+target.id+'">Try '+target.title+arrow+'</button><button id="all-songs">Songbook</button></section>';
 openButtons(host);byId('all-songs').onclick=home;song=null;host.scrollTop=0;
}
document.addEventListener('DOMContentLoaded',()=>{
 host=byId('song-screen');
 byId('nav-songs').addEventListener('click',home);
 byId('nav-import').addEventListener('click',refresh);
 const tools=document.querySelector('.tools-nav');
 document.addEventListener('click',e=>{if(!tools.contains(e.target))tools.open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tools.open){tools.open=false;tools.querySelector('summary').focus();}});
 document.addEventListener('visibilitychange',()=>{if(!song)return;
   if(document.hidden){elapsed+=performance.now()-started;silence();host.querySelector('audio')?.pause();}
   else started=performance.now();});
 home();
});
root.Songbook={leave,refresh};
})(window);
