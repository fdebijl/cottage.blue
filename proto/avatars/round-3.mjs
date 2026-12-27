import zlib from 'zlib';import fs from 'fs';import {Buf,mix,hash,hex} from '../core.mjs';
const PI=Math.PI,I='#43345f',CR=['#fffdf4','#fff1dc','#f2d9c6','#d8b6b4'],W=['#ecfbd9','#cdf0c4','#a6dcb3','#7dbfa4'],P='#b583b8',CX=69;
const wrap=a=>{a=(a+PI)%(2*PI);if(a<0)a+=2*PI;return a-PI},lerp=(a,b,t)=>a+(b-a)*t;
const RP=[[70,17],[74,20],[82,25],[92,28],[102,30],[112,30],[122,28.5]];
const rad=y=>{for(let i=1;i<RP.length;i++)if(y<=RP[i][0]){const[a,b]=RP[i-1],[c,d]=RP[i];return lerp(b,d,(y-a)/(c-a))}return 28};
export function moth(deg){
 const th=deg*PI/180,c=Math.cos(th),n=Math.sin(th),s=new Buf(140,130);
 const pr=(r,f)=>[CX+r*c+f*n,f*c-r*n];
 const lay=(f,o)=>{const q=new Buf(140,130);f(q);q.outline(o);s.blit(q,0,0)};
 // tails sweep out in front/back views and trail behind in profile
 const al=lerp(28,66,Math.abs(c))*PI/180;
 const tails=[-1,1].map(m=>{const p=(d,k=1)=>{const[x,z]=pr(m*Math.sin(al*k)*d,-Math.cos(al*k)*d);return[x,z>0?115+z*.2:114+z*.3,z]};return{a:p(20,.8),b:p(37,.9),e:p(50,1.08)}});
 const tail=t=>lay(q=>{const R=t.e[0]>CX+4?W.slice(1):W;q.cap(t.a[0],t.a[1]-4,t.b[0],t.b[1],6,3.6,R);q.cap(t.b[0],t.b[1],t.e[0],t.e[1],3.6,3,R);q.ell(t.e[0]+Math.sign(t.e[0]-t.b[0])*2,t.e[1],4,3.4,'#ffd3e2')});
 tails.sort((a,b)=>a.e[2]-b.e[2]).forEach(tail);
 // feet
 lay(q=>[-1,1].map(m=>pr(m*7,7)).sort((a,b)=>a[1]-b[1]).forEach(([x,z])=>{q.ell(x+n*3,114.5+z*.4,6+Math.abs(n)*1,3.6,CR.slice(1))}));
 // mug and paws
 const hold=()=>{const parts=[-1,1].map(m=>{const[x,z]=pr(m*8.5,24+Math.abs(n)*2);return{z:z+.5,f:()=>lay(q=>q.ell(x,91.5+z*.2,4,3.6,CR))}});
  const[x,z]=pr(0,25+Math.abs(n)*3);parts.push({z,f:()=>{const X=Math.round(x)-6,Y=Math.round(84+z*.2);lay(q=>{if(Math.abs(n)<.9){const h=c>=0?X+12:X-3;q.rect(h,Y+3,3,5,'#e88fae')}q.rect(X,Y,12,11,'#ffb3c8');q.rect(X,Y,3,11,'#ffd9e4');q.rect(X,Y,12,2,'#b5757c')});
   [[4,-4],[5,-5],[5,-6],[8,-3],[8,-4],[9,-5]].forEach(([i,j])=>s.p(X+i,Y+j,'#ffffff'))}});
  parts.sort((a,b)=>a.z-b.z).forEach(p=>p.f())};
 // antennae
 const ant=[-1,1].map(m=>{const pts=[];for(let i=0;i<=22;i++){const t=i/22,[x,z]=pr(m*(7.3+t*21+Math.sin(t*3)*3),t*13);pts.push([x,42-t*25+t*t*8+z*.13,z])}return{pts,z:pts[22][2]}});
 const drawA=a=>lay(q=>{const{pts}=a,d=Math.sign(pts[22][0]-pts[0][0])||1,sp=Math.max(.75,Math.abs(pts[22][0]-pts[0][0])/22);
  pts.forEach(([x,y],i)=>{if(i>5&&i%3===0){const l=Math.round(5.2*Math.sin(i/22*2.9))+1;q.line(x,y,x+d*l*.4,y-l*Math.min(1,sp),'#f3dfae');q.line(x,y,x+d*l*.7,y+l*.8,'#dcbb8f');if(sp<.9)q.line(x,y,x-d*l*.7,y+l*.3,'#dcbb8f')}});
  for(let i=1;i<pts.length;i++)q.line(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],'#c79a86',2)},'#a08088');
 const nearA=a=>a.z>12&&Math.abs(n)>.5;ant.filter(a=>!nearA(a)).forEach(drawA);
 // wing cloak: a turned surface, textured by body angle
 lay(q=>{for(let y=70;y<122;y++){const R=rad(y);for(let x=Math.ceil(CX-R);x<=CX+R;x++){const nx=(x-CX)/R,az=Math.asin(Math.max(-1,Math.min(1,nx))),b=wrap(az-th),A=Math.abs(b);
   const hem=109.5+7*Math.cos(az)-(A<.9?1.5*Math.cos(A*3.4):0)+1.1*Math.cos(b*6);
   const op=(4.2+(y>104?(y-104)*.35:0))/26,arc=A*R;
   if(A<op){if(y<hem-1)q.p(x,y,(y+(x&1)*2)%7===0||nx>.55?CR[2]:CR[1]);continue}
   if(y>hem)continue;
   const sh=nx<-.68?0:nx<0?1:nx<.68?2:3;let col=W[sh];
   for(const v of[1.32,1.85,2.2])if(Math.abs(A-v)*R<.6)col=W[Math.min(3,sh+1)];
   if(y>hem-5)col=nx>.5?'#eedcc4':'#fff6dc';
   if((PI-A)*R<1)col=W[3];
   if(arc<op*R+2.6)col=P;else if(arc<op*R+3.8)col=W[0];
   for(const[va,vy,k]of[[.76,97,.82],[2.52,92,.95]]){const d=Math.hypot((A-va)*R*.8,y-vy)/k,sg=b<0?-1:1,sx=wrap(va*sg+th);if(Math.cos(sx)<.3)continue;const hi=Math.hypot(Math.sin(az)*R-Math.sin(sx)*R+1.5,y-vy+2)<1.7*k;
    if(hi&&d<5)col='#fffaf0';else if(d<5.2)col=I;else if(d<7.6)col='#ffe29a';else if(d<9.6)col='#ffb3cb'}
   q.p(x,y,col)}}});
 if(c>=-.01)hold();
 // head
 lay(q=>{q.ell(CX,53,21,18,CR,{n:2.3,noise:.12});[-7,-3,1,5,8].forEach((d,i)=>{const h=[3,1,0,2,4][i];q.cap(CX+d,36+h,CX+d*1.2-n*2,32+h,2.2,1,CR[0])})});
 // face, eased so profiles keep a readable eye
 const fy=th>PI?th-2*PI:th,F=fy*(.6+.22*Math.max(0,Math.min(1,(Math.abs(fy)-PI/4)/(PI/4))));
 if(c<.1&&Math.abs(n)<.9||c<-.5){for(let i=0;i<13;i++){const x=Math.round(CX-13+hash(i,71)*26),y=Math.round(44+hash(i,72)*17);s.line(x,y,x+(x>CX?1:-1),y+2,x>CX+8?CR[3]:CR[2])}}
 if(c>-.1){for(const e of[-.55,.55]){const a=e+F,k=Math.cos(a);if(k<.3)continue;const x=Math.round(CX+Math.sin(a)*21),w=Math.min(1,k/.85),on=(X,Y,C)=>{if(s.g(X,Y)&&Math.hypot((X-CX)/21,(Y-53)/20)<.99)s.p(X,Y,C)};
   for(let Y=46;Y<=62;Y++)for(let X=x-7;X<=x+7;X++){const u=(X-x)/w,v=Y-54;let C=null;if((u/6)**2+(v/7.4)**2<=.99)C=I;if(((u-1)/3.6)**2+((v-4)/2.6)**2<=1&&C)C='#7c68b4';if(((u+2)/2.2)**2+((v+4)/2.4)**2<=1&&C)C='#fff';if(u>=2&&u<4&&v>=2&&v<4&&C)C='#e6dcff';if(C)on(X,Y,C)}}
  for(const e of[-1.03,1.03]){const a=e*.98+F,k=Math.cos(a);if(k<.12)continue;const x=CX+Math.sin(a)*21;for(let Y=61;Y<=64;Y++)for(let X=Math.floor(x-4);X<=x+4;X++)if(((X-x)/(4*Math.max(.5,k+.2)))**2+((Y-62.7)/2)**2<=1&&s.g(X,Y)&&Math.abs(X-CX)<20)s.p(X,Y,'#ffb3c4')}
  const mx=Math.round(CX+Math.sin(F)*(Math.abs(n)>.9?18:19));if(Math.abs(n)<.3)s.art(mx-4,60,['m...m...m','.mmm.mmm.'],{m:'#8a5470'});else if(Math.abs(n)<.9)s.art(mx-3,60,['m..m..m','.mm.mm.'],{m:'#8a5470'});else s.art(mx-2,61,n>0?['m...','.mm.']:['...m','.mm.'],{m:'#8a5470'})}
 ant.filter(nearA).forEach(drawA);
 // ruff
 lay(q=>{for(let i=0;i<13;i++){const t=i/12,x=CX-20+t*40,y=71+Math.sin(t*PI)*6.3;q.cap(x,y-2.7,x+(t-.5)*7,y+4.5,4.1,1.4,t>.7?CR.slice(1):CR.slice(0,3))}for(let i=0;i<9;i++){const t=i/8,x=CX-15+t*30,y=70+Math.sin(t*PI)*2.7;q.cap(x,y-1.8,x+(t-.5)*4,y+2.7,3.2,1.3,t>.75?CR[2]:CR[0])}});
 for(let i=0;i<9;i++){const t=i/8,x=CX-14+t*28,y=74.6+Math.sin(t*PI)*2.7;s.line(x,y,x+(t-.5)*3,y+2,CR[2])}
 return s}
