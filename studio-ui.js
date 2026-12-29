/* Shared icon set and workspace controls. */
(function(root) {
  const glyphs={
    book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14',
    dashboard:'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
    wave:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    mix:'M5 3v10m0 5v3M12 3v3m0 5v10m7-18v10m0 5v3M2 13h6v5H2zM9 6h6v5H9zM16 13h6v5h-6z',
    library:'M4 4v16M9 4v16m4-15 4-1 4 15-4 1z',
    listen:'M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2a2 2 0 0 0 2-2z',
    sing:'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v3m-3 0h6',
    play:'M6 4.5v15l13-7.5z',pause:'M8 5v14M16 5v14',stop:'M6 6h12v12H6z',
    repeat:'M3 8a3 3 0 0 1 3-3h14m-3-3 3 3-3 3m4 8a3 3 0 0 1-3 3H4m3-3-3 3 3 3',
    setup:'M3 7h5m5 0h8M3 17h10m5 0h3M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    close:'M6 6l12 12M18 6 6 18', focus:'M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5',
    tab:'M3 6h18M3 12h18M3 18h18M7 4v16M17 4v16',
    note:'M9 17V5l11-2v12M9 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0m11-2a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
    calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
  };
  function icon(name){
    const fill=['play','stop'].includes(name)?'currentColor':'none';
    return '<svg class="ui-icon" aria-hidden="true" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="'+(name==='pause'?3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
  }
  function lesson(panel,setup){
    const $=q=>panel.querySelector(q);
    const head=$('.solo-head'),controls=$('.ambient-controls');
    head.after(controls);
    head.firstElementChild.append($('[data-phrase-turn]'),$('[data-cue]'));
    head.append($('[data-hint]'));
    const buttons=document.createElement('div');buttons.className='turn-selector';
    for(const b of panel.querySelectorAll('[data-mode]')){
      b.insertAdjacentHTML('afterbegin',icon(b.dataset.mode)+icon('stop'));
      buttons.append(b);
    }
    controls.prepend(buttons);
    $('[data-repeat]').innerHTML=icon('repeat');
    for(const [q,k] of [['[data-jam]','note'],['[data-notation]','tab'],['[data-focus]','focus']]){
      $(q).insertAdjacentHTML('afterbegin',icon(k));
    }
    const open=document.createElement('button');
    open.className='setup-trigger';open.title='Practice setup';open.setAttribute('aria-label',open.title);
    open.innerHTML=icon('setup');controls.append(open);
    const modal=document.createElement('dialog');modal.className='setup-dialog';modal.setAttribute('aria-labelledby','setup-title');
    modal.innerHTML='<div class="dialog-top"><h2 id="setup-title">Practice setup</h2><button aria-label="Close practice setup">'+icon('close')+'</button></div><div class="setup-fields"></div><footer><button class="primary">Done</button></footer>';
    const fields=modal.querySelector('.setup-fields');
    const spin=$('[data-spin]');spin.textContent='Next variation';
    const mic=$('[data-mic]').parentElement;
    fields.append(...[...setup.querySelectorAll(':scope > label, .ambient-settings label')].filter(label=>label!==mic));
    fields.after(mic,spin,...setup.querySelectorAll(':scope > details, :scope > p:last-child'));
    setup.replaceWith(modal);
    open.setAttribute('aria-haspopup','dialog');
    open.onclick=()=>modal.showModal();
    modal.querySelector('.dialog-top button').onclick=modal.querySelector('footer button').onclick=()=>modal.close();
    spin.addEventListener('click',()=>modal.close());
    modal.addEventListener('close',()=>{modal.querySelector('details').open=false;});
    modal.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    const cue=$('[data-cue]');
    const notice=document.createElement('div');notice.className='mic-notice';notice.hidden=true;
    notice.innerHTML='<span role="status">Microphone blocked. Allow access in browser settings for scoring.</span><button data-no-mic>Play without mic</button><button data-dismiss aria-label="Dismiss">'+icon('close')+'</button>';
    controls.after(notice);
    $('[data-dismiss]').onclick=()=>notice.hidden=true;
    return notice;
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelector('.app-title').insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="32" height="34" viewBox="0 0 32 34"><path fill="currentColor" d="M16 1C8 1 1 4 1 11c0 8 9 22 15 22s15-14 15-22C31 4 24 1 16 1Z"/><path stroke="#0d151c" stroke-width="2.4" stroke-linecap="round" d="M7 13v2m4-6v10m5-13v17m5-13v8m4-5v2"/></svg>');
    document.querySelectorAll('.nav-btn').forEach((b,i)=>{
      b.insertAdjacentHTML('afterbegin',icon(['book','dashboard','wave','mix','library'][i]));
      if(b.classList.contains('active'))b.setAttribute('aria-current','page');
    });
  });
  root.StudioUI={icon,lesson};
})(window);
