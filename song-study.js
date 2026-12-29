/* Short, untimed harmonic studies. A recording supplied by the player provides the tune and tempo. */
(function(root){
'use strict';
const letters='CDEFGAB',natural=[0,2,4,5,7,9,11];
const majorKeys=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const minorKeys=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const otherKeys=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const pc=name=>{
 if(!/^[A-G](♯{1,2}|♭{1,2})?$/.test(name))return -1;
 const accidental=(name.length-1)*(name[1]==='♭'?-1:1);
 return (natural[letters.indexOf(name[0])]+accidental+12)%12;
};
// Preserve the scale letter as well as the sounding pitch, e.g. the third of F♯ is A♯.
function spell(pitch,letter){
 const i=(letter+7)%7,d=(pitch-natural[i]+30)%12-6;
 // Keep the small fretboard markers readable in remote keys.
 if(Math.abs(d)>1)return otherKeys[(pitch+12)%12];
 return letters[i]+(d<0?'♭':'♯').repeat(Math.abs(d));
}
function keyOptions(song){
 const mode=song.key.split(' ')[1];
 return (mode==='major'?majorKeys:mode==='minor'?minorKeys:otherKeys).map(k=>k+' '+mode);
}
const formulas={m7:[0,3,7,10],maj7:[0,4,7,11],'7':[0,4,7,10],m6:[0,3,7,9],
 '6':[0,4,7,9],'ø7':[0,3,6,10],m:[0,3,7],major:[0,4,7]};
const degree=['1','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7'];
const stepNames=['Play in time','Find the melody','Move up the neck','Number the chords','Name each interval','Hold one note','Outline the chord','Lead into the change','Add one color','Explain the harmony','Connect the scales','Make it your own'];
const phases=['Play the song','Know the notes','Improvise','Take it further'];
// The key is the tonal center of this section. Spellings refer to the study key.
const titles=[
 ['autumn','Autumn Leaves','Swing','B♭ major','Opening ii–V–I','F',
  ['C m7 ii7 Dorian D','F 7 V7 Mixolydian G','B♭ maj7 Imaj7 Ionian C'],
  '',
  'The opening settles in [B♭] major before the tune heads toward its relative minor, [G] minor.',
  'All three shapes share the [B♭] major scale. Sing [E♭] on [F]7, then let it fall to [D] on [B♭]maj7.',
  'moon','Move that seventh-to-third resolution to the final V–I.'],
 ['moon','Fly Me to the Moon','Swing','C major','Circle of fifths','C',
  ['A m7 vi7 Aeolian B','D m7 ii7 Dorian E','G 7 V7 Mixolydian A','C maj7 Imaj7 Ionian D'],
  'Hum the opening line. Keep your hand moving through the changes, even when the voice rests.',
  'The roots travel by fourths. [A]m7 sets up the ii–V–I in [C].',
  'Keep [C] from [A]m7 to [D]m7. Sing [B] on [G]7 and return to [C] when the harmony comes home.',
  'autumn','Find the same ii–V–I sound in the opening. Leave a beat of silence before the last chord.'],
 ['summer','Summertime','Ballad','A minor','Minor turnaround','A',
  ['B ø7 iiø7 Locrian C','E 7 V7 Phrygian-dominant F','A m6 i6 Dorian B'],
  'Find the return to minor in your recording. Sing the last word of the phrase and let it ring.',
  'The half-diminished chord sets up [E]7. Its [G♯] pulls toward [A], while the sixth keeps the tonic light.',
  'Try [G] over [B]ø7, raise it to [G♯] on [E]7, then settle on [A]. Sing the small steps first.',
  'bossa','Try the same minor resolution with a shorter, offbeat ending.'],
 ['jack','Hit the Road Jack','R&B','A minor','Descending bass','E',
  ['A m i Aeolian B','G major ♭VII Mixolydian A','F major ♭VI Lydian G','E 7 V7 Phrygian-dominant F'],
  'Sing the bass motion, then play the chords with short releases. Leave space for a vocal answer.',
  'Three chords descend through natural minor. The raised seventh in [E]7 turns the line back toward [A].',
  'Keep the notes of [A] natural minor until [E]7. Raise [G] to [G♯] there and sing [A] before the repeat.',
  'swing','Bring the raised seventh into the final dominant chord.'],
 ['swing','Minor Swing','Django jazz','A minor','Minor sixth chords','A',
  ['A m6 i6 Dorian B','D m6 iv6 Dorian E','E 7 V7 Phrygian-dominant F'],
  'Listen for the rhythm guitar. Use short, even strokes and release the fretting pressure between them.',
  'The sixth gives each minor chord its swing color. [E]7 draws the ear back home to [A] minor.',
  'Move [F♯] in [A]m6 to [F] in [D]m6. Let that [F] resolve to [E] on the dominant.',
  'summer','End a slow minor phrase on the sixth. Compare it with ending on the root.'],
 ['bossa','Blue Bossa','Bossa nova','C minor','Minor ii–V–i','G',
  ['D ø7 iiø7 Locrian E♭','G 7 V7 Phrygian-dominant A♭','C m7 i7 Aeolian D'],
  'Find the cadence back to [C] minor. Count steadily while you hum the syncopation against the beat.',
  '[D]ø7 and [G]7 point to [C] minor. The [B] in [G]7 makes a strong pull up to [C].',
  'Move [B♭] on [D]ø7 up to [B] on [G]7. Resolve to [C], then leave room for the next phrase.',
  'summer','Play the minor ii–V–i in the next tune. Keep the same rhythm and change the notes.'],
 ['cjam','C Jam Blues','Jazz blues','C blues','Blues chords','C',
  ['C 7 I7 Mixolydian D','F 7 IV7 Mixolydian G','G 7 V7 Mixolydian A'],
  'Count a chorus with your recording. Hear where the band moves to IV and find the V near the end.',
  'The blues makes a dominant seventh sound like home. [F]7 changes the color without leaving the blues.',
  'Hear [E] on [C]7 drop to [E♭] on [F]7. Answer the phrase with [D] on [G]7.',
  'jack','Keep the call and response. Leave the end of each answer empty.'],
 ['all','All of Me','Swing','C major','Dominant chain','E',
  ['C maj7 Imaj7 Ionian D','E 7 V7/vi Mixolydian F♯','A 7 V7/ii Mixolydian B','D m7 ii7 Dorian E'],
  'Follow the opening chord changes with one light stroke each. Hum the melody as the harmony brightens.',
  '[E]7 points to [A]. [A]7 immediately takes on a new job as the dominant of [D] minor.',
  'Sing [G], [G♯], [G] and [F] against the four shapes. Use the same string for the whole line.',
  'moon','Compare the dominant seventh with a minor seventh leading into ii.'],
 ['satin','Satin Doll','Swing','C major','Two ii–V pairs','D',
  ['D m7 ii7 Dorian E','G 7 V7 Mixolydian A','E m7 ii7/D Dorian F♯','A 7 V7/D Mixolydian B'],
  'Hear the question and answer in the opening. Play the second pair with the same light touch as the first.',
  'The first ii–V points to [C]. The next pair moves up a whole step and points to [D].',
  'Start with the [C] major scale. Shift [F] and [C] up a fret for the [D] major sound of the second pair.',
  'autumn','Move the first ii–V idea into the next tune and resolve to its tonic.'],
 ['what','So What','Modal jazz','D Dorian','Modal shift','D',
  ['D m7 i7 Dorian B','E♭ m7 ♭ii7 Dorian C'],
  'Follow the bass on the recording. Count the long stretch on [D] before the half-step lift.',
  'The harmony moves up a semitone while the minor quality stays the same. Listen for the natural sixth of each mode.',
  'Sing [B] over [D]m7 and [C] over [E♭]m7. Move the same fingering up one fret when the mode changes.',
  'swing','Carry the natural sixth into the first minor chord, then try a shorter release.']
];
function toneName(ch,offset){
 const steps=offset===9?5:ch.formula.indexOf(offset)*2;
 return spell(ch.root+offset,letters.indexOf(ch.letter[0])+steps);
}
function chord(spec,shift){
 const [source,q,number,mode,color]=spec.split(' '),letter=shift(source);
 const c={letter,root:pc(letter),q,name:letter+(q==='major'?'':q),number:number.replace(/\/([A-G])$/,(_,note)=>'/'+shift(note)),mode:mode.replace('-',' '),color:shift(color),formula:formulas[q]};
 c.tones=c.formula.map(d=>toneName(c,d));
 return c;
}
function heldRole(song){
 const d=(pc(song.hold)-pc(song.key.split(' ')[0])+12)%12;
 return ['root','♭2','second','minor third','third','fourth','♭5','fifth','♭6','sixth','♭7','seventh'][d];
}
// Always derive from the original study so switching keys never accumulates changes.
function inKey(id,requestedKey){
 const [_,title,style,original,section,hold,specs,first,why,link,transfer,idea]=titles.find(t=>t[0]===id);
 const key=keyOptions({key:original}).includes(requestedKey)?requestedKey:original;
 const from=original.split(' ')[0],to=key.split(' ')[0];
 const semitones=pc(to)-pc(from),steps=letters.indexOf(to[0])-letters.indexOf(from[0]);
 function shift(note){
   const pitch=(pc(note)+semitones+12)%12;
   // In the modal study, the second chord is a fresh tonic a half step higher.
   if(id==='what'&&(note==='E♭'||note==='C')){
     const second=minorKeys[(pc(to)+1)%12];
     return note==='E♭'?second:spell(pitch,letters.indexOf(second[0])+5);
   }
   return spell(pitch,letters.indexOf(note[0])+steps);
 }
 const fill=text=>text.replace(/\[([A-G][♯♭]?)\]/g,(_,note)=>shift(note));
 return {id,title,style,key,section,hold:shift(hold),chords:specs.map(spec=>chord(spec,shift)),
   first:fill(first),why:fill(why),link:fill(link),transfer,idea};
}
const songs=titles.map(([id])=>inKey(id));
const find=id=>songs.find(s=>s.id===id);
const tuning=[50,55,59,64],strings=['D','G','B','e'];
function interval(ch,n){const d=(n-ch.root+12)%12;return d===2?'9':degree[d];}
// Search compact voicings on the top four strings. Triads may double a tone.
function shapes(ch){
 const out=[];
 function place(i,frets,seen){
   if(i===4){
     if(ch.formula.every(d=>seen.includes(d)))out.push(frets.map((f,j)=>({string:strings[j],fret:f,midi:tuning[j]+f,role:degree[seen[j]],name:toneName(ch,seen[j])})));
     return;
   }
   for(let f=1;f<=18;f++){
     const d=(tuning[i]+f-ch.root)%12;
     if(!ch.formula.includes(d)||ch.formula.length===4&&seen.includes(d))continue;
     if(frets.length&&Math.max(f,...frets)-Math.min(f,...frets)>3)continue;
     if(i&&tuning[i]+f<=tuning[i-1]+frets[i-1])continue;
     place(i+1,[...frets,f],[...seen,d]);
   }
 }
 place(0,[],[]);
 return out;
}
function voicings(song,high=false){
 const center=high?11:4;
 let prev;
 const candidates=song.chords.map(ch=>shapes(ch).filter(v=>high?v.some(n=>n.fret>=9):v.every(n=>n.fret<10)));
 const resolves=(a,b)=>a.some((n,i)=>n.role==='♭7'&&b[i].role==='3'&&n.midi===b[i].midi+1);
 return song.chords.map((ch,index)=>{
   const cost=v=>v.reduce((sum,n,i)=>sum+Math.abs(n.fret-center)+(prev?.[i]?0.7*Math.abs(n.fret-prev[i].fret):0),0);
   // Choose both sides of a major cadence for the same one-fret descent in every key.
   const options=candidates[index];
   let preferred=options;
   if(ch.q==='7'&&song.chords[index+1]?.q==='maj7'){
     preferred=options.filter(a=>candidates[index+1].some(b=>resolves(a,b)));
   }else if(ch.q==='maj7'&&prev){
     preferred=options.filter(b=>resolves(prev,b));
   }
   prev=(preferred.length?preferred:options).sort((a,b)=>cost(a)-cost(b))[0];
   return prev;
 });
}
function connection(a,b){
 let best;
 for(const from of a)for(const to of b){
   const move=to.midi-from.midi;
   const score=Math.abs(move)+(move===0?2.6:0)+(from.string===to.string?0:2)+(['3','♭3'].includes(to.role)?0:.45);
   if(!best||score<best.score)best={from,to,move,score};
 }
 return best;
}
function prompt(song,step,index,high){
 // These are short sections. Avoid implying that the last chord always loops to the first.
 if(step===7&&index===song.chords.length-1&&song.id!=='jack'&&song.id!=='what')index--;
 const c=song.chords[index],next=(index+1)%song.chords.length,b=song.chords[next];
 const shapes=voicings(song,high),shape=shapes[index],{from,to}=connection(shape,shapes[next]);
 const target=find(song.transfer);
 const tasks=[
  song.first,
  'Hold '+c.name+' and sing a short line from the recording. Find the melody near this shape while the other notes ring.',
  'Play your line here, then switch positions. Keep the same rhythm. Which shape leaves the melody easiest to reach?',
  'Treat '+song.key+' as home. Sing the roots, then say each number as you change chords.',
  'Pick from the D string to high e. Name each interval in '+c.name+' before you check the fretboard.',
  'Sing '+song.hold+', the '+heldRole(song)+' of '+song.key+'. Hold it as you tap each chord. Hear how its role changes.',
  'Pick '+shape.map(n=>n.name).join(' · ')+' from low to high. Start on another chord tone and leave a beat of silence.',
  'Sing '+from.name+' on '+c.name+', then '+to.name+' on '+b.name+'. Play the first note just before the change and land on the second.',
  'Over '+c.name+', try '+c.letter+' '+c.mode+'. Add just '+c.color+' to the arpeggio. Sing it before you play.',
  song.why,song.link,
  song.idea+' Try it in '+target.title+' with your own ending.'
 ];
 return {index,next,title:stepNames[step],phase:phases[Math.floor(step/3)],text:tasks[step],shape,c,b,from,to};
}
function progress(rows,id){
 const completed=new Set();
 for(const row of rows){
   if(row.curriculum!=='song-v1'||row.settings?.songId!==id)continue;
   const step=row.settings.studyStep;
   if(!Number.isInteger(step)||step<0||step>=stepNames.length)continue;
   if(row.completed)completed.add(step);else completed.delete(step);
 }
 const first=stepNames.findIndex((_,i)=>!completed.has(i));
 return {completed,count:completed.size,next:first===-1?0:first};
}
root.SongStudy={songs,find,inKey,keyOptions,phases,stepNames,progress,interval,pc,prompt,degree,voicings,connection};
})(typeof window==='undefined'?globalThis:window);
