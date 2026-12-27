import {Buf,mix,hash} from '../core.mjs';
const S=()=>new Buf(140,130),I='#43345f',PI=Math.PI;
const layer=s=>(f,c)=>{const q=S();f(q);q.outline(c);s.blit(q,0,0)};
const body=(s,y0,y1,w,cf,R)=>{for(let y=y0;y<y1;y++){const t=(y-y0)/(y1-y0),W=w(t),c=cf(t);if(!(W>0))continue;for(let x=Math.ceil(c-W);x<=c+W;x++){const nx=(x-c)/W,l=-.55*nx-(t-.45)*1.15+.35*Math.sqrt(1-nx*nx);let i=l>.72?0:l>.25?1:l>-.25?2:l>-.7?3:4;if(nx>.86&&nx<.95&&t>.45&&t<.85)i=1;s.p(x,y,R[i])}}};
const eyes=(s,a,b,y,rx=4.4,ry=6.2)=>{for(const x of[a,b]){s.ell(x,y,rx,ry,I);s.rect(x-2,y-4,3,3,'#ffffff');s.p(x+2,y+3,'#ffffff');s.p(x+1,y+4,'#8f7fc0')}};
const bigEyes=(s,a,b,y,k=1)=>{for(const x of[a,b]){s.ell(x,y,6*k,7.4*k,I);s.ell(x+1,y+4*k,3.6*k,2.6*k,'#7c68b4');s.ell(x-2*k,y-4*k,2.2*k,2.4*k,'#fff');s.rect(x+2,y+2,k<1?1:2,k<1?1:2,'#e6dcff')}};
const blush=(s,a,b,y,c='#ffa9c4')=>{s.ell(a,y,4,2.2,c);s.ell(b,y,4,2.2,c)};
const smile=(s,x,y)=>s.art(x-4,y,['m.......m','mm.....mm','.mmmmmmm.','..mpppm..','...mmm...'],{m:I,p:'#ff9fbb'});
const drop=(s,R,x,y,r,ry=r*.9)=>layer(s)(q=>{q.ell(x,y,r,ry,R);q.p(x-1,y-1,'#fff')});
const antennae=(lay,cx,cy,c1,c2,stem,out,k=1)=>lay(q=>{for(const m of[-1,1]){const pts=[];for(let i=0;i<=22;i++){const t=i/22;pts.push([cx+m*(7*k+t*20*k+Math.sin(t*3)*3),cy-t*24*k+t*t*8*k])}
 pts.forEach(([x,y],i)=>{if(i>5&&i%3===0){const l=Math.round(5*k*Math.sin(i/22*2.9))+1;q.line(x,y,x+m*l*.4,y-l,c1);q.line(x,y,x+m*l*.7,y+l*.8,c2)}});for(let i=1;i<pts.length;i++)q.line(...pts[i-1],...pts[i],stem,2)}},out);
const fuzz=(q,cx,cy,rx,ry,R,n=30,len=4)=>{for(let i=0;i<n;i++){const a=i/n*2*PI,x=cx+Math.cos(a)*(rx-3),y=cy+Math.sin(a)*(ry-3),l=len*(.7+hash(i,3)*.6),d=Math.cos(a)*.6+Math.sin(a)*.7;q.cap(x,y,x+Math.cos(a)*(l+2),y+Math.sin(a)*(l+2)+1,3.4,1,R[d>.55?3:d>.1?2:d>-.5?1:0])}q.ell(cx,cy,rx,ry,R,{noise:.14})};
const ruff=(s,lay,cx,cy,w,R,k=1)=>{lay(q=>{for(let i=0;i<13;i++){const t=i/12,x=cx-w+t*w*2,y=cy+Math.sin(t*PI)*7*k;q.cap(x,y-3*k,x+(t-.5)*7,y+5*k,4.6*k,1.6*k,t>.7?R.slice(1):R.slice(0,3))}for(let i=0;i<9;i++){const t=i/8,x=cx-w*.76+t*w*1.52,y=cy-1+Math.sin(t*PI)*3*k;q.cap(x,y-2*k,x+(t-.5)*4,y+3*k,3.6*k,1.4*k,t>.75?R[2]:R[0])}});for(let i=0;i<9;i++){const t=i/8,x=cx-w*.7+t*w*1.4,y=cy+4*k+Math.sin(t*PI)*3*k;s.line(x,y,x+(t-.5)*3,y+2,R[2])}};
const tuft=(q,cx,y,c)=>[-7,-3,1,5,8].forEach((d,i)=>q.cap(cx+d,y+[3,1,0,2,4][i]+4,cx+d*1.2,y+[3,1,0,2,4][i],2.2,1,c));
const spot=(x,y,a,b,k=1)=>{const d=Math.hypot(x-a,y-b);if(Math.hypot(x-a+1.5,y-b+2)<1.7*k)return'#fffaf0';if(d<5.2*k)return I;if(d<7.6*k)return'#ffe29a';if(d<9.6*k)return'#ffb3cb'};