// ---- RGBA / APNG output
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),k=Buffer.alloc(4);l.writeUInt32BE(d.length);k.writeUInt32BE(zlib.crc32(b)>>>0);return Buffer.concat([l,b,k])};
const raw=(b,s)=>{const r=Buffer.alloc((b.w*s*4+1)*b.h*s);let o=0;for(let y=0;y<b.h*s;y++){o++;for(let x=0;x<b.w*s;x++,o+=4){const c=b.g(Math.floor(x/s),Math.floor(y/s));if(c){const h=hex(c);r[o]=h[0];r[o+1]=h[1];r[o+2]=h[2];r[o+3]=255}}}return zlib.deflateSync(r,{level:9})};
const u32=(...v)=>{const b=Buffer.alloc(v.length*4);v.forEach((x,i)=>b.writeUInt32BE(x,i*4));return b};
export function save(f,frames,s=1,ms=220){const[w,h]=[frames[0].w*s,frames[0].h*s],o=[Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([u32(w,h),Buffer.from([8,6,0,0,0])]))];let q=0;
 if(frames.length>1)o.push(chunk('acTL',u32(frames.length,0)));
 frames.forEach((b,i)=>{if(frames.length>1)o.push(chunk('fcTL',Buffer.concat([u32(q++,w,h,0,0),Buffer.from([ms>>8,ms&255,1000>>8,1000&255,1,0])])));const d=raw(b,s);o.push(i?chunk('fdAT',Buffer.concat([u32(q++),d])):chunk('IDAT',d))});o.push(chunk('IEND',Buffer.alloc(0)));fs.writeFileSync(f,Buffer.concat(o))}
