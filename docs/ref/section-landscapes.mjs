// The countryside extends to the left of the individual section illustrations.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const at=(x,y,scale,body,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${body}</g>`;
const ink='#205246',sage='#729868',gold='#ecb94e',cream='#fffae9',rust='#bc6948';
const path=(d,color)=>`<path fill="${color}" d="${d}"/>`;
const line=(d,color=ink,w=1.6)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const box=(x,y,w,h,color,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const ear=line('M0 0Q-3-47 0-81','#aa8336',2)+
  path('M-1-18Q-2-38-28-50Q-15-33-1-18M0-22Q3-40 23-46Q6-26 0-22',sage)+
  repeat(7,i=>at(0,-42-i*5,1,path('M0 0Q-8-2-7-11Q1-6 0 0','#ce903a')+
    path('M0 0Q9-4 7-11Q0-7 0 0',gold)+line('M-6-8l-3-9M6-8l3-10','#c79744',.7)))+
  path('M0-74Q-6-81 0-90Q5-81 0-74',gold);
const sprig=line('M0 0Q-7-39 0-78',ink,2)+repeat(5,i=>at(-2,-11-i*13,1-i*.1,
  path('M0 0Q-26 0-29-23Q-5-22 0 0',i%2?sage:ink)+line('M-20-15L0 0','#abbe7b',1)+
  path('M0-5Q11-31 26-26Q21-6 0-5',i%2?'#377558':'#a3b95f')+line('M0-5L17-19',cream,.7)));
const bloom=repeat(15,i=>at(0,0,1,path('M0 0Q-11-12 0-27Q11-10 0 0',i%2?'#f8ce57':gold),i*24))+
  dot(0,0,13,'#795439')+repeat(12,i=>dot(8*Math.cos(i*.53),8*Math.sin(i*.53),1.6,'#cf9550'));
const tree=path('M0 0V-7Q-13-6-4-38Q0-54 5-32Q12-6 2-7V0',ink)+path('M0-8Q-12-8-2-41Z',sage);
const barn=box(-24,-21,53,22,'#e1c996')+path('M-24 1V-21L-9-35 5-21V1Z',cream)+
  path('M-9-35H21L34-20H4Z',rust)+line('M-27-18L-9-36H20L34-21','#804233',2)+
  box(-16,-14,13,15,ink)+box(11,-14,6,7,ink)+box(20,-14,6,7,ink);
const paper=box(-21,-53,44,56,ink,4)+box(-18,-49,38,49,cream,2)+box(-9,-56,19,9,gold,3)+
  repeat(4,i=>at(0,-40+i*10,1,line('M-12 1l2 2 4-5',sage,2)+line('M-2 1H14','#7d9b83',2)));
const wheel=dot(0,0,9,'#193c33')+dot(0,0,5,'#bcc9a0')+dot(0,0,2,ink);
const cab=path('M-22 0V-35H0L14-14V0Z',rust)+path('M-15-30H-3L6-16H-15Z','#bddcce')+box(-24,-9,40,9,ink,2)+at(0,0,1,wheel);
const crate=box(-12,-20,26,21,'#ce9045')+box(-12,-20,26,6,'#f0c273')+line('M-8-11L10-2M-8-2L10-11','#e8b16e',2);
const lens=dot(0,0,26,ink)+dot(0,0,22,'#eeffffb0')+line('M18 18l24 24',ink,8)+line('M-16-4q1-7 9-10',cream,3);
const bottle=box(-13,-43,26,45,ink,6)+box(-8,-51,16,10,'#cc9442',2)+box(-13,-31,26,22,cream)+
  path('M-6-13Q-8-24 7-27Q10-14-6-13',sage)+line('M-6-13 3-21',ink);
const dataGrid=box(-40,-36,80,53,ink,5)+box(-37,-33,74,46,cream,3)+repeat(28,i=>box(-34+i%7*10,-29+Math.floor(i/7)*10,8,8,[sage,'#afcfa2','#e4b46a','#c98565','#96bdca'][(i*7+i%3)%5],1));
const page=box(-23,-49,46,58,cream,3)+line('M-23-49H23V9H-23Z',sage)+repeat(4,i=>box(-15,-40+i*9,30,3,sage,1));
const scenes={
  registry:at(321,88,.84,bottle,-8)+at(377,95,.96,sprig,12)+at(378,51,.88,lens,-6),
  'efficacy-tables':at(298,94,.82,sprig,-15)+at(362,71,1.15,dataGrid,-4)+at(420,100,.98,ear,14),
  efficacy:at(343,95,1.05,sprig,-12)+at(394,84,1.03,bloom,-8)+at(340,51,1.06,lens,-10),
  varieties:at(309,94,.95,ear,-18)+at(342,93,1.02,ear,5)+at(385,94,.84,sprig,12)+at(406,35,.95,bloom),
  'climate-guide':at(300,96,.84,ear,-13)+path('M328 44q-5-16 15-17 12-29 36-6 24-4 25 19Z','#94b8b9')+
    repeat(6,i=>line('M'+(337+i*11)+' 48l-5 10','#669b9c',2.5))+at(414,93,.76,sprig,14),
  price:at(324,89,.84,bottle)+at(357,89,1.15,bottle)+at(397,90,.95,bottle)+
    at(376,49,1,path('M-9 0H13L30 17 6 41-12 23Z',gold)+dot(1,10,3,cream)+line('M-1 30 17 12M4 15h.1M14 25h.1',ink,3),9),
  portfolio:at(290,80,1.4,tree)+at(311,81,.86,tree)+box(365,30,22,51,cream)+box(380,30,7,51,'#b3b893')+
    path('M362 31 376 19 390 31Z',ink)+at(346,84,1.42,barn)+at(419,88,1.65,tree),
  treatments:at(301,89,.65,sprig,-19)+at(348,91,1.29,paper,-7)+at(389,91,.98,bottle,9)+at(428,99,.92,ear,12),
  schedule:at(350,80,1.13,box(-50,-29,36,22,gold,7)+at(0,0,1,cab)+at(-43,0,1.26,wheel)+
    line('M-23-16H-162l59-8 80 5M-109-16l6-8 6 8M-70-16l6-5 6 5',ink,2)+
    repeat(9,i=>at(-159+i*12,-15,1,line('M0 0v4',ink,2)+path('M0 4l-6 19H6Z','#cfe9e8bb')))),
  order:at(343,88,1.22,paper,8)+at(394,89,1.24,crate)+at(417,89,1.12,bottle)+at(290,92,.72,ear,-15),
  'multi-order':at(262,72,.83,barn)+at(322,87,1.06,barn)+at(385,80,.95,page,-15)+at(408,80,1.18,paper,13),
  deliveries:at(398,80,1.12,box(-97,-44,72,43,'#e0b66a',3)+box(-100,-8,80,8,ink)+
    repeat(10,i=>box(-93+i*7,-41,2,31,'#c79651'))+at(0,0,1,cab)+at(-83,0,1,wheel)+at(-63,0,1,wheel)),
  exchange:at(325,77,1.1,page,-10)+at(390,73,1.1,page,10)+
    line('M338 41H377L368 32M377 41L368 50M377 65H338L347 56M338 65L347 74',ink,4)
};
export function sectionArt(view){
  if(!scenes[view])return '';
  const sunX=180+Object.keys(scenes).indexOf(view)*4;
  return `<svg viewBox="-300 -14 850 126" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <radialGradient id="field-sunrise">
        <stop stop-color="#ffda78" stop-opacity=".66"/>
        <stop offset="1" stop-color="#ffe395" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="${sunX}" cy="55" rx="345" ry="99" fill="url(#field-sunrise)"/>
    ${dot(sunX,46,40,'#ffe6a1')+dot(sunX,46,32,'#fac256')}
    ${path('M-201 46q34-6 69-4 16-20 38-12 33-30 66 3 16-8 48 6l61 5Z M228 32l54-5q12-14 26-10 14-16 35-5 13-3 31 11l46 5Z M125 45l45-3 76 4Z','#fffdf0')}
    ${line('M-72 22q6-4 11 1 6-7 13-5M-36 9q5-3 9 1 5-6 11-4M-29 28q4-2 7 1 3-5 9-4','#71846a',1.6)}
    ${path('M-300 70Q-171 24-35 56T161 52Q215 35 323 54T550 42V112H-300Z','#c1cb98')}
    ${path('M-300 70Q-200 48-119 64T85 61Q163 43 249 64T404 65T550 48V112H-300Z','#86a376')}
    ${path('M-300 90Q-81 59 174 73T550 58V112H-300Z','#ebba55')}
    ${repeat(9,n=>line('M93 73Q247 '+(76+n*3)+' 550 '+(60+n*7),'#ffe4a0',1.9))}
    ${at(-48,71,.45,tree)+at(-39,71,.7,tree)+at(-31,71,.36,tree)+at(20,71,.48,barn)}
    ${at(86,75,.82,tree)+at(98,75,1.02,tree)+at(108,75,.55,tree)+at(147,76,.76,barn)+at(244,76,.49,barn)+at(259,75,.72,tree)}
    ${path('M-300 84Q-135 58 138 76Q17 88-1 112H-300Z','#659253')}
    ${repeat(10,n=>path('M119 76Q'+(-148+n*22)+' 73 '+(-324+n*32)+' 112h14Q'+(-139+n*22)+' 75 119 76','#abc66b'))}
    ${repeat(7,n=>line('M165 77Q'+(142+n*12)+' 82 '+(23+n*34)+' 114','#ffde82',2.7))}
    ${path('M59 112Q224 59 355 80T550 64V112Z','#618951')}
    ${scenes[view]}
    ${path('M140 112Q296 81 376 94T550 71V112Z','#2d6246')}
    ${at(466,124,.84,ear,-17)+at(486,118,.99,ear,3)+at(508,123,.89,ear,21)}
    ${path('M396 112Q450 82 476 87L451 105Q459 87 519 63L482 110L550 81V112Z','#214f3b')}
  </svg>`;
}
