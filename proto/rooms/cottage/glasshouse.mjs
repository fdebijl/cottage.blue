import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,N,WH,T,LW,RW,DR,Z0,Z1,stand} from '../iso.mjs';import {kit} from './kit.mjs';
const INK='#37423a',D=12;
const UP=[[0,1.05,2.1,3,3.9,4.95,6],[0,1.15,2.05,2.95,3.6,4.2,5.35,6]];
const FR=['#fbf7ea','#e4e2cf','#bfc6b4'];
export function draw(){const b=new Scene(),k=kit(b,INK,D);
 k.grass(['#c6cf7f','#aebf6c','#93ab5c','#789650'],'#64804a','#7a9352');
 k.path(['#d7a184','#c0866c','#a56d5a','#7d5350'],'#c2a877');
 const G=['#bcd07a','#93b35f','#6b9454','#4d7550'],SH='#647d48';
 const sun=(x,y,h,s,seed=0)=>{k.shade(x+3,y,s,s*.35,SH,.5,0);b.lay(q=>{q.line(x,y,x+1,y-h,'#6b9454',2);for(let t=.18;t<.8;t+=.17){const d=(t*50|0)&1?1:-1;q.ell(x+d*6,y-h*t,6.5,3.2,G.slice(d>0?1:0))}},INK);b.lay(q=>{for(let i=0;i<14;i++){const g=i/14*6.283;q.cap(x+Math.cos(g)*s*.5,y-h+Math.sin(g)*s*.45,x+Math.cos(g)*s,y-h+Math.sin(g)*s*.9,1.8,1.4,Math.sin(g)<.2?'#fbd45f':'#eaa63c')}q.ell(x,y-h,s*.52,s*.48,['#a5683c','#7d4a35','#5a3530'],{noise:.6})},INK)};
 const holly=(x,y,h,c)=>{b.lay(q=>{q.line(x,y,x,y-h,'#6b9454',2);for(let j=6;j<h;j+=6)q.ell(x+(j%12?4:-4),y-j*.7,4.6,2.6,G[1+(j%3?0:1)]);for(let j=0;j<h*.7;j+=6){const s=1.8+j/h*4;q.ell(x+((j/6)&1?2:-2),y-h+j,s,s*.9,[c[0],c[1]]);q.p(x+((j/6)&1?2:-2),y-h+j,'#fbe9a4')}},INK)};
 k.tree(-6.3,-1.6,34,G,11,SH,{fruit:['#f0705a','#c9443f']});k.tree(2.7,-7.2,36,G,29,SH,{fruit:['#f0705a','#c9443f'],fall:0});
 // a tall border pressed up against the glass
 const row=[];for(let i=0;i<17;i++){row.push([-.75-hash(i,1)*.5,i*.37+.1,i]);row.push([i*.37-.1,-.75-hash(i,2)*.5,i+40])}row.sort((a,c)=>a[0]+a[1]-c[0]-c[1]);
 for(const[X,Y,i]of row){if(X>3.95&&X<5.6)continue;const[a,c]=k.at(X,Y),x=Math.round(a),y=Math.round(c),t=hash(i,9);k.bush(X,Y+.02,8+hash(i,4)*4,G);if(t<.34)sun(x,y,74+hash(i,5)*44,9);else if(t<.62)holly(x,y,66+hash(i,5)*36,[['#f3b0b8','#d97f93'],['#fbe3d0','#e8b8a0'],['#c78bb8','#9a5f94']][i%3]);else k.foxglove(x,y,50+hash(i,5)*24,['#c9a3d6','#a077b8'],'#6b9454')}
 k.bush(-3,3.6,14,G,'#f0705a');k.bush(-3.5,-3.8,12,G);
 // cabbages and beans, lower left
 {const X=1.2,Y=8.2;const bed=(x0,x1,y0,y1)=>{b.fy(y1,x0,x1,-D,-D+7,(a,z)=>z>-D+6||z<-D+1||Math.abs((a%1.2)-.1)<.03?INK:'#a87a54');b.fx(x1,y0,y1,-D,-D+7,(a,z)=>z>-D+6||z<-D+1?INK:'#86603f');b.top(x0,x1,y0,y1,-D+7,(x,y,sx,sy)=>{const e=Math.min(x-x0,x1-x,y-y0,y1-y);return e<.03||e>.13&&e<.17?INK:e<.13?'#c99b6c':hash(sx>>1,sy)>.82?'#8b6648':'#6d4f3c'})};
  const cab=(x,y,s,r)=>{const[a,c]=P(x,y,-D+7);b.lay(q=>{for(const[i,j,w]of[[-.7,-.1,.7],[.7,-.1,.7],[0,.15,.8],[-.35,-.6,.65],[.4,-.6,.65]])q.ell(a+i*s,c+j*s-2,w*s,w*s*.7,r.slice(1));q.ell(a,c-s*.4,s*.62,s*.54,r)},INK);b.line(a-1,c-s*.4-2,a+2,c-s*.4+2,r[0])};
  bed(-1.8,.7,7.6,10.4);bed(1.3,4.6,8.1,10.2);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)cab(-1.35+i*.8,7.98+j*.66,7,(i+j)&1?['#dbe6a4','#b0cc78','#83a860','#5f8653']:['#c8a3bd','#a4759c','#7a5279','#573c5c']);
  // lettuce cloches
  for(const[x,y]of[[1.85,8.6],[2.85,8.6],[3.85,8.6],[1.85,9.6],[2.85,9.6],[3.85,9.6]]){cab(x,y,5.5,['#e6efaa','#bfd97f','#8fb862','#6b9454']);const[a,c]=P(x,y,-D+7);for(let j=-17;j<=5;j++)for(let i=-11;i<=11;i++){const d=j<-6?Math.hypot(i/11,(j+6)/11):j>1?Math.hypot(i/11,(j-1)/4):Math.abs(i)/11;if(d<=1){const X=Math.round(a+i),Y=Math.round(c+j);if(d>.9)b.p(X,Y,mix(b.g(X,Y),'#eaf6ee',.75));else b.tint(X,Y,'#eaf6ee',i>-8&&i<-4?.6:.2)}}b.lay(q=>q.ell(a,c-19,2.2,2,'#eaf6ee'),INK)}}
 // strawberries under a cane wigwam, lower right
 {const X=8.3,Y=1.2;b.top(X-.1,X+3.3,Y-.1,Y+3.1,-D,(x,y,sx,sy)=>{const r=(y%.6)/.6;return r<.16?'#5f4635':r<.55?'#8b6648':hash(sx>>1,sy)>.85?'#a07a56':'#765440'});
  for(const[x,y]of[[8.9,1.9],[10.1,1.9],[9.5,3],[10.8,3.1]]){const[a,c]=k.at(x,y);b.lay(q=>{for(const i of[-13,-5,6,14])q.line(a+i,c+(Math.abs(i)<8?4:-1),a+(i>0?-2:2),c-48,'#c9a470',2);q.rect(Math.round(a)-3,Math.round(c)-43,7,2,'#a5543f')},INK);b.lay(q=>{for(let i=0;i<34;i++){const t=hash(i,x*9|0),w=14*(1-t)+2;q.ell(a+(hash(i,y*9|0)-.5)*2*w,c-t*46+2,3.2,2.6,G[i&3])}for(let i=0;i<9;i++){const t=hash(i,x*7|0)*.85,w=13*(1-t);const px=Math.round(a+(hash(i,y*7|0)-.5)*2*w),py=Math.round(c-t*44);i&1?q.rect(px,py,2,6,'#7fa552'):q.ell(px,py,1.8,1.8,'#f0705a')}},INK)}}
 k.bush(7.2,-1.9,13,G,'#fbd45f');
 // --- shell
 const near=(a,s)=>UP[s?0:1].reduce((m,u)=>{const d=(a-u)*28;return Math.abs(d)<Math.abs(m)?d:m},99);
 const brick=(X,z,o=0)=>{const r=Math.floor(z/5.5),f=z%5.5,u=(X+(r&1)*6+o)%12;if(f<1||u<1)return'#8d5a4e';const h=hash(Math.floor((X+(r&1)*6+o)/12),r,o+3);return f>4.4?'#e0a486':['#c97f62','#bd7159','#d38c6c','#b56a56'][Math.floor(h*4)]};
 b.shell({depth:D,
  wall:(a,z,s,sx,sy)=>{const X=a*28,dk=c=>s?mix(c,'#4a5a6a',.2):c;
   if(z<24)return dk(z<vn(X/8,s,40)*6?(hash(X>>1,z|0)>.5?'#8fae5e':'#6b9454'):brick(X,z,s));if(z<30)return z<25||z>29?INK:dk(z>27.5?FR[0]:FR[1]);
   if(z>WH-8)return z<WH-7?INK:dk(z>WH-3?FR[0]:FR[1]);const d=near(a,s);if(Math.abs(d)<2)return dk(d<0?FR[0]:FR[1]);if(Math.abs(d)<3)return INK;
   if(Math.abs(z-Z1-1)<1.1)return dk(FR[1]);if(Math.abs(z-Z1-1)<2.1)return INK;
   const g=b.g(sx,sy);const st=(X*(s?-1:1)+z*.9+900)%74;let c=mix(g,'#e3f2e6',st<9||st>13&&st<16?.62:.27);if(z<36+vn(X/6,s,44)*5&&hash(X|0,z|0,6)>.4)c=mix(c,'#ffffff',.35);return s?mix(c,'#5f7f86',.1):c},
  floor:(x,y)=>{const S=.4,i=Math.floor(x/S),j=Math.floor(y/S);const m=((i-j)%4+4)%4;let u,v,id;
    if(m<2){u=(x/S-(i-m))/2;v=y/S-j;id=hash(i-m,j,1)}else{v=x/S-i;const jj=j-((((i-j)%4+4)%4)-2===0?1:0);u=(y/S-jj)/2;id=hash(i,jj,2)}
    const e=Math.min(u*56*S,(1-u)*56*S),f=Math.min(v,1-v)*28*S;const moss=vn(x*1.4,y*1.4,8);let c;if(e<.9||f<.75)c=moss>.56?'#86a65a':'#9d6a57';else{c=['#d59a78','#c98a6b','#deaa86','#bf7f64'][Math.floor(id*4)];if(vn(x*9,y*9,5)>.72)c=mix(c,'#f3cda6',.35)}
    if(moss>.74&&hash(x*28|0,y*28|0)>.35)c=hash(x*20|0,y*20|0)>.5?'#93b35f':'#789650';
    // the whole frame throws its shadow across the bricks
    const t=x/.95,a=y-.3*t,z=t*34;if(Math.min(x,y)<.2)return mix(c,'#4a4a5a',.32);if(z>24&&a>0){const dd=UP[0].some(p=>Math.abs(a-p)*28<2.6)||z<30||z>WH-8||Math.abs(z-Z1-1)<2;return dd?mix(c,'#5a5068',.2):z<WH-8?mix(c,'#fff0b0',.4):mix(c,'#5a5068',.12)}return mix(c,'#5a5068',.2)},
  slabL:(a,z)=>mix(brick(a*28,-z,5),INK,.28),slabR:(a,z)=>brick(a*28,-z,9),top:FR[0],endL:(a,z)=>z<24?brick(a*28+99,z+20,2):FR[1],endR:(a,z)=>z<24?mix(brick(a*28+99,z+20,2),INK,.3):FR[2]});
 k.edges();
 // finials
 b.lay(q=>{for(const p of[[-.1,-.1],[-.1,6],[6,-.1]]){const[x,y]=P(p[0],p[1],WH);q.cap(x,y,x,y-7,2,1.4,FR);q.ell(x,y-9,3,3,FR)}},INK);
 // vents: the two window bays, propped open
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,dk=c=>s?mix(c,'#4a5a6a',.18):c;
  b.wall(s,p-.07,q+.07,Z0-3,Z1+3,(a,z,sx,sy)=>{const X=(a-p)*28,w=(q-p)*28,e=Math.min(X+2,w+2-X),f=Math.min(z-Z0+3,Z1+3-z);if(e<1||f<1)return INK;if(e<5||f<5)return dk(e<2||f<2?FR[0]:'#a9c0a0');if(e<6||f<6)return INK;const md=Math.abs(X-w/2);if(md<1.6)return dk('#a9c0a0');if(md<2.6)return INK;if(Math.abs(z-63)<.8)return dk(FR[0]);return null})}
 for(const s of[1,0]){const m=s?3:2.05,[x,y]=s?P(0,m,Z0+6):P(m,0,Z0+6);b.rect(Math.round(x)-1,Math.round(y)-5,2,6,'#dcb25e')}
 // glazed door
 {const[p,q]=DR,w=(q-p)*28;b.fy(0,p,q,0,90,(a,z,sx,sy)=>{const X=(a-p)*28,e=Math.min(X,w-X),f=Math.min(z,90-z);if(e<1||f<1)return INK;if(e<5||z>84||z<5)return e<2||z>88?FR[0]:'#a9c0a0';if(z<32){const g=Math.min(e-5,z-5,32-z);return g<1?INK:g<3?'#a9c0a0':g<4?'#6f8a72':'#93ad8c'}if(z<37)return'#a9c0a0';if(e<6||z>83||z<38)return INK;if(Math.abs(X-w/2)<.9||Math.abs(z-60)<.9)return FR[0];const st=(X+z*.9)%40;return mix(ramp(['#cfe0b0','#a9c47c','#86a65a'],(84-z)/50+(vn(X/5,z/5,4)-.5)*.6,sx,sy,.3),'#e3f2e6',st<6?.6:.25)});const[a,c]=P(q-.16,0,36);b.ell(a,c,2.2,2.2,INK);b.p(a-1,c-1,'#fbe6a4');b.p(a,c,'#dcb25e')}
 // grapevine
 const VG=['#cfdd86','#a5c266','#7aa157','#557f50'];k.vine(1,0,3.6,VG,null,{n:170,drop:32});k.vine(0,0,1.7,VG,null,{n:90,drop:34});
 b.lay(q=>{for(const[s,a,z]of[[1,.55,78],[1,1.6,82],[1,2.7,86],[0,.6,78],[0,1.35,84]]){const[x,y]=s?P(0,a,z):P(a,0,z);for(const[i,j]of[[-3,0],[0,0],[3,0],[-1.5,3],[1.5,3],[0,6]])q.ell(x+i,y+j,2.1,2.1,['#c89ad0','#94619f','#6b4279'])}},INK);
 // weeds through the floor
 for(const[x,y]of[[.35,2.4],[.3,4.9],[3.3,.3],[5.7,5.6],[1.2,5.75]]){const[a,c]=P(x,y);k.blooms(Math.round(a)-3,Math.round(c),6,'#fffaf0','#6b9454');k.blooms(Math.round(a)+2,Math.round(c)+1,8,'#fbd45f','#6b9454')}
 return b}
export const moth=b=>stand(b,{sh:'#5a5068',st:.4});
