import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,N,WH,T,LW,RW,DR,Z0,Z1,stand} from '../iso.mjs';import {kit,POSTS} from './kit.mjs';
const INK='#6a4650';
const SPRIG=['..rr....','.rRRr.l.','.rRrr.l.','..rr.ll.','...l.l..','.l.ll...','..ll....','...l....'];
export function draw(){const b=new Scene(),k=kit(b,INK,14);
 k.grass(['#d3e0a2','#bfd38f','#aac47f','#93b073'],'#7f9c62','#90ab6c');
 for(let i=0;i<210;i++){const n=hash(i,5)*22|0,x=hash(n,6)*W+(hash(i,7)-.5)*50|0,y=hash(n,8)*H+(hash(i,9)-.5)*26|0;b.art(x,y,['.c.','cyc','.c.'],{c:['#fffaf0','#f6e08c','#d9b8dc','#fffaf0'][n&3],y:'#efc455'})}
 k.path(['#efe5d3','#ddcfba','#c2b19e','#94847b'],'#cdb88c');
 const PK=['#fdeae3','#f7cfc9','#e8aab0','#c47f8f'],WH_=['#fffdf3','#f6eddd','#dfd3cb','#b7a5ab'],GR=['#c6d98a','#a5c273','#82a563','#648655'],SH='#86a062';
 k.tree(-5,-.4,36,PK,11,SH,{fall:70});k.bush(-1.8,-6.6,13,GR,'#fffaf0');k.bush(-5.4,-3.7,13,GR,'#e58fa0');k.bush(-3.4,-3.3,14,GR);k.tree(1.2,-6.2,38,WH_,29,SH,{fall:60});k.bush(-2.3,-4,13,GR,'#e58fa0');k.tree(-2.6,5.6,33,PK,47,SH,{fall:50});
 {const[a,c]=k.at(-1.2,3.7);k.foxglove(a-6,c,24,['#c9a3d6','#a077b8']);k.foxglove(a+3,c+3,18,['#f0a9b8','#cf7f95'])}
 k.bush(7.3,-1.9,14,GR,'#f3d071');
 {const[a,c]=k.at(-.9,7.2);k.foxglove(a,c,26,['#f0a9b8','#cf7f95']);k.foxglove(a+9,c+2,19,['#c9a3d6','#a077b8']);k.foxglove(a-9,c+3,16,['#fffaf0','#dccfd6'])}
 {const w=['#6f9ea5','#93bfc0','#b1d5d0','#eefaf2'];const[a,c]=k.pond(w,['#f0e6d6','#d4c6b6','#ab9b92']);k.pads(a,c,[[-30,7,8],[-20,12,6]],['#b4cc7f','#86a968'],w[1]);k.reeds(a,c-8,[[44,34],[49,26],[53,38]],['#7f9c62','#a5c273','#a8765a']);k.duck(a+14,c+4,-1);k.duck(a+34,c+10,-1,['#f8e08a','#efc65f','#c9963f'])}
 // cutting garden
 {const X=8.3,Y=1.2;b.top(X-.1,X+3.3,Y-.1,Y+3.1,-14,(x,y,sx,sy)=>{const r=(y%.6)/.6;return r<.16?'#8a6558':r<.55?'#b18a72':hash(sx>>1,sy)>.85?'#c5a088':'#a17a66'});const wf=['#fffaf0','#ece0d2','#bfaeac'];k.rail([X-.15,Y-.15],[X+3.3,Y-.15],wf);k.rail([X-.15,Y-.15],[X-.15,Y+3.1],wf);
  for(let j=0;j<5;j++)for(let i=0;i<8;i++){const[a,c]=k.at(X+.3+i*.38,Y+.35+j*.6),x=Math.round(a),y=Math.round(c);if(j===1)k.foxglove(x,y,17+hash(i,j)*5,['#c9a3d6','#a077b8']);else if(j===3)k.foxglove(x,y,15+hash(i,j)*5,['#f0a9b8','#cf7f95']);else{const q=['#f2a07f','','#fff6e0','','#f3d071'][j];b.line(x,y,x,y-8,'#6f8a52',1);b.p(x-1,y-2,'#8fab68');b.p(x-2,y-3,'#8fab68');b.p(x+1,y-3,'#8fab68');b.art(x-2,y-13,['q.q.q','qqqqd','qqqdd','.qdd.'],{q,d:mix(q,'#a35f78',.35)})}}}
 // --- shell
 const wood=(a,z,s,v,seed)=>{const g=v?vn(a*25,z/13,seed):vn(a*2.2,z*.9,seed);const c=g>.62?'#f7efe1':g>.33?'#e9ddcb':'#d3c3b1';return s?mix(c,'#7a5a78',.2):c};
 const wall=(a,z,s,sx,sy)=>{const X=a*28,U=Math.floor(X),Z=Math.floor(z),dk=c=>s?mix(c,'#7a5a78',.18):c;
  if(z>93)return z<94.2?INK:wood(a,z,s,0,3);
  for(const[p,q]of POSTS[s?0:1])if(a>=p&&a<q){const e=(a-p)*28,f=(q-a)*28;return(e<1&&p>0)||(f<1&&q<6)?INK:wood(a,z,s,1,p*9|0)}
  if(z>30&&z<37)return z<31.1||z>36?INK:wood(a,z,s,0,5);
  if(z<=30){if(z<5)return z>4?INK:wood(a,z,s,0,12);const n=Math.floor(X/8),e=X-n*8;return e<1?dk('#6f9095'):dk(e<2.2?'#cfe0da':vn(X,z/9,6)>.7?'#a4c1bf':['#b3cdc8','#abc7c3','#b9d1ca'][Math.floor(hash(n,s,4)*3)])}
  const r=Math.floor((Z-37)/12),cx=((U+(r&1)*9)%18+18)%18,cz=11-((Z-37)%12);const m=SPRIG[cz]?.[s?7-cx:cx];let c='#fbf1d9';if(m==='r')c=(r+Math.floor((U+(r&1)*9)/18))&1?'#e79aa6':'#a9a3d6';if(m==='R')c=(r+Math.floor((U+(r&1)*9)/18))&1?'#cf6f85':'#7f79b8';if(m==='l')c='#94b07a';if(z>90||z<38)c=mix(c,'#cda98d',.3);return dk(c)};
 const offs=[0,.52,1.14,1.6,2.2,2.78,3.24,3.9,4.42,5.06,5.52,6.01];
 const floor=(x,y)=>{const wy=y+(vn(x*2.3,y*.7,3)-.5)*.05;let r=0;while(offs[r+1]<=wy)r++;const o=hash(r,4)*2.4,L=2.7,n=Math.floor((x+o)/L),e=(x+o)%L;const g=vn(x*1.8+n*9,y*17,r+2);
  if(wy-offs[r]<.05||e<.04)return'#a87f69';
  let c=['#ecd2a9','#e6c99e','#f0d9b4'][Math.floor(hash(n,r,7)*3)];const q=((Math.floor(x)+Math.floor(y))&1);const worn=vn(x*2.1,y*2.1,14)+(g-.5)*.4;
  if(worn<.66)c=mix(c,q?'#b9cfae':'#fbf4e2',worn<.55?.85:.5);if(g>.72)c=mix(c,'#a87f69',.2);if(Math.min(x,y)<.2)c=mix(c,'#7a5a78',.28);return c};
 const stone=d=>(a,z)=>{const r=Math.floor(-z/7),o=r*.31,n=Math.floor((a+o)/.62),e=((a+o)%.62)*28,f=(-z)%7;if(e<1.2||f<1)return INK;const c=['#d9cbbd','#cbbcae','#e4d8ca','#bfafa5'][Math.floor(hash(n,r,3)*4)];return mix(f<2.3?mix(c,'#ffffff',.35):c,'#6a4650',d)};
 b.shell({depth:14,floor,wall,slabL:stone(.24),slabR:stone(.05),top:(x,y)=>vn((x<0?y:x)*1.5,(x<0?x:y)*40,4)>.55?'#ece0cd':'#faf3e6',endL:(a,z)=>z<0?'#b3a398':'#dccdb9',endR:(a,z)=>z<0?'#94858a':'#b7a59f'});
 k.edges();
 // casements, thrown open to the orchard
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,d=c=>s?mix(c,'#7a5a78',.16):c;
  b.wall(s,p-.16,q+.16,Z0-5,Z1+5,(a,z)=>{const e=Math.min(a-p+.16,q+.16-a)*28,f=Math.min(z-Z0+5,Z1+5-z);return e<1||f<1?INK:d('#b9d1ca')});
  b.wall(s,p,q,Z0,Z1,(a,z)=>{const X=(a-p)*28,Z=z-Z0,w=(q-p)*28;if(X<1||Z<1||Z>41||X>w-1)return INK;const h=Math.abs((X%(w/4))),g=Z%14;if(Math.abs(a-m)<.05)return Math.abs(a-m)>.03?INK:d('#fffaf0');if(h<1||g<1)return d('#fffaf0');
   const hl=13+Math.sin(X/7+s)*3;const t=Math.hypot(X-(s?14:36),(Z-24)*1.1);if(t<9)return d(hash(X|0,Z|0,3)>.55?'#f7cfc9':'#e8aab0');if(Math.abs(X-(s?14:36))<1&&Z<20&&Z>hl-3)return d('#a87f69');if(Z<hl)return d(Z<hl-5?'#a9c47c':'#c6d98a');return d(X+Z*.7>30&&X+Z*.7<35?'#f3fbf6':Z>32?'#cfe6e6':'#dfeee8')});
  // lace half-curtain
  b.wall(s,p+.02,q-.02,Z0+1,Z0+17,(a,z)=>{const X=(a-p)*28,Z=z-Z0;const sc=Math.abs(((X/5)%1)-.5)*4;if(Z<1.6+sc*.6)return null;if(Z>15)return d('#d9a98a');return(Math.floor(X)%5===2&&Math.floor(Z)%4===1)?null:d(Math.floor(X/2)%3===0?'#ece2dc':'#fffaf4')});
  b.wall(s,p-.26,q+.26,Z0-10,Z0-5,(a,z)=>z<Z0-9||z>Z0-6||a<p-.23||a>q+.23?INK:d('#f7efe1'))}
 b.top(1.6,4.1,.75,2.65,0,(x,y,sx,sy)=>{const q=x-(y-.75)*.45-1.6;if(q<0||q>1.5||Math.abs(q-.75)<.05)return null;return mix(b.g(sx,sy),'#fff3c4',(sx+sy)%4<2?.55:.36)});
 // stable door with a heart
 {const[p,q]=DR,w=(q-p)*28;b.fy(0,p-.14,q+.14,0,92,(a,z)=>{const e=Math.min(a-p+.14,q+.14-a)*28;return e<1||z>91?INK:wood(a,z,0,1,9)});
  b.fy(0,p,q,0,87,(a,z)=>{const X=(a-p)*28,n=Math.floor(X/6.4),e=X-n*6.4;if(X<1||X>w-1||z>86||z<1||Math.abs(z-45)<.8)return INK;const hx=Math.abs(X-w/2),hz=z-68;if(hz<3&&hz>-7&&hx<5+Math.min(0,hz)*.72&&!(hz>1&&hx<1))return hx<4+Math.min(0,hz)*.72&&hz<2.4?'#dfeee8':INK;
   for(const h of[36,50,8,80])if(z>h&&z<h+4)return z<h+1||z>h+3?mix('#5f8f98',INK,.4):'#93bcc0';return e<1?'#4f7a86':e<2.2?'#a4c9c9':['#7fabb1','#76a2aa','#86b1b5'][n%3]});
  const[a,c]=P(q-.16,0,38);b.ell(a,c,2.2,2.2,INK);b.p(a-1,c-1,'#fbe6a4');b.p(a,c,'#dcb25e')}
 k.vine(0,.4,4.4,['#c6d98a','#a5c273','#82a563','#648655'],['#fffaf0','#f7c3c4','#d9808f'],{n:190,f:34,drop:30});
 k.vine(1,4.2,6.1,['#b4c785','#94b06d','#74965e','#597a53'],['#f3e0dc','#e6adb3','#c27083'],{n:110,f:18,drop:46});
 return b}
export const moth=b=>stand(b,{sh:'#7a5a78',st:.35});
