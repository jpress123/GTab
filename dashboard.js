(function(){
const key='gtab-practice-history',removals='gtab-sync-removals';
let history=[],removed=[],undoHistory=null,storageWarning='';
try{removed=JSON.parse(localStorage.getItem(removals)||'[]');}catch{}
function markRestored(rows){
 const cleared=new Map(removed);
 return rows.map(row=>cleared.has(row.id)?{...row,restoredAt:Math.max(Date.now(),cleared.get(row.id)+1)}:row);
}
function persist(next,sync=true){
 try{
   const changes=JSON.stringify(removed);
   if(localStorage.getItem(removals)!==changes)localStorage.setItem(removals,changes);
   localStorage.setItem(key,JSON.stringify(next));storageWarning='';
   if(sync)window.DeviceSync?.changed();
   return true;
 }catch{storageWarning='Could not save. Download a backup before closing.';return false;}}
try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(data))history=data.map(s=>SessionData.validateSession(s));}catch{}
function render(){const host=document.getElementById('progress-dashboard');if(!host)return;
 const expanded=host.querySelector('#optional-week')?.open;
 host.innerHTML='<div id="song-progress"></div><details class="history-tools" id="optional-week"><summary>Weekly routines</summary><div id="dashboard-phrase"></div><div id="weekly-home"></div></details><details class="history-tools"><summary>Timed sessions</summary><div id="paired-home"></div></details><details class="history-tools"><summary>Progress & history</summary><div id="session-list"></div></details><details class="history-tools"><summary>Backup & restore</summary><button class="bak-btn small" id="history-export">Download backup</button><label class="bak-btn small">Restore backup<input id="history-import" type="file" accept="application/json,.json"></label><p id="history-message" role="status"></p><button class="bak-btn small red" id="history-undo" hidden>Undo clear</button><button class="bak-btn small red" id="history-clear">Clear history</button></details><details class="history-tools"><summary>Free practice</summary><p class="notation-help">Explore without changing this week’s assignment. Free takes do not unlock the weekly path.</p><button class="bak-btn small" id="dashboard-continue">Open Mixing Board</button></details>';
 if(expanded)document.getElementById('optional-week').open=true;
 window.Songbook?.refresh();
 window.DeviceSync?.mount(host);
 WeeklyPractice.mount(document.getElementById('weekly-home'));const phrase=document.querySelector('#weekly-home .weekly-habits');if(phrase){phrase.open=true;document.getElementById('dashboard-phrase').append(phrase);}DailyPractice.mount(document.getElementById('paired-home'));
 const list=document.getElementById('session-list');if(!history.length)list.textContent='Your first bridge starts this week.';
 history.slice().reverse().forEach(s=>{const row=document.createElement('p');row.className='session-row';row.textContent=new Date(s.at).toLocaleDateString()+' · '+(s.sessionKind||s.exercise||'Free practice')+' · '+Math.round(s.seconds/6)/10+' min · '+(s.completed?'Complete':'In progress')+(s.bridgePassed?' · ★ Bridge badge':'')+(s.reflection?' · '+s.reflection:'');list.append(row);});
 document.getElementById('dashboard-continue').onclick=()=>document.getElementById('nav-prog').click();
 document.getElementById('history-clear').hidden=!history.length;document.getElementById('history-clear').onclick=()=>{if(window.DeviceSync?.paired&&!confirm('Clear these sessions on all paired devices? You can undo here.'))return;
   const before=removed,deleted=new Map(removed);
   for(const row of history)deleted.set(row.id,Math.max(Date.now(),row.restoredAt+1));
   removed=[...deleted];
   if(!persist([])){removed=before;document.getElementById('history-message').textContent=storageWarning;return;}
   undoHistory=history.slice();history=[];render();};
 document.getElementById('history-undo').hidden=!undoHistory;document.getElementById('history-undo').onclick=()=>{history=SessionData.merge(history,markRestored(undoHistory||[]));undoHistory=null;persist(history);render();};
 document.getElementById('history-message').textContent=storageWarning;
 document.getElementById('history-export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({format:'gtab-practice',version:1,sessions:history},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gtab-practice-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);};
 document.getElementById('history-import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5000000)throw Error('Backup exceeds 5 MB.');const imported=SessionData.parseBackup(await file.text());const next=SessionData.merge(history,markRestored(imported));if(!persist(next))throw Error(storageWarning);history=next;render();}catch(error){document.getElementById('history-message').textContent=error.message;}};
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&window.WeeklyPractice&&window.AmbientLesson?.configure&&!window.DailyPractice?.active){
   const date=new Date().toDateString();
   if(date!==loadedDate){loadedDate=date;render();WeeklyPractice.loadToday();}
 }
});
let loadedDate=new Date().toDateString();
window.PracticeHistory={
 syncState(){return {version:1,week:WeeklyPractice.syncState(),sessions:history,removed};},
 acceptSync(next){
   const scheduleChanged=!GTabSyncModel.equal(next.week,WeeklyPractice.syncState());
   const before=removed;
   removed=next.removed;
   if(!persist(next.sessions,false)){removed=before;throw Error('storage');}
   history=next.sessions;
   if(scheduleChanged)WeeklyPractice.applySchedule(next.week);
   render();
   if(scheduleChanged)WeeklyPractice.loadToday();
 },
 get sessions(){return history.slice();},refresh:render,passBridge(id){const row=history.find(s=>s.id===id);if(row&&WeeklyModel.evidence(history,row.weekMission).ready){row.bridgePassed=true;persist(history);render();}},reflect(id,text){const row=history.find(s=>s.id===id);if(row){row.reflection=String(text).slice(0,400);row.reflectionAt=Math.max(Date.now(),row.reflectionAt+1);persist(history);render();}},add(session){const saved=SessionData.validateSession(session);history=SessionData.merge(history,[saved]);
 if(saved.curriculum==='ambient-v1'&&Number.isInteger(saved.weekMission)&&saved.settings.mode==='play'&&GTabCoach.review(history,saved.weekMission).mastered)saved.bridgePassed=true;
 persist(history);render();}};