// ---- blobs
export function puddle(){const s=S(),lay=layer(s),R=['#ffeaf0','#ffcfdd','#ffb0c8','#f191b4','#d5779f'];
 lay(q=>{[[30,113,15,6],[47,116,20,5.5],[92,116,21,5.5],[109,112,14,6],[70,117,26,5]].forEach(a=>q.ell(...a,R.slice(1),{n:2.3}));
  body(q,78,119,t=>t<.62?35*Math.sqrt(1-((.62-t)/.62)**2.3):35+9*((t-.62)/.38)**2,()=>69,R);
  q.ell(26,112,6,1.8,R[0]);q.ell(108,110,5,1.6,R[0])});
 s.ell(47,92,3.6,5.5,'#fffafc');s.ell(45,101,1.8,2,'#fffafc');
 [[52,112,2],[88,111,2.6],[95,106,1.6]].forEach(([x,y,r])=>{s.ell(x,y,r,r,'#ffdfe9');s.p(x-1,y-1,'#fff')});
 for(const x of[58,81]){s.ell(x,98,5,5,I,{clip:(a,b)=>b>97});s.rect(x-4,97,9,1,I);const o=x<69?-1:1;s.p(x+o*5,98,I);s.p(x+o*6,99,I);s.p(x-o*5,97,I);s.rect(x-2,98,2,2,'#fff');s.p(x+2,101,'#8f7fc0')}
 blush(s,49,91,105,'#ff8fb2');s.art(66,103,['.mmmm.','m....m'].reverse(),{m:I});s.art(73,104,['d','d','D'],{d:'#d9f3ff',D:'#a9dcf5'});
 lay(q=>{q.line(69,78,70,67,'#8fcb98',2);q.ell(61,64,9,5,['#e0f8cb','#b4e4ab','#86c596'],{n:1.7});q.ell(80,61,10,5.5,['#d2f2bf','#a8dba6','#7fbd92'],{n:1.7});q.line(56,64,67,65,'#86c596');q.line(74,63,85,60,'#7fbd92')});
 drop(s,R,16,121,4,2.4);drop(s,R,126,120,5,2.8);return s}

export function droplet(){const s=S(),lay=layer(s),R=['#fffbe0','#fff0ae','#ffe07f','#f3c067','#d99c62'];
 lay(q=>{q.ell(58,117,8,4.5,R.slice(1));q.ell(81,117,8,4.5,R.slice(1))});
 lay(q=>q.cap(94,88,109,76,7,5.5,R));lay(q=>q.cap(45,92,33,102,7,5.5,R));
 lay(q=>{body(q,38,117,t=>t<.66?31*Math.sin(PI/2*t/.66)**1.45+1.5:32.5*Math.sqrt(Math.max(0,1-((t-.66)/.35)**2.5)),t=>69+13*(1-t)**3.2,R);q.cap(80,40,88,43,3.6,2.4,R.slice(0,4));q.ell(89,45,3,3,R.slice(1,4))});
 s.ell(54,76,3.5,7,'#fffef5');s.ell(52,87,2,2,'#fffef5');
 eyes(s,59,80,83);blush(s,51,88,92,'#ffab9f');smile(s,69,88);
 lay(q=>{for(let y=98;y<107;y++){const w=33-(y>104?1:0);for(let x=69-w;x<=69+w;x++){const n=(x-69)/33,yy=y+Math.round((1-n*n)*3);q.p(x,yy,Math.floor((x+y)/5)&1?(n>.5?'#a78fe0':'#c1b0f7'):(n>.5?'#e6d3e6':'#fff6fb'))}}
  q.poly([[80,104],[90,103],[93,119],[83,121]],(x,y)=>Math.floor(y/4)&1?'#b7a3f0':'#fff6fb');for(const x of[84,87,90,92])q.line(x,120,x,123,'#b7a3f0')});
 drop(s,R,104,45,2.6);drop(s,R,99,36,1.6);return s}

