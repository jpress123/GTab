(function(root){
 const strings=['e','B','G','D','A','E'],open=[64,59,55,50,45,40];
 const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
 const degrees=['R','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7'];
 const pc=m=>(m+120)%12,degree=(n,e)=>degrees[pc(n.midi-e.pc)];
 const titles=['Triad melody','Seventh arpeggios','Chromatic enclosure','Pentatonic pickup','Space & response','Keystone pentatonics'];
 function plan(n,style,day,study){
   const down=n.step%8===0,arrival=down&&n.step>0;
   let kind=style==='Clean'?'':style==='Lyrical'?(study===2&&n.step===8?'bend':
    day===0?'':day===1&&!down&&n.length>=2?'hammer':
    day===2&&n.step%8===2?'pull':day===3&&arrival?'slide':
    day===4&&down&&!arrival?'double':day===5&&arrival?'bend':
    day==null&&arrival?(n.step%32===8?'bend':n.step%32===24?'slide':''):''):
    down?({Bends:'bend',Slides:'slide','Hammer-ons':'hammer','Pull-offs':'pull','Double stops':'double','Full bends':'full','Bend & release':'release'}[style]||''):'';
   let shift=kind==='pull'?1:['full','slide'].includes(kind)?-2:['hammer','bend','release'].includes(kind)?-1:0;
   if(n.fret+shift<0||n.fret+shift>24||(['bend','full','release'].includes(kind)&&n.fret+shift===0)){shift=0;kind='';}
   const i=strings.indexOf(n.string),other=i?i-1:i+1;
   const second=kind==='double'?{string:strings[other],fret:n.fret,midi:open[other]+n.fret}:null;
   const vibrato=style!=='Clean'&&n.length>=3&&!['release','double'].includes(kind)&&n.fret+shift>0;
   return {kind,shift,second,vibrato,mark:({bend:'½ ↑',full:'1 ↑',release:'½ ↑↓',slide:'↗',hammer:'H',pull:'P',double:'Ⅱ'})[kind]||(vibrato?'∿∿':''),
    strength:n.velocity??(down?.92:n.step%2?.62:.76)};
 }
 function envelope(fx,duration,t){
   const rise=Math.min(duration*.34,fx.kind==='slide'?.105:['pull','hammer'].includes(fx.kind)?.09:.21);
   const a=Math.max(0,Math.min(1,t/rise));
   const progress=['hammer','pull'].includes(fx.kind)?Number(a>=1):a;
   const release=fx.kind==='release'?Math.max(0,Math.min(1,(t/duration-.66)/.24)):0;
   const vibrato=fx.vibrato&&t>.28?Math.sin((t-.28)*Math.PI*9.4)*Math.min(.18,(t-.28)*.7):0;
   return {pitch:fx.shift*(1-progress+release)+vibrato,progress,release,vibrato};
 }
 function layout(panel){
   const $=s=>panel.querySelector(s),neck=$('.ambient-neck'),stage=$('.ambient-stage');
   const header=document.createElement('div');header.className='solo-head';
   header.innerHTML='<div><small></small><h2></h2><div class="key-line"></div></div><div class="fingering"></div>';
   stage.prepend(header);
   const coach=document.createElement('div');coach.className='solo-caption';
   const strip=document.createElement('div');strip.className='live-tab';
   neck.after(coach,strip);
   let events,cfg,style,start,frame,prior,offset=0;
   function align(){
     if(strip.firstChild)strip.firstChild.style.transform='translateX('+(strip.clientWidth*.43-360-offset)+'px)';
   }
   new ResizeObserver(align).observe(strip);
   const x=f=>70+(f-start)*80,y=s=>30+strings.indexOf(s)*32;
   const sy=s=>38+strings.indexOf(s)*13;
   function halt(){cancelAnimationFrame(frame);}
   function prepare(c,seq,s,position){
     halt();cfg=c;style=s;events=seq.filter(e=>!e.countIn&&e.turn!=='Answer');prior=null;
     start=Math.max(0,position-2);
     const first=events[0];if(!first)return;
     header.querySelector('small').textContent='GTab  /  '+(c.scaleDay?'Scale answer':titles[c.gestureDay]||'Melody & performance');
     header.querySelector('h2').textContent=c.scaleDay?'Return to the landing':(['Sing the change','Color the seventh','Surround the target','Lead into the chord','Leave a breath','Bend into the answer'][c.gestureDay]||'Shape the melody');
     const width=events.length*46+780;
     let tab='<svg preserveAspectRatio="none" width="'+width+'" height="136" viewBox="0 0 '+width+' 136">';
     strings.forEach(str=>tab+='<path stroke="#62645e" stroke-width=".8" d="M0 '+sy(str)+'h'+width+'"/>');
     events.forEach((e,i)=>{
       const u=360+i*46;
       if(e.step%8===0)tab+='<path stroke="#acaeaa" d="M'+(u-15)+' 34v75"/><text x="'+u+'" y="18">'+e.chord+'</text>';
       if(!e.note){if(!e.held&&events[i-1]?.held)tab+='<text x="'+u+'" y="80">rest</text>';return;}
       const n=e.note,f=plan(n,s,c.gestureDay,c.study);
       const label=(str,txt)=>'<text class="tab-digit" x="'+u+'" y="'+(sy(str)+5)+'">'+txt+'</text>';
       tab+=label(n.string,f.shift?n.fret+f.shift+(f.kind==='slide'?'/':f.kind==='hammer'?'h':f.kind==='pull'?'p':'↑')+n.fret:n.fret);
       if(f.second)tab+=label(f.second.string,f.second.fret);
       tab+='<text x="'+(u+18)+'" y="29" fill="#e7c580">'+f.mark+'</text><path stroke="#a9a9a2" fill="none" d="M'+u+' '+(sy(n.string)+9)+'V121h'+Math.max(5,n.length*46-12)+'"/>';
     });
     strip.innerHTML=tab+'</svg><i></i><small>SYNCED TAB</small>';
     display(first,0,false);
   }
   function board(e){
     const set=new Set(events.flatMap(a=>a.note?[a.note.midi%12]:[]));
     const minor=/m(?!aj)|dim/.test(e.chord);
     [0,e.chord.includes('sus4')?5:minor?3:4,/dim|b5/.test(e.chord)?6:7].forEach(j=>set.add(pc(e.pc+j)));
     let svg='<svg viewBox="0 0 700 230" role="img" aria-label="Degrees relative to '+e.chord+'">';
     for(let j=0;j<8;j++){
       const u=x(start+j);
       svg+='<path d="M'+(u-40)+' 9v201" stroke="#606258"/><text x="'+u+'" y="226">'+(start+j)+'</text>';
     }
     strings.forEach((str,i)=>{
       const v=y(str);
       svg+='<text x="13" y="'+(v+5)+'">'+str+'</text><path data-wire="'+str+'" stroke="#afafa4" stroke-width="'+(.7+i*.24)+'" d="M30 '+v+'H670"/>';
       for(let f=start;f<start+8;f++){
         const m=open[i]+f;if(!set.has(m%12)||f<start+1&&f!==0||f>start+6)continue;
         svg+='<g class="degree"><circle cx="'+x(f)+'" cy="'+v+'" r="12"/><text x="'+x(f)+'" y="'+(v+4)+'">'+degrees[pc(m-e.pc)]+'</text></g>';
       }
     });
     neck.innerHTML=svg+'<circle class="ambient-target" data-ambient-target r="14"/><circle data-landing-hit visibility="hidden" r="16" fill="#39bb72"/><g class="performer"></g></svg>';
   }
   function display(e,d,mask){
     halt();
     if(d&&!mask&&panel.dataset.turn==='listen'){
       const cues=['Let the last note lean into the change.','Soften the seventh. Sing the answer.','Circle the target, then let it settle.','Let the pickup lead your ear forward.','Leave room between the call and answer.','Sing the destination before the bend.'];
       $('[data-phrase-turn]').textContent=cfg.scaleDay?'Move away, then come home softly.':cues[cfg.gestureDay]||'Shape the line toward the next chord.';
     }
     const n=e.held||e.note,idx=events.findIndex(a=>a.step===e.step),key=names[cfg.key];
     if(!prior||prior.chord!==e.chord)board(e);
     prior=e;
     const minor=cfg.mode?cfg.mode==='minor':['minor','andalusian','neoclassical','air','space','dusk','horizon'].includes(cfg.preset);
     $('.key-line').innerHTML='Key <b>'+key+(minor?' minor':' major')+'</b> &nbsp; Chord <strong>'+e.chord+'</strong>';
     const hit=$('[data-landing-hit]'),target=$('[data-ambient-target]');
     if(e.step%8===0)hit.setAttribute('visibility','hidden');
     target.setAttribute('cx',x(e.target.fret));target.setAttribute('cy',y(e.target.string));
     neck.querySelectorAll('[data-wire]').forEach(p=>p.setAttribute('d','M30 '+y(p.dataset.wire)+'H670'));
     const ink=$('.performer'),demo=$('.fingering');ink.replaceChildren();
     demo.replaceChildren();strip.hidden=mask;
     if(mask||!n){coach.textContent=mask?'Hear the next chord before you land.':'Mute the strings. Let the space speak.';}
     const fx=n&&plan(n,style,cfg.gestureDay,cfg.study);
     if(n&&!mask){
       const from=n.fret+fx.shift,pitch=names[n.midi%12],interval=degree(n,e);
       const move=({bend:'Bend ½ step',full:'Bend 1 step',release:'Bend ½ step, release at ⅔',slide:'Slide up',hammer:'Hammer on',pull:'Pull off',double:'Play together'})[fx.kind];
       const tone=fx.strength>.85?'Accent':fx.strength<.7?'Feather':'Pick';
       const pair=fx.second?' + '+fx.second.string+' '+from+' ('+names[fx.second.midi%12]+' · '+degree(fx.second,e)+')':'';
       const action=move?move+' to ':tone+' ';
       coach.innerHTML='<b>'+n.string+' string · fret '+from+pair+'</b> &nbsp; '+action+'<em>'+pitch+' · '+interval+' of '+e.chord+'</em><small>Beat '+(1+Math.floor(n.step%8/2))+(n.step%2?' &':'')+' · '+n.length/2+' beat'+(n.length===2?'':'s')+' · '+tone.toLowerCase()+(fx.vibrato?' · vibrato ±18 cents at 4.7 Hz':'')+(fx.kind==='release'?' · return to '+names[(n.midi+11)%12]:events[idx+n.length-(e.step-n.step)]?.note?' · connect smoothly':' · leave space')+'</small>';
       if(move&&fx.shift){
         coach.querySelector('b').textContent+=' ('+names[pc(n.midi+fx.shift)]+')';
       }
       if(!move)coach.querySelector('small').textContent=coach.querySelector('small').textContent.replace(' · '+tone.toLowerCase(),'');
       let close='<svg viewBox="0 0 220 100" aria-label="Fingering close-up"><rect width="220" height="100" fill="#34241d"/>';
       for(let j=0;j<5;j++)close+='<path stroke="#a49278" stroke-width="3" d="M'+(10+j*50)+' 0v100"/>';
       strings.forEach((s,i)=>close+='<path data-mini="'+s+'" stroke="#dbcab6" stroke-width="'+(1+i*.34)+'" d="M0 '+(12+15*i)+'H220"/>');
       demo.innerHTML=close+'<g class="tips"></g><rect x="2" y="2" width="57" height="18" rx="4" fill="#10110e"/><text x="30" y="15" text-anchor="middle" fill="#fff1dc" font-size="12">'+n.string+' · '+from+'</text></svg>';
     }
     const begin=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
     function draw(now){
       const elapsed=d?Math.min(d,(now-begin)/1000):0;
       const frac=d&&!reduced?elapsed/d:0;
       offset=46*(idx+frac);align();
       if(n&&!mask){
         const t=d&&!reduced?(e.step-n.step)*d+elapsed:0;
         const a=envelope(fx,n.length*(d||.5)*.96,t);
         const bending=['bend','full','release'].includes(fx.kind);
         const f=n.fret+(bending?fx.shift:fx.shift*(1-a.progress));
         const lift=(strings.indexOf(n.string)<2?1:-1)*(bending?(a.pitch-fx.shift)*12:a.vibrato*12);
         const u=x(f),v=y(n.string)+lift;
         const wire=(str,X,Y,w,h,base)=>str.setAttribute('d','M'+w+' '+base+' L'+X+' '+Y+' L'+h+' '+base);
         wire($('[data-wire="'+n.string+'"]'),u,v,30,670,y(n.string));
         const dot=(X,Y,label,color)=>'<circle cx="'+X+'" cy="'+Y+'" r="14" fill="'+color+'"/><text x="'+X+'" y="'+(Y+5)+'">'+label+'</text>';
         const audible=degrees[pc(n.midi+Math.round(a.pitch)-e.pc)];
         ink.innerHTML=dot(u,v,audible,bending?'#ffe6ae':fx.kind?'#95e2ca':'#fff7e1')+(fx.second?dot(u,y(fx.second.string),degree(fx.second,e),'#ffb9d2'):'');
         const miniX=145+(f-n.fret)*50,miniY=12+15*strings.indexOf(n.string)+lift*.6;
         wire($('[data-mini="'+n.string+'"]'),miniX,miniY,0,220,12+15*strings.indexOf(n.string));
         const tip=(X,Y)=>'<path d="M'+X+' '+Y+'l-18 95" stroke="#cf9272" stroke-width="20" stroke-linecap="round"/><circle cx="'+X+'" cy="'+Y+'" r="7" fill="#ffe4c9"/>';
         $('.tips').innerHTML=(f>0?tip(miniX,miniY):'')+(fx.second&&f>0?tip(miniX-13,12+15*strings.indexOf(fx.second.string)):'');
       }
       if(elapsed<d&&!reduced)frame=requestAnimationFrame(draw);
     }
     draw(begin);
   }
   return {prepare,display,halt,x,y,reveal(mask){if(prior)display(prior,0,mask);}};
 }
 root.PerformanceView={plan,envelope,layout};
})(typeof window==='undefined'?globalThis:window);
