import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,N,WH,T,LW,RW,DR,Z0,Z1,stand} from '../iso.mjs';import {kit,world,nearRoom} from './kit.mjs';
const INK='#3a3048',D=14;
const LAMPS=[[0,1.25,76],[3.62,0,76]];
const lit=(x,y,z,n)=>{let l=.2;for(const[a,b,c]of LAMPS){const dx=a+(a?0:.35)-x,dy=b+(b?0:.35)-y,dz=(c-z)/34,r=Math.hypot(dx,dy,dz)||.1;l+=1.05*(.45+.55*Math.max(0,(n[0]*dx+n[1]*dy+n[2]*dz)/r))/(1+r*r*.2)}return l};
const tone=(c,l,sx,sy)=>{const i=cl(Math.floor(l*6+(bay(sx,sy)-.5)*.8),0,6);return[mix(c,'#2b2a58',.5),mix(c,'#2b2a58',.34),mix(c,'#3a2f5a',.18),mix(c,'#ffb860',.06),mix(c,'#ffc068',.18),mix(c,'#ffcb74',.32),mix(c,'#ffdc92',.5)][i]};
export function draw(){const b=new Scene(),k=kit(b,INK,D);
 const SN=['#e6e9f4','#cfd6ea','#b4bfdc','#98a6cc'];
 b.ground(-D,(x,y,sx,sy)=>{let c=ramp(SN,cl((vn(sx/60,sy/22,2)*.7+vn(sx/19,sy/7,5)*.3-.2)*1.3),sx,sy,.5);const e=Math.max(x-N,y-N);if(x>-.2&&y>-.2&&e>0&&e<2.6){const lat=Math.min(x,y),v=(1-e/2.6)*cl((lat+.2)/1.6);const j=Math.floor(v*4+(bay(sx,sy)-.5)*.9);if(j>0)c=mix(c,'#ffc98a',[0,.18,.32,.46,.56][Math.min(4,j)])}return c});
 for(let i=0;i<110;i++){const x=hash(i,1)*W|0,y=hash(i,2)*H|0;if(vn(x/40,y/18,7)<.5)continue;b.line(x,y,x-1,y-4,'#8a7a78');b.line(x+2,y,x+3,y-5,'#a08c80');b.p(x-1,y,'#f4f5fb');b.p(x+3,y+1,'#f4f5fb')}
 for(let i=0;i<60;i++){const x=hash(i,3)*W|0,y=hash(i,4)*H|0;b.rect(x,y,1,1,'#ffffff')}
 // trodden path
 for(let i=0;i<34;i++){const Y=-.4-i*.27,X=4.78+Math.sin(i*.35)*.12+(i&1?.13:-.13),[a,c]=k.at(X,Y);b.ell(a,c,4.4,2.4,'#8593bd');b.ell(a+.5,c+1,3.4,1.6,'#a7b3d6')}
 // moon-blue firs under snow
 const fir=(X,Y,s,seed)=>{const[a,c]=k.at(X,Y);k.shade(a+6,c+1,s*.9,s*.32,'#7886b4',.5,0);b.lay(q=>{q.rect(Math.round(a)-3,Math.round(c)-10,6,11,'#6b5048');for(let t=0;t<5;t++){const y0=c-8-t*s*.42,w=s*(.86-t*.155),h=s*.62;for(let y=0;y<h;y++){const f=y/h,ww=w*f+1;for(let x=-ww|0;x<=ww;x++){const j=Math.abs(((x+seed)%7)-3);if(y>h-3+j*.6-2&&y>h-1-j)continue;const u=x/ww;const snow=f<.5+vn(x/4,t*3,seed)*.45-Math.abs(u)*.12&&u<.55;q.p(a+x,y0-h+y,snow?(u<-.1?'#f6f7fd':u<.3?'#dde3f3':'#bcc7e2'):u<0?'#5b8078':u<.5?'#456a6c':'#34525f')}}}},INK)};
 const bare=(X,Y,s,seed)=>{const[a,c]=k.at(X,Y);k.shade(a+6,c+1,s*.8,s*.28,'#7886b4',.45,0);b.lay(q=>{const br=(x,y,g,l,w,n)=>{const x1=x+Math.cos(g)*l,y1=y+Math.sin(g)*l;q.cap(x,y,x1,y1,w,w*.7,['#8f7468','#6d5652','#544348']);if(w<3&&Math.abs(Math.cos(g))>.35)q.line(x,y-w,x1,y1-w,'#f6f7fd');if(n>0){br(x1,y1,g-.42-hash(n,seed)*.3,l*.74,w*.66,n-1);br(x1,y1,g+.4+hash(n,seed+1)*.3,l*.72,w*.66,n-1);if(n===3)br(x1,y1,g+.05,l*.66,w*.6,n-1)}};br(a,c,-1.57,s*.8,5,4);q.ell(a,c,10,3,'#f6f7fd')},INK)};
 fir(-6.2,-1.6,40,3);bare(-3.2,-5,30,7);fir(-4.4,.2,32,5);fir(-1.4,-5.6,30,9);fir(2.4,-6.4,40,2);fir(3.4,-4.3,27,6);fir(-2.9,5.3,36,4);k.bush(-1.1,3.9,12,['#f6f7fd','#dde3f3','#a9b8bd','#5b8078'],'#c9474a');k.bush(7.3,-1.9,14,['#f6f7fd','#dde3f3','#a9b8bd','#5b8078'],'#c9474a');k.bush(-3.1,-2.6,12,['#f6f7fd','#dde3f3','#a9b8bd','#5b8078']);
 // frozen pond
 {const[a,c]=k.pond(['#7f97c4','#9db7da','#b7cfe8','#eef6fd'],['#f6f7fd','#d3daec','#a3afd0'],{still:1});for(const p of[[[-34,-2],[-12,4],[2,1],[20,10]],[[2,1],[12,-10]],[[-12,4],[-16,14]],[[20,10],[38,6]]])for(let i=1;i<p.length;i++)b.line(a+p[i-1][0],c+p[i-1][1],a+p[i][0],c+p[i][1],'#eef6fd');b.lay(q=>{for(const[i,j,w]of[[-26,10,12],[30,-5,10]])q.ell(a+i,c+j,w,w*.36,['#ffffff','#e6e9f4'])},'#8ba3cf')}
 // a snow-moth
 {const a=430,c=344;k.shade(a+8,c+1,34,11,'#7886b4',.5,0);const S=['#ffffff','#f0f2fa','#d6ddef','#b1bddc'];b.lay(q=>{q.poly([[a-4,c-24],[a-33,c-30],[a-37,c-14],[a-27,c-3],[a-8,c-4]],(x,y)=>y>c-15?'#d6ddef':'#f0f2fa');q.poly([[a+4,c-24],[a+33,c-30],[a+37,c-14],[a+27,c-3],[a+8,c-4]],(x,y)=>y>c-15?'#b1bddc':'#d6ddef')},INK);for(const m of[-1,1]){b.ell(a+m*24,c-18,5,4,INK);b.ell(a+m*24-1,c-19,2,1.6,'#e8a04a')}
  b.lay(q=>{q.ell(a,c-13,17,15,S,{noise:.15});q.ell(a,c-38,13,12,S,{noise:.15})},INK);b.lay(q=>{for(const m of[-1,1]){q.line(a+m*5,c-49,a+m*13,c-62,'#6d5652',2);for(const t of[.35,.6,.85])q.line(a+m*(5+8*t),c-49-13*t,a+m*(10+8*t),c-49-13*t+(1-t)*3,'#8f7468')}},INK);
  for(const x of[-5,5]){b.rect(a+x-1,c-41,3,4,INK);b.p(a+x-1,c-41,'#ffffff')}b.rect(a-9,c-36,3,2,'#f0a9a8');b.rect(a+7,c-36,3,2,'#f0a9a8');b.line(a-2,c-34,a+2,c-34,INK);b.lay(q=>{q.ell(a,c-27,13,4,['#d95a52','#b8403f','#8f2f3c']);q.poly([[a+5,c-27],[a+12,c-27],[a+14,c-10],[a+7,c-9]],(x,y)=>Math.floor(y/4)&1?'#f3e3c8':'#b8403f')},INK);b.rect(a-1,c-18,2,2,INK);b.rect(a-1,c-11,2,2,INK)}
 // woodpile
 {b.lay(q=>{for(let r=0;r<3;r++)for(let i=0;i<5-r;i++){const x=336+i*11+r*5.5,y=372-r*9;q.ell(x,y,5.6,5.2,'#6d5040');q.ell(x,y,4.2,3.8,'#dcb98a');q.ell(x,y,2,1.8,'#b98d60')}q.ell(358,349,20,4,['#ffffff','#e6e9f4'])},INK)}
 // --- shell: logs
 const LG=11.6;const log=(X,z,s)=>{const r=Math.floor(z/LG),f=(z-r*LG)/LG,o=hash(r,s,5)*120,j=(X+o)%112;if(f<.09)return'#5a4048';if(f<.2)return hash(X>>2,r,s)>.35?'#e8d8bd':'#c9b59c';const g=vn(X/14+r*7,z*.8,s+3),l=Math.abs((f-.2)/.8-.62)*1.5+(g-.5)*.5;let c=['#d19a62','#bb8250','#9c6843','#7c5039'][cl(Math.floor(l*4),0,3)];const kn=Math.hypot((j-40)/4,(f-.6)*4.6);if(hash(r,s,8)>.45&&kn<1)c=kn<.5?'#6b4434':'#8a5a3d';return j<1&&f>.2?'#5a4048':c};
 b.shell({depth:D,wall:(a,z,s,sx,sy)=>{const l=lit(s?0:a,s?a:0,z,s?[1,0,0]:[0,1,0]);return tone(log(a*28,z,s),l*(s?.92:1),sx,sy)},
  floor:(x,y,sx,sy)=>{const w=.75,r=Math.floor(y/w),v=(y%w)/w,o=hash(r,4)*2.4,L=3.1,n=Math.floor((x+o)/L),e=(x+o)%L;let c;const g=vn(x*1.6+n*9,y*15,r+2);if(v<.055||e<.045)c='#54393a';else if((e>.08&&e<.15||e>L-.1&&e<L-.03)&&(Math.abs(v-.25)<.06||Math.abs(v-.78)<.06))c='#3a3048';else{c=['#b57f56','#aa754e','#c08a5e'][Math.floor(hash(n,r,7)*3)];if(g>.7)c=mix(c,'#6b4434',.4);else if(g<.24)c=mix(c,'#ecc08a',.4);if(v>.9)c=mix(c,'#6b4434',.3)}return tone(c,lit(x,y,0,[0,0,1])*1.12-(Math.min(x,y)<.2?.14:0),sx,sy)},
  slabL:(a,z)=>{const r=Math.floor(-z/7),n=Math.floor((a+r*.31)/.62),e=((a+r*.31)%.62)*28;return e<1.2||(-z)%7<1?INK:mix(['#a59aa5','#978d9c','#b3a8ae'][Math.floor(hash(n,r,3)*3)],INK,.3)},slabR:(a,z)=>{const r=Math.floor(-z/7),n=Math.floor((a+r*.31)/.62),e=((a+r*.31)%.62)*28;return e<1.2||(-z)%7<1?INK:['#b5a9ad','#a59aa5','#c4b8b6'][Math.floor(hash(n,r,3)*3)]},
  top:'#f0f2fa',endL:(a,z)=>{if(z<0)return'#978d9c';const f=(z%LG)/LG;return f<.12?INK:Math.hypot((a+T/2)*28/3,(f-.56)*2.6)<.55?'#e0b782':'#a5754d'},endR:(a,z)=>{if(z<0)return'#7a7184';const f=(z%LG)/LG;return f<.12?INK:Math.hypot((a+T/2)*28/3,(f-.56)*2.6)<.55?'#b98d68':'#7c5039'}});
 k.edges({skip:[0,1,2,3,8,9]});
 // windows
 const tm=(c,s,a,z,sx,sy)=>tone(c,lit(s?0:a,s?a:0,z,s?[1,0,0]:[0,1,0]),sx,sy);
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,w=(q-p)*28;
  b.wall(s,p-.18,q+.18,Z0-6,Z1+6,(a,z,sx,sy)=>{const e=Math.min(a-p+.18,q+.18-a)*28,f=Math.min(z-Z0+6,Z1+6-z);return e<1||f<1?INK:tm(vn(a*9,z/3,4)>.6?'#a8543f':'#96463a',s,a,z,sx,sy)});
  b.wall(s,p,q,Z0,Z1,(a,z,sx,sy)=>{const X=(a-p)*28,Z=z-Z0;if(X<1||Z<1||Z>41||X>w-1)return INK;const px=X%(w/4),pz=Z%21;if(px<1.6||Math.abs(px-w/4)<.6||pz<1.6)return tm('#e8d2b0',s,a,z,sx,sy);
   const cx=Math.min(px-1.6,w/4-px)+Math.min(pz-1.6,99);if(cx<4.5+vn(X/2,Z/2,8)*2)return cx<3?'#ffffff':'#dfe8f7';const hl=11+Math.sin(X/6+s*2)*3;if(Z<hl)return'#8d9cc8';const fx=(X-(s?33:14));if(Math.abs(fx)<(30-Z)*.35&&Z<30)return'#3f5a80';if(hash(X|0,Z|0,s+4)>.95)return'#ffffff';return ramp(['#4a5a94','#5f70a8','#7f8dbd'],1-Z/42,sx,sy,1)});
  b.wall(s,p-.3,q+.3,Z0-11,Z0-6,(a,z,sx,sy)=>z<Z0-10||z>Z0-7||a<p-.27||a>q+.27?INK:tm('#c08a5e',s,a,z,sx,sy));
  // gingham valance
  b.wall(s,p-.24,q+.24,Z1-10,Z1+4,(a,z,sx,sy)=>{const X=(a-p+.24)*28,h=Z1-7+Math.abs(((X/9)%1)-.5)*5;if(z<h)return z>h-1?INK:null;if(z>Z1+3)return INK;const u=Math.floor(X/3)&1,v=Math.floor(z/3)&1;return tm(u&&v?'#b8403f':u||v?'#dc8d80':'#f7ead2',s,a,z,sx,sy)})}
 // door with wreath
 {const[p,q]=DR,m=(p+q)/2,w=(q-p)*28;b.fy(0,p-.2,q+.2,0,94,(a,z,sx,sy)=>{const e=Math.min(a-p+.2,q+.2-a)*28;return e<1||z>93?INK:tm('#96463a',0,a,z,sx,sy)});
  b.fy(0,p,q,0,88,(a,z,sx,sy)=>{const X=(a-p)*28,n=Math.floor(X/6.4),e=X-n*6.4;if(X<1||X>w-1||z>87||z<1)return INK;for(const h of[14,70])if(z>h&&z<h+5)return z<h+1||z>h+4?INK:tm('#5a5564',0,a,z,sx,sy);return tm(e<1?'#28453f':e<2?'#78a083':['#4f7a66','#48725f','#55816c'][n%3],0,a,z,sx,sy)});
  const[a,c]=P(m,0,56);b.lay(z=>{for(let i=0;i<46;i++){const t=i/46*6.283,r=8.4+(hash(i,3)-.5)*3;z.ell(a+Math.cos(t)*r*.92,c+Math.sin(t)*r+Math.cos(t)*r*.46,2.8,2.4,['#9dbb7c','#6f9a68','#4f7a5c'][i%3])}for(let i=0;i<9;i++){const t=i/9*6.283+.3;z.rect(Math.round(a+Math.cos(t)*8),Math.round(c+Math.sin(t)*8.4+Math.cos(t)*4),2,2,'#d9483f')}z.art(Math.round(a)-5,Math.round(c)+6,['rr...rr','rrr.rrr','.rrrrr.','rrr.rrr','rr...rr'],{r:'#d9483f'})},INK);
  const[x,y]=P(q-.16,0,38);b.ell(x,y,2.2,2.2,INK);b.p(x-1,y-1,'#fff2b8');b.p(x,y,'#e8a04a')}
 // lanterns
 for(const[x,y,z]of LAMPS){const[a,c0]=P(x,y,z),A=Math.round(a+(x?-0:0)),c=Math.round(c0+3);for(let j=-26;j<=26;j++)for(let i=-26;i<=26;i++){const d=Math.hypot(i,j);if(d<26&&(1-d/26)*1.3>bay(A+i,c+j))b.tint(A+i,c+j,'#ffe39a',d<11?.4:.2)}
  b.lay(q=>{q.line(A,c-14,A,c-9,'#5a5564');q.poly([[A-3,c-9],[A+4,c-9],[A+7,c-5],[A-6,c-5]],'#5a5564');q.rect(A-4,c-5,9,10,'#ffe9a0');q.rect(A-1,c-3,3,7,'#ffffff');q.rect(A-6,c+5,13,2,'#5a5564')},INK);b.line(A-4,c-5,A-4,c+4,'#5a5564');b.line(A+4,c-5,A+4,c+4,'#5a5564')}
 // snow bolstered along the wall tops and drifted at the foot
 b.lay(q=>{for(const s of[1,0])for(let a=-.25;a<=6.05;a+=.02){const h=3+vn(a*2.2,s+3,51)*6,dr=2+vn(a*4.5,s,52)**2*9;const[x,y]=s?P(-T/2,a,WH):P(a,-T/2,WH);for(let j=-h;j<=dr+3;j++){const e=j/(dr+3);for(let g=-1;g<=1;g++)q.p(x+(s?1.6:-1.6)+g,y+j,j<-h+2?'#ffffff':e<.35?'#eef0f9':s?'#b3bddb':'#cdd5e9')}}},INK);
 b.lay(q=>{for(let i=0;i<=60;i++){const t=i/60*6;for(const f of[0,1]){const h=2+vn(t*1.6,f,61)*5,[x,y]=f?P(t,N+.12,-D):P(N+.12,t,-D);q.ell(x,y,6,h,f?['#fbe9d6','#ecdcd9','#cfd2e8']:['#ffe6c4','#e3d6da','#b9c2de'])}}},'#8a8fb8');
 // falling snow, outdoors only
 for(let i=0;i<230;i++){const x=hash(i,71)*W|0,y=hash(i,72)*H|0;const over=x>78&&x<434&&y>Math.abs(x-256)/2+44&&y<336-Math.abs(x-256)/2+0;if(over)continue;b.rect(x,y,i%4?1:2,i%4?1:2,'#ffffff')}
 return b}
export const moth=b=>stand(b,{sh:'#3a2f5a',st:.45,map:(c,i,j)=>mix(c,'#ffc068',j<80?.16:.12)});