export function mochi(){const s=S(),lay=layer(s),R=['#fffdf8','#fff3ea','#fbe0d8','#eec4c4','#d9a5b2'],J=['#c3def7','#a1c5ee','#7fa3da','#6586c0'];
 lay(q=>{for(const x of[56,82]){q.cap(x,104,x,112,7,6.5,J.slice(1));q.ell(x-1,116,9,4.5,['#ffd9e2','#ffb3c8','#e58fb0'],{n:2.6});q.rect(x-10,118,19,2,'#fffaf4')}});
 lay(q=>{q.cap(98,82,112,70,7,6,R)});
 lay(q=>{q.ell(69,80,34,30,R,{n:2.35});for(let y=88;y<111;y++)for(let x=33;x<106;x++)if(q.g(x,y)&&y>89+((x-69)/34)**2*-4){const n=(x-69)/34;q.p(x,y,n<-.6?J[0]:n<.2?J[1]:n<.68?J[2]:J[3])}
  q.poly([[55,82],[84,82],[86,93],[53,93]],x=>x<62?J[0]:x<79?J[1]:J[2]);
  for(let i=0;i<=20;i++)for(let k=0;k<3;k++){const a=55-i,b=84+i,y=Math.round(83-i*.22)+k;if(q.g(a,y))q.p(a,y,J[1]);if(q.g(b,y))q.p(b,y,J[2])}q.rect(55,83,3,3,'#ffe29a');q.rect(81,83,3,3,'#ffe29a');
  q.poly([[61,92],[78,92],[78,101],[70,105],[61,101]],J[0]);q.line(61,92,77,92,J[3]);for(let y=93;y<102;y+=2){q.p(61,y,J[3]);q.p(77,y,J[3])}q.art(67,95,['h.h','hhh','.h.'],{h:'#ff9fb8'})});
 lay(q=>q.cap(37,86,30,98,7,6,R));
 eyes(s,58,80,68,4,5.6);blush(s,49,89,75,'#ffb3bf');s.art(66,73,['m..m..m','.mm.mm.'],{m:I});
 lay(q=>{const B=['#ffc2c8','#f79aa9','#dc7592','#b95b80'];q.ell(66,50,25,9.5,B,{n:2.2});q.rect(48,55,37,4,B[2]);q.rect(65,38,3,4,B[2])});
 s.ell(55,46,6,1.6,'#ffdce0');return s}

