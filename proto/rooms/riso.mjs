import {Buf,Scene,P,mix,hash,vn,cl,hex,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
// Colours below are plate densities, not RGB: k(coral, yellow, blue). press() turns them into ink on paper.
const h2=v=>Math.round(cl(v)*255).toString(16).padStart(2,'0');
const k=(c,y,b)=>'#'+h2(c)+h2(y)+h2(b);
const PAPER=[250,243,228],INKS=[[255,92,84],[255,204,46],[42,72,152]],OFF=[[1,0],[0,-1],[0,0]];
const M=[[1,3,15,13],[5,7,11,9],[16,14,2,4],[12,10,6,8]],SH=[[0,0],[2,0],[1,1]];
export function press(b){const o=new Buf(b.w,b.h);const d=b.d.map(c=>c?hex(c).map(v=>v/255):[0,0,0]);
 for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){let r=PAPER.map(v=>v+(hash(x,y,5)>.93?-6:0));
  for(let p=0;p<3;p++){const X=cl(x-OFF[p][0],0,b.w-1),Y=cl(y-OFF[p][1],0,b.h-1),v=d[Y*b.w+X][p];const t=(M[(y+SH[p][1])&3][(x+SH[p][0])&3]-.5)/16;
   if(v>t&&hash(x,y,p+11)<.994)r=r.map((q,i)=>q*INKS[p][i]/255)}
  o.p(x,y,'#'+r.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}return o}
export function plates(){const b=new Scene();
 b.ground(9,(x,y,sx,sy)=>{const w=((y+Math.sin(x*1.1)*.28)%1.5+1.5)%1.5;return k(0,w<.75?1:.5,Math.max(0,.2-sy/H*.5))});
 // blobby cut-paper trees
 const tree=(X,Y,s,c,fr)=>{const[a,d]=P(X,Y,-9);b.ell(a+s*.5,d+2,s*1.15,s*.36,k(0,1,.5),{n:2.4});b.rect(Math.round(a)-3,Math.round(d-s*1.2),6,Math.round(s*1.2)+1,k(1,0,.8));
  const pts=[[-.6,-1.5,.62],[.6,-1.5,.62],[0,-2.05,.74],[0,-1.4,.7]];for(const[i,j,r]of pts){const cx=a+i*s,cy=d+j*s,R=r*s;for(let y=cy-R|0;y<=cy+R;y++)for(let x=cx-R|0;x<=cx+R;x++)if(Math.hypot(x-cx,y-cy)<R){const g=cl(((x-a)*.55+(y-(d-s*1.7))*.8)/s*.5+.5);b.p(x,y,c(g))}}
  if(fr)for(const[i,j]of[[-.6,-1.6],[.1,-2.3],[.55,-1.4],[-.1,-1.55],[.4,-2],[-.35,-2]])b.ell(a+i*s,d+j*s,4.6,4.6,fr)};
 const bush=(X,Y,s,c)=>{const[a,d]=P(X,Y,-9);b.ell(a+5,d+1,s*1.4,s*.4,k(0,1,.5));b.lay(q=>{for(const[i,r]of[[-.8,.62],[.8,.62],[0,.95]])q.ell(a+i*s,d-s*.1,r*s,r*s,c,{clip:(x,y)=>y<=d+2})})};
 const daisy=(x,y,s,h,c=k(1,0,0),m=k(0,1,0))=>{b.line(x,y,x,y-h,k(0,.4,1),2);b.ell(x-s*.7,y-h*.35,s*.7,s*.28,k(0,.4,1));b.ell(x+s*.8,y-h*.5,s*.7,s*.28,k(0,.4,1));for(let i=0;i<8;i++){const t=i/8*6.283;b.ell(x+Math.cos(t)*s*.72,y-h+Math.sin(t)*s*.72,s*.36,s*.36,c)}b.ell(x,y-h,s*.44,s*.44,m)};
 const BL=g=>k(0,.0,.35+g*.7),GN=g=>k(0,1,.3+g*.7),CO=g=>k(1,g*.5,g*.55-.1);
 tree(-5,-.4,36,CO);bush(-1.8,-6.6,13,k(0,0,1));bush(-5.4,-3.7,13,k(0,1,.8));bush(-3.4,-3.4,14,k(1,0,.3));tree(1.2,-6.2,38,BL,k(1,.6,0));bush(-2.3,-4,13,k(0,1,.8));tree(-2.6,5.6,33,BL);bush(-1.3,3.5,12,k(1,0,.0));bush(7.3,-1.9,14,k(0,0,1));bush(-.9,7.2,12,k(0,1,.8));
 for(let i=0;i<9;i++){const X=4.78+(hash(i,20)-.5)*.3,Y=-.8-i*.95,[a,d]=P(X,Y,-9);b.ell(a+2,d+2,13,6,k(0,1,.6));b.ell(a,d,13,6,k(0,0,0))}
 // pond as concentric cutouts
 {const[a,d]=P(3.1,10.3);b.ell(a,d,63,30,k(0,0,0),{n:2.3});b.ell(a,d+1,57,26,k(0,0,.3),{n:2.3});b.ell(a+3,d+3,48,20,k(0,0,.6),{n:2.2});b.ell(a+8,d+5,34,12,k(0,0,1),{n:2.2});for(const[i,j,s]of[[-30,8,9],[26,8,8],[-6,-8,7]]){b.ell(a+i,d+j,s,s*.5,k(0,1,.55));b.ell(a+i,d+j-3,3.4,2.6,k(1,0,0))}}
 // big flower bed
 {const X=8.2,Y=1;b.top(X,X+3.5,Y,Y+3.5,-9,k(1,.2,.35));for(let j=0;j<4;j++)for(let i=0;i<5;i++){const[a,d]=P(X+.4+i*.72,Y+.35+j*.85,-9);daisy(Math.round(a),Math.round(d),6.5,13,[k(0,0,0),k(0,1,0),k(0,0,0),k(0,1,0)][j],[k(1,.3,0),k(0,0,1),k(1,.3,0),k(0,0,1)][j])}}
 for(const[x,y,s,h,c]of[[150,350,7,17],[172,362,6,13,k(0,0,0)],[330,356,7,18,k(0,0,0)],[352,366,6,13],[24,262,6,14,k(0,0,0)],[206,24,6,13],[300,30,6,13,k(0,0,0)],[486,150,6,13]])daisy(x,y,s,h,c);
 // --- shell
 const wall=(a,z,s)=>{const X=Math.floor(a*28),g=z/WH;if(z<6)return k(0,0,s?.2:0);if(z>WH-5)return k(0,0,s?.2:0);
  if(z<33)return s?k(0,0,1):k(0,0,.62);if(z<36)return k(0,0,s?.2:0);
  const C=20,R=12.6,r=Math.floor((z-36)/R);let on=0;for(const q of[r,r-1]){const cx=((X+(q&1)*C/2+4)%C+C)%C-C/2+.5,cy=(z-36)-q*R,d=Math.hypot(cx,cy);if(d<10.4){on=d>8.9?2:d<3.4?3:d>5.2&&d<6.4?2:1;break}}
  const base=s?.72:.36;return on===2?(s?k(0,0,0):k(1,0,0)):on===3?k(s?0:1,1,0):s?k(1,0,0):k(0,.25,0)};
 const floor=(x,y)=>{const f=Math.min(x,y)<.22;const i=Math.floor(x),j=Math.floor(y),u=x-i-.5,v=y-j-.5;const shade=cl(.42-(x+y)*.045);const on=((i+j)&1);const pet=Math.hypot(u,v)<.36&&Math.abs(Math.abs(u)-Math.abs(v))>.06;
  return on?k(f?.3:0,.0,shade*.55+.12+(f?.25:0)):k(pet?1:0,0,f?.25:0)};
 b.shell({floor,wall,slabL:k(1,0,.85),slabR:k(1,0,.3),top:k(0,0,0),endL:k(0,0,.25),endR:k(.3,0,.6)});
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,t=s?.2:0;b.wall(s,p-.16,q+.16,Z0-5,Z1+5,k(0,0,t));
  b.wall(s,p,q,Z0,Z1,(a,z)=>{if(Math.abs(a-m)<.05||Math.abs(z-67)<1.2)return k(0,0,t);const X=(a-p)*28,Z=z-Z0;if(Math.hypot(X-(s?15:36),Z-24)<8)return k(s?.6:.3,1,0);const hl=10+Math.sin(X/7+s*3)*4;if(Z<hl)return Z<hl-5?k(0,1,1):k(0,1,.5);return k(0,0,.2+Z/42*.6)})}
 {const[p,q]=DR;b.wall(0,p-.14,q+.14,0,92,k(0,0,0));b.wall(0,p,q,0,87,(a,z)=>{const X=(a-p)*28-16,g=(z)/87;if(Math.hypot(X,z-62)<10)return Math.hypot(X,z-62)<8&&Math.abs(X)>.8?k(0,1,0):k(0,0,0);return k(0,1,.55+(1-g)*.5)});const[a,c]=P(q-.16,0,38);b.ell(a,c,2.6,2.6,k(1,.4,0))}
 // sun on the floor, straight yellow plate
 b.top(1.2,4.2,.5,2.9,0,(x,y,sx,sy)=>{const q=x-(y-.5)*.45-1.4;if(q<0||q>1.6||Math.abs(q-.8)<.06)return null;const c=hex(b.g(sx,sy)).map(v=>v/255);return k(c[0],1,c[2]*.5)});
 return b}
