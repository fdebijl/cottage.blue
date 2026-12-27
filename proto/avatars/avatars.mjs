import {Buf,mix,hash} from '../core.mjs';
const S=()=>new Buf(140,130); // feet anchor 70,120
const INK='#43345f';
export function blob(){const s=S(),R=['#d9fbf0','#b4f0e0','#92e0d6','#78c8cc','#66acbf'];
 const w=y=>{const t=(y-62)/57;return t<0||t>1?0:t<.7?37*Math.sqrt(1-((.7-t)/.7)**2.3):37*Math.pow(1-((t-.7)/.31)**3.2,.5)};
 // arms
 s.cap(98,92,111,79,9,6.5,R);s.cap(40,96,31,104,8,6,R);
 for(let y=62;y<120;y++){const W=w(y),c=69+Math.sin((y-62)/16)*1.6;for(let x=Math.ceil(c-W);x<=c+W;x++){const nx=(x-c)/W,t=(y-62)/57;const l=-.55*nx-(t-.45)*1.15+.35*Math.sqrt(1-nx*nx);
  let i=l>.72?0:l>.25?1:l>-.25?2:l>-.7?3:4;if(nx>.86&&nx<.95&&t>.45&&t<.85)i=1;s.p(x,y,R[i])}}
 // bits it swallowed
 s.rect(82,101,13,7,'#8fb7d2');s.rect(80,103,4,6,'#8fb7d2');s.rect(93,103,4,6,'#8fb7d2');s.p(84,103,'#d9fbf0');s.p(83,104,'#d9fbf0');s.p(85,104,'#d9fbf0');s.p(84,105,'#d9fbf0');s.p(92,103,'#ffc4dc');s.p(93,105,'#fff0a8');
 [[50,108,3],[58,113,2],[74,112,2],[45,99,2]].forEach(([x,y,r])=>{s.ell(x,y,r,r,'#c9f6ec');s.p(x-1,y-1,'#ffffff')});
 // gloss
 s.ell(48,79,4,7,'#f4fffb');s.ell(47,91,2,2.4,'#f4fffb');
 // face
 for(const x of[57,79]){s.ell(x,86,4.4,6.2,INK);s.rect(x-2,82,3,3,'#ffffff');s.p(x+2,89,'#ffffff');s.p(x+1,90,'#8f7fc0')}
 s.ell(49,95,4,2.2,'#ffb9d2');s.ell(87,95,4,2.2,'#ffb9d2');
 s.art(63,91,['m.......m','mm.....mm','.mmmmmmm.','..mpppm..','...mmm...'],{m:INK,p:'#ff9fbb'});
 // bobble beanie
 const Y=['#fff3c4','#ffe29a','#f7c583','#dd9f80'];
 s.ell(68,64,25,18,Y,{clip:(x,y)=>y<66});for(let x=47;x<92;x+=6)for(let y=48;y<63;y++)if(s.g(x,y)&&Math.hypot((x-68)/25,(y-64)/18)<.96)s.tint(x,y,'#dd9f80',.45);
 for(let y=62;y<70;y++)for(let x=41;x<=96;x++){if((y===62||y===69)&&(x<43||x>94))continue;s.p(x,y,x%4===0?'#f3b7b0':x>84?'#f5bfc0':'#ffdcd6')}
 s.ell(68,44,7,6.5,['#ffffff','#fff0f0','#f3cfd6'],{noise:.6});
 s.outline();
 // droplets
 const d=(x,y,r)=>{const q=S();q.ell(x,y,r,r*.9,R);q.p(x-1,y-1,'#fff');q.outline();s.blit(q,0,0)};d(116,113,5);d(122,98,2.5);d(25,115,3.5);
 return s}