export function aquarium(){const s=S(),lay=layer(s),R=['#e6fbff','#c3efff','#9fdcfa','#80c3ee','#6aa6dc'];
 lay(q=>{q.cap(100,92,113,80,8,6,R);q.cap(38,92,27,82,8,6,R);
 body(q,50,120,t=>t<.68?37*Math.sqrt(1-((.68-t)/.68)**2.5):37*Math.sqrt(Math.max(0,1-((t-.68)/.33)**3.4)),()=>69,R)});
 const inside=(x,y,c)=>{if(R.includes(s.g(x,y)))s.p(x,y,c)};
 for(let y=109;y<119;y++)for(let x=34;x<106;x++)if(y>111+Math.sin(x/7)*1.6)inside(x,y,hash(x>>1,y>>1)>.7?'#ffc9b8':hash(x>>1,y>>1)>.35?'#ffe9c4':'#f3cfae');
 const weed=(x,h,c)=>{for(let j=0;j<h;j++){const X=Math.round(x+Math.sin(j/3)*2);inside(X,112-j,c);inside(X+1,112-j,mix(c,'#fff',.3));if(j%4===1){inside(X-1,112-j,c);inside(X+2,111-j,c)}}};weed(44,22,'#6fbf94');weed(49,13,'#8fd3a0');weed(95,17,'#c08fdd');
 s.art(76,102,['p.p.p.p.p','ppppppppp','.ppppppp.','.ppdddpp.','.ppdddpp.','pppdddppp','pppdddppp','pppdddppp'],{p:'#f0c2dc',d:'#9c78b0'});
 const fish=(x,y,c,d,f)=>{const a=['...ccc...t','.cccccc.tt','ckcwccccct','.cccccc.tt','...ddd...t'];s.art(x,y,f?a.map(r=>[...r].reverse().join('')):a,{c,k:I,w:'#fff6e6',t:d,d})};
 fish(56,100,'#ffab7d','#f08a78');fish(86,92,'#ffe08a','#f3b970',1);
 [[63,96,1.6],[66,91,1],[97,84,2],[52,75,1.6],[90,70,1.4]].forEach(([x,y,r])=>{s.ell(x,y,r,r,'#f4feff')});
 s.ell(45,79,3.4,7,'#fafeff');s.ell(43,89,1.8,2,'#fafeff');
 eyes(s,59,80,82);blush(s,50,89,90,'#ffb5d5');s.art(67,87,['.mmm.','mpppm','mpppm','.mmm.'],{m:I,p:'#ff9fbb'});
 lay(q=>{for(let x=42;x<=96;x++){const n=(x-69)/28,y=Math.round(66-(1-n*n)*3);q.rect(x,y,1,4,x>86?'#e88fa8':'#ffb0c0')}
  q.ell(58,60,11,8,'#ff9fb5',{n:3});q.ell(80,60,11,8,'#ff9fb5',{n:3});q.ell(58,60,8.4,5.6,['#f1fdff','#d2f0ff','#a9d6f3'],{n:3});q.ell(80,60,8.4,5.6,['#f1fdff','#d2f0ff','#a9d6f3'],{n:3});
  q.line(54,62,58,57,'#fff',2);q.line(76,62,80,57,'#fff',2);q.line(99,74,103,50,'#ffd98a',3);q.rect(102,46,4,5,'#ff9fb5')});
 s.glass=new Set(R);s.alpha=.68;return s}

// ---- moths
const CR=['#fffdf4','#fff1dc','#f2d9c6','#d8b6b4'];
export function puff(){const s=S(),lay=layer(s),Y=['#fffbe2','#fff0b5','#fbdc93','#e4b584'],K=['#ffd5e2','#ffb0c9','#f28fb3','#d3729c'];
 lay(q=>{for(const m of[-1,1]){const X=a=>69+m*a;q.poly([[X(24),84],[X(34),64],[X(47),58],[X(55),63],[X(54),76],[X(44),87],[X(28),94]],(x,y)=>{const u=Math.abs(x-69);return spot(x,y,X(44),71,.7)||(u>51?Y[1]:u>48?K[3]:u<36?Y[1]:K[m>0?2:1])});q.poly([[X(24),92],[X(40),90],[X(48),97],[X(43),107],[X(28),106]],(x)=>Math.abs(x-69)>43?Y[1]:K[m>0?2:1])}});
 antennae(lay,69,53,K[1],K[2],K[3],'#a8648c',.85);
 lay(q=>{q.ell(58,117,8,4.5,K);q.ell(80,117,8,4.5,K)});
 lay(q=>{fuzz(q,69,83,33,31,Y,34,4);tuft(q,69,47,Y[0])});
 for(let i=0;i<26;i++){const x=Math.round(45+hash(i,61)*48),y=Math.round(92+hash(i,62)*17);s.line(x,y,x+1,y+2,x>80?Y[3]:Y[2])}
 bigEyes(s,56,82,79);blush(s,47,91,89,'#ffa3b8');s.art(65,86,['m...m...m','.mmm.mmm.'],{m:'#8a5470'});
 lay(q=>{const B=['#e6dcff','#c1b0f7','#957fd2'];q.poly([[69,98],[56,92],[54,105]],(x)=>x<58?B[0]:B[1]);q.poly([[69,98],[83,92],[85,105]],(x)=>x>80?B[2]:B[1]);q.poly([[67,100],[60,110],[66,109]],B[1]);q.poly([[71,100],[78,110],[72,109]],B[2]);q.ell(69,98,4,4,B)});
 lay(q=>q.cap(40,92,34,99,4.6,4,Y));lay(q=>q.cap(98,90,104,84,4.6,4,Y));return s}

