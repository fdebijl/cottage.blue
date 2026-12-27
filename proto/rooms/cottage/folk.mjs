import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,N,WH,T,LW,RW,DR,Z0,Z1,stand} from '../iso.mjs';import {kit,POSTS} from './kit.mjs';
const INK='#2c2a3a',D=14;
const R=['#f08a6c','#d1503f','#96323a'],Y='#eebb55',C='#fbeed0',BL='#7fa9c4',GN='#8fae6c',GN2='#5f8a62';
// one brush vocabulary: rose, tulip, comma leaf
const rose=(x,y,r)=>{const d=Math.hypot(x,y);if(d>r)return null;if(d>r*.82)return Math.floor(Math.atan2(y,x)*3+20)&1?R[1]:R[0];if(d>r*.6)return R[1];if(d>r*.46)return C;if(d>r*.2)return R[2];return Y};
const tulip=(x,y,s,c=BL)=>{x/=s;y/=s;if(Math.abs(x)>1||y<-1||y>1.1)return null;const w=y<0?Math.sqrt(1-y*y):1-.18*y;if(Math.abs(x)>w)return null;const top=1.1-Math.abs(Math.abs(x)-.5)*-.0-(Math.abs(Math.abs(x)*2%1-.5)*.0);if(y>.45&&Math.abs(Math.abs(x)-.5)<(y-.45)*.55)return null;return Math.abs(x)<.2?C:x<0?mix(c,'#ffffff',.3):c};
const leaf=(x,y,g,l)=>{const u=x*Math.cos(g)+y*Math.sin(g),v=-x*Math.sin(g)+y*Math.cos(g)-Math.sin(u/l*2.2)*l*.16;if(u<0||u>l)return null;const w=Math.sin((u/l)**.7*Math.PI)*l*.2+.4;return Math.abs(v)>w?null:v>0?GN:GN2};
export const bouquet=(x,y,w=17)=>{const ax=Math.abs(x),sg=x<0?-1:1;let c;
 if(c=rose(x,y-16,6.4))return c;if(c=tulip(x,y-43,6))return c;if(c=rose(ax-w*.62,y-32,4.4))return c;if(c=tulip(ax-w*.72,y-48,3.6,Y))return c;if(c=tulip(ax-w*.72,y-12,3.4,BL))return c;
 for(const[lx,ly,g,l]of[[4,20,.15,11],[3,13,-.75,10],[2,27,.8,10],[3,9,.05,9],[2,36,.35,8]])if(c=leaf(ax-lx,y-ly,g,l))return c;
 if(ax<.8&&y>2&&y<38)return GN2;const st=w*.62*Math.sin(cl((y-18)/15)*1.57);if(y>18&&y<29&&Math.abs(ax-st)<.8)return GN2;const s2=w*.72;if(y>35&&y<46&&Math.abs(ax-s2+(46-y)*.12)<.7)return GN2;
 for(const[p,q]of[[w*.3,51],[w*.95,40],[w*.95,22],[w*.4,4]])if(Math.hypot(ax-p,y-q)<1.5)return C;
 if(y>-1&&y<4&&ax<8-Math.abs(y-1))return y>2?Y:R[1];return null};