export function human(){const s=S();
 const SK=['#ffe3cf','#f9cdb6','#e5a89d'],HO=['#d9ccff','#c1b0f7','#a08fe0','#8573c2'],JE=['#b5d6f5','#94bbe6','#7599cd','#5f7db3'],HR=['#f7a8a0','#e38290','#bd6484','#964c74'];
 const lay=f=>{const q=S();f(q);q.outline();s.blit(q,0,0)};
 // hair behind
 lay(q=>{q.ell(69,60,20,20,HR.slice(1),{n:2.6});q.rect(50,60,38,13,HR[2]);q.rect(78,60,10,13,HR[3])});
 // far arm waving
 lay(q=>{q.cap(84,80,98,74,5.5,5,HO.slice(1));q.cap(98,74,103,61,5,4.6,HO.slice(1));q.rect(99,57,9,3,HO[0]);q.ell(103.5,52,4.6,5,SK);q.rect(100,45,2,5,SK[0]);q.rect(103,44,2,5,SK[0]);q.rect(106,45,2,5,SK[1]);q.rect(97,51,3,2,SK[0])});
 // shoes
 lay(q=>{for(const x of[60,78]){q.ell(x-1,115,8,5,['#ffffff','#fff1f3','#e6cfdd'],{n:2.6});q.rect(x-9,117,17,3,'#ffb3c1');q.rect(x-9,119,17,1,'#e08da8');q.line(x-4,111,x-1,111,'#ff9fb5');q.line(x-5,113,x-2,113,'#ff9fb5')}});
 // legs
 lay(q=>{q.poly([[54,90],[70,90],[68,113],[52,113]],x=>x<57?JE[0]:x<64?JE[1]:JE[2]);q.poly([[69,90],[85,90],[87,113],[71,113]],x=>x<74?JE[1]:x<81?JE[2]:JE[3]);q.rect(52,110,16,3,'#d8eafb');q.rect(71,110,16,3,'#b9d2f0');q.line(69,95,69,112,'#4f6aa0');q.rect(56,100,6,5,'#ffe29a');q.p(57,101,'#e5a89d');q.p(60,103,'#e5a89d')});
 // torso hoodie
 lay(q=>{q.poly([[56,72],[83,72],[88,79],[87,96],[52,96],[51,79]],(x,y)=>x<56?HO[0]:x<74?HO[1]:x<82?HO[2]:HO[3]);q.rect(53,93,34,4,HO[2]);for(let x=54;x<87;x+=3)q.p(x,94,HO[3]),q.p(x,95,HO[3]);
  q.poly([[59,84],[80,84],[83,92],[56,92]],HO[0]);q.line(59,83,79,83,HO[3]);q.line(58,85,56,91,HO[3]);q.line(80,85,82,91,HO[3]);
  q.ell(69,73,13,4,HO[3]);q.line(64,76,64,82,'#fffaf2');q.line(74,76,74,81,'#fffaf2');q.p(64,83,'#ffb3c1');q.p(74,82,'#ffb3c1')});
 // near arm
 lay(q=>{q.cap(54,79,48,90,5.6,5,HO);q.cap(48,90,50,96,5,4.6,HO);q.ell(50.5,100,4.4,4.4,SK);q.rect(46,95,9,2,HO[2])});
 // head
 lay(q=>{q.rect(64,69,10,6,SK[2]);q.ell(68,55,18,17.5,SK[0],{n:2.9});for(let y=38;y<74;y++)for(let x=80;x<88;x++)if(q.g(x,y)===SK[0]&&x>81+(y>64?-(y-64)*.8:0))q.p(x,y,SK[1]);for(let x=54;x<84;x++)for(let y=70;y<73;y++)if(q.g(x,y))q.p(x,y,SK[1])});
 // face
 for(const x of[59,73]){s.ell(x,57,2.6,4,INK);s.p(x-1,54,'#fff');s.p(x,54,'#fff');s.p(x-1,55,'#fff');s.p(x+1,59,'#9d8bd0');s.line(x-3,49,x+1,48,HR[2])}
 s.rect(65,60,2,2,SK[2]);s.ell(55,63,3,1.8,'#ffb0b4');s.ell(79,63,3,1.8,'#ffa5ae');s.art(62,64,['m.....m','mmmmmmm','.mpppm.','..mmm..'],{m:'#9b4f6b',p:'#ff9fb0'});
 
 // fringe + side locks
 lay(q=>{q.poly([[49,53],[50,42],[56,36],[82,36],[88,43],[88,54],[84,47],[78,45],[74,48],[69,44],[63,48],[58,45],[53,49],[52,55]],(x,y)=>y<41?HR[0]:x>80?HR[2]:HR[1]);q.poly([[48,50],[53,48],[53,70],[49,71]],HR[1]);q.poly([[84,48],[90,50],[89,71],[85,70]],HR[2])});
 // bucket hat
 lay(q=>{const B=['#d6f7e2','#b3e8cd','#8dcfb8','#70b0a5'];q.ell(68.5,35,18,15,B,{n:2.8,clip:(x,y)=>y<39});q.poly([[49,37],[88,37],[95,44],[42,44]],(x,y)=>y>42?B[2]:x<60?B[0]:x<80?B[1]:B[2]);q.rect(50,34,38,3,'#fffaf2');q.art(59,25,['.w.','wyw','.w.'],{w:'#fff',y:'#ffd77a'});q.art(76,28,['.w.','wyw','.w.'],{w:'#fff',y:'#ffd77a'})});
 return s}