export function cloak(){const s=S(),lay=layer(s),W=['#ecfbd9','#cdf0c4','#a6dcb3','#7dbfa4'],P='#b583b8';
 // trailing tails
 lay(q=>{q.cap(52,106,37,117,6,3.4,W);q.cap(37,117,24,117,3.4,3,W);q.ell(22,116,4,3.4,'#ffd3e2');q.cap(86,106,101,117,6,3.4,W.slice(1));q.cap(101,117,113,115,3.4,3,W.slice(1));q.ell(115,114,4,3.4,'#ffd3e2')});
 lay(q=>{q.ell(62,117,6,3.6,CR.slice(1));q.ell(76,117,6,3.6,CR.slice(1))});
 lay(q=>q.poly([[58,74],[80,74],[82,114],[56,114]],(x,y)=>(y+(x&1)*2)%7===0?CR[2]:x>74?CR[2]:CR[1]));
 antennae(lay,69,42,'#f3dfae','#dcbb8f','#c79a86','#a08088',1.05);
 const wing=m=>lay(q=>{const X=a=>69+m*a;q.poly([[X(4),72],[X(18),72],[X(25),82],[X(30),100],[X(29),112],[X(18),117],[X(8),113],[X(5),96]],(x,y)=>{const u=m*(x-69);return spot(x,y,X(18),97,.8)||(u<7.5+(y>105?(y-105)*.5:0)?P:u<9?W[0]:y>111?'#fff6dc':Math.abs((u-4)-(y-72)*.3)<.7||Math.abs((u-4)-(y-72)*.62)<.7?W[m>0?3:2]:m>0?(u>22?W[3]:W[2]):(u>20?W[0]:W[1]))})});
 wing(1);wing(-1);
 lay(q=>{q.ell(69,53,21,18,CR,{n:2.3,noise:.12});tuft(q,69,32,CR[0])});
 ruff(s,lay,69,71,20,CR,.9);
 lay(q=>{q.rect(63,89,12,11,'#ffb3c8');q.rect(63,89,3,11,'#ffd9e4');q.rect(63,89,12,2,'#b5757c');q.rect(75,92,3,5,'#e88fae')});
 lay(q=>q.ell(61,96,4,3.6,CR));lay(q=>q.ell(78,97,4,3.6,CR));
 [[67,85],[68,84],[68,83],[71,86],[71,85],[72,84]].forEach(p=>s.p(...p,'#ffffff'));
 bigEyes(s,58,80,54);blush(s,51,87,63,'#ffb3c4');s.art(65,60,['m...m...m','.mmm.mmm.'],{m:'#8a5470'});return s}

