/* Short, untimed harmonic studies. A recording supplied by the player provides the tune and tempo. */
(function(root){
'use strict';
const flat=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const sharp=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const pc=name=>Math.max(flat.indexOf(name),sharp.indexOf(name));
const formulas={m7:[0,3,7,10],maj7:[0,4,7,11],'7':[0,4,7,10],m6:[0,3,7,9],
 '6':[0,4,7,9],'ø7':[0,3,6,10],m:[0,3,7],major:[0,4,7]};
const degree=['1','♭2','2','♭3','3','4','♭5','5','♭6','6','♭7','7'];
const stepNames=['Play the changes','Find the melody','Move up the neck','Number the chords','Name each interval','Hold one note','Outline the chord','Lead into the change','Add one color','Explain the harmony','Connect the scales','Make it your own'];
const phases=['Play the song','Know the notes','Improvise','Take it further'];
// The key is the tonal center of this section. Spellings refer to the study key.
const titles=[
 ['autumn','Autumn Leaves','Swing','B♭ major','Opening ii–V–I','F',
  ['C m7 ii7 Dorian D','F 7 V7 Mixolydian G','B♭ maj7 Imaj7 Ionian C'],
  'Play one soft stroke per chord. Sing the opening as you play. Aim for two smooth passes into B♭.',
  'The opening settles in B♭ major before the tune heads toward its relative minor, G minor.',
  'All three shapes share the B♭ major scale. Sing E♭ on F7, then let it fall to D on B♭maj7.',
  'moon','Move that seventh-to-third resolution to G7 and Cmaj7.'],
 ['moon','Fly Me to the Moon','Swing','C major','Circle of fifths','C',
  ['A m7 vi7 Aeolian B','D m7 ii7 Dorian E','G 7 V7 Mixolydian A','C maj7 Imaj7 Ionian D'],
  'Hum the opening line. Keep your hand moving through the changes, even when the voice rests.',
  'The roots travel by fourths. Am7 sets up the ii–V–I in C.',
  'Keep C from Am7 to Dm7. Sing B on G7 and return to C when the harmony comes home.',
  'autumn','Find the same ii–V–I sound in B♭. Leave a beat of silence before the last chord.'],
 ['summer','Summertime','Ballad','A minor','Minor turnaround','A',
  ['B ø7 iiø7 Locrian C','E 7 V7 Phrygian-dominant F','A m6 i6 Dorian B'],
  'Find the return to minor in your recording. Sing the last word of the phrase and let it ring.',
  'The half-diminished chord sets up E7. Its G♯ pulls toward A, while the sixth keeps the tonic light.',
  'Try G over Bø7, raise it to G♯ on E7, then settle on A. Sing the small steps first.',
  'bossa','Try the same minor resolution with a shorter, offbeat ending.'],
 ['jack','Hit the Road Jack','R&B','A minor','Descending bass','E',
  ['A m i Aeolian B','G major ♭VII Mixolydian A','F major ♭VI Lydian G','E 7 V7 Phrygian-dominant F'],
  'Sing the bass motion, then play the chords with short releases. Leave space for a vocal answer.',
  'Three chords descend through natural minor. The raised seventh in E7 turns the line back toward A.',
  'Keep the notes of A natural minor until E7. Raise G to G♯ there and sing A before the repeat.',
  'swing','Bring the raised seventh into the final dominant chord.'],
 ['swing','Minor Swing','Django jazz','A minor','Minor sixth chords','A',
  ['A m6 i6 Dorian B','D m6 iv6 Dorian E','E 7 V7 Phrygian-dominant F'],
  'Listen for the rhythm guitar. Use short, even strokes and release the fretting pressure between them.',
  'The sixth gives each minor chord its swing color. E7 draws the ear back home to A minor.',
  'Move F♯ in Am6 to F in Dm6. Let that F resolve to E on the dominant.',
  'summer','End a slow minor phrase on the sixth. Compare it with ending on the root.'],
 ['bossa','Blue Bossa','Bossa nova','C minor','Minor ii–V–i','G',
  ['D ø7 iiø7 Locrian E♭','G 7 V7 Phrygian-dominant A♭','C m7 i7 Aeolian D'],
  'Find the cadence back to C minor. Count steadily while you hum the syncopation against the beat.',
  'Dø7 and G7 point to C minor. The B natural in G7 makes a strong pull up to C.',
  'Move B♭ on Dø7 up to B on G7. Resolve to C, then leave room for the next phrase.',
  'summer','Play a minor ii–V–i in A. Keep the same rhythm and change the notes.'],
 ['cjam','C Jam Blues','Jazz blues','C blues','Blues chords','C',
  ['C 7 I7 Mixolydian D','F 7 IV7 Mixolydian G','G 7 V7 Mixolydian A'],
  'Count a chorus with your recording. Hear where the band moves to IV and find the V near the end.',
  'The blues makes a dominant seventh sound like home. F7 changes the color without leaving the blues.',
  'Hear E on C7 drop to E♭ on F7. Answer the phrase with D on G7.',
  'jack','Keep the call and response. Leave the end of each answer empty.'],
 ['all','All of Me','Swing','C major','Dominant chain','E',
  ['C maj7 Imaj7 Ionian D','E 7 V7/vi Mixolydian F♯','A 7 V7/ii Mixolydian B','D m7 ii7 Dorian E'],
  'Follow the opening chord changes with one light stroke each. Hum the melody as the harmony brightens.',
  'E7 points to A. A7 immediately takes on a new job as the dominant of D minor.',
  'Sing G, G♯, G and F against the four shapes. Use the same string for the whole line.',
  'moon','Compare the sound of A7 going to Dm7 with Am7 going to Dm7.'],
 ['satin','Satin Doll','Swing','C major','Two ii–V pairs','D',
  ['D m7 ii7 Dorian E','G 7 V7 Mixolydian A','E m7 ii7/D Dorian F♯','A 7 V7/D Mixolydian B'],
  'Hear the question and answer in the opening. Play the second pair with the same light touch as the first.',
  'The first ii–V points to C. The next pair moves up a whole step and points to D.',
  'Start with the C major scale. Shift F and C up a fret for the D major sound of the second pair.',
  'autumn','Take the first ii–V idea down a whole step and resolve it to B♭.'],
 ['what','So What','Modal jazz','D Dorian','Modal shift','D',
  ['D m7 i7 Dorian B','E♭ m7 ♭ii7 Dorian C'],
  'Follow the bass on the recording. Count the long stretch on D before the half-step lift.',
  'The harmony moves up a semitone while the minor quality stays the same. Listen for the natural sixth of each mode.',
  'Sing B over Dm7 and C over E♭m7. Move the same fingering up one fret when the mode changes.',
  'swing','Carry the natural sixth into the first minor chord, then try a shorter release.']
];
function toneName(ch,offset){
 const n=(ch.root+offset)%12;
 const useSharp=ch.name==='E7'||ch.name==='A7'||ch.name==='Am6';
 return (useSharp?sharp:flat)[n];
}
function chord(spec){
 const [letter,q,number,mode,color]=spec.split(' ');
 const c={letter,root:pc(letter),q,name:letter+(q==='major'?'':q),number,mode:mode.replace('-',' '),color,formula:formulas[q]};
 c.tones=c.formula.map(d=>toneName(c,d));
 return c;
}
function heldRole(song){
 const d=(pc(song.hold)-pc(song.key.split(' ')[0])+12)%12;
 return ['root','♭2','second','minor third','third','fourth','♭5','fifth','♭6','sixth','♭7','seventh'][d];
}
const songs=titles.map(([id,title,style,key,section,hold,specs,first,why,link,transfer,idea])=>
 ({id,title,style,key,section,hold,chords:specs.map(chord),first,why,link,transfer,idea}));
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
 return song.chords.map(ch=>{
   const cost=v=>v.reduce((sum,n,i)=>sum+Math.abs(n.fret-center)+(prev?.[i]?0.7*Math.abs(n.fret-prev[i].fret):0),0);
   const options=shapes(ch).filter(v=>high?v.some(n=>n.fret>=9):v.every(n=>n.fret<10));
   prev=options.sort((a,b)=>cost(a)-cost(b))[0];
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
root.SongStudy={songs,find,phases,stepNames,progress,interval,pc,prompt,degree,voicings,connection};
})(typeof window==='undefined'?globalThis:window);
