import {Buf,mix,hash} from '../core.mjs';
import {vn} from '../rooms/iso.mjs';
const PI=Math.PI,CX=69,EYE='#3f2c48',OUT='#3d2838';
export const BASE=118;
const wrap=a=>{a=(a+PI)%(2*PI);if(a<0)a+=2*PI;return a-PI},lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),G=(v,m,s)=>Math.exp(-(((v-m)/s)**2));
const prof=(P,y)=>{if(y<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(y<=P[i][0]){const[a,b]=P[i-1],[c,d]=P[i];return lerp(b,d,(y-a)/(c-a))}return P[P.length-1][1]};

const CREAM=['#fffaec','#f9ebd3','#ead3b9','#cda99b'];
export const PALETTES={
 sage:{w:['#e2e8b6','#bfd296','#94b27e','#698b69'],trim:'#f9ebd3',line:'#a5617c',acc:'#eebb55',acc2:'#d98379',fur:CREAM,ant:['#edcf96','#c99a68','#94684f'],tip:'#e7a79b',iris:'#7a62a8'},
 rose:{w:['#fbdccd','#f0b4a8','#da8788','#ad5f76'],trim:'#f7dd93',line:'#f7dd93',acc:'#f7dd93',acc2:'#b84f69',fur:['#fff8d8','#fbe8ac','#ecca80','#c89a68'],ant:['#f4b3a8','#d27c80','#96506a'],tip:'#f7dd93',iris:'#a05a86'},
 russet:{w:['#e8a067','#ca7342','#a04e35','#73333a'],trim:'#eebb55',line:'#f9ebd3',acc:'#f9ebd3',acc2:'#eebb55',fur:['#fdeccc','#f2d2a2','#d9a974','#ad7757'],ant:['#eebb55','#c98f43','#855038'],tip:'#eebb55',iris:'#a8623a'},
 dusk:{w:['#9389ac','#6b618b','#4e446b','#372e50'],trim:'#dcb25e',line:'#dcb25e',acc:'#eebb55',acc2:'#cf8d68',fur:['#f3e6d3','#dcc6b1','#ba9c94','#8c6f7a'],ant:['#dcb25e','#a87f4c','#5d4350'],tip:'#dcb25e',iris:'#c08a3e'},
 ermine:{w:['#fffaf0','#f6eada','#e4d1c1','#c2a8a4'],trim:'#f6eada',line:'#b8485a',acc:'#4a3548',acc2:'#b8485a',fur:['#ffffff','#fbf3e6','#ebdccd','#c9b2ac'],ant:['#7d6470','#5b4456','#3f2c40'],tip:'#4a3548',iris:'#5f7fa0'},
 tiger:{w:['#a06d4b','#7d4f3b','#603a35','#46292f'],trim:'#e58d48',line:'#f9ebd3',acc:'#f6e0b4',acc2:'#e2703f',fur:['#fde9d2','#f5c39a','#df946b','#b0634f'],ant:['#f6e0b4','#c99a72','#7d4f3b'],tip:'#e58d48',iris:'#6f8a4e'}};

const spot=(p,d,hi)=>hi&&d<5?'#fffaec':d<4.4?EYE:d<6.4?p.acc:d<8.1?p.acc2:null;
// Wing patterns. A: angle from the front (0) to the back (PI); u: distance around the body in px
export const PATTERNS={
 moonspot({A,y,R,sh,hem,p,spotAt}){for(const[a,dy,k]of[[.8,-14,.86],[2.5,-17,1]]){const c=spotAt(a,hem+dy,k);if(c)return c}if(y>hem-4)return p.trim;return[1.35,1.85,2.2].some(v=>Math.abs(A-v)*R<.55)?p.w[Math.min(3,sh+1)]:p.w[sh]},
 band({A,b,y,t,sh,hem,p}){const w=Math.sin(b*7)*1.3;if(t+w*.03<.3)return mix(p.trim,p.w[3],sh*.13);if(t+w*.03<.42)return p.w[Math.min(3,sh+1)];return y>hem-2.6?mix(p.trim,p.w[3],sh*.13):p.w[sh]},
 windows({A,b,y,R,sh,hem,p,at}){const q=hem-y;if(q<2.5)return p.w[3];if(q<6)return Math.floor(b*9+40)%2?p.trim:p.w[Math.min(3,sh+1)];if(q<7.4)return p.w[3];const wv=q-20-Math.sin(b*8)*1.6;if(Math.abs(wv)<1.1)return p.line;if(wv>0&&wv<3.4)return p.w[3];
  for(const[a,dy,k]of[[1.02,29,1],[2.35,30,1.15]]){const x=at(a);if(x===null)continue;const u=Math.abs(x)/k,v=(q-dy)/k+3;if(v>-3&&v<7&&u<(7-v)*.52)return u>(7-v)*.52-1.3||v<-1.8?p.w[3]:p.acc}return p.w[wv<0?sh:Math.min(3,sh+(q>38?0:0))]},
 chevron({A,b,y,R,sh,hem,p,at}){const sk=['.ooooo.','ooooooo','oxxoxxo','oxxoxxo','ooooooo','.ooxoo.','.oxoxo.'],x=at(PI);if(x!==null){const g=Math.round(x)+3,h=Math.round(y-(hem-29));if(sk[h]?.[g]==='o')return p.acc;if(sk[h]?.[g]==='x')return EYE}
  const q=hem-y+A*7;if(hem-y<2.2)return p.trim;if(hem-y<19){const m=((q%9)+9)%9;if(m<1.5)return p.trim;if(m<3)return p.w[3]}return p.w[sh]},
 flecks({b,y,sh,hem,p}){const r=Math.floor(y/7),g=y-r*7-2,u=Math.floor(b*27+(r&1)*5.5+60),i=Math.floor(u/11),f=u-i*11-4;if(f>=0&&f<2&&g>=0&&g<3&&y<hem-3)return p.acc;return y>hem-3?p.w[Math.min(3,sh+1)]:p.w[sh]},
 lattice({b,y,sh,hem,p}){const q=hem-y,z=Math.abs(((b*2.4+40)%1)-.5)*2;if(q<4.5)return q>3.6?p.w[3]:Math.floor(b*7+40)%3?p.trim:EYE;if(Math.abs(q-9-z*5)<1||q>17&&Math.abs(q-19+z*5)<1||Math.abs(z-.98)<.05&&q<15)return mix(p.acc,p.w[3],sh*.1);return p.w[sh]}};

export function moth(sp,deg=0,p=PALETTES[sp.pal]){
 const th=deg*PI/180,c=Math.cos(th),n=Math.sin(th),s=new Buf(140,130),pr=(r,f)=>[CX+r*c+f*n,f*c-r*n];
 const lay=f=>{const q=new Buf(140,130);f(q);const o=[];for(let y=0;y<130;y++)for(let x=0;x<140;x++)if(!q.g(x,y)){const k=q.g(x+1,y)||q.g(x-1,y)||q.g(x,y+1)||q.g(x,y-1);if(k)o.push([x,y,mix(k,OUT,.7)])}o.forEach(a=>q.p(...a));s.blit(q,0,0)};
 const {head:H,ruff:F,mantle:M,feet,ant:N}=sp,F1=p.fur.slice(1);
 // hindwing tails
 if(sp.tails){const L=sp.tails,al=lerp(28,66,Math.abs(c))*PI/180;[-1,1].map(m=>{const q=(d,k)=>{const[x,z]=pr(m*Math.sin(al*k)*d,-Math.cos(al*k)*d);return[x,z>0?BASE-3+z*.2:BASE-4+z*.3,z]};return[q(L*.4,.8),q(L*.74,.9),q(L,1.08)]}).sort((a,b)=>a[2][2]-b[2][2]).forEach(([a,b,e])=>lay(q=>{const R=e[0]>CX+4?p.w.slice(1):p.w,w=L/50;q.cap(a[0],a[1]-3,b[0],b[1],5.6*w,3.2*w,R);q.cap(b[0],b[1],e[0],e[1],3.2*w,2.7*w,R);q.ell(e[0]+Math.sign(e[0]-b[0])*2,e[1],3.4*w+.4,3*w+.4,p.tip)}))}
 // legs or feet
 const pair=(r,f)=>[-1,1].map(m=>pr(m*r,f)).sort((a,b)=>a[1]-b[1]);
 if(sp.legs)pair(feet.sep,1).forEach(([x,z],i)=>lay(q=>{q.cap(x,sp.legs,x,BASE-5,3.4,3.2,F1);const B=sp.boots;q.ell(x+n*2.6,BASE-3+z*.3,feet.r+Math.abs(n),feet.r*.68,B);q.rect(Math.round(x)-4,BASE-9,8,4,B[1])}));
 else pair(feet.sep,feet.sep).forEach(([x,z])=>lay(q=>q.ell(x+n*3,BASE-3.5+z*.35,feet.r+Math.abs(n),feet.r*.62,F1)));
 // jumper under a short mantle
 if(sp.body){const[y0,y1,r]=sp.body;lay(q=>{for(let y=y0;y<y1;y++){const R=r+Math.sin((y-y0)/(y1-y0)*2.6)*2.4;for(let x=Math.ceil(CX-R);x<=CX+R;x++){const nx=(x-CX)/R,az=Math.asin(cl(nx,-1,1)),yy=y-2.6*Math.cos(az);let k=y>y1-4?(x&1?sp.knit[2]:sp.knit[1]):Math.floor(yy/4)&1?sp.knit[0]:sp.knit[1];if(nx>.5)k=mix(k,'#5a3a55',.25);q.p(x,y,k)}}})}
 // antennae
 const ants=[-1,1].map(m=>{const pts=[];for(let i=0;i<=22;i++){const t=i/22,[x,z]=pr(m*(H.rx*.35+t*N.dx+Math.sin(t*3)*N.bow),t*N.dx*.6);pts.push([x,H.y-H.ry*.62-t*N.dy+t*t*N.curl+z*.12,z])}return{pts,z:pts[22][2]}});
 const drawA=a=>lay(q=>{const{pts}=a,d=Math.sign(pts[22][0]-pts[0][0])||1,sq=Math.max(.75,Math.abs(pts[22][0]-pts[0][0])/N.dx);if(N.comb)pts.forEach(([x,y],i)=>{if(i>4&&i%(N.step||3)===0){const l=Math.round(N.comb*Math.sin(i/22*2.9))+1;q.line(x,y,x+d*l*.4,y-l*Math.min(1,sq),p.ant[0]);q.line(x,y,x+d*l*.7,y+l*.8,p.ant[1]);if(sq<.9)q.line(x,y,x-d*l*.7,y+l*.3,p.ant[1])}});for(let i=1;i<23;i++)q.line(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],N.comb?p.ant[2]:p.ant[1],2);if(N.knob)q.ell(pts[22][0],pts[22][1],N.knob,N.knob*.9,p.ant)});
 const nearA=a=>a.z>8&&Math.abs(n)>.5;ants.filter(a=>!nearA(a)).forEach(drawA);
 // mantle: a turned surface, painted by body angle
 const mr=M.p[M.p.length-1][0],side=(y,sg)=>prof(M.p,y)*(M.flare?1+M.flare*Math.sin(wrap(sg*PI/2-th))**2*cl((y-M.p[0][0])/(mr-M.p[0][0]),0,1):1);
 const paint=q=>{for(let y=M.p[0][0];y<mr+12;y++){const Rl=side(y,-1),Rr=side(y,1);for(let x=Math.ceil(CX-Rl);x<=CX+Rr;x++){const R=x<CX?Rl:Rr,nx=cl((x-CX)/R,-1,1),az=Math.asin(nx),b=wrap(az-th),A=Math.abs(b);
   const hem=mr-R*.12+R*.25*Math.cos(az)+(M.hem?M.hem(A,b):1.1*Math.cos(b*6)),t=(y-M.p[0][0])/(hem-M.p[0][0]),op=(M.open+Math.max(0,t-.72)*(M.part??9))/26;
   if(A<op){if(!sp.body&&y<hem-1)q.p(x,y,(y+(x&1)*2)%6===0||nx>.5?p.fur[2]:p.fur[1]);continue}if(y>hem)continue;
   const sh=nx<-.66?0:nx<.02?1:nx<.68?2:3,arc=(A-op)*R;let k;
   const at=va=>{const sx=wrap(va*(b<0?-1:1)+th);return Math.cos(sx)<.25?null:(Math.sin(az)-Math.sin(sx))*R/Math.max(.55,Math.cos(sx)*.35+.65)};
   const spotAt=(va,vy,g)=>{const X=at(va);if(X===null)return null;return spot(p,Math.hypot(X,y-vy)/g,Math.hypot(X+1.4,y-vy+1.8)<1.6*g)};
   k=PATTERNS[sp.pattern]({A,b,y,R,sh,t,hem,p,at,spotAt});if((PI-A)*R<.9&&M.seam)k=p.w[3];if(M.open&&arc<2)k=p.line;else if(M.open&&arc<3&&M.seam)k=p.w[0];q.p(x,y,k)}}};
 lay(paint);
 // paws and whatever they carry
 const hold=()=>{const h=sp.hold;if(!h)return;const w=h.w,parts=[-1,1].map(m=>{const[x,z]=pr(m*(w*.5+2.2),h.d+Math.abs(n)*2);return{z:z+.5,f:()=>lay(q=>q.ell(x,h.y+h.h*.55+z*.12,h.paw,h.paw*.9,p.fur))}});const[x,z]=pr(0,h.d+1+Math.abs(n)*3);
  parts.push({z,f:()=>{const X=Math.round(x-w/2),Y=Math.round(h.y+z*.12);if(h.item==='berry')lay(q=>{q.poly([[X,Y+2],[X+w,Y+2],[X+w*.8,Y+h.h*.7],[X+w*.5,Y+h.h+1],[X+w*.2,Y+h.h*.7]],(i,j)=>(i+j*2)%5===0?'#fbe0a0':i<X+w*.5?'#e2604f':'#b93f47');q.cap(X+1,Y+1,X+w-1,Y+1,1.4,1.4,'#7f9b58')});
   else if(h.item==='lantern')lay(q=>{q.line(X+w/2,Y-3,X+w/2,Y,'#6b5560');q.rect(X,Y,w,2,'#6b5560');q.rect(X+1,Y+2,w-2,h.h-4,'#fbe08a');q.rect(X+w/2-1,Y+4,2,h.h-7,'#fffbe0');q.rect(X,Y+h.h-2,w,2,'#6b5560')});
   else{lay(q=>{if(Math.abs(n)<.9)q.rect(c>=0?X+w:X-3,Y+2,3,h.h-5,mix(h.c,'#5a3040',.3));q.rect(X,Y,w,h.h,h.c);q.rect(X,Y,2,h.h,mix(h.c,'#fffaec',.45));q.rect(X,Y,w,2,'#7d4f47')});[[3,-3],[4,-4],[4,-5],[w-4,-2],[w-4,-3],[w-3,-4]].forEach(([i,j])=>s.p(X+i,Y+j,'#fffaec'))}}});
  parts.sort((a,b)=>a.z-b.z).forEach(q=>q.f())};
 if(c>=-.01)hold();
 const ruff=()=>{lay(q=>{const K=F.n||13,h=F.h,r=F.r;for(let i=0;i<K;i++){const t=i/(K-1),x=CX-r+t*r*2,y=F.y+Math.sin(t*PI)*r*.31;q.cap(x,y-h*.4,x+(t-.5)*7,y+h*.72,F.w||3.6,1.3,t>.7?F1:p.fur.slice(0,3))}for(let i=0;i<9;i++){const t=i/8,x=CX-r*.75+t*r*1.5,y=F.y-1+Math.sin(t*PI)*r*.13;q.cap(x,y-1.6,x+(t-.5)*4,y+h*.4,2.8,1.2,t>.75?p.fur[2]:p.fur[0])}
   if(F.cloud)for(let i=0;i<30;i++){const t=hash(i,5),g=(t-.5)*2,x=CX+g*r*1.04,y=F.y+Math.sqrt(1-g*g*.9)*r*.34+(hash(i,6)-.5)*h*1.2;q.ell(x,y,4.2,3.6,g>.45?F1:p.fur.slice(0,3))}});
  if(!F.cloud)for(let i=0;i<8;i++){const t=i/7,x=CX-F.r*.68+t*F.r*1.36,y=F.y+F.h*.3+Math.sin(t*PI)*F.r*.13;s.line(x,y,x+(t-.5)*3,y+2,p.fur[2])}};
 // head
 lay(q=>{q.ell(CX,H.y,H.rx,H.ry,p.fur,{n:H.n||2.3,noise:.1});const k=H.rx/21;if(sp.tuft!==0)[-7,-3,1,5,8].forEach((d,i)=>{const h=[3,1,0,2,4][i]*k,y=H.y-H.ry-2*k;q.cap(CX+d*k,y+4+h,CX+d*k*1.25-n*2,y+h-(sp.tuft||0),2.1*k,1,p.fur[0])})});
 const fy=th>PI?th-2*PI:th,X=fy*(.6+.22*cl((Math.abs(fy)-PI/4)/(PI/4),0,1)),E=sp.eye;
 if(c<.1&&Math.abs(n)<.9||c<-.5)for(let i=0;i<10;i++){const x=Math.round(CX+(hash(i,71)-.5)*H.rx*1.25),y=Math.round(H.y+(hash(i,72)-.5)*H.ry);s.line(x,y,x+(x>CX?1:-1),y+2,p.fur[2])}
 if(c>-.1){const on=(x,y,k)=>{if(s.g(x,y)&&(Math.abs(x-CX)/H.rx)**2.3+(Math.abs(y-H.y)/H.ry)**2.3<.95)s.p(x,y,k)};
  for(const e of[-E.sep,E.sep]){const a=e+X,k=Math.cos(a);if(k<.3)continue;const x=Math.round(CX+Math.sin(a)*H.rx),w=Math.min(1,k/.85),g=E.r/6,y0=H.y+E.dy;for(let y=Math.floor(y0-9);y<=y0+9;y++)for(let i=x-8;i<=x+8;i++){const u=(i-x)/w/g,v=(y-y0)/g;let C=null;if((u/6)**2+(v/(E.tall||7.2))**2<=.99)C=EYE;if(C&&((u-.6)/3.8)**2+((v-3.9)/2.7)**2<=1)C=p.iris;if(C&&((u+2)/2.3)**2+((v+3.4)/2.4)**2<=1)C='#fffdf6';if(C&&u>=1.6&&u<3.4&&v>=1.6&&v<3.4)C=mix(p.iris,'#ffffff',.6);if(C&&E.lid&&v<-(E.tall||7.2)+E.lid)C=p.fur[2];if(C)on(i,y,C)}}
  for(const e of[-1.02,1.02]){const a=e*.98+X,k=Math.cos(a);if(k<.12)continue;const x=CX+Math.sin(a)*H.rx,y0=H.y+E.dy+E.r*1.45;for(let y=Math.floor(y0-2);y<=y0+2;y++)for(let i=Math.floor(x-4);i<=x+4;i++)if(((i-x)/(3.6*Math.max(.5,k+.2)))**2+((y-y0)/1.8)**2<=1)on(i,y,mix('#ef8d86',p.fur[1],.25))}
  const mx=Math.round(CX+Math.sin(X)*(H.rx-2)),my=Math.round(H.y+E.dy+E.r*1.05);const m=E.r<4.9?(Math.abs(n)<.9?['m.m.m','.m.m.']:['m..','.m.']):Math.abs(n)<.3?['m..m..m','.mm.mm.']:Math.abs(n)<.9?['m..m.m','.mm.m.']:n>0?['m...','.mm.']:['...m','.mm.'];s.art(mx-(m[0].length>>1),my,m,{m:'#87505f'})}
 ants.filter(nearA).forEach(drawA);ruff();
 return s}