document.addEventListener('DOMContentLoaded',()=>{
 const home=document.getElementById('import-screen'),existing=Array.from(home.children);const dash=document.createElement('section');dash.id='progress-dashboard';home.prepend(dash);
 const more=document.createElement('details');more.className='home-import';more.innerHTML='<summary>Import a track or browse studies</summary>';existing.forEach(n=>more.append(n));document.getElementById('prog-screen').append(more);AmbientLesson.mount(document.getElementById('lesson-home'));render();
 const grid=document.querySelector('#prog-screen > .prog-grid');const advanced=document.createElement('details');advanced.className='advanced-tools';advanced.innerHTML='<summary>Explore custom progressions</summary>';grid.before(advanced);advanced.append(grid);
 const routine=document.querySelector('.routine-panel');const controls=routine.querySelector('.teaching-controls');const aids=document.createElement('details');aids.className='advanced-tools';aids.innerHTML='<summary>Notation & learning aids</summary>';controls.before(aids);aids.append(controls);
});
})();

/* Four workspaces: guided playing, planning, composing, and reusable source audio. */
(function(root){
const presets=[['minor','Am · F · C · G',9],['classic','C · F · G · C',0],['blues','A7 · D7 · E7',9],['andalusian','Am · G · F · E',9],['sevenths','Dm7 · G7 · Cmaj7',0]];
const types=['triads','arpeggios','pentatonic','scales'];
function validDraft(d){return d&&presets.some(p=>p[0]===d.preset)&&(!d.type||types.includes(d.type))&&(!d.caged||['C','A','G','E','D'].includes(d.caged))&&(d.key===undefined||Number.isInteger(d.key)&&d.key>=0&&d.key<12)&&(d.octaves===undefined||[1,2,3].includes(d.octaves))&&Number.isFinite(d.tempo)&&d.tempo>=30&&d.tempo<=120&&(!d.sourceId||(typeof d.sourceId==='string'&&d.sourceId.length<=500));}
root.WorkspaceModel={validDraft};
if(typeof document==='undefined')return;
document.addEventListener('DOMContentLoaded',()=>{
 const $=id=>document.getElementById(id),mix=$('prog-screen'),library=$('export-screen'),routine=document.querySelector('.routine-panel');
 // Preserve the original track player and export handlers in Library.
 const oldExports=Array.from(library.children),downloads=document.createElement('details');downloads.className='workspace-details';downloads.innerHTML='<summary>Downloads & export</summary>';oldExports.forEach(n=>downloads.append(n));library.append(downloads);
 const track=$('practice-screen');track.classList.remove('screen');track.classList.add('library-track');const trackPanel=document.createElement('details');trackPanel.className='workspace-details';trackPanel.innerHTML='<summary>Track player & stem separation</summary>';trackPanel.append(track);library.append(trackPanel);const studies=document.createElement('details');studies.className='workspace-details';studies.innerHTML='<summary>Reference studies & lick patterns</summary>';for(const n of [document.getElementById('tab-view'),document.getElementById('pattern-panel'),track.querySelector('.prac-right')])if(n)studies.append(n);track.append(studies);
 $('custom-lesson').append(routine);$('return-guided').onclick=()=>{$('custom-lesson').hidden=true;$('lesson-home').hidden=false;$('return-guided').hidden=true;root.stopRoutine();};
 const title=document.createElement('div');title.className='workspace-title';title.innerHTML='<h1>Mixing Board</h1><div id="draft-chords" aria-label="Selected progression"></div>';mix.prepend(title);
 const board=document.createElement('section');board.className='routine-console';board.innerHTML=`<div class="console-strip"><h3 data-number="01">Progression</h3><div class="console-pads" data-preset-pads>${presets.map(p=>`<button data-draft-preset="${p[0]}">${p[1]}</button>`).join('')}</div></div><div class="console-strip"><h3 data-number="02">Key</h3><select id="draft-key" aria-label="Mixing Board key">${['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'].map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select><select id="draft-mode" aria-label="Key quality"><option value="major">Major</option><option value="minor">Minor</option></select></div><div class="console-strip"><h3 data-number="03">Octaves</h3><div class="console-pads">${[1,2,3].map(n=>`<button data-draft-octaves="${n}" aria-label="${n} ${n===1?'octave':'octaves'}">${n}</button>`).join('')}</div></div><div class="console-strip"><h3 data-number="04">Tempo</h3><button id="draft-down" aria-label="Decrease board tempo">−</button><output id="draft-bpm">45 BPM</output><button id="draft-up" aria-label="Increase board tempo">+</button><input id="draft-tempo" type="range" aria-label="Draft tempo" min="30" max="120" step="5" value="45"></div><div class="console-source"><h3>Library source</h3><p id="mix-source-name"></p><audio id="mix-source-audio" controls hidden></audio><button class="bak-btn small" id="mix-library">Choose from Library</button></div><div class="console-master"><button class="bak-btn" id="draft-practice">Open in Practice</button><button class="bak-btn small" id="draft-save">Save weekly draft</button><p id="draft-status" role="status"></p></div>`;title.after(board);
 let draft={preset:'minor',key:9,octaves:2,tempo:45};try{const d=JSON.parse(localStorage.getItem('gtab-mixing-draft'));if(validDraft(d)){draft={...d,key:d.key??presets.find(p=>p[0]===d.preset)[2],octaves:d.octaves||1};}}catch{}
 draft.mode||=(['minor','andalusian'].includes(draft.preset)?'minor':'major');
 $('draft-mode').onchange=()=>{draft.mode=$('draft-mode').value;paint();};
 for(const [id,delta] of [['draft-up',5],['draft-down',-5]])$(id).onclick=()=>{draft.tempo=Math.max(30,Math.min(120,draft.tempo+delta));paint();};
 function paint(){
   const chords=root.AmbientLessonModel.harmony(draft);
   $('draft-chords').replaceChildren(...chords.map(c=>{
     const chip=document.createElement('span');chip.textContent=c.name;return chip;
   }));
   $('draft-mode').value=draft.mode;for(const field of ['preset','octaves'])board.querySelectorAll('[data-draft-'+field+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset['draft'+field[0].toUpperCase()+field.slice(1)]===String(draft[field]))));$('draft-key').value=draft.key;board.querySelectorAll('[data-draft-preset]').forEach(b=>{const minor=$('draft-mode').value==='minor';
 const labels=minor?['i · ♭VI · ♭III · ♭VII','i · iv · V · i','12-bar minor blues · i7 / iv7 / v7','i · ♭VII · ♭VI · V','iiø7 · V7 · i7']:['I · vi · IV · V','I · IV · V · I','12-bar blues · I7 / IV7 / V7','I · vii° · vi · V','ii7 · V7 · Imaj7'];
 b.textContent=labels[presets.findIndex(p=>p[0]===b.dataset.draftPreset)];});$('draft-tempo').value=draft.tempo;$('draft-bpm').textContent=draft.tempo+' BPM';}
 board.querySelectorAll('[data-draft-preset],[data-draft-octaves]').forEach(b=>b.onclick=()=>{for(const f of ['preset','octaves']){const value=b.dataset['draft'+f[0].toUpperCase()+f.slice(1)];if(value)draft[f]=f==='octaves'?+value:value;}paint();});$('draft-key').onchange=()=>{draft.key=+$('draft-key').value;paint();};$('draft-tempo').oninput=()=>{draft.tempo=+$('draft-tempo').value;paint();};paint();
 $('draft-save').onclick=()=>{try{localStorage.setItem('gtab-mixing-draft',JSON.stringify(draft));$('draft-status').textContent='Weekly draft saved. Send it to Practice when ready.';}catch{$('draft-status').textContent='Could not save this draft in browser storage.';}};
 $('draft-practice').onclick=()=>{if(root.DailyPractice?.active){$('draft-status').textContent='Finish your saved timed session before opening a new routine.';return;}root.AmbientLesson.configure(draft);$('lesson-home').hidden=false;$('custom-lesson').hidden=true;$('return-guided').hidden=true;$('nav-practice').click();};
 $('mix-library').onclick=()=>$('nav-export').click();
 // Explicitly open the advanced timed session in Practice instead of hiding it in the console.
 root.PracticeWorkspace={showTimed(){root.AmbientLesson.stop?.();$('lesson-home').hidden=true;$('custom-lesson').hidden=false;$('return-guided').hidden=false;$('nav-practice').click();}};
 const shelf=document.createElement('section');shelf.className='library-shelf';shelf.innerHTML='<div class="workspace-title"><h1>Library</h1></div><div class="library-import"><button class="bak-btn" id="library-backing">Import backing track</button><button class="bak-btn" id="library-lick">Import audio lick</button><input id="library-file" type="file" accept=".mp3,.wav,.m4a,.flac,.ogg" hidden></div><p id="library-status" role="status">Audio stays on this device. Keep a separate backup.</p><div id="library-items"></div>';library.prepend(shelf);
 if(['localhost','127.0.0.1'].includes(location.hostname)){
   fetch('/api/soloing-books').then(response=>response.json()).then(books=>{
     if(!books.length)return;
     const panel=document.createElement('details');
     panel.className='workspace-details';
     panel.innerHTML='<summary>Guitar Soloing Pro</summary><label>Book <select data-book></select></label> <label>Track <select data-track></select></label><audio controls preload="none"></audio>';
     const book=panel.querySelector('[data-book]'), track=panel.querySelector('[data-track]'), player=panel.querySelector('audio');
     books.forEach(b=>book.add(new Option('Book '+b.number,b.number)));
     function load(){player.src='/api/soloing-books/'+book.value+'/'+encodeURIComponent(track.value);}
     function selectBook(){const current=books.find(b=>String(b.number)===book.value);
       track.replaceChildren(...current.tracks.map(name=>new Option(name.replace(/\.mp3$/i,'').replaceAll('-',' '),name)));load();}
     book.onchange=selectBook;track.onchange=load;selectBook();
     document.querySelector('#nav-export').parentElement.addEventListener('click',e=>{if(e.target.closest('[data-screen]')?.id!=='nav-export')player.pause();});
     panel.ontoggle=()=>{if(!panel.open)player.pause();};
     shelf.querySelector('.library-import').before(panel);
   }).catch(()=>{});
 }
 if(!['localhost','127.0.0.1'].includes(location.hostname))root.mountPrivateBooks(shelf);
 const generate=document.createElement('button');
 generate.className='bak-btn primary';generate.innerHTML=StudioUI.icon('calendar')+'Generate my week';
 $('draft-practice').before(generate);
 generate.onclick=()=>{
   if(root.DailyPractice.active){$('draft-status').textContent='Finish the timed session first.';return;}
   if(root.PhraseBank.phraseFor(draft.phraseId).song){$('draft-status').textContent='Choose Open in Practice for a standard, or a motif for your week.';return;}
   try{
     WeeklyPractice.savePlan(draft);
   }catch{$('draft-status').textContent='Could not save this week.';return;}
   PracticeHistory.refresh();WeeklyPractice.loadToday();$('nav-import').click();$('optional-week').open=true;
 };
 root.mountStudyShelf(shelf);
 root.WeeklyPractice.loadToday();
 root.mountPhraseLibrary({shelf,board,draft,paint,send:()=>$('draft-practice').click(),goMix:()=>$('nav-prog').click()});
 let pendingKind='backing',sourceURL=null;const db=new Promise((resolve,reject)=>{const r=indexedDB.open('gtab-audio-library',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function all(){const d=await db;return new Promise((resolve,reject)=>{const r=d.transaction('audio').objectStore('audio').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function put(row){const d=await db;return new Promise((resolve,reject)=>{const t=d.transaction('audio','readwrite');t.objectStore('audio').put(row);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}
 function useSource(row,navigate=true){draft.sourceId=row.id;if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=URL.createObjectURL(row.file);$('mix-source-audio').src=sourceURL;$('mix-source-audio').hidden=false;$('mix-source-name').textContent=row.name+' · inspiration source (not automatically transcribed)';if(navigate)$('nav-prog').click();}
 async function draw(){const rows=await all(),host=$('library-items');if(!sourceURL&&draft.sourceId){const source=rows.find(r=>r.id===draft.sourceId);if(source)useSource(source,false);}host.replaceChildren();if(!rows.length){host.textContent='Your imported tracks and licks will appear here.';return;}rows.sort((a,b)=>b.at-a.at).forEach(row=>{const card=document.createElement('article');card.className='library-audio-card';const heading=document.createElement('h3'),meta=document.createElement('p'),open=document.createElement('button'),send=document.createElement('button'),download=document.createElement('button');heading.textContent=row.name;meta.textContent=(row.kind==='lick'?'Audio lick':'Backing track')+' · '+(row.file.size/1048576).toFixed(1)+' MB';open.className=send.className=download.className='bak-btn small';open.textContent='Open / separate';send.textContent='Use in Mixing Board';download.textContent='Download';open.onclick=()=>{pendingKind=row.kind;loadAudio(new File([row.file],row.name,{type:row.file.type,lastModified:row.modified}));};send.onclick=()=>useSource(row);download.onclick=()=>downloadFile(row.name,row.file);card.append(heading,meta,open,send,download);host.append(card);});}
 root.LibraryWorkspace={all,async addRecording(file){
   const row={id:file.name+'|'+file.size+'|'+file.lastModified,name:file.name,modified:file.lastModified,file,kind:'backing',at:Date.now()};
   await put(row);await draw();return row;
 },showTrack(){trackPanel.open=true;},async remember(file){try{await put({id:file.name+'|'+file.size+'|'+file.lastModified,name:file.name,modified:file.lastModified,file,kind:pendingKind,at:Date.now()});$('library-status').textContent='Saved to your Library on this device.';await draw();}catch{$('library-status').textContent='Audio is loaded, but browser storage could not save it. Keep the original file.';}finally{pendingKind='backing';}}};
 $('library-backing').onclick=()=>{pendingKind='backing';$('library-file').click();};$('library-lick').onclick=()=>{pendingKind='lick';$('library-file').click();};$('library-file').onchange=()=>{const file=$('library-file').files[0];if(file)loadAudio(file);$('library-file').value='';};draw().catch(()=>{$('library-status').textContent='Browser storage unavailable. You can still load tracks in the Mixing Board.';});
});
})(typeof window==='undefined'?globalThis:window);
