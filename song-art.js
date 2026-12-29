/* Original record sleeves for the songbook. All artwork is drawn locally. */
(function(root){
const paper='#f5dfad',ink='#13292c',orange='#ed663e',gold='#f3ad46',teal='#42968e';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,stroke='',width=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+(stroke||'none')+'" stroke-width="'+width+'"/>';
const band=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const line=(d,c,w=2)=>path(d,'none',c,w);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function leaf(x,y,a,z,c){
 return '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+z+')">'+
 path('M0 0 Q-34 -28 0 -75 Q32 -31 0 0',c)+line('M0 5 Q-3 -18 0 -60 M-1 -17 L-12 -32 M-1 -30 L10 -44',ink,1.2)+'</g>';
}
function autumn(){
 return circle(123,80,77,gold)+path('M0 130Q64 84 145 120L200 76V200H0Z','#397c75')+
 path('M0 169Q86 130 165 150L200 142V200H0Z','#1a4a46')+
 line('M4 209 Q38 125 148 15 M39 147 Q46 100 24 65 M66 106 Q98 103 155 62 M23 173 Q67 134 122 134',ink,3)+
 leaf(39,137,-25,1.03,orange)+leaf(40,119,10,.83,paper)+leaf(87,85,-12,1.08,ink)+leaf(85,86,52,1.15,'#cc462c')+
 leaf(109,59,25,.84,paper)+leaf(66,107,84,1.02,ink)+leaf(98,96,76,1.15,'#f59a35')+
 leaf(25,172,-15,.82,ink)+leaf(47,153,37,.88,orange)+leaf(61,143,96,1.16,paper)+leaf(114,132,59,1.14,orange)+
 leaf(108,134,113,.82,gold)+leaf(43,157,119,1.06,teal)+leaf(171,192,144,.38,orange)+leaf(159,29,53,.36,teal);
}
const prints={
 autumn:()=>['#efe1bd',autumn()],
 moon:()=>['#263e66',circle(116,82,68,paper)+circle(145,59,56,'#263e66')+
  repeat(5,i=>line('M-10 '+(133+i*14)+' Q80 '+(185+i*10)+' 215 '+(96+i*13),'#74adbf',6))+
  [[24,38],[147,55],[96,176],[174,22],[24,98],[129,17]].map(([x,y])=>path('M'+x+' '+y+' l3 -12 3 12 12 3 -12 3 -3 12 -3 -12 -12 -3Z',gold)).join('')],
 summer:()=>['#f7d791',circle(112,93,74,orange)+band(0,109,200,91,'#24464b')+
  repeat(6,i=>line('M-15 '+(116+i*15)+' Q45 '+(100+i*15)+' 97 '+(116+i*15)+' T215 '+(116+i*15),i%2?teal:paper,7))+
  path('M58 109L92 42L89 109Z',ink)+path('M96 109L97 71L113 109Z',paper)],
 jack:()=>['#cf4a31',circle(55,58,40,gold)+path('M0 96L138 58L200 82V200H0Z',ink)+
  path('M-45 200L133 62L80 200Z',paper)+path('M63 200L133 62L163 200Z','#224850')+
  line('M89 185L98 165 M104 149L110 135 M115 119L119 111 M123 99L126 93',paper,5)+
  line('M160 39V114M141 45H187M192 49L129 35',ink,5)],
 swing:()=>['#e3a64d',path('M67 75Q5 25 32 0H154Q193 31 133 75Q103 91 160 114Q216 142 160 200H30Q-16 142 45 114Q100 92 67 75',ink)+
  circle(100,110,34,orange)+circle(100,110,25,paper)+circle(100,110,20,ink)+band(70,160,60,9,orange)+
  repeat(6,i=>band(81+i*7,0,2,166,paper))],
 bossa:()=>['#35648a',circle(54,40,52,gold)+
  repeat(8,i=>path('M-10 '+(60+i*22)+' C50 '+(-4+i*23)+' 124 '+(130+i*19)+' 215 '+(21+i*21)+'V220H-10Z',[paper,'#193953','#4a9fa2'][i%3]))],
 cjam:()=>[ink,repeat(5,i=>circle(102,100,97-i*16,[orange,ink,gold,ink,teal][i]))+
  path('M102 100L200 39V163Z',ink)+circle(150,110,21,paper)+band(164,27,7,85,paper)],
 all:()=>['#98465a',circle(66,68,58,paper)+circle(141,65,56,orange)+path('M9 76Q20 135 110 193L192 80L96 55Z','#e77858')+
  path('M52 8L134 65L91 85L140 101L97 152L103 108L66 91L100 62Z',ink)],
 satin:()=>['#7b6496',circle(140,45,54,'#eda489')+
  repeat(7,i=>line('M'+(-28+i*26)+' -5 C'+(160+i*17)+' 45 '+(-90+i*24)+' 135 '+(63+i*26)+' 220',i%2?paper:ink,12))],
 what:()=>['#327f79',repeat(7,i=>band(12+i*27,25+i%3*23,16,172-i%3*23,i%2?paper:ink))+
  path('M-10 144L200 51V105L-10 198Z',orange)+circle(103,125,28,gold)]
};
function cover(song){
 const [color,art]=prints[song.id]();
 return '<svg class="sleeve" aria-hidden="true" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">'+band(0,0,200,200,color)+art+'</svg>';
}
root.SongArt={cover};
})(window);