export function stick(){const s=S(),I=INK,q=S();
 const L=(a,b,c,d)=>q.cap(a,b,c,d,1.7,1.7,I);
 L(69,62,68,92);L(68,92,58,113);L(68,92,80,103);L(80,103,81,114);
 L(69,71,54,80);L(54,80,57,92);L(69,71,85,69);L(85,69,94,54);
 L(94,54,91,49);L(94,54,95,47);L(94,54,99,50);
 q.ell(69,45,18,17.5,I);q.ell(69,45,15.6,15.1,['#ffffff','#ffffff','#fffaf2','#ece2f0']);
 // face
 for(const x of[61,75]){q.rect(x,40,3,7,I);q.rect(x-1,41,5,5,I);q.rect(x,41,2,2,'#fff')}q.ell(57,49,2.6,1.5,'#ffc0cf');q.ell(81,49,2.6,1.5,'#ffc0cf');
 q.art(63,48,['m..........m','.m........m.','..mmmmmmmm..','...mppppm...','....mmmm....'],{m:I,p:'#ff9fb5'});
 // round glasses
 for(const x of[62,76])for(let a=0;a<60;a++)q.p(x+Math.cos(a/60*6.283)*5.6,43+Math.sin(a/60*6.283)*5.6,'#ff8fa8');q.line(68,42,70,42,'#ff8fa8');
 // scarf
 q.poly([[58,60],[80,60],[82,67],[57,67]],(x,y)=>Math.floor((x+y)/4)&1?'#ffd98a':'#ff9fb5');q.poly([[74,65],[82,65],[87,83],[79,85]],(x,y)=>Math.floor(y/4)&1?'#ffd98a':'#ff9fb5');[80,82,84,86].forEach(x=>q.line(x,84,x,87,'#ff9fb5'));
 // sneakers
 for(const[x,y]of[[55,115],[84,116]]){q.ell(x,y,8,4.4,['#c9f3e4','#9fe0cf','#79c0bb'],{n:2.6});q.rect(x-8,y+2,17,3,'#ffffff');q.p(x-1,y-3,'#fff');q.p(x+1,y-2,'#fff')}
 // party hat
 q.poly([[70,7],[84,31],[57,30]],(x,y)=>Math.floor((y+x*.45)/5)&1?'#bfa9f5':'#fff3f8');q.ell(70,8,4,4,['#fff','#ffe29a','#f2b77d'],{noise:.5});q.cap(57,30,84,31,1.6,1.6,'#ffb3c1');
 // sticker edge keeps thin limbs readable on busy rooms
 q.outline('#fffaf4');q.outline('#fffaf4');q.outline('#b9a6cf');s.blit(q,0,0);return s}