const out=process.argv[2];fs.mkdirSync(out+'/sprites',{recursive:true});
const D=[['s',0],['se',45],['e',90],['ne',135],['n',180],['nw',225],['w',270],['sw',315]],sp={};
for(const[k,a]of D){sp[k]=moth(a);save(`${out}/sprites/moth-${k}.png`,[sp[k]])}
const strip=new Buf(1120,130);D.forEach(([k],i)=>strip.blit(sp[k],i*140,0));save(`${out}/sprites/moth-sheet.png`,[strip]);
const G={N:['10001','11001','10101','10011','10001','10001'],S:['01111','10000','01110','00001','00001','11110'],E:['11111','10000','11110','10000','10000','11111'],W:['10001','10001','10001','10101','11011','10001']};
const cw=136,ch=134,bg=new Buf(cw*3,ch*3+6);
for(let y=0;y<bg.h;y++)for(let x=0;x<bg.w;x++){const u=(x+.5-204)/28,v=(y+.5-204)/14,a=(u+v)/2,b=(v-u)/2,e=((a%1)+1)%1<.035||((b%1)+1)%1<.035;bg.p(x,y,e?'#efd9d8':(Math.floor(a)+Math.floor(b))&1?'#fff5ea':'#fbe8e3')}
const shadow=(b,x,y)=>{for(let j=-13;j<=13;j++)for(let i=-34;i<=34;i++)if((i/34)**2+(j/13)**2<.99)b.tint(x+i,y+j,'#6a5a98',.3)};
const label=(b,t,x,y)=>{const w=t.length*6+7;b.rect(x-(w>>1),y,w,12,I);[...t].forEach((c,j)=>G[c].forEach((r,yy)=>[...r].forEach((v,xx)=>v==='1'&&b.p(x-(w>>1)+4+j*6+xx,y+3+yy,'#fffaf4'))))};
const POS={nw:[0,0],n:[1,0],ne:[2,0],w:[0,1],e:[2,1],sw:[0,2],s:[1,2],se:[2,2]};
for(const[k,[i,j]]of Object.entries(POS)){const x=i*cw,y=j*ch-4;shadow(bg,x+68,y+117);bg.blit(sp[k],x-1,y);label(bg,k.toUpperCase(),x+16,y+14)}
{const x=204,y=205;bg.ell(x,y,46,23,'#a6dcb3');bg.ell(x,y,43,21.5,'#fffaf2');bg.ell(x,y,38,19,'#cdf0c4');for(let i=0;i<8;i++){const a=i*PI/4,l=i%2?.62:.9,dx=Math.sin(a),dy=Math.cos(a);bg.poly([[x+dx*38*l,y+dy*19*l],[x+dy*5,y-dx*2.5],[x-dy*5,y+dx*2.5]],i%2?'#fff6dc':P)}bg.ell(x,y,5,3,'#ffe29a')}
bg.png(`${out}/moth-turnaround.png`,4);
const fr=D.map(([k])=>{const b=new Buf(140,136);for(let y=0;y<136;y++)for(let x=0;x<140;x++)b.p(x,y,bg.g(134+x,136+y)&&((Math.floor(((x+.5-69)/28+(y+.5-118)/14)/2)+Math.floor(((y+.5-118)/14-(x+.5-69)/28)/2))&1?'#fff5ea':'#fbe8e3'));shadow(b,69,119);b.blit(sp[k],0,2);return b});save(`${out}/moth-spin.png`,fr,4);