const DELFT=[['..#.#..','.##.##.','.#####.','..###..','...#...','.#.#.#.','..###..'],['#.....#','##.#.##','###.###','.##.##.','###.###','.#...#.','.......'],['...#...','..##...','.###.#.','####.##','...#...','#######','.#####.'],['#..#..#','.#.#.#.','..###..','...#...','..###..','..###..','.#####.'],['...#...','.#.#.#.','..###..','###.###','..###..','.#.#.#.','...#...']];
export function draw(){const b=new Scene(),k=kit(b,INK,D);
 k.grass(['#b6c878','#9fb868','#86a45c','#6f9152'],'#5a7c4a','#6f8f52',620,.46);
 for(let i=0;i<90;i++){const x=hash(i,3)*W|0,y=hash(i,4)*H|0;b.art(x,y,['.c.','cyc','.c.'],{c:'#fffaf0',y:'#eebb55'})}
 k.path(['#dc9a78','#c67d60','#a9634f','#7a4544']);
 const SH='#5f7c4a',G=['#b3c974','#8bab5e','#658c54','#4a704e'];
 // pollard willows along the ditch
 const WG=['#dfe3a8','#a9bd7c','#6f9468','#44695a'];const willow=(X,Y,s,seed)=>{const[a,c]=k.at(X,Y);k.shade(a+5,c+1,s*1.05,s*.36,SH);b.lay(q=>{q.cap(a,c,a+1,c-s*.95,s*.2,s*.17,['#a98d6c','#876c53','#604b42']);q.cap(a-5,c,a-12,c+3,3,1.5,'#876c53');q.cap(a+4,c,a+12,c+2,3,1.5,'#604b42')},INK);
  b.lay(q=>{for(let i=0;i<34;i++){const g=-2.95+i/33*2.75+(hash(i,seed)-.5)*.1,l=s*(1.05+hash(i,seed+1)*.45);for(let t=.1;t<1;t+=.05){const x=a+Math.cos(g)*l*t,y=c-s*1.05+Math.sin(g)*l*t+t*t*s*.3;q.ell(x,y,2.6*(1-t)+1.5,2,WG[cl(Math.floor((.5+Math.cos(g)*.35-t*.3+(hash(i,t*20|0,seed)-.5)*.5)*4),0,3)])}}},INK);b.lay(q=>q.ell(a+1,c-s*1.02,s*.29,s*.21,['#c2a681','#a08463','#75604f'],{noise:.7}),INK)};
 // windmill
 const mill=(X,Z)=>{const[a,c]=k.at(X,Z);k.shade(a+10,c+1,40,14,SH);b.lay(q=>{q.poly([[a-21,c-16],[a+21,c-16],[a+24,c+3],[a,c+10],[a-24,c+3]],(x,y)=>(Math.floor(y/4)+Math.floor((x+(Math.floor(y/4)&1)*4)/8))%5===0?'#a5543f':x<a?'#c67d60':'#a9634f');q.poly([[a-13,c-70],[a+13,c-70],[a+20,c-16],[a-20,c-16]],(x,y)=>{const u=(x-a)/20;return vn(x/2,y/7,3)>.62?'#6d5a4c':u<-.3?'#b89a72':u<.3?'#9c7f5e':'#7a6250'});q.rect(a-24,c-19,49,3,C);q.ell(a,c-73,15,10,['#8a6d58','#6d5349','#503d3e'],{clip:(x,y)=>y<c-68});q.rect(a-15,c-70,31,3,C);q.poly([[a-5,c-1],[a+5,c-1],[a+5,c-12],[a-5,c-12]],GN2);q.rect(a-3,c-42,6,7,C);q.rect(a-2,c-41,4,5,'#3e5f7a')},INK);
  b.lay(q=>{for(let i=0;i<4;i++){const g=.42+i*1.5708,cx=Math.cos(g),sy=Math.sin(g);q.line(a-2,c-74,a-2+cx*47,c-74+sy*47,'#7a4544',2);for(let t=11;t<46;t+=1)for(let w=1;w<9;w++){const x=a-2+cx*t-sy*w,y=c-74+sy*t+cx*w;q.p(x,y,t%6===0||w===8||w===4?'#96323a':C)}}q.ell(a-2,c-74,3.4,3.4,[Y,'#c98f3a'])},INK)};
 willow(-5,-.4,32,5);k.bush(-5.4,-3.7,12,G,'#d1503f');k.bush(-3.4,-3.3,13,G);k.bush(-1.8,-6.6,13,G);k.bush(-2.3,-4,13,G,C);mill(1.7,-5.4);willow(-2.6,5.4,30,9);k.bush(7.4,-1.9,13,G,'#d1503f');
 {const sheep=(x,y,d)=>{k.shade(x+2,y+3,12,4,SH,.5,0);b.lay(q=>{for(const i of[-5,-2,3,6])q.rect(x+i,y-2,2,6,INK);for(const[i,j,r]of[[-5,-6,5],[0,-8,6],[5,-6,5],[0,-4,6]])q.ell(x+i,y+j,r,r*.8,['#fffaf0','#efe3d2','#cfc0b8'],{noise:.5});q.ell(x+d*10,y-7,3.4,3,'#4a4250')},INK)};sheep(196,52,-1);sheep(222,34,1);sheep(300,34,1);sheep(36,48,1)}
 // ditch, runs clean off both edges
 {const y0=8.5,y1=10,fr=(x,s)=>(vn(x*1.7,s,31)-.5)*.3;b.ground(-D,(x,y,sx,sy)=>{const a=y0+fr(x,1),c=y1+fr(x,2);if(y<a||y>c)return y>a-.1&&y<c+.1?INK:null;if(y<a+.26)return y>a+.2?INK:'#6d5a44';if(y>c-.12)return'#6f9152';const s=(y-a)/(c-a);const w=vn(x*1.2,y*6,7);return w>.7?'#c9dcd0':s<.42?'#4f7a88':s<.7?'#6a96a0':'#86adb0'});
  const[a,c]=P(1.9,9.35,-D);k.duck(Math.round(a)+4,Math.round(c),-1);k.duck(Math.round(a)+25,Math.round(c)+13,-1,['#b88a60','#8f6748','#5f4a40']);
  // plank bridge
  b.top(4.15,5.05,8.1,10.35,-D+5,(x,y)=>{const f=(y%.3)/.3;return f<.14||x<4.18||x>5.02||y<8.13||y>10.32?INK:['#c99b6c','#b88a5e','#d4a878'][Math.floor(hash(y/.3|0,3)*3)]});b.fx(5.05,8.1,10.35,-D+1,-D+5,(a2,z)=>z<-D+2?INK:'#86603f');b.lay(q=>{for(const x of[4.15,5.05]){for(const y of[8.15,9.2,10.3]){const[u,v]=P(x,y,-D+5);q.rect(Math.round(u)-1,Math.round(v)-16,3,17,C)}const[u,v]=P(x,8.15,-D+20),[g,h]=P(x,10.3,-D+20);q.line(u,v,g,h,'#d1503f',2)}},INK);
  k.reeds(...P(-.4,8.75,-D).map(Math.round),[[0,30],[5,22],[9,34]],['#658c54','#8bab5e','#8a5a3a']);k.reeds(...P(3.1,10.15,-D).map(Math.round),[[0,26],[5,32],[9,20]],['#658c54','#8bab5e','#8a5a3a'])}
 // bulb field
 {const X=8,Y0=.2,cs=['#d1503f','#eebb55','#fbeed0','#c77a9c','#7a5a9a','#e58a5a'];b.top(X-.15,X+5,Y0-.1,Y0+4.7,-D,(x,y)=>((y-Y0+.1)%.8)>.62?'#8bab5e':'#7a573e');for(let j=0;j<6;j++)for(let r=0;r<3;r++)for(let i=0;i<22;i++){const[a,c]=k.at(X+i*.2+(r&1)*.1,Y0+.1+j*.8+r*.2),x=Math.round(a),y=Math.round(c),q=cs[j];b.line(x,y,x,y-6,'#4a704e');b.p(x-1,y-2,'#658c54');b.p(x+1,y-3,'#658c54');b.art(x-1,y-9,['q.q','qqd','qqd','.d.'],{q,d:mix(q,'#5a2a50',.32)})}}
 // --- shell
 const OX=(a,z,s,t)=>{const c=vn(a*3,z*.5,4)>.62?'#a83c3c':'#96323a';return s?mix(c,'#1e2440',.24):c};
 const TW=12;
 const PAN=[[[1.78,4.22],[.16,1.55],[4.45,5.8]],[[.84,3.26],[.16,.62],[3.48,3.86],[4.08,5.48],[5.68,5.84]]];
 const wall=(a,z,s,sx,sy)=>{const X=a*28,U=Math.floor(X),dk=c=>s?mix(c,'#1e2440',.22):c;
  if(z>91){if(z<92.2||z>102.8)return z<92.2?INK:dk(Y);const u=((U%14)+14)%14-7,v=z-97.5;if(Math.hypot(u,v)<2.6)return dk(Math.hypot(u,v)<1.2?Y:C);if(Math.abs(Math.abs(u)-5.5)<1.4&&Math.abs(v)<2)return dk(GN);return OX(a,z,s)}
  for(const[p,q]of POSTS[s?0:1])if(a>=p&&a<q){const e=(a-p)*28,f=(q-a)*28;if((e<1&&p>0)||(f<1&&q<6))return INK;return(q-p)>.2&&Math.floor(z)%9<2&&e>2.4&&f>2.4?dk(Y):OX(a,z,s)}
  if(z>36&&z<42)return z<37.1||z>41?INK:(U%6<2&&z>38&&z<40)?dk(Y):OX(a,z,s);
  if(z<=36){const r=Math.floor(z/TW),f=Math.floor(z-r*TW),n=Math.floor(U/TW),e=U-n*TW;if(f<1||e<1)return dk('#b9b3a8');const m=DELFT[Math.floor(hash(n,r,s+5)*5)],gx=e-3,gz=9-f;const cr=(e===1||e===11)&&(f===1||f===11);if(cr||(e===2&&f===1)||(e===1&&f===2)||(e===10&&f===11)||(e===11&&f===10))return dk('#5f86b8');if(m[gz]?.[gx]==='#')return dk(hash(n,r,9)>.5?'#355e9c':'#4a75ac');return dk(hash(n,r,2)>.7?'#f1ecdc':'#f8f3e4')}
  let c='#2f5d5c';const P0=PAN[s?0:1].find(([p,q])=>a>=p&&a<q);if(P0){const[p,q]=P0,w=(q-p)*28,x=(a-p)*28,e=Math.min(x,w-x,z-42,91-z);if(e<2.2)c='#23494c';else if(e<3.2)c=Y;else if(w>30&&w<44){const m=bouquet(x-w/2,(z-46)*1.28,14);c=m||(vn(X/3,z/16,6)>.66?'#376a66':'#2f5d5c')}
   else if(w<14){const y=(z-46),cx=Math.sin(y/6)*1.8;const u=x-w/2;const kx=y%14;c=Math.hypot(u-cx,kx-7)<2.8?rose(u-cx,kx-7,2.8):Math.abs(u-cx)<.7?GN2:Math.abs(kx-1)<1.2&&Math.abs(u-cx)<2.6?GN:'#2f5d5c'}}
  return dk(c)};
 const floor=(x,y)=>{const S=.5,i=Math.floor(x/S),j=Math.floor(y/S),u=x/S-i,v=y/S-j;let c;const bd=i===0||j===0||i===11||j===11;if(u<.07||v<.07)c='#5a3a3c';else{const h=hash(i,j,3);c=bd?(((i+j)&1)?'#e8d2a0':'#3f5f58'):['#c4694e','#b85f48','#cf7758','#ad5644'][Math.floor(h*4)];if(!bd&&hash(i,j,7)>.86)c='#7f4440';if(v<.16||u<.16)c=mix(c,'#ffe3b8',.25);if(vn(x*7,y*7,4)>.72)c=mix(c,'#ffd9a8',.16)}if(Math.min(x,y)<.2)c=mix(c,'#1e2440',.34);return c};
 const st=d=>(a,z)=>{const r=Math.floor(-z/4.7),f=(-z)%4.7,u=(a*28+(r&1)*6)%12;return f<1||u<1?mix('#d9c7b0',INK,d+.1):mix(['#b0604c','#a05544','#bd6c55'][Math.floor(hash(Math.floor((a*28+(r&1)*6)/12),r,3)*3)],INK,d)};
 b.shell({depth:D,floor,wall,slabL:st(.28),slabR:st(.02),top:(x,y)=>'#c0504a',endL:(a,z)=>z<0?'#a05544':'#a83c3c',endR:(a,z)=>z<0?'#7a4544':'#6f2a36'});
 k.edges();
 // sash windows with painted shutters folded back
 for(const s of[1,0]){const[p,q]=s?LW:RW,w=(q-p)*28,dk=c=>s?mix(c,'#1e2440',.2):c;
  b.wall(s,p-.1,q+.1,Z0+3,Z1+4,(a,z)=>{const e=Math.min(a-p+.1,q+.1-a)*28,f=Math.min(z-Z0-3,Z1+4-z);return e<1||f<1?INK:dk(C)});
  b.wall(s,p,q,Z0+5,Z1+1,(a,z)=>{const X=(a-p)*28,Z=z-Z0-5;const sh=X<11?X:X>w-11?w-X:-1;if(X<1||X>w-1||Z<1||Z>34.5)return INK;
   if(sh>=0){if(sh>10)return INK;const u=sh-5.4,v=(Z-1)%17-8;if(Math.abs(u)>3.4||Math.abs(v)>7)return dk('#3e6f9c');const d=Math.hypot(u,v);return dk(d<2.8?rose(u,v,2.8):leaf(Math.abs(u),Math.abs(v)-1.6,1.2,5)?GN:'#558ab4')}
   const m=Math.abs(X-w/2);if(m<1||Math.abs(Z-22)<1||(Z>22&&Math.abs(m-7)<.6))return dk(C);const hl=9+Math.sin(X/6)*1.5;if(Z<hl-3)return dk('#8bab5e');if(Z<hl)return dk('#b3c974');return dk(vn(X/7,Z/4,s+5)>.6?'#ffffff':Z>24?'#a5cddc':'#c4e0e4')});
  b.wall(s,p-.2,q+.2,Z0-1,Z0+4,(a,z)=>z<Z0||z>Z0+3||a<p-.17||a>q+.17?INK:dk(C))}
 b.top(1.7,4,.75,2.65,0,(x,y,sx,sy)=>{const q=x-(y-.75)*.45-1.8;if(q<0||q>1.1||Math.abs(q-.55)<.04)return null;return mix(b.g(sx,sy),'#ffe9ad',(sx+sy)%4<2?.42:.26)});
 // painted door
 {const[p,q]=DR,m=(p+q)/2,w=(q-p)*28;b.fy(0,p-.12,q+.12,0,91,(a,z)=>{const e=Math.min(a-p+.12,q+.12-a)*28;return e<1||z>90?INK:Math.floor(z)%8<2?Y:C});
  b.fy(0,p,q,0,87,(a,z)=>{const X=(a-m)*28,ax=Math.abs(X);if(ax>w/2-1||z<1||z>86)return INK;const top=84-ax*ax*.035;if(z>42){const e=Math.min(w/2-3-ax,z-45,top-z);if(e<0)return'#3f7a5c';if(e<1.2)return Y;const c=bouquet(X*1.18,(z-47)*1.45,13);return c||'#a83c3c'}const e=Math.min(w/2-3-ax,z-5,39-z);if(e<0)return z>39&&z<42&&(a*28|0)%4<2?Y:'#3f7a5c';if(e<1.2)return Y;const u=ax,v=z-22;const c=rose(u,v,7);if(c)return c;for(const g of[.8,-.8,1.57,-1.57,0])if(leaf(ax-Math.cos(g)*7,v-Math.sin(g)*7,g,7))return GN;return'#a83c3c'});
  const[x,y]=P(q-.13,0,40);b.ell(x,y,2.4,2.4,INK);b.p(x-1,y-1,'#fff2b8');b.p(x,y,'#eebb55')}
 return b}
export const moth=b=>stand(b,{sh:'#1e2440',st:.4});
