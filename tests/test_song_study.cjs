const test=require('node:test');
const assert=require('node:assert/strict');
require('../song-study.js');
require('../session-data.js');
require('../sync-model.js');

const M=SongStudy;
test('Each song has a short opening task and a related song to apply it to',()=>{
  assert.equal(M.songs.length,10);
  assert.equal(new Set(M.songs.map(s=>s.title)).size,10);
  assert.equal(M.phases.length,4);
  assert.equal(M.stepNames.length,12);
  assert.equal(M.songs[0].title,'Autumn Leaves');
  for(const song of M.songs){
    assert.ok(M.find(song.transfer)&&song.id!==song.transfer);
    assert.ok(song.chords.length>=2&&song.chords.length<=4);
    assert.ok(M.pc(song.hold)>=0);
    for(const ch of song.chords){
      assert.ok(M.pc(ch.color)>=0);
      assert.deepEqual(ch.tones.map(M.pc),ch.formula.map(n=>(ch.root+n)%12));
    }
  }
});
test('Voicings use the right pitch on every string and have two compact positions',()=>{
  for(const song of M.songs){
    const lo=M.voicings(song,false),hi=M.voicings(song,true);
    for(let i=0;i<song.chords.length;i++){
      const chord=song.chords[i];
      assert.ok(hi[i].some(n=>n.fret>=9));
      assert.ok(lo[i].every(n=>n.fret<10));
      assert.notDeepEqual(lo[i],hi[i]);
      for(const shape of [lo[i],hi[i]]){
        assert.deepEqual(shape.map(n=>n.string),['D','G','B','e']);
        assert.deepEqual(new Set(shape.map(n=>n.name)),new Set(chord.tones));
        const f=shape.map(n=>n.fret);
        assert.ok(Math.max(...f)-Math.min(...f)<=3);
        shape.forEach((n,j)=>{
          assert.equal(n.midi,[50,55,59,64][j]+n.fret);
          assert.equal(n.midi%12,M.pc(n.name));
          assert.equal(M.interval(chord,n.midi%12),n.role);
        });
      }
    }
  }
});
test('All checklist tasks work at both positions and connect nearby chord tones',()=>{
  for(const song of M.songs)for(const high of [false,true]){
    const shapes=M.voicings(song,high);
    song.chords.forEach((ch,i)=>M.stepNames.forEach((name,j)=>{
      const prompt=M.prompt(song,j,i,high);
      assert.equal(prompt.title,name);
      assert.equal(prompt.phase,M.phases[Math.floor(j/3)]);
      if(j===0&&song.id==='autumn')assert.equal(prompt.text,'');
      else assert.ok(prompt.text&&!/undefined|NaN/.test(prompt.text));
      if(j!==7)return;
      assert.ok(shapes[prompt.index].some(n=>n.midi===prompt.from.midi));
      assert.ok(shapes[prompt.next].some(n=>n.midi===prompt.to.midi));
      assert.ok(Math.abs(prompt.from.midi-prompt.to.midi)<=2);
    }));
  }
  for(const high of [false,true]){
    const t=M.prompt(M.find('autumn'),7,1,high);
    assert.deepEqual([t.from.role,t.to.role,t.from.midi-t.to.midi],['♭7','3',1]);
    assert.equal(t.from.string,t.to.string);
  }
});
test('Checkmarks survive backups and a two-device merge, can be reopened and do not award weekly badges',()=>{
  const row=(at,studyStep,songId='autumn',completed=true)=>({
    id:String(at),curriculum:'song-v1',settings:{studyStep,songId,mode:'song-study',track:'private'},at,completed,seconds:12
  });
  const data=sessions=>({version:1,week:{index:0},removed:[],sessions});
  const backup=SessionData.parseBackup(JSON.stringify({format:'gtab-practice',...data([row(1,0),row(2,3)])}));
  const second=data([row(3,1),row(4,0,'what'),row(5,3),row(6,27)]);
  const merged=GTabSyncModel.merge(data(backup),second);
  assert.equal(M.progress(merged.sessions,'autumn').count,3);
  assert.equal(M.progress(merged.sessions,'autumn').next,2);
  assert.equal(M.progress(merged.sessions,'what').count,1);
  assert.ok(merged.sessions.every(s=>!s.bridgePassed&&s.weekMission===undefined&&!s.settings.track));
  const reopened=GTabSyncModel.merge(merged,data([row(7,0,'autumn',false)]));
  assert.equal(M.progress(reopened.sessions,'autumn').next,0);
  assert.equal(M.progress(reopened.sessions,'autumn').count,2);
  assert.deepEqual(GTabSyncModel.merge(second,reopened),reopened);
  assert.equal(M.progress(Array.from({length:12},(_,i)=>row(i,i)),'autumn').count,12);
});
test('Every key keeps the melody studies, chord tones and both fretboard positions consistent',()=>{
  const original=structuredClone(M.songs);
  for(const source of M.songs){
    const keys=M.keyOptions(source);
    assert.equal(new Set(keys).size,12);
    const base=M.pc(source.key.split(' ')[0]);
    for(const [tonic,key] of keys.entries()){
      const song=M.inKey(source.id,key);
      assert.equal(song.key,key);
      assert.equal(M.pc(key.split(' ')[0]),tonic);
      assert.equal(key.split(' ')[1],source.key.split(' ')[1]);
      assert.equal(M.pc(song.hold),(M.pc(source.hold)+tonic-base+12)%12);
      assert.doesNotMatch([song.first,song.why,song.link,song.idea].join(' '),/[\[\]]|undefined|NaN/);
      for(const high of [true,false]){
        const shapes=M.voicings(song,high);
        song.chords.forEach((ch,i)=>{
          const src=source.chords[i];
          assert.equal(ch.q,src.q);
          assert.equal(ch.root,(src.root+tonic-base+12)%12);
          assert.equal(M.pc(ch.color),(M.pc(src.color)+tonic-base+12)%12);
          assert.deepEqual(ch.tones.map(M.pc),ch.formula.map(n=>(ch.root+n)%12));
          assert.deepEqual(new Set(shapes[i].map(n=>n.name)),new Set(ch.tones));
          for(const n of shapes[i])assert.equal(n.midi%12,M.pc(n.name));
          const move=M.prompt(song,7,i,high);
          assert.ok(Math.abs(move.from.midi-move.to.midi)<=2);
          if(move.b.q==='maj7'){
            assert.equal(move.from.role,'♭7',source.id+' '+key);
            assert.equal(move.to.role,'3');
            assert.equal(move.from.string,move.to.string);
            assert.equal(move.from.midi-move.to.midi,1);
          }
        });
      }
    }
    assert.deepEqual(M.inKey(source.id,source.key),source);
    assert.deepEqual(M.inKey(source.id,'invalid'),source);
  }
  assert.deepEqual(M.songs,original);
});
test('Key-specific instructions and secondary chords use the new key',()=>{
  const a=M.inKey('autumn','D major');
  assert.equal(a.first,'');
  assert.match(a.why,/D major.*B minor/);
  assert.match(a.link,/G on A7.*F♯ on Dmaj7/);
  assert.equal(M.inKey('satin','G major').chords.at(-1).number,'V7/A');
  assert.match(M.inKey('jack','E minor').link,/Raise D to D♯/);
});