export function moth(){const s=S();const lay=(f,c)=>{const q=S();f(q);q.outline(c);s.blit(q,0,0)};
 const CR=['#fffdf4','#fff1dc','#f2d9c6','#d8b6b4'],W=['#cfeaff','#a9d5fb','#86bbf0','#6c9bdc'];
 const wing=(m)=>lay(q=>{const X=x=>m>0?69+x:69-x;
  const lo=[[6,82],[24,84],[35,92],[36,104],[28,112],[17,110],[8,98]],up=[[4,78],[12,60],[28,47],[46,42],[55,46],[54,60],[46,76],[34,87],[18,90]];
  const sh=(pts,cx,cy,rr)=>q.poly(pts.map(([a,b])=>[X(a),b]),(x,y)=>{const u=Math.abs(x-69),d=Math.hypot(u-cx,(y-cy)*1.1);
   if(Math.hypot(u-cx+1.5,y-cy+2)<1.7)return'#fffaf0';if(d<5.2)return INK;if(d<7.6)return'#ffe29a';if(d<9.6)return'#ffb3cb';
   const e=Math.hypot(u-4,y-80);if(e>rr-4)return'#fff4e4';if(e>rr-7)return W[3];if(e>rr*.5&&e<rr*.5+2.5)return'#dff2ff';return m>0?(e>rr*.6?W[2]:W[1]):(e>rr*.6?W[1]:W[0])});
  sh(lo,24,98,40);sh(up,37,62,57);
  for(const[a,b]of[[46,50],[34,54],[42,68]])for(let t=.15;t<.62;t+=.02){const x=X(6+(a-6)*t),y=78+(b-78)*t;s;q.tint(Math.round(x),Math.round(y),'#5f8fd8',.35)}});
 wing(-1);wing(1);
 // antennae
 lay(q=>{for(const m of[-1,1]){const pts=[];for(let i=0;i<=22;i++){const t=i/22;pts.push([69+m*(7+t*20+Math.sin(t*3)*3),43-t*24+t*t*8])}
  pts.forEach(([x,y],i)=>{if(i>5&&i%3===0){const l=Math.round(5*Math.sin(i/22*2.9))+1;q.line(x,y,x+m*l*.4,y-l,'#f3cfae');q.line(x,y,x+m*l*.7,y+l*.8,'#e2b39c')}});for(let i=1;i<pts.length;i++)q.line(...pts[i-1],...pts[i],'#c9948c',2)}},'#a87f8f');
 // feet
 lay(q=>{q.ell(61,116,6.5,4,CR.slice(1));q.ell(77,116,6.5,4,CR.slice(1));q.rect(58,108,7,6,CR[2]);q.rect(74,108,7,6,CR[2])});
 // jumper body
 lay(q=>{for(let y=70;y<112;y++){const t=(y-70)/42,w=13+6*Math.sin(t*2.6);for(let x=Math.ceil(69-w);x<=69+w;x++){const n=(x-69)/w;const st=Math.floor((y+Math.round(n*n*-2)-70)/5)&1;let c=st?'#fff6ea':'#ffb0c4';if(n>.45)c=mix(c,'#9a78b8',.22);if(n<-.75)c=mix(c,'#ffffff',.4);if((x+y)%4===0)c=mix(c,'#c98aa8',.13);q.p(x,y,c)}}for(let x=54;x<85;x++)if(q.g(x,110)){for(let y=107;y<112;y++)q.g(x,y)&&q.p(x,y,x%3?'#f590ae':'#d8759b')}});
 // arms
 lay(q=>{q.cap(54,82,47,93,4.6,4,['#ffc6d4','#ffb0c4','#e490b0']);q.ell(47,97,4,3.8,CR)});
 lay(q=>{q.cap(84,82,94,88,4.6,4,['#ffc6d4','#ffb0c4','#e490b0']);q.ell(98,89,4,3.8,CR)});
 // lantern
 lay(q=>{q.line(98,92,98,95,'#b58a8c');q.rect(94,95,9,2,'#c99a8a');q.rect(93,97,11,11,'#fff2b0');q.rect(96,99,5,7,'#fffef0');q.line(93,97,93,107,'#dba986');q.line(103,97,103,107,'#c99a8a');q.rect(92,108,13,2,'#c99a8a')});
 // head
 lay(q=>{q.ell(69,53,21,18,CR,{n:2.3,noise:.12});for(const[x,y]of[[62,35],[66,33],[70,32],[74,34],[77,36]])q.cap(x,y+4,x+(x-69)*.2,y,2.2,1,CR[0])});
 // ruff
 lay(q=>{for(let i=0;i<13;i++){const t=i/12,x=48+t*42,y=71+Math.sin(t*3.14)*7;q.cap(x,y-3,x+(t-.5)*7,y+5,4.6,1.6,t>.7?CR.slice(1):CR.slice(0,3))}for(let i=0;i<9;i++){const t=i/8,x=53+t*32,y=70+Math.sin(t*3.14)*3;q.cap(x,y-2,x+(t-.5)*4,y+3,3.6,1.4,t>.75?CR[2]:CR[0])}});
 for(let i=0;i<9;i++){const t=i/8;s.line(54+t*30,75+Math.sin(t*3.14)*3,54+t*30+(t-.5)*3,77+Math.sin(t*3.14)*3,CR[2])}
 // face
 for(const x of[58,80]){s.ell(x,54,6,7.4,INK);s.ell(x+1,58,3.6,2.6,'#7c68b4');s.ell(x-2,50,2.2,2.4,'#fff');s.rect(x+2,56,2,2,'#e6dcff')}
 s.ell(52,63,3.4,1.8,'#ffb9c6');s.ell(86,63,3.4,1.8,'#ffb0c0');s.art(65,60,['m...m...m','.mmm.mmm.'],{m:'#8a5470'});
 return s}
