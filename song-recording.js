/* Reference audio stays in the existing local Library. Only checklist entries sync. */
(function(root){
'use strict';
const stamp=t=>Math.floor(t/60)+':'+(Math.floor(t)%60+'').padStart(2,'0');
function mount(host,song){
 const key='gtab-reference-'+song.id;
 let prefs={},rows=[],url,frame,dead=false;
 try{prefs=JSON.parse(localStorage.getItem(key))||{};}catch{}
 host.innerHTML='<div class="ref-source"><span>'+StudioUI.icon('listen')+'<strong>Your recording</strong></span>'+
   '<select aria-label="Choose from Library" hidden></select><input type="file" accept="audio/*,.m4a,.mp3,.wav,.aif,.aiff" hidden>'+
   '<button data-file>Add audio</button><button data-detach hidden>Unlink</button></div>'+
   '<div class="ref-controls" hidden><audio controls preload="metadata" playsinline></audio>'+
   '<select aria-label="Playback speed"><option value="1">1×</option><option value=".85">0.85×</option><option value=".75">0.75×</option><option value=".5">0.5×</option></select>'+
   '<button data-a title="Set loop start at the playhead">Set A</button><button data-b title="Set loop end at the playhead">Set B</button><button data-clear hidden>Clear loop</button></div>'+
   '<small role="status"></small>';
 const $=q=>host.querySelector(q),audio=$('audio'),controls=$('.ref-controls'),list=$('select'),rate=$('.ref-controls select'),message=$('small');
 function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch{message.textContent='Audio settings will last for this session.';}}
 function marks(){
   $('[data-a]').textContent=prefs.a==null?'Set A':'A · '+stamp(prefs.a);
   $('[data-b]').textContent=prefs.b==null?'Set B':'B · '+stamp(prefs.b);
   $('[data-clear]').hidden=prefs.a==null;
 }
 function detach(){
   audio.pause();cancelAnimationFrame(frame);audio.removeAttribute('src');audio.load();
   if(url)URL.revokeObjectURL(url);
   url=null;controls.hidden=true;$('[data-detach]').hidden=true;
   $('strong').textContent='Your recording';list.value='';message.textContent='';
 }
 function attach(row){
   if(dead)return;
   detach();
   if(prefs.id!==row?.id)prefs=row?{id:row.id}:{};
   save();
   if(!row)return;
   url=URL.createObjectURL(row.file);audio.src=url;
   list.value=row.id;controls.hidden=false;$('[data-detach]').hidden=false;
   $('strong').textContent=row.name;rate.value=String(prefs.rate||1).replace(/^0\./,'.');
   audio.defaultPlaybackRate=audio.playbackRate=Number(rate.value)||1;
   audio.preservesPitch=true;marks();
 }
 function options(){
   list.replaceChildren(new Option('From Library',''));
   for(const r of rows)list.add(new Option(r.name,r.id));
   list.hidden=!rows.length;list.value=prefs.id||'';
 }
 list.onchange=()=>{if(list.value)attach(rows.find(r=>r.id===list.value));else list.value=prefs.id||'';};
 $('[data-file]').onclick=()=>$('input').click();
 $('[data-detach]').onclick=()=>attach(null);
 $('input').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;e.target.value='';
   try{
     const row=await LibraryWorkspace.addRecording(file);
     if(dead)return;
     rows=[row,...rows.filter(r=>r.id!==row.id)];options();attach(row);
   }catch{
     attach({file,name:file.name,id:'temporary'});
     message.textContent='Storage unavailable. You can still listen during this visit.';
   }
 };
 rate.onchange=()=>{audio.playbackRate=prefs.rate=Number(rate.value);save();};
 $('[data-a]').onclick=()=>{
   prefs.a=audio.currentTime;delete prefs.b;marks();save();
   message.textContent='Play to the end of the section, then tap Set B.';
 };
 $('[data-b]').onclick=()=>{
   prefs.a??=0;
   if(audio.currentTime<prefs.a+.3){message.textContent='Move the playhead past A first.';return;}
   prefs.b=audio.currentTime;audio.currentTime=prefs.a;marks();save();message.textContent='Loop on';
 };
 $('[data-clear]').onclick=()=>{delete prefs.a;delete prefs.b;marks();save();message.textContent='';};
 function loop(){
   if(dead||audio.paused)return;
   if(prefs.b!=null&&audio.currentTime>=prefs.b)audio.currentTime=prefs.a;
   frame=requestAnimationFrame(loop);
 }
 audio.onpause=()=>cancelAnimationFrame(frame);
 audio.onplay=()=>{
   if(prefs.a!=null&&(audio.currentTime<prefs.a||audio.currentTime>=prefs.b))audio.currentTime=prefs.a;
   cancelAnimationFrame(frame);loop();
 };
 audio.onended=()=>{if(!dead&&prefs.b!=null){audio.currentTime=prefs.a;audio.play().catch(()=>{});}};
 audio.onloadedmetadata=()=>{if(prefs.a!=null)audio.currentTime=prefs.a;if(prefs.b!=null)message.textContent='Loop on';};
 audio.onerror=()=>{if(url&&!dead)message.textContent='This browser could not play that file. Try an MP3 or WAV.';};
 LibraryWorkspace.all().then(data=>{
   if(dead||url)return;
   rows=data.filter(r=>r.file instanceof Blob);options();
   const row=rows.find(r=>r.id===prefs.id);if(row)attach(row);
 }).catch(()=>{message.textContent='The local Library is unavailable.';});
 return ()=>{dead=true;detach();};
}
root.SongRecording={mount};
})(window);