export const draw=()=>press(plates());
export const moth=()=>{const b=plates();stand(b,{shadow:0,map:null});const o=plates();
 {const[a,c]=P(3.2,3.2);for(let j=-13;j<=13;j++)for(let i=-32;i<=32;i++)if((i/32)**2+(j/13)**2<=1){const x=Math.round(a)+i,y=Math.round(c)+j,g=hex(o.g(x,y)).map(v=>v/255);o.p(x,y,k(g[0],g[1],1))}}
 stand(o,{shadow:0,map:c=>{const[r,g,bl]=hex(c).map(v=>v/255),l=(r+g+bl)/3,sat=Math.max(r,g,bl)-Math.min(r,g,bl);
  if(l<.6&&!(r>bl+.12))return k(0,0,1);
  if(g>r+.03&&g>=bl)return k(0,1,l>.84?0:l>.74?.25:.5);
  if(r>g+.2&&bl>.55)return k(l>.8?.5:1,0,0);
  if(r>bl+.3&&g>.6)return k(0,1,0);
  if(r>bl+.12&&l<.68)return k(1,.5,l<.5?.5:0);
  if(bl>g+.05&&bl>r)return k(0,0,.75);
  return l>.93?k(0,0,0):k(l>.84?.12:.25,sat>.1?.25:0,0)}});
 return press(o)};
