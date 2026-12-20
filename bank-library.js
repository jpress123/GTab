(function (root) {
  root.mountPhraseLibrary = function ({shelf,board,draft,paint,send,goMix}) {
    const bank=root.PhraseBank;
    const section=document.createElement('section');
    section.className='library-audio-card phrase-browser';
    section.innerHTML=`<article class="phrase-picker"><h2>${StudioUI.icon('wave')}Phrases</h2>
      <label>Style <select data-family><option>Triads</option><option>Blues</option><option>Harris</option><option>Enclosures</option><option>Licks</option><option>Jazz standards</option></select></label>
      <label>Phrase <select data-phrase></select></label>
      <label>Note pattern <select data-pattern><option value="lyrical">Long pickup</option><option value="mixed">Quarter · quarter · half</option><option value="half">Half · quarter · quarter</option><option value="quarters">Quarter notes</option><option value="pickup">Beat-four pickup</option><option value="spacious">Long opening</option></select></label>
      <p data-score hidden></p><div class="sample-actions"><button data-listen>Hear phrase</button><button data-practice>Practice phrase</button><button data-mix>Send to board</button></div></article>
      <article class="backing-picker"><h2>${StudioUI.icon('note')}Backing tracks</h2><label>Arrangement <select data-track></select></label>
      <div class="sample-actions"><button data-backing>Hear backing</button><button data-use-track>Use backing</button></div></article><p data-message role="status"></p>
      <details class="workspace-details"><summary>Study sources</summary><p>Original studies develop ten motifs per style with five endings. Backings follow your progression, key and tempo.</p>
      <a href="https://online.berklee.edu/courses/private-guitar-lesson-level-5">Triad voice leading · Berklee</a> ·
      <a href="https://truefire.com/blues-guitar-lessons/kings-bb-king/c77">Blues phrasing · Andy Aledort</a> ·
      <a href="https://barryharrismethod.com/method/6.5">Surrounds · Harris workshops</a></details>`;
    shelf.querySelector('.workspace-title').after(section);
    const recommend=document.createElement('div');recommend.className='coach-link';
    section.prepend(recommend);
    function updateLesson(){
      const m=root.WeeklyPractice.current();
      const coach=GTabCoach.review(root.PracticeHistory.sessions,m.index);
      const w=coach.weak;
      const cfg=w?GTabCoach.lesson(w):{preset:m.preset,key:m.key,phraseId:m.preset==='blues'?'blues-1':m.preset==='sevenths'?'harris-1':'triads-1',tempo:45,shape:'E',rhythm:'lyrical',bar:Math.max(1,AmbientLessonModel.harmony(m).findIndex((c,i,a)=>i&&a[i-1].name!==c.name))};
      const button=document.createElement('button');button.className='bak-btn';
      button.textContent='Practice · '+bank.phraseFor(cfg.phraseId).name;
      button.onclick=()=>{
        if(root.DailyPractice.active){msg.textContent='Finish the timed session first.';return;}
        stop();root.AmbientLesson.configure({...cfg,mission:m.index});
        document.getElementById('lesson-home').hidden=false;
        document.getElementById('custom-lesson').hidden=true;
        document.getElementById('nav-practice').click();
      };
      recommend.replaceChildren(w?GTabCoach.suggestion(w):'This week · '+m.name,button);
    }
    document.getElementById('nav-export').addEventListener('click',updateLesson);
    updateLesson();
    const goals=document.createElement('details');goals.className='workspace-details';
    goals.innerHTML='<summary>Practice by goal</summary>';
    for(const [goal,preset,key,phraseId,trackId] of [
      ['Hear a common tone','minor',9,'triads-5',0],
      ['Enclose a jazz target','sevenths',0,'harris-1',8],
      ['Answer a blues call','blues',9,'blues-1',6],
      ['Sing over a drone','minor',4,'licks-1',0],
      ['Follow a standard','minor',9,'standard-summertime',9]
    ]){
      const button=document.createElement('button');button.className='bak-btn';button.textContent=goal;
      button.onclick=()=>{stop();Object.assign(draft,{preset,key,phraseId,trackId,mode:preset==='minor'?'minor':'major',tempo:50,octaves:1});refresh();send();};
      goals.append(button);
    }
    section.after(goals);
    const lessons=document.createElement('details');
    lessons.className='workspace-details';
    lessons.innerHTML='<summary>André Fludd · Keystone blues lessons</summary>';
    const list=document.createElement('ol');
    for(const [name,anchor] of [['Classic Major','1794591763230'],['Major Resolve','1794591788365'],['Classic Minor','1794591816306'],['Minor Resolve','1794591831805']]){
      const item=document.createElement('li'),link=document.createElement('a');
      link.href='https://www.andrefludd.com/llgty-1#block-'+anchor;
      link.target='_blank';link.rel='noopener';link.textContent=name;
      item.append(link);list.append(item);
    }
    lessons.append(list);section.after(lessons);
    const channel=document.createElement('div');
    channel.className='console-source';
    channel.innerHTML='<h3>Phrase & backing</h3><label>Phrase <select data-board-phrase></select></label><label>Note pattern <select data-board-pattern></select></label><label>Arrangement <select data-board-track></select></label>';
    const backing=document.createElement('div');backing.className='console-source';
    backing.innerHTML='<h3>Backing</h3>';backing.append(channel.lastElementChild);
    channel.querySelector('h3').textContent='Phrase & pattern';
    channel.insertAdjacentHTML('beforeend','<label><input type="checkbox" data-pass> Passing notes</label><button class="bak-btn" data-sample>Listen</button><output data-board-msg></output>');
    channel.insertAdjacentHTML('beforeend','<label>Lead <select data-lead><option>Lyrical</option><option>Clean</option><option>Bends</option><option>Slides</option><option>Vibrato</option></select></label>');
    const lead=channel.querySelector('[data-lead]');lead.value=draft.expression||'Lyrical';
    lead.onchange=()=>{draft.expression=lead.value;};
    channel.querySelector('[data-pass]').checked=!!draft.passing;
    channel.querySelector('[data-pass]').onchange=e=>{draft.passing=e.target.checked;};
    channel.querySelector('[data-sample]').onclick=()=>hear('board');
    board.querySelector('.console-master').before(channel,backing);
    const get=q=>section.querySelector(q), family=get('[data-family]'), phrase=get('[data-phrase]'), track=get('[data-track]'),pattern=get('[data-pattern]'),msg=get('[data-message]');
    const boardPhrase=channel.querySelector('[data-board-phrase]'), boardTrack=backing.querySelector('[data-board-track]'),boardPattern=channel.querySelector('[data-board-pattern]');
    const option=(name,value)=>new Option(name,value);
    const stylePicker=family.cloneNode(true);
    stylePicker.removeAttribute('data-family');stylePicker.setAttribute('aria-label','Phrase family');
    const familyLabel=document.createElement('label');familyLabel.append('Style',stylePicker);
    boardPhrase.parentElement.before(familyLabel);
    channel.append(channel.querySelector('[data-pass]').parentElement,channel.querySelector('[data-sample]'),channel.querySelector('[data-board-msg]'));
    function boardOptions(){
      const group=bank.phrases.filter(p=>p.style===stylePicker.value);
      boardPhrase.replaceChildren(...group.map(p=>option(p.name,p.id)));
    }
    stylePicker.onchange=()=>{boardOptions();boardPhrase.onchange();};
    boardPattern.innerHTML=pattern.innerHTML;
    function populate(){
      phrase.replaceChildren(...bank.phrases.filter(p=>p.style===family.value).map(p=>option(p.name,p.id)));
    }
    function fillTracks(select,cfg,selected){
      const rec=bank.recommended(cfg);
      select.replaceChildren(...bank.tracks.map(t=>option((t.id===rec?'★ ':'')+t.name,t.id)));
      select.value=String(selected??rec);
      select.title='Recommended · '+bank.tracks.find(t=>t.id===rec)?.name;
    }
    function refresh(){
      paint();
      draft.phraseId=bank.phraseFor(draft.phraseId).id;
      stylePicker.value=bank.phraseFor(draft.phraseId).style;boardOptions();
      boardPhrase.value=draft.phraseId;boardPattern.value=draft.rhythm||'lyrical';
      fillTracks(boardTrack,draft,draft.trackId);
      fillTracks(track,{...draft,phraseId:phrase.value},draft.trackId);
    }
    family.value=bank.phraseFor(draft.phraseId).style;populate();phrase.value=bank.phraseFor(draft.phraseId).id;
    pattern.value=draft.rhythm||'lyrical';refresh();
    boardPhrase.onchange=()=>{draft.phraseId=boardPhrase.value;delete draft.trackId;refresh();};
    boardTrack.onchange=()=>{draft.trackId=+boardTrack.value;};
    boardPattern.onchange=()=>{draft.rhythm=boardPattern.value;};
    board.addEventListener('click',e=>{if(e.target.closest('[data-draft-preset]')){delete draft.trackId;refresh();}});
    function showScore(){
      const song=bank.phraseFor(phrase.value).song, info=get('[data-score]');
      info.hidden=!song;pattern.disabled=!!song;
      if(!song)return;
      info.textContent='Opening melody · 4 bars · ';
      if(song.source.startsWith('https://')){
        const link=document.createElement('a');link.href=song.source;link.textContent='Lead sheet';link.target='_blank';link.rel='noopener';info.append(link);
      }else info.append(song.source);
    }
    showScore();
    function selected(){const song=bank.phraseFor(phrase.value).song;return {...draft,...(song?{key:song.key,shape:'E',width:5,weeklyKey:undefined}:{}),phraseId:phrase.value,rhythm:pattern.value,trackId:+track.value,position:draft.position||4};}
    let request=0,runner,guitar,bass,active;
    function stop(){
      request++;runner?.stop();guitar?.dispose();bass?.dispose();guitar=bass=null;active=null;
      channel.querySelector('[data-sample]').textContent='Listen';
      get('[data-listen]').textContent='Hear phrase';get('[data-backing]').textContent='Hear backing';
    }
    async function hear(type){
      const same=active===type;stop();if(same)return;
      const ticket=request,cfg=type==='board'?{...draft,shape:draft.shape||'E',trackId:+boardTrack.value}:selected();active=type;
      const button=type==='board'?channel.querySelector('[data-sample]'):get(type==='phrase'?'[data-listen]':'[data-backing]');
      button.textContent='Stop';msg.textContent='';
      try{
        await ensureTone();if(ticket!==request)return;
        guitar=StudioSound.voice('guitar');bass=StudioSound.voice('bass');
        runner=new PracticePatterns.Runner({play(e,d){
          bank.accompany(bank.tracks[cfg.trackId],e,d,guitar,bass);
          if(type!=='backing'&&e.note)StudioSound.lead(guitar,e.note,d,cfg.expression);
        },onFinish:stop});
        const events=AmbientLessonModel.events(cfg.rhythm,0,false,cfg);
        runner.start(type!=='backing'&&!bank.phraseFor(cfg.phraseId).song?events.slice(0,17):events,{bpm:cfg.tempo});
      }catch{if(ticket===request){stop();(type==='board'?channel.querySelector('[data-board-msg]'):msg).textContent='Could not start audio. Tap to try again.';}}
    }
    get('[data-listen]').onclick=()=>hear('phrase');get('[data-backing]').onclick=()=>hear('backing');
    family.onchange=()=>{stop();populate();showScore();fillTracks(track,{...draft,phraseId:phrase.value});};
    phrase.onchange=()=>{stop();showScore();fillTracks(track,{...draft,phraseId:phrase.value});};
    track.onchange=pattern.onchange=stop;
    function use(){stop();Object.assign(draft,selected());refresh();}
    get('[data-practice]').onclick=()=>{use();send();};
    get('[data-mix]').onclick=()=>{use();goMix();};
    get('[data-use-track]').onclick=()=>{stop();draft.trackId=+track.value;refresh();msg.textContent='Backing selected for the Mixing Board.';};
    document.addEventListener('click',e=>{if(!section.contains(e.target)&&!e.target.closest('[data-sample]')&&active)stop();},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    window.addEventListener('pagehide',stop);
  };
})(window);