const swallow=A=>1.2*Math.cos(A*6)+6*G(A,2.45,.32)+3.5*G(A,.45,.2);
export const MOTHS=[
 {name:'luna',pal:'sage',pattern:'moonspot',head:{y:66,rx:18,ry:15.5},eye:{r:5.2,sep:.55,dy:1},ruff:{y:81,r:17,h:6},mantle:{p:[[80,14],[84,17],[91,20.5],[100,24],[108,25.5],[113,24.5]],open:3.6,seam:1},feet:{sep:6,r:5.2},ant:{dx:18,dy:21,curl:7,bow:2.6,comb:4.6},tails:42,hold:{y:91,w:10,h:9,d:20,paw:3.4,c:'#d9736a'}},
 {name:'pip',pal:'rose',pattern:'band',tuft:2,head:{y:77.5,rx:17,ry:13.8,n:2.4},eye:{r:5.2,sep:.6,dy:1},ruff:{y:92.5,r:13,h:4,w:3,n:11},mantle:{p:[[92,11],[95,14.5],[101,18.5],[108,21],[114,20.5]],open:0,hem:(A,b)=>1.3*Math.cos(b*7)},feet:{sep:6,r:4.4},ant:{dx:10,dy:14,curl:4,bow:2,comb:4.2,step:2},hold:{y:100,w:8,h:9,d:17,paw:3,item:'berry'}},
 {name:'atlas',pal:'russet',pattern:'windows',head:{y:51,rx:18.5,ry:16},eye:{r:5,sep:.56,dy:1,lid:1.3},ruff:{y:67,r:20,h:8,w:4},mantle:{p:[[66,17],[72,20.5],[82,24.5],[94,28.5],[105,32],[113,33]],flare:.3,open:3.4,part:7,hem:(A,b)=>1.6*Math.cos(b*8)},feet:{sep:7,r:5.8},ant:{dx:22,dy:18,curl:8,bow:4,comb:7.4,step:2},hold:{y:83,w:11,h:10,d:25,paw:3.8,c:'#7f9b7a'}},
 {name:'hawk',pal:'dusk',pattern:'chevron',tuft:3,head:{y:50,rx:14.5,ry:15,n:2.2},eye:{r:4.7,sep:.55,dy:1},ruff:{y:66,r:13.5,h:9,w:3.2,n:11},mantle:{p:[[64,10],[70,14],[80,16],[92,18],[104,20],[111,20.5]],open:2.4,part:12,hem:swallow},feet:{sep:5,r:4.6},ant:{dx:17,dy:27,curl:9,bow:-3,comb:0,knob:2.4},hold:{y:84,w:8,h:12,d:17,paw:3.1,item:'lantern'}},
 {name:'ermine',pal:'ermine',pattern:'flecks',tuft:1,head:{y:72,rx:19,ry:15,n:2.3},eye:{r:5,sep:.56,dy:1.5},ruff:{y:86,r:23,h:8,w:4.4,cloud:1},mantle:{p:[[82,20],[88,26],[95,29.5],[102,30.5],[109,28.5],[114,24]],open:0,hem:(A,b)=>.9*Math.cos(b*9)},feet:{sep:8,r:5},ant:{dx:15,dy:16,curl:3,bow:4,comb:6.6,step:2}},
 {name:'tiger',pal:'tiger',pattern:'lattice',tuft:2,head:{y:60,rx:17.5,ry:15},eye:{r:5.1,sep:.56,dy:1},ruff:{y:74.5,r:15.5,h:4.8},body:[79,108,12.5],knit:['#f9ebd3','#d9845a','#b0573f'],legs:103,boots:['#8fa07a','#6d8060','#4d5d4c'],mantle:{p:[[73,13],[77,17.5],[84,22],[93,26],[100,28]],open:7,part:14,hem:(A,b)=>1.4*Math.cos(b*7)-3*G(A,.3,.5)},feet:{sep:6,r:5.6},ant:{dx:17,dy:19,curl:12,bow:3,comb:3.4},hold:{y:89,w:10,h:9,d:20,paw:3.4,c:'#e3b45c'}}];
export const BODY_TYPES=['luna','pip','atlas'].map(n=>MOTHS.find(m=>m.name===n));
