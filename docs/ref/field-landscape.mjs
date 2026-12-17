export function landscape(canvas,dark=false) {
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.setTransform(2,0,0,2,0,0);
    let seed=51256;
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
    const fill=(d,col)=>{ctx.fillStyle=col;ctx.fill(new Path2D(d));};
    const stroke=(d,col,w=1)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke(new Path2D(d));};
    const oval=(x,y,a,b,color,r=0)=>{ctx.beginPath();ctx.ellipse(x,y,a,b,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()};
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const grad=(y0,y1,stops)=>{const g=ctx.createLinearGradient(0,y0,0,y1);stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g};
    const sky=grad(0,182,dark?['#213f3e','#5b7665','#d4ad69']:['#e0ebdf','#f8f2d9','#f9e7bb']);
    rect(0,0,720,282,sky);
    const sun=dark?'#ecd288':'#f5ca69';
    const glare=ctx.createRadialGradient(455,87,35,455,87,157);
    glare.addColorStop(0,dark?'#f1bb713a':'#fff3b496');glare.addColorStop(1,'#ffe6b300');
    rect(0,0,720,240,glare);
    oval(455,88,49,49,sun);
    const cloud=dark?'#ebd9a620':'#fffdf0c4';
    fill('M88 77 Q134 69 159 72 Q179 53 210 60 Q222 39 257 48 Q272 50 278 60 Q315 51 333 71 L388 77Z',cloud);
    fill('M493 53 Q545 49 552 43 Q569 30 581 36 Q599 13 627 38 Q652 37 659 46 L709 52Z',cloud);
    fill('M339 100 Q371 92 388 96 L421 98 L491 101 L514 104 L316 104Z',cloud);
    for(let i=0;i<22;i++) rect(120+rand()*530,60+rand()*60,6+rand()*65,.5+rand(),cloud);
    for(const [x,y,s] of [[360,46,1],[333,57,.62],[378,60,.7],[350,67,.44]]) {
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(-.16);
      stroke('M-10 -3 Q-3 -4 0 1 Q3 -4 10 -3',dark?'#eddca7':'#456254',1.5);ctx.restore();
    }
    fill('M0 166 Q79 157 134 143 T248 136 Q335 118 379 130 Q449 105 524 126 Q596 137 670 109 L720 102 V282 H0Z',dark?'#4c6552':'#bccaa3');
    fill('M0 197 Q155 108 267 143 Q357 122 426 144 Q485 121 510 127 Q565 107 647 117 L720 132 V282 H0Z',dark?'#384f46':'#94ae84');
    function poplar(x,y,h,w,c) {
      rect(x-w*.09,y-h*.42,w*.18,h*.45,c);
      oval(x,y-h*.56,w*.41,h*.43,c,.03);
      for(let i=0;i<14;i++){
        const t=rand()*.7+.16;
        oval(x+(rand()-.5)*w*(1-t),y-h*t,w*(1-t)*.29,h*(.05+rand()*.075),c);
      }
    }
    for(let x=140;x<730;x+=2.15){
      const y=151+8*Math.sin(x/60)-.15*Math.max(0,x-460);
      const h=3+rand()*5;
      oval(x,y,h*.89,h,dark?'#2a493e':'#72946e');
    }
    fill('M0 157 C220 141 336 158 417 151 S590 107 726 135 V282 H0Z',dark?'#788653':'#c3ce77');
    fill('M0 170 Q190 119 310 167 L414 154 Q536 149 720 175 V282 H0Z',dark?'#857543':'#e6c46a');
    fill('M0 160 Q263 116 449 170 Q610 137 732 165 V282 H0Z',dark?'#536741':'#86a95c');
    for(const [x,h] of [[286,17],[291,24],[299,20],[311,15],[463,16],[468,27],[476,39],[484,32],[523,28],[530,20],[536,26],[557,35],[566,40],[578,22]])poplar(x,153,h,h*.26,dark?'#193d31':'#355f47');
    function barn(x,y,s) {
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      const side=dark?'#bea971':'#e7d9af',wall=dark?'#f0d399':'#faf0d3';
      rect(4,-15,30,15,side);
      fill('M-13 0 V-15 L-2 -25 L10 -14 V0Z',wall);
      fill('M-2 -25 H24 L37 -14 H9Z','#9b5338');
      stroke('M-15 -13 L-2 -26 H24 L37 -14','#683e2c',1.6);
      rect(-6,-10,8,10,'#385144');rect(16,-10,5,4,'#647358');rect(25,-10,5,4,'#647358');ctx.restore();
    }
    barn(381,154,.61);
    for(const [x,h] of [[437,35],[451,28]]) {
      rect(x,153-h,13,h,dark?'#bcaf8d':'#eee0bc');
      rect(x+8,153-h,5,h,'#a1a88a');rect(x+2,153-h,2,h,'#fff0c7');
      fill('M'+(x-1)+' '+(153-h)+' l7 -6 l8 6Z','#335749');
    }
    barn(409,156,1);barn(506,147,.52);
    for(let i=0;i<58;i++) {
      const x=287+rand()*280,y=156+3*Math.sin(x/28)-Math.max(0,x-420)*.10;
      if(x>391&&x<447)continue;
      const a=2+rand()*5;
      oval(x,y,a*1.5,a,rand()>.5?'#386646':'#587744');
    }
    fill('M0 205 Q202 166 369 169 Q510 134 730 171 V282 H0Z',dark?'#aa8344':'#efcc65');
    for(let i=0;i<22;i++){
      const x=i*38+5;
      stroke('M'+(360+i*7)+' 158 Q'+(300+x*.5)+' 165 '+x+' 214',dark?'#bb9750':'#d9ab45',1+i%3*.4);
    }
    fill('M0 196 Q150 145 342 185 L410 207 L0 282Z',dark?'#485b39':'#89a052');
    fill('M140 282 Q398 170 735 161 V282Z',dark?'#426442':'#6b9249');
    fill('M0 198 C197 152 336 178 631 282 H0Z',dark?'#30553b':'#4e803f');
    for(let i=0;i<15;i++){
      const end=40+i*46;
      const x=146+i*16;
      fill('M'+x+' 181 Q'+(x+26+i*4)+' 186 '+end+' 287 l19 0 Q'+(x+28+i*4)+' 188 '+(x+5)+' 181Z',dark?'#71834b':'#a1b95e');
    }
    fill('M302 282 Q467 183 729 181 L729 285Z',dark?'#234839':'#306442');
    for(let i=0;i<12;i++){
      const x=338+i*48;
      fill('M'+x+' 284 Q'+(506+i*24)+' 191 '+(683+6*i)+' 182 Q'+(490+i*24)+' 196 '+(x+19)+' 284Z',dark?'#597343':'#77a056');
    }
    fill('M83 282 Q218 205 341 219 Q201 224 161 282Z',dark?'#a59658':'#ead085');
    for(let i=0;i<1900;i++){
      const y=156+rand()*135,x=rand()*722;
      rect(x,y,rand()*4+.6,.45,rand()>.48?'#f5e69951':'#12331f35');
    }
    function wheat(x,y,h,lean,tone,shade,s) {
      ctx.save();ctx.translate(x,y);ctx.rotate(lean);ctx.scale(s,s);
      const len=h/s,ear=62;
      ctx.beginPath();ctx.moveTo(0,8);ctx.quadraticCurveTo(2,-len*.52,0,-len+7);ctx.strokeStyle=shade;ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.moveTo(-1,8);ctx.lineTo(-1,-len+6);ctx.strokeStyle=tone;ctx.lineWidth=1.5;ctx.stroke();
      for(let i=0;i<3;i++) {
        const side=i%2===0?-1:1,Y=-(len-ear)*(.18+i*.28),d=(38+i*12)*side;
        fill('M0 '+Y+' q'+(d*.45)+' -56 '+d+' -69 q'+(-d*.47)+' 34 '+(-d)+' 79Z',i===0?shade:tone);
        stroke('M0 '+Y+' q'+(d*.49)+' -50 '+d+' -69',shade,.8);
      }
      ctx.translate(0,-len);
      for(let i=0;i<8;i++)for(const sign of [-1,1]) {
        const offset=i*7.2+8+sign*2;
        const w=(5+i*.64)*sign;
        stroke('M'+w+' '+offset+' q'+(sign*6)+' -13 '+(sign*7.8)+' -35',tone,.86);
        fill('M0 '+(offset+9)+' Q'+(w*1.57)+' '+(offset+5)+' '+w+' '+(offset-9)+' Q'+(-sign*2)+' '+(offset-3)+' 0 '+(offset+9)+'Z',tone);
        stroke('M0 '+(offset+9)+' Q'+(w*.96)+' '+(offset+6)+' '+w+' '+(offset-9),shade,1.1);
      }
      ctx.restore();
    }
    for(let i=0;i<155;i++) {
      const x=480+rand()*273,y=293,h=rand()*(70+.32*(x-480));
      fill('M'+x+' '+y+' q0 '+(-h*.75)+' '+(rand()*60-35)+' '+(-h)+' L'+(x+6)+' '+y+'Z',rand()>.4?'#174c36':'#2d6543');
    }
    wheat(651,315,216,-.39,'#305c37','#1a4832',1.08);
    wheat(683,303,200,.17,'#628042','#244d35',1.02);
    wheat(609,318,172,-.6,'#234f34','#153e30',.92);
    wheat(662,305,228,-.16,'#e9bc53','#976e2d',1.16);
    wheat(709,312,181,.09,'#d5a843','#85652e',1.07);
    wheat(608,304,189,-.37,'#f2ca66','#a57833',.96);
    wheat(565,319,140,-.68,'#a2af5a','#375532',.86);
    const img=ctx.getImageData(0,0,canvas.width,canvas.height);
    const data=img.data;
    for(let i=0;i<data.length;i+=4){
      const t=(rand()+rand()-1)*12;
      for(let j=0;j<3;j++) data[i+j]+=t;
    }
    ctx.putImageData(img,0,0);
    if(dark){rect(0,0,720,282,'#11363038');}
  }

