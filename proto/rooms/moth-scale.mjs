import {Buf,Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
const D=26,INK='#3a3330';
const BG=['#d9e88a','#a9cf62','#76ac50','#4a8449','#2f6243'],DK=['#7fa957','#588a4b','#3c6d45','#28533d','#1c4036'];
export function draw(){const b=new Scene();
 b.ground(D,(x,y,sx,sy)=>{const v=vn(sx/26,sy/12,2)*.6+vn(sx/7,sy/4,5)*.4;const h=hash(sx>>1,sy,3);if(h>.985)return'#8a7350';if(h<.012)return'#a9a15e';return ramp(['#6f8f49','#567a43','#44683d','#365638'],cl((v-.2)*1.4),sx,sy,.6)});
 for(let i=0;i<500;i++){const x=Math.floor(hash(i,1)*W),y=Math.floor(hash(i,2)*H);b.art(x,y,['a.a','.b.'],{a:'#86a853',b:'#3c5f3b'})}
 const blade=(x,y,len,lean,w,r)=>{let px=null;for(let t=0;t<=1;t+=.6/len){const cx=x+lean*t*t,cy=y-len*t+Math.max(0,t-.6)**2*Math.abs(lean)*1.6,ww=w*(1-t**2.2)*(.7+.3*Math.min(1,t*4))+.4;for(let i=-ww;i<=ww;i+=.5){const u=i/ww;let k=u<-.45?1:u<.05?2:3;if(Math.abs(u+.05)<.7/ww&&w>2)k=lean>0?0:1;if(t<.22)k=Math.min(4,k+1);if(t>.72)k=Math.max(0,k-1);b.p(cx+i,cy,r[k])}}};
 const clover=(x,y,s,r=['#b9dc86','#83bd66','#559a58','#3a7a50'],h=0)=>{x=Math.round(x);y=Math.round(y);if(h){b.line(x,y,x+3,y+h,'#8fbf66',2);b.ell(x+3,y+h,s*.9,s*.3,'#365638')}
  b.lay(q=>{[[-.62,.12],[.62,.12],[0,-.46]].forEach(([i,j],n)=>{const cx=x+i*s,cy=y+j*s;q.ell(cx-s*.2,cy,s*.42,s*.36,r.slice(n===1?1:0),{});q.ell(cx+s*.2,cy,s*.42,s*.36,r.slice(n===1?1:0),{});
    for(let t=-1;t<=1;t+=.08)q.p(cx+t*s*.34,cy+(n===2?.1:-.05)*s-Math.abs(t)*-s*.14,'#dff0b4')})},'#2b5540')};
 const daisy=(x,y,s,h,lean=0)=>{for(let t=0;t<1;t+=.01)b.rect(Math.round(x+lean*(1-t)**2),Math.round(y+h*t),3,2,t<.5?'#8fbf66':'#5f9a50');
  b.lay(q=>{for(let i=0;i<16;i++){const t=i/16*6.283;q.cap(x+Math.cos(t)*s*.35,y+Math.sin(t)*s*.2,x+Math.cos(t)*s,y+Math.sin(t)*s*.6,s*.1,s*.16,Math.sin(t)>.3?['#ffffff','#f1ecf2']:['#fdfafb','#d9d6e6'])}q.ell(x,y-1,s*.36,s*.27,['#ffe27a','#f6bd45','#d8923a'],{noise:.7})},'#7b7f98')};
 const back=[];const inRoom=(x,y)=>{const u=(x-CX)/HW,q=(y-CY)/HH,X=(u+q)/2,Y=(q-u)/2;return X>-1.1&&Y>-1.1&&X<8.3&&Y<8.3};
 for(let i=0;i<150;i++){const x=hash(i,21)*560-24,y=hash(i,22)*330+16;if(inRoom(x,y))continue;const u=(x-CX)/HW,q=(y-CY)/HH;const front=(u+q)/2>7||(q-u)/2>7||y>250;const l=front?22+hash(i,23)*26:60+hash(i,23)*80;back.push([y,()=>blade(x,y,l,(hash(i,24)-.5)*l*.9,front?1.6+hash(i,25)*1.2:2.4+hash(i,25)*2.4,hash(i,26)>.55?BG:DK)])}
 const toad=(x,y,s,c)=>{b.lay(q=>{q.cap(x,y,x-2,y-s*1.5,s*.34,s*.24,['#fdf3dc','#e9d6b4','#c5a988']);q.ell(x-2,y-s*1.12,s*.42,s*.15,['#fdf3dc','#d8c09c']);q.ell(x-2,y-s*1.5,s*1.02,s*.24,['#d9bd98','#b7957a']);q.ell(x-2,y-s*1.55,s*1.08,s*.95,c,{clip:(i,j)=>j<=y-s*1.5});
   [[-.62,-1.8,.13],[-.2,-2.2,.16],[.35,-2.05,.14],[.05,-1.75,.19],[.7,-1.7,.12],[-.3,-1.62,.08]].forEach(([i,j,r])=>q.ell(x+i*s,y+j*s,r*s*1.15,r*s*.8,['#fffaf0','#f0dcc8']))},'#5a2c33')};
 const RD=['#f58468','#e2513f','#c23a3c','#8f2c3c'];
 back.push([140,()=>toad(438,112,36,RD)]);back.push([141,()=>toad(478,128,17,RD)]);
 back.push([70,()=>daisy(196,26,24,60,8)]);back.push([96,()=>daisy(110,58,28,80,-10)]);back.push([60,()=>daisy(330,34,20,50,6)]);
 [[40,80,15,20],[70,120,17,22],[24,150,14,20],[60,176,13,14],[30,34,16,24],[150,92,14,18],[372,66,14,20],[356,96,12,14],[500,52,15,22],[282,16,13,20],[494,226,13,14]].forEach(([x,y,s,h],i)=>back.push([y+h,()=>clover(x,y,s,i&1?undefined:['#cbe794','#97cb70','#64a75c','#428454'],h)]));
 back.sort((a,c)=>a[0]-c[0]).forEach(o=>o[1]());
 // button stepping stones
 {const bc=[['#f7c9c4','#e58f8f','#b85f6c'],['#cfe5ee','#93bfd3','#5c8aa8'],['#fff2d2','#e9d1a0','#b7976b'],['#d9cdf0','#a893d4','#7562a6']];
  for(let i=5;i>=0;i--){const[a,c]=P(4.78+(hash(i,20)-.5)*.3,-1.55-i*1.25,-D);const k=bc[i%4];b.ell(a+2,c+4,17,8,'#2e4a34');b.lay(q=>{q.ell(a,c+3,16,7.6,k[2]);q.ell(a,c,16,7.6,k[1]);q.ell(a,c,16,7.6,[k[0]],{clip:(x,y)=>Math.hypot((x-a)/12,(y-c)/5.4)>1&&y<c+2});q.ell(a,c,11,4.8,k[1]);for(const[x,y]of[[-4,-1],[3,-1],[-4,2],[3,2]])q.rect(Math.round(a+x),Math.round(c+y),2,1,k[2]);},mix(k[2],'#3a2a55',.5))}}
 // bottle-cap pond
 {const[a,c]=[64,340];b.ell(a+5,c+8,66,31,'#2c4a34');b.lay(q=>{for(let i=0;i<34;i++){const t=i/34*6.283;q.ell(a+Math.cos(t)*57,c+4+Math.sin(t)*25,6,8,i&1?['#f0b9a2','#d8695a','#a63f4a']:['#d8695a','#a63f4a','#7a2f42'])}},'#4f2434');
  b.ell(a,c-3,58,25,'#ecd9cf');b.ell(a,c-2,54,22.5,'#a63f4a');b.ell(a,c+1,53,20,'#4f9fb4');b.ell(a+3,c+3,48,16,'#74bcc8');b.ell(a+8,c+6,34,9,'#9ad5d6');[[-30,-4,14],[4,-8,20],[-8,7,22]].forEach(([i,j,l])=>b.line(a+i,c+j,a+i+l,c+j,'#e9fbf6'));
  clover(a+26,c+2,9);b.ell(a-26,c+8,7,3,['#f7b7c4','#d9849c']);b.ell(a-24,c+6,4,3,['#ffdbe2','#f7b7c4'])}
 // strawberry + ladybird + acorn, lower right
 {b.ell(446,346,40,14,'#2c4a34');b.lay(q=>{for(let y=290;y<350;y++){const t=(y-290)/60,w=33*Math.pow(Math.sin(Math.min(1,t*1.25+.18)*Math.PI*.5),.8)*Math.sqrt(1-t**4.2);for(let x=440-w|0;x<=440+w;x++){const l=((x-440)/w*.6+t*.7);q.p(x,y,l<-.25?'#ff9a80':l<.25?'#ee5a4c':l<.7?'#d23f47':'#a22f45')}}
   for(let r=0;r<6;r++)for(let i=-4;i<=4;i++){const x=Math.round(440+i*9+(r&1)*4),y=300+r*8;if(q.g(x-2,y)&&q.g(x+3,y+3)){q.rect(x,y,2,2,'#ffdf8a');q.p(x,y+2,'#8f2a40')}}},'#5a1f35');
  b.lay(q=>{for(const[i,j]of[[-26,4],[-14,12],[0,14],[14,12],[27,3],[-16,-6],[14,-7]])q.cap(440,290,440+i,290+j,5,1.2,['#bfe07c','#83b957','#4f8a4b']);q.cap(440,289,448,272,2,2.4,['#a9cf62','#5f9a50'])},'#264f3a');
  b.ell(374,366,17,6,'#2c4a34');b.lay(q=>{q.ell(362,360,6,5.5,['#5a4a55','#362c3a']);q.line(358,356,354,351,INK);q.line(364,355,363,350,INK);q.ell(375,358,14,11,['#ff9a7a','#ea5845','#c43c40','#93303f'],{clip:(x,y)=>y<365});q.line(371,348,378,365,INK);for(const[x,y]of[[368,358],[380,352],[384,359],[376,362],[370,351]])q.ell(x,y,2,1.7,INK);for(const x of[366,374,382])q.line(x,365,x-2,368,INK)},'#3a2430');b.rect(359,357,1,1,'#fff')}
 // --- shell: two stacked books carry the room
 const pages=(z,sx)=>((Math.floor(z)%2)?'#f3e6c6':'#d9c6a0');
 const book=(z,side)=>{ // side 0: front-left face, 1: front-right face
  const up=z>-13,q=up?z:z+13,c=up?['#c8574a','#9c3b41']:['#3f7a8c','#2b5a72'];const spine=up?side===0:side===1;
  if(q>-2||q<=-11)return c[side];if(spine)return null;return mix(pages(z),'#7a5a60',side?.22:0)};
 b.shell({depth:D,
  slabR:(a,z)=>{const v=book(z,0);if(v)return v;const q=z;return(a>.5&&a<.62||a>.72&&a<.8||a>5.2&&a<5.28||a>5.38&&a<5.5)?'#f0c766':(a>1.3&&a<4.4&&q<-5&&q>-8.5&&hash(Math.floor(a*9),1)>.28&&(a*28|0)%4<3)?'#f0c766':q<-9?'#a8423f':'#c8574a'},
  slabL:(a,z)=>{const v=book(z,1);if(v)return v;const q=z+13;return(a>.6&&a<.7||a>5.3&&a<5.4)?'#e8dcc0':(a>1.8&&a<4&&q<-5&&q>-8.5&&hash(Math.floor(a*9),4)>.28&&(a*28|0)%4<3)?'#e8dcc0':q<-9?'#234c63':'#2b5a72'},
  floor:(x,y,sx,sy)=>{const w=.5,r=Math.floor(y/w),v=(y-r*w)/w-.5,L=3,o=(r%3)*1.05+.4,k=Math.floor((x+o)/L),u=(x+o)-k*L;const e=Math.min(u,L-u);const hw=e<.24?Math.sqrt(1-((.24-e)/.24)**2)*.46:.46;const sh=Math.min(x,y)<.2?.22:0;
   if(Math.abs(v)>hw)return mix('#7d4a45','#3a2430',.25+sh);const id=hash(k,r,3);const g=vn(x*1.6+k*7,y*22,r+4);let c=['#f0d3a0','#ebc992','#f4dcae'][Math.floor(id*3)];if(id>.8&&u<1.05)c=mix(c,'#e2607a',.45*cl((1.05-u)*3));else if(id<.16&&u>L-1)c=mix(c,'#e79a3a',.5*cl((u-L+1)*3));else if(id>.4&&id<.5&&u<1)c=mix(c,'#6a9fd0',.45*cl((1-u)*3));
   if(g>.7)c=mix(c,'#b98a5a',.35);if(v>hw-.09)c=mix(c,'#a87a52',.55);else if(v<-hw+.09)c=mix(c,'#fff6da',.6);return mix(c,'#5a3d4a',sh)},
  wall:(a,z,s,sx,sy)=>{const X=a*28;let c;
   if(z<7){ // pencil skirting
    const e=6*28-X;if(e<10)c=z<1||z>6.5?null:e<4?'#6a5a5a':'#ecd0a0';else if(X<9)c='#f09aa8';else if(X<14)c=(X|0)&1?'#c9ccd6':'#9a9fb0';else c=z>4.6?'#ffdc74':z>2.2?'#f3b83f':'#d08f34';c=c||'#c9a074'}
   else if(z<32){const f=X%4;c=f<1?'#a87f56':f<2?'#c79b6c':f<3?'#d9b080':'#c79b6c';if(z>30)c='#8a6646'}
   else if(z<40){const m=Math.floor(X)%28,t=Math.floor(X)%7;c='#ffd95a';if(z>39||z<33)c='#e0a93c';if(t===0&&z>36)c=INK;if(m===0&&z>33.5)c=INK;if(m%14===0&&z>35)c=INK;
     const n=Math.floor(X/28)+1,G=['.1.11.111','111..11.1','111.11111','1.1111..1'];const GL={1:['.#.','##.','.#.','###'],2:['##.','..#','.#.','###'],3:['###','.##','..#','###'],4:['#.#','###','..#','..#'],5:['###','##.','..#','##.'],6:['#..','###','#.#','###']}[n];const gx=m-3,gz=36-Math.floor(z);if(GL&&gx>=0&&gx<3&&gz>=0&&gz<4){const col=s?2-gx:gx;if(GL[gz][col]==='#')c='#c23a3c'}}
   else if(z>WH-6){const m=X%46;c=m<7?(z>WH-2?'#f0735c':z<WH-5?'#9c3140':'#d8483f'):m>44.5?'#6b4a3a':z>WH-2?'#f8e2b2':z<WH-5?'#b98f60':'#e6c48c'}
   else{ // sheet music
    const Z=Math.floor(z-40),st=Z%19,U=Math.floor(X),row=Math.floor(Z/19);c=vn(X/20,z/12,7)>.62?'#f4e6c6':'#faf0d8';if(st>=4&&st<=12&&st%2===0)c='#a99c98';if(U%46===0&&st>=4&&st<=12)c='#6d6068';
     const n=Math.floor(U/9),nx=s?8-(U-n*9):U-n*9,pos=5+Math.floor(hash(n,row,s+3)*7),k=hash(n,row,s+9);if(k>.22){const dy=st-pos;if(nx>=1&&nx<=4&&(dy===0||dy===1)||(nx===2||nx===3)&&(dy===2||dy===-1))c=INK;if(nx===5&&dy>0&&dy<10)c=INK;if(k>.72&&nx>5&&nx<=7&&(dy===9-(nx-5)||dy===8-(nx-5)))c=INK}}
   return s?mix(c,'#5a4a70',.2):c},
  top:(x,y)=>{const t=x<0?y:x,v=x<0?x:y;const q=(-v)/T;if(q<.16||q>.84)return'#d9b080';return Math.abs(((t*6)%1)-.5)*2*.7+.15>q-.12&&Math.abs(((t*6)%1)-.5)*2*.7+.15<q+.16?'#d9b080':'#7d5a42'},
  endL:(a,z)=>z<0?(z>-13?'#c8574a':'#3f7a8c'):z%4<1.4?'#a87f56':'#cfa271',endR:(a,z)=>z<0?(z>-13?'#9c3b41':'#2b5a72'):z%4<1.4?'#7d5a42':'#a87f56'});
 const view=(a,z,p)=>{const X=(a-p)*28,Z=z-Z0;let c=['#e9f2b8','#d3e79c','#bcd98a'][Math.floor(cl(1-Z/42)*2.99)];for(const[q,l,w,k]of[[6,.35,3,'#7fb45c'],[17,-.25,3.4,'#5d9a52'],[30,.3,3.2,'#8fc065'],[41,-.3,3.6,'#5d9a52'],[24,.1,2.2,'#a9d070']])if(Math.abs(X-q-l*Z*.6)<w*(1-Z/58))c=k;return c};
 // left: jam-jar lid porthole
 {const m=(LW[0]+LW[1])/2,zm=66,R=24;b.fx(0,m-1.1,m+1.1,zm-32,zm+32,(a,z)=>{const X=(a-m)*28,Z=z-zm,d=Math.hypot(X,Z);if(d>R+5)return null;if(d>R+4)return'#7a4f33';if(d>R){const t=Math.atan2(Z,X);return Math.floor(t*14+50)&1?(Z-X>6?'#ffe9a4':'#dba646'):(Z-X>6?'#f3c866':'#b57f38')}if(d>R-1.5)return'#8a5f3a';if(X+Z*.8>9&&X+Z*.8<14)return'#f8fce0';return mix(view(a,z,m-.86),'#5a6a70',.1)})}
 // right: lolly-stick frame, ends overlapping
 {const[p,q]=RW,m=(p+q)/2;b.fy(0,p,q,Z0,Z1,(a,z)=>{const X=(a-p)*28,Z=z-Z0;return X*.8+Z>44&&X*.8+Z<49?'#f8fce0':view(a,z,p)});
  const st=(a0,a1,z0,z1,h)=>b.fy(0,a0,a1,z0,z1,(a,z)=>{const L=h?(a1-a0)*28:z1-z0,B=h?z1-z0:(a1-a0)*28,u=h?(a-a0)*28:z-z0,v=h?z-z0:(a-a0)*28,e=Math.min(u,L-u),hw=e<B/2?Math.sqrt(Math.max(0,1-(1-e/(B/2))**2))*B/2:B/2;const d=Math.abs(v-B/2);if(d>hw)return null;if(d>hw-1)return h&&v>B/2?'#fff0c8':'#a87a52';return vn(u/9,v/1.5,h?4:8)>.7?'#d9b380':'#efd19c'});
  st(m-.1,m+.1,Z0-3,Z1+3,0);st(p-.2,p+.04,Z0-9,Z1+9,0);st(q-.04,q+.2,Z0-9,Z1+9,0);st(p-.36,q+.36,Z1-1,Z1+6,1);st(p-.36,q+.36,Z0-6,Z0+1,1)}
 // domino door
 {const[p,q]=DR,w=(q-p)*28;b.fy(0,p-.1,q+.14,0,91,(a,z)=>{const X=(a-p)*28;const c=Math.min(X+2,w+3-X,91-z);return c<0||(X<1||X>w)&&z>89.5?null:'#1d1a26'});
  b.fy(0,p,q,0,88,(a,z)=>{const X=(a-p)*28;if((X<1.5||X>w-1.5)&&z>86.5)return'#1d1a26';if(X<2||z>86)return'#6b6580';if(X>w-2||z<1.5)return'#24202e';if(Math.abs(z-44)<1.2&&X>4&&X<w-4)return z>44?'#17141e':'#6b6580';
   for(const[i,j]of[[.24,.88],[.76,.88],[.5,.75],[.24,.62],[.76,.62],[.24,.38],[.5,.25],[.76,.12]]){const d=Math.hypot(X-i*w,z-j*88);if(d<3.4)return X-i*w+(j*88-z)>1.8?'#cfc6bc':'#fffaf0'}return'#393345'});
  const[a,c]=P(q-.13,0,44);b.ell(a,c,2.8,2.8,['#ffffff','#ffd6de','#e58aa0'])}
 // postage-stamp doormat
 {const x0=DR[0]-.12,x1=DR[1]+.12,y0=.2,y1=1.15;b.top(x0-.03,x1+.03,y0+.04,y1+.08,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#5a3d4a',.3));b.top(x0,x1,y0,y1,0,(x,y)=>{const e=Math.min(x-x0,x1-x),f=Math.min(y-y0,y1-y);if((e<.055&&(y-y0)%.14<.07)||(f<.055&&(x-x0)%.14<.07))return null;if(Math.min(e,f)<.13)return'#fff8e8';const u=(x-(x0+x1)/2),v=y-(y0+y1)/2;if(Math.hypot((Math.abs(u)-.2)*1.1,v+.06)<.17||Math.hypot((Math.abs(u)-.13)*1.3,v-.14)<.1||Math.abs(u)<.04&&Math.abs(v)<.2)return'#fff3d6';return'#6a86c8'})}
 // light pooled through the porthole
 b.top(.3,3.8,1.4,4.4,0,(x,y,sx,sy)=>Math.hypot((x-1.75)*.72,y-2.75)<.8?mix(b.g(sx,sy),'#fbffc4',Math.hypot((x-1.75)*.72,y-2.75)<.72?.36:.18):null);
 // short tufts tucked against the books
 for(let i=0;i<40;i++){const t=hash(i,61)*6,f=i&1,[a,c]=f?P(t,N+.25+hash(i,62)*.5,-D):P(N+.25+hash(i,62)*.5,t,-D);blade(a,c+3,9+hash(i,63)*12,(hash(i,64)-.5)*12,1.4,hash(i,65)>.5?BG:DK)}
 return b}
export const moth=b=>stand(b,{sh:'#5a3d4a',st:.4});
