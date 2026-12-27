import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
const LX=3,LY=3,LZ=124,U=34;
const inWin=(s,a,z)=>{const[p,q]=s?LW:RW;return a>p&&a<q&&z>Z0&&z<Z1};
export function light(x,y,z,n){ // 0..1
 const dx=LX-x,dy=LY-y,dz=(LZ-z)/U,r=Math.hypot(dx,dy,dz)||.01;const nd=n?(n[0]*dx+n[1]*dy+n[2]*dz)/r:1;
 let l=(.35+.65*Math.max(0,nd))*2.05/(1+r*r*.1);
 const el=-dz/Math.hypot(dx,dy,.01);l*=el>-.13?.42:el>-.2?.68:1;return l}
const gl=(x,y)=>{const z=-9;let l=light(x,y,z,[0,0,1]);
 const hit=(g,o)=>{const s=3/(3-g),a=3+(o-3)*s,h=LZ+(z-LZ)*s;return[a,h]};
 if(x<-T||y<-T){let ok=false,blocked=false;if(x<0){const[a,h]=hit(x,y);if(a>0&&a<N){blocked=true;const m=(LW[0]+LW[1])/2;ok=inWin(1,a,h)&&Math.abs(a-m)>.05&&Math.abs(h-67)>1}}
  if(!ok&&y<0){const[a,h]=hit(y,x);if(a>0&&a<N){blocked=true;const m=(RW[0]+RW[1])/2;ok=inWin(0,a,h)&&Math.abs(a-m)>.05&&Math.abs(h-67)>1}}
  if(blocked)return ok?cl(.8-Math.hypot(x-3,y-3)*.045,0,1):0}
 return l*.9};