export function tall(){const s=S(),lay=layer(s),W=['#e6dbff','#cbbaf8','#aa95e6','#8b76c9'],T=['#bfeadb','#98d3c4','#72b1ad','#588f95'];
 const wing=m=>lay(q=>{const X=a=>69+m*a;q.poly([[X(6),62],[X(20),54],[X(32),58],[X(38),72],[X(36),90],[X(27),103],[X(16),100],[X(8),84]],(x,y)=>{const u=m*(x-69),e=Math.hypot(u-4,(y-62)*.8);return spot(x,y,X(27),72,.75)||(e>34?'#fff2dc':e>31?W[3]:Math.abs(e-21)<1?W[0]:m>0?W[2]:W[1])})});wing(-1);wing(1);
 antennae(lay,69,33,'#f3cfae','#e2b39c','#c9948c','#a87f8f',.9);
 lay(q=>{for(const x of[61,78]){q.ell(x-1,115,8,5.2,['#ffe3a8','#f7c583','#d99a78'],{n:2.6});q.rect(x-6,104,11,9,'#f7c583');q.rect(x-6,104,11,2,'#fff3d6');q.rect(x-9,118,17,2,'#a9728a')}});
 lay(q=>{q.poly([[57,86],[69,86],[68,106],[55,106]],x=>x<60?T[0]:x<65?T[1]:T[2]);q.poly([[69,86],[82,86],[84,106],[71,106]],x=>x<74?T[1]:x<80?T[2]:T[3]);q.line(69,91,69,105,T[3])});
 lay(q=>{q.cap(82,68,93,76,4.8,4.2,['#fffaf2','#ffe9ea','#e8c3d2']);q.cap(93,76,99,65,4.2,4,['#fffaf2','#ffe9ea','#e8c3d2']);q.ell(100,59,4,4,CR)});
 lay(q=>{q.poly([[58,62],[80,62],[84,70],[83,90],[55,90],[54,70]],(x,y)=>{const st=Math.floor(y/4)&1;return st?(x>76?'#e8b9cb':'#ffd0dc'):(x>76?'#ecdce4':'#fffaf4')});q.poly([[60,74],[78,74],[79,91],[58,91]],x=>x<63?T[0]:x<74?T[1]:T[2]);q.line(60,74,57,64,T[1],2);q.line(77,74,80,64,T[2],2);q.rect(60,74,2,2,'#ffe29a');q.rect(77,74,2,2,'#ffe29a');q.rect(64,79,10,7,T[0]);q.line(64,79,73,79,T[3])});
 lay(q=>{q.cap(55,69,49,80,4.8,4.2,['#fffaf2','#ffe9ea','#e8c3d2']);q.cap(49,80,51,87,4.2,4,['#fffaf2','#ffe9ea','#e8c3d2']);q.ell(52,91,4,4,CR)});
 lay(q=>{q.ell(69,42,17.5,15.5,CR,{n:2.3,noise:.1});tuft(q,69,24,CR[0])});
 ruff(s,lay,69,58,14,CR,.65);
 bigEyes(s,60,78,43,.82);blush(s,55,83,50,'#ffb9c6');s.art(66,48,['m..m..m','.mm.mm.'],{m:'#8a5470'});return s}

export function jelly(){const s=S(),lay=layer(s),R=['#e2fff2','#bdf5e2','#98e4d6','#7ccbca','#69afbd'],K=['#ffe3f1','#ffc4e0','#f7a6d0','#dd8bc4'];
 const wing=m=>lay(q=>{const X=a=>69+m*a;q.ell(X(40),76,20,17,K,{n:2.2});q.ell(X(37),101,14,11,K,{n:2.2});q.ell(X(43),75,8,7,'#fff0b8');q.ell(X(43),75,5,4.4,'#ffd0a0');q.ell(X(39),101,4.6,4,'#fff0b8');q.ell(X(40)-6,66,4,2.4,'#fff7fc')});wing(-1);wing(1);
 lay(q=>{for(const m of[-1,1]){const p=[];for(let i=0;i<=16;i++){const t=i/16;p.push([69+m*(8+t*17),58-Math.sin(t*2.1)*24])}for(let i=1;i<p.length;i++)q.line(...p[i-1],...p[i],R[3],2);q.ell(...p[16],5,5,['#fffef0','#fff0a8','#f6cf83'])}});
 lay(q=>{body(q,50,119,t=>t<.7?31*Math.sqrt(1-((.7-t)/.7)**2.4):31*Math.sqrt(Math.max(0,1-((t-.7)/.31)**3)),()=>69,R)});
 // swallowed bulb
 s.ell(69,106,10,9,'#d8fbd8');s.ell(69,104,6,6,['#fffff4','#fff6b8','#ffe08a']);s.rect(66,109,7,2,'#b8a9c9');s.rect(66,111,7,1,'#8f7fa8');s.rect(67,112,5,2,'#b8a9c9');s.line(67,104,69,106,'#f2b56a');s.line(69,106,71,104,'#f2b56a');
 ruff(s,lay,69,88,25,CR,.75);
 s.ell(51,68,3,6,'#fbfffd');s.ell(48,77,1.6,2,'#fbfffd');
 bigEyes(s,58,80,72,.95);blush(s,49,89,80,'#ffb0d0');s.art(65,78,['m...m...m','.mmm.mmm.'],{m:I});
 drop(s,R,113,117,4);drop(s,K,26,117,3.2);s.glass=new Set([...R,...K]);s.alpha=.76;s.glow=[69,104];return s}
