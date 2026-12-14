/* Recorded instruments with a shared, restrained studio effects chain. */
window.StudioSound = (() => {
  let ready, bus;
  const buffers = {guitar: {}, bass: {}};
  const names = {
    guitar: ['E2','A2','C3','E3','G3','A3','C4','E4','G4','A4','C5','D5'],
    bass: ['E1','G1','Cs2','E2','G2','As2','Cs3','E3']
  };
  async function load() {
    if (ready) return ready;
    ready = (async () => {
      const loaded = [];
      try {
        await Promise.all(Object.entries(names).flatMap(([kind, notes]) => notes.map(name => new Promise((resolve, reject) => {
          const folder = kind === 'guitar' ? 'guitar-acoustic' : 'bass-electric';
          const buffer = new Tone.ToneAudioBuffer(`assets/samples/${folder}/${name}.mp3`, () => {
            buffers[kind][name.replace('s', '#')] = buffer.get();
            loaded.push(buffer);
            resolve();
          }, reject);
        }))));
        const limiter = new Tone.Limiter(-1).toDestination();
        const compressor = new Tone.Compressor({threshold:-20, ratio:2.5, attack:.02, release:.18}).connect(limiter);
        const room = new Tone.Reverb({decay:1.1, preDelay:.015, wet:.12}).connect(compressor);
        await room.generate();
        bus = new Tone.Filter({frequency:7600, type:'lowpass', rolloff:-12}).connect(room);
      } catch (error) {
        loaded.forEach(buffer => buffer.dispose());
        ready = null;
        throw new Error('Instrument samples could not load. Reload the page and try again.');
      }
    })();
    return ready;
  }
  function technique(note,style='Lyrical',study){
    if(style==='Clean')return '';
    if(study===2&&note.step===8)return 'bend';
    if(style==='Bends'&&note.length>=2&&note.step%8===0)return 'bend';
    if(style==='Slides'&&note.length>=2&&note.step%8===0)return 'slide';
    if(style==='Lyrical'&&note.length>=2&&note.step%8===0&&note.step>0){
      if(note.step%32===8)return 'bend';
      if(note.step%32===24)return 'slide';
    }
    return note.length>=3?'vibrato':'';
  }
  // Pitch envelopes affect the lead sample alone. Keep the bass and chord stable.
  function lead(voice,note,d,style='Lyrical',study){
    const duration=d*note.length*.96, t=Tone.now()+.018;
    const kind=technique(note,style,study);
    const strength=note.velocity??(note.step%8===0?.92:note.step%2?.62:.76);
    if(!kind||!voice.leads){
      voice.triggerAttackRelease(Tone.Frequency(note.midi,'midi').toNote(),duration,t,strength);
      return;
    }
    const midi=n=>Tone.Frequency(n).toMidi();
    const pick=names.guitar.reduce((a,b)=>Math.abs(midi(a)-note.midi)<=Math.abs(midi(b)-note.midi)?a:b);
    const ctx=Tone.getContext().rawContext;
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=buffers.guitar[pick];source.connect(amp);Tone.connect(amp,bus);
    const rate=source.playbackRate,ratio=2**((note.midi-midi(pick))/12);
    const rise=kind==='slide'?Math.min(.105,duration*.24):kind==='bend'?Math.min(.21,duration*.35):0;
    rate.setValueAtTime(ratio*2**((kind==='slide'?-2:kind==='bend'?-1:0)/12),t);
    if(rise)rate.exponentialRampToValueAtTime(ratio,t+rise);
    for(let s=Math.max(.28,rise+.10);s<duration;s+=.015){
      const cents=Math.sin((s-.28)*Math.PI*9.4)*Math.min(18,(s-.28)*70);
      rate.linearRampToValueAtTime(ratio*2**(cents/1200),t+s);
    }
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.32*strength,t+.008);
    amp.gain.setValueAtTime(.32*strength,t+duration-.025);
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration+.15);
    voice.leads.add(source);
    source.onended=()=>{voice.leads.delete(source);source.disconnect();amp.disconnect();};
    source.start(t);source.stop(t+duration+.16);
  }
  function voice(kind = 'guitar') {
    const voice = new Tone.Sampler({urls:buffers[kind], attack:.003, release:kind === 'bass' ? .18 : .35, curve:'exponential'}).connect(bus);
    voice.volume.value = kind === 'bass' ? -8 : -10;
    if(kind==='guitar'){
      voice.leads=new Set();
      for(const method of ['releaseAll','dispose']){
        const base=voice[method].bind(voice);
        voice[method]=(...args)=>{
          for(const source of voice.leads)source.stop();
          voice.leads.clear();return base(...args);
        };
      }
    }
    return voice;
  }
  return {load, voice, lead, technique};
})();