const GR=['#151b3d','#1a2549','#1f3254','#29485e','#3f6862','#6b8d61','#a9ad66','#dcca7c'];
const WL=['#211c49','#2d2558','#413068','#5e4078','#865681','#b57580','#de9f7e','#f7cb8d'];
const WC=['#1b1d45','#252a54','#353a66','#50507a','#776e87','#a8938c','#dabd93','#f9e2ad'];
const FL=['#1d1840','#2b204c','#452c58','#6a3f5c','#96595b','#c37f58','#e6aa62','#fad486'];
const TR=['#2b2a58','#3a3a69','#54517e','#7c7190','#ab9593','#d9ba96','#f7dfae','#fff3cf'];
export function draw(){const b=new Scene();
 b.ground(9,(x,y,sx,sy)=>{let l=gl(x,y);const m=.13+vn(sx/46,sy/23,4)*.1+(hash(sx>>1,sy,3)>.95?.1:0)-(hash(sx,sy>>1,8)>.95?.06:0);return ramp(GR,Math.max(l,m*.9+l*.35),sx,sy,1)});
 // grass blades catching light
 for(let i=0;i<620;i++){const sx=Math.floor(hash(i,1)*W),sy=Math.floor(hash(i,2)*H),w=sy-CY+9,q=w/HH,u=(sx-CX)/HW,l=gl((u+q)/2,(q-u)/2);const c=ramp(GR,Math.max(l,.12)+.17,sx,sy,0);b.line(sx,sy,sx+(i%3)-1,sy-3-(i&1),c);b.p(sx+2,sy-2,c)}
 const gcol=(X,Y,r)=>{const l=gl(X,Y);return ramp(r,Math.max(l,.2),0,1,0)};
 // stepping stones
 for(let i=0;i<9;i++){const X=4.78+(hash(i,20)-.5)*.35,Y=-.8-i*.95,[a,c]=P(X,Y,-9);b.ell(a,c+2,13,6,'#141a38',{n:2.5});b.ell(a,c,13,6,['#8a93c4','#5e689f','#3f4880'],{n:2.5,noise:.4,seed:i})}
 // moonlit trees
 const TRAMP=['#7d9cc8','#4f73a5','#345283','#253a68','#1a2852','#141d42'];
 const tree=(X,Y,s,r=TRAMP)=>{const[a,c]=P(X,Y,-9);for(let j=-s*.45|0;j<s*.45;j++)for(let i=-s*1.1|0;i<s*1.1;i++)if((i/s/1.1)**2+(j/s/.45)**2<1)b.tint(Math.round(a+i+4),Math.round(c+j),'#10142f',.6);
  b.cap(a,c-2,a,c-s*1.3,4.5,3,['#3f4b7c','#28305c','#1a2047']);
  [[-.65,-1.55,.62],[.7,-1.5,.6],[.1,-2.15,.72],[-.35,-1.95,.65],[.45,-1.85,.6],[0,-1.4,.66]].forEach(([i,j,k],n)=>b.ell(a+i*s,c+j*s,k*s,k*s*.86,r,{noise:.65,seed:n+3}))};
 const bush=(X,Y,s,fl)=>{const[a,c]=P(X,Y,-9);b.ell(a+3,c+1,s*1.5,s*.5,'#131938');[[-.7,-.35,.7],[.7,-.35,.7],[0,-.75,.85],[-.25,-.3,.75],[.35,-.25,.65]].forEach(([i,j,k],n)=>b.ell(a+i*s,c+j*s,k*s,k*s*.85,TRAMP.slice(1),{noise:.6,seed:n+X*7|0}));
  if(fl)for(let i=0;i<s*.8;i++){const x=Math.round(a+(hash(i,X*9|0)-.5)*s*2),y=Math.round(c-hash(i,Y*9|0)*s*1.2);b.art(x-1,y-1,['.c.','cwc','.c.'],{c:fl,w:'#ffffff'})}};
 tree(-5,-.4,36);bush(-1.8,-6.6,13);bush(-5.4,-3.7,12,'#b9c4f5');bush(-3.5,-3.4,14);tree(1.2,-6.2,38);bush(-2.4,-4,13,'#b9c4f5');bush(7.2,-1.9,13,'#b9c4f5');tree(-2.6,5.6,33);bush(-1.3,3.4,12);bush(-.9,7.2,12,'#b9c4f5');
 // moon pond
 {const[a,c]=P(3.1,10.3);b.ell(a,c+1,63,30,'#131938',{n:2.3});for(let i=0;i<44;i++){const t=i/44*6.283,r=3+hash(i,30)*3;b.ell(a+Math.cos(t)*58,c+Math.sin(t)*26,r+1,r*.8,['#8791c0','#535d94','#363f72'])}
  b.ell(a,c+1,54,22.5,'#1a2757',{n:2.2});b.ell(a+2,c+3,51,19,'#22366c',{n:2.2});b.ell(a+8,c+2,13,6.5,'#5f7dbd');b.ell(a+8,c+2,10.5,5.2,'#fdf6d8');b.ell(a+12,c+.5,8.5,4.4,'#2f4680');[[-14,6,40],[2,10,24],[-2,-6,22],[-32,0,12]].forEach(([i,j,l],k)=>b.line(a+i,c+j,a+i+l,c+j,k<2?'#5f7dbd':'#22366c'));
  for(const[i,j]of[[-30,8],[-20,-9],[34,8]]){b.ell(a+i,c+j,7,3.4,['#3f6f84','#284d6b']);b.line(a+i,c+j,a+i+5,c+j-2,'#22366c')}}
 // moonflowers bottom right
 for(let i=0;i<46;i++){const X=8.2+hash(i,51)*3.4,Y=.9+hash(i,52)*3.6,[a,c]=P(X,Y,-9),h=7+hash(i,53)*8;b.line(a,c,a,c-h,'#2f5a62');b.p(a+1,c-3,'#3f6862');b.p(a-1,c-4,'#3f6862');b.art(Math.round(a)-2,Math.round(c-h)-3,['.c.c.','cwwwc','.wyw.','cwwwc','.c.c.'],{c:'#7f8fd0',w:'#dfe6ff',y:'#ffe9a0'})}

 // --- shell
 const L=(R,l,sx,sy,d=1)=>ramp(R,l,sx,sy,d);
 const wl=(a,z,s)=>s?light(0,a,z,[1,0,0]):light(a,0,z,[0,1,0])*1.04;
 const moon=['..ooo..','.oo....','oo.....','oo.....','oo.....','.oo....','..ooo..'],star=['.o.','ooo','.o.'];
 const wall=(a,z,s,sx,sy)=>{let l=wl(a,z,s);const X=Math.floor(a*28),Z=Math.floor(z);
  if(z<30){const k=X%14;const g=k===0?-.14:k===1?.1:0;return L(WC,l*.82+g*Math.min(1,l*2),sx,sy)}
  if(z<34)return L(TR,l*.95+(z<31?-.18:z>33?.08:0),sx,sy);
  if(z>WH-6)return L(TR,l*.95+(z<WH-5?-.15:0),sx,sy);
  const r=Math.floor((Z-34)/16),cx=(X+(r&1)*14)%28,cz=15-((Z-34)%16);let on=0;
  if(cx>=3&&cx<10&&cz>=4&&cz<11)on=moon[cz-4][cx-3]==='o';if(cx>=19&&cx<22&&cz>=6&&cz<9)on=on||star[cz-6][cx-19]==='o';
  return L(WL,l*.8+(on?.13:0),sx,sy)};
 const floor=(x,y,sx,sy)=>{const i=Math.floor(x*2),j=Math.floor(y*2);let l=light(x,y,0,[0,0,1]);const h=((i+j)&1);const e=h?(y*4%1)<.12:(x*4%1)<.12;
  const wall=Math.min(x,y)<.2?-.12:0;return L(FL,l*.8+(h?.035:-.035)+(e?-.13:0)+wall+(hash(h?i*7:Math.floor(x*4),h?Math.floor(y*4):j*7,2)-.5)*.07,sx,sy)};
 b.shell({floor,wall,slabL:(a,z,sx,sy)=>z>-2?'#8a5a68':ramp(['#33254f','#2a2049'],hash(sx>>2,sy)*.99,sx,sy,0),slabR:(a,z,sx,sy)=>z>-2?'#a86f6c':'#3f2c58',
  top:(x,y,sx,sy)=>'#5a629a',endL:'#3a3d70',endR:'#2a2c5a'});
 b.ln([-T,-T,WH],[N,-T,WH],'#9aa8dc');b.ln([-T,-T,WH],[-T,N,WH],'#9aa8dc');
 // windows onto the night
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2;const f=(a,z,sx,sy,k=0)=>L(TR,wl(a,z,s)*.95+k,sx,sy,.6);
  b.wall(s,p-.14,q+.14,Z0-5,Z1+5,(a,z,sx,sy)=>f(a,z,sx,sy,z<Z0-3||a>q+.09?-.14:.06));
  b.wall(s,p,q,Z0,Z1,(a,z,sx,sy)=>{if(Math.abs(a-m)<.05||Math.abs(z-67)<1.2)return f(a,z,sx,sy);
   const X=(a-p)*28,Z=z-Z0;if(!s){const d=Math.hypot(X-36,Z-27);if(d<8)return Math.hypot(X-39,Z-28)<6.5?'#2b3a78':'#fdf6d8';if(d<12)return'#3a4c8e'}
   const hl=9+Math.sin(X/6+s*2)*3+Math.sin(X/2.3)*1.5;if(Z<hl)return Z<hl-5?'#141c40':'#1d2b55';
   const h=hash(X|0,Z|0,s+61);if(h>.985)return'#ffffff';if(h>.965)return'#8f9fe0';return ramp(['#33468a','#283a78','#202e64'],Z/42,sx,sy,1)});
  b.wall(s,p-.22,q+.22,Z0-8,Z0-5,(a,z,sx,sy)=>f(a,z,sx,sy,z>Z0-6?.12:-.05))}
 // door
 {const[p,q]=DR;b.wall(0,p-.14,q+.14,0,92,(a,z,sx,sy)=>L(TR,wl(a,z,0)*.95+(a>q+.1?-.12:.04),sx,sy,.6));
  const DO=['#1a2550','#1f3260','#28466e','#376278','#588880','#8bab83','#c4c98c','#efe3a6'];
  b.wall(0,p,q,0,87,(a,z,sx,sy)=>{const k=(a-p)/(q-p);let g=0;const pan=(z>10&&z<40||z>47&&z<79)&&k>.16&&k<.84;if(pan){g=-.08;if(z<12||z>47&&z<49||k>.79)g=.1;if(z>38&&z<40||z>77||k<.2)g=-.2}return L(DO,wl(a,z,0)*.86+g,sx,sy)});
  const[a,c]=P(q-.14,0,43);b.ell(a,c,2,2,['#fff6c4','#e8b46a'])}
 // moonlight falling in, cool over the warm floor edge
 // lamp: cord drops in from above the frame
 {const[a,c]=P(LX,LY,LZ);b.line(a,0,a,c-13,'#141430',1);b.line(a+1,0,a+1,c-13,'#6d6796',1);
  for(let j=-46;j<=46;j++)for(let i=-46;i<=46;i++){const d=Math.hypot(i,j-2),x=a+i,y=c+j;if(d<46){const v=1-d/46;if(v*1.15>bay(x,y)*.9+.12)b.tint(x,y,'#ffe08a',d<16?.5:d<28?.3:.16)}}
  b.poly([[a-4,c-14],[a+5,c-14],[a+15,c-3],[a-14,c-3]],(x,y)=>x<a-5?'#7fb6a4':x<a+4?'#4f8c8c':'#2f5f73');b.rect(a-14,c-3,30,2,'#ffe9a8');b.rect(a-3,c-17,7,3,'#c79a62');
  b.ell(a+.5,c+1,5,5,['#ffffff','#fffbe0','#ffeaa0'],{clip:(x,y)=>y>c-2})}
 // fireflies
 for(let i=0;i<34;i++){const x=Math.floor(hash(i,71)*W),y=Math.floor(hash(i,72)*H);const q=(y-CY)/HH,u=(x-CX)/HW,gx=(u+q)/2,gy=(q-u)/2;if(gx>-1&&gx<6.3&&gy>-1&&gy<6.3||Math.abs(x-256)<196&&y>54&&y<250)continue;for(let j=-4;j<=4;j++)for(let k=-4;k<=4;k++){const d=Math.hypot(j,k);if(d<4.3)b.tint(x+k,y+j,'#d9f08a',d<2?.5:.2)}b.rect(x,y,1+(i&1),1,'#fdffd0')}
 return b}
export const moth=b=>stand(b,{sh:'#1d1840',st:.55,map:(k,i,j)=>mix(mix(k,'#ffcf7a',j<70?.14:.08),'#3a2a66',cl((j-30)/90*.3+(i<70?.0:.0)))});
