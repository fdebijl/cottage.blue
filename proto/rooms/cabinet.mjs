import {Buf,Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
const AU=['#fbe6a4','#dcb25e','#a87a3c','#6b4830'];
const MOTH=['....#......','.....#.....','##....##...','####..###..','######.####','#######.###','###o###.###','.######.###','..#####.###','...###.####','..####.####','.###o#.###.','.####..###.','..##...##..','.......#...'];
const motif=(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(y<0||y>=MOTH.length)return'.';const c=x<0?-1-x:x;return c>10?'.':MOTH[y][10-c]||'.'};
export function draw(){const b=new Scene(),L=(p,q)=>{};
 const GD=['#6b7d52','#56694a','#445844','#36483d'];
 b.ground(9,(x,y,sx,sy)=>{const s=(Math.floor((x+100)/1.5)&1)?.0:.13;return ramp(GD,cl(.34+s+(vn(sx/22,sy/9,3)-.5)*.35+(hash(sx,sy>>1,4)-.5)*.16),sx,sy,.5)});
 const gravel=(x,y,sx,sy)=>{const h=hash(sx,sy,6);return h>.86?'#c9bba4':h<.16?'#84776f':'#a89a8a'};
 b.top(4.1,5.45,-13,-T,-9,(x,y,sx,sy)=>x<4.2||x>5.35?'#5f5a55':gravel(x,y,sx,sy));
 const HG=['#7c9a5c','#527850','#355a47','#24423c'];
 const leaf=(x,y,l)=>HG[cl(Math.floor((l+(hash(x>>1,y,7)-.5)*.42)*4),0,3)];
 const hedge=(x0,x1,y0,y1,h)=>{b.top(x0+.1,x1+h/60,y0,y1+.05,-9,(x,y,sx,sy)=>mix(b.g(sx,sy),'#1d2430',.4));b.fy(y1,x0,x1,-9,h-9,(a,z,sx,sy)=>leaf(sx,sy,.5+(h-9-z)/h*.25));b.fx(x1,y0,y1,-9,h-9,(a,z,sx,sy)=>leaf(sx,sy,.74+(h-9-z)/h*.25));b.top(x0,x1,y0,y1,h-9,(a,z,sx,sy)=>leaf(sx,sy,.16))};
 const shadow=(a,c,rx,ry)=>{for(let j=-ry|0;j<=ry;j++)for(let i=-rx|0;i<=rx;i++)if((i/rx)**2+(j/ry)**2<1)b.tint(Math.round(a+i),Math.round(c+j),'#1d2430',.42)};
 const cyp=(X,Y,h,w)=>{const[a,c]=P(X,Y,-9);shadow(a+7,c+1,w*1.7,w*.7);b.rect(Math.round(a)-2,Math.round(c)-6,4,7,'#4b3a3a');for(let y=0;y<h;y++){const t=y/h,W2=w*Math.sin(Math.min(1,t*1.15+.02)*Math.PI*.62)**.8*(t>.86?Math.sqrt(Math.max(.05,1-((t-.86)/.14)**2)):1);for(let i=-W2|0;i<=W2;i++){const x=Math.round(a+i),yy=Math.round(c-4-h+y);b.p(x,yy,leaf(x,yy,.38+i/w*.38+Math.sin((y+i*.8)/3)*.1))}}};
 const ball=(X,Y,r,st,pot)=>{const[a,c]=P(X,Y,-9);shadow(a+6,c+1,r*1.3,r*.5);if(pot){b.poly([[a-7,c-11],[a+8,c-11],[a+5,c+2],[a-4,c+2]],x=>x<a-2?'#c98f6a':x<a+3?'#a8674f':'#7a4544');b.rect(Math.round(a)-8,Math.round(c)-13,17,3,'#d9a57c')}const y0=c-(pot?12:0);b.rect(Math.round(a)-1,Math.round(y0-st),3,Math.round(st),'#5c4540');const cy=y0-st-r*.8;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<r){const x=Math.round(a+i),y=Math.round(cy+j);b.p(x,y,leaf(x,y,.42+i/r*.24+j/r*.3))}};
 // back garden
 cyp(-6.6,-3,92,13);hedge(-9,-4.1,-1.2,-.5,20);cyp(-4,-.8,86,13);ball(-3.5,-3.5,12,12,1);cyp(-1.4,-5.9,74,11);hedge(.3,3.7,-7.4,-6.7,20);ball(-2.3,-4,11,10,1);cyp(1.8,-5.9,92,14);cyp(4,-7.2,80,12);
 ball(3.65,-1.3,9,11,1);cyp(-2.7,4.9,88,14);ball(-1.4,3.4,11,10,1);hedge(-3.6,-1,6.2,6.9,18);hedge(5.95,6.65,-6,-1.2,16);ball(7.3,-1.5,11,10,1);
 // wrought-iron lamp by the path
 {const[a,c]=P(5.9,-.9,-9);}
 // fountain
 {const[a,c]=P(3.1,10.2);shadow(a+6,c+6,68,30);const st=['#ddd2c0','#b8ab9c','#8c8084','#5f586a'];b.ell(a,c+7,63,28,st[3]);b.ell(a,c+4,63,28,st[2]);b.ell(a,c,63,28,st[0]);b.ell(a,c,56,23.5,st[2]);b.ell(a,c+2,55,22,'#294a58');b.ell(a+2,c+4,50,18,'#376674');b.ell(a+5,c+7,38,11,'#4b8088');
  for(let i=0;i<40;i++){const t=i/40*6.283;b.p(Math.round(a+Math.cos(t)*60),Math.round(c+Math.sin(t)*26),st[2])}
  for(const r of[14,24])for(let i=0;i<60;i++){const t=i/60*6.283;if(hash(i,r)>.35)b.p(Math.round(a+Math.cos(t)*r*1.3),Math.round(c+5+Math.sin(t)*r*.5),'#8fc0bd')}
  b.cap(a,c+4,a,c-20,6,4,st);b.ell(a,c-19,22,8,st[2]);b.ell(a,c-22,22,8,st[0]);b.ell(a,c-22,18,5.6,'#376674');b.cap(a,c-22,a,c-36,3.4,2.4,st);b.ell(a,c-38,5,4,st);
  for(const m of[-1,1])for(let t=0;t<1;t+=.03){const x=a+m*t*16,y=c-41-Math.sin(t*2.4)*9+t*t*26;b.p(x,y,'#d3ece4');b.p(x,y+1,'#8fc0bd')}for(const m of[-1,1])for(let j=0;j<18;j+=1)if(j%4<3)b.p(a+m*21,c-18+j,'#d3ece4')}
 // rose parterre
 {const X=8.1,Y=1;b.top(X,X+3.6,Y,Y+3.6,-9,gravel);const r=(x0,y0)=>{b.top(x0,x0+1.4,y0,y0+1.4,-9,'#4a3638');hedge(x0,x0+1.4,y0,y0+.18,7);hedge(x0,x0+.18,y0+.18,y0+1.4,7);
   for(let i=0;i<12;i++){const[a,c]=P(x0+.35+(i%4)*.26,y0+.36+Math.floor(i/4)*.3+(i%2)*.06,-9);const k=[['#e8788a','#b03a58','#6f2344'],['#f3e3d0','#d3a9a0','#9c6a78'],['#d8486a','#8e2348','#561a3a']][Math.floor(hash(i,x0*9|0)*3)];b.line(a,c,a,c-6,'#355a47');b.ell(a-2,c-3,2,1.4,'#527850');b.ell(a,c-8,3.3,3,k);b.p(a,c-8,k[2]);b.p(a-1,c-9,k[0])}
   hedge(x0+.18,x0+1.4,y0+1.22,y0+1.4,7);hedge(x0+1.22,x0+1.4,y0+.18,y0+1.22,7)};r(X+.25,Y+.25);r(X+1.95,Y+.25);r(X+.25,Y+1.95);r(X+1.95,Y+1.95)}
 // --- stained glass, shared by the windows and the light they cast
 const GL={bg:'#2f6f86',b2:'#3f8f96',w:'#f0b95e',w2:'#d8683f',e:'#5b2a5e',m:'#f7e7b0',g:'#6fa06a',r:'#b8395a'};
 const glass=(s,X,Z)=>{ // X centred -25..25, Z 0..47; null = lead
  const R=25;const arch=Z<30?R-Math.abs(X):Math.hypot(X,Z-30)<R?R-Math.hypot(X,Z-30):-1;if(arch<0)return undefined;if(arch<1.2)return null;if(arch<5)return Math.floor((Z<30?Z:30+Math.atan2(Z-30,Math.abs(X))*19)/7)%1===0&&((Z<30?Z:Math.atan2(Z-30,Math.abs(X))*24)%7<1)?null:arch<6&&arch>4.2?null:Math.floor((Z<30?Z:Math.atan2(Z-30,Math.abs(X))*24+3)/7)&1?GL.r:GL.w;
  if(s){const x=Math.abs(X),u=Math.hypot((x-9)/9.5,(Z-29)/9),v=Math.hypot((x-6.5)/6.5,(Z-15)/8);if(x<1.6&&Z>10&&Z<34)return x<1?GL.m:null;const e=Math.hypot(x-10.5,Z-30);if(u<1){if(u>.88)return null;if(e<2)return GL.e;if(e<3.8)return GL.m;return Math.abs(Z-29-(x-9)*.7)<.6?null:Z-29>(x-9)*.7?GL.w:GL.w2}if(v<1)return v>.86?null:Math.hypot(x-7,Z-13)<2?GL.m:GL.g;if(Math.abs(x-1-(Z-34)*.7)<.8&&Z>34&&Z<43)return null}
  else{const d=Math.hypot(X,Z-28);if(d<11){if(d>10)return null;const q=Math.hypot(X-5,Z-30);return Math.abs(q-9)<.7?null:q<9?GL.b2:GL.m}for(const c of[-13,0,13]){const y=c?7:11;if(Math.abs(X-c)<.7&&Z<y)return null;const f=Math.hypot(X-c,Z-y);if(f<4.6)return f>3.7?null:f<1.5?GL.w:GL.r;const l=Math.hypot((Math.abs(X-c)-3.5)/3.4,(Z-3)/2);if(l<1)return GL.g}}
  const ray=Math.atan2(Z-28,X);return Math.abs(((ray*2.55+20)%1)-.5)<.05?null:(Math.floor(ray*2.55+20.5)&1)?GL.bg:GL.b2};
 // --- shell
 const wood=(l)=>['#8a5a48','#6a4040','#4c2d37','#33202f'][cl(Math.floor(l*4),0,3)];
 const wall=(a,z,s,sx,sy)=>{const X=a*28,dk=c=>s?mix(c,'#1c1430',.26):c;
  if(z<34){let l=.42;const f=((X+4)%28),g=z;if(z<6)l=z>5?.1:.55;else if(z>31)return dk(z>33?AU[1]:z<32?AU[3]:AU[2]);else{const e=Math.min(f-3,25-f),h=Math.min(g-9,28-g),m=Math.min(e,h);if(m>0&&m<1.2)l=(f>20||g<12)?.1:.95;else if(m>=1.2&&m<3)l=(f<8||g>25)?.75:.3;else if(m>=3)l=.36+(vn(X/2,z/14,3)-.5)*.35}return dk(wood(l))}
  if(z>WH-9){if(z>WH-2)return dk(AU[0]);if(z>WH-3)return dk(AU[2]);if(z>WH-7)return dk((Math.floor(X)%4)<2?AU[1]:AU[3]);return dk(z<WH-8?'#33202f':AU[2])}
  const r=Math.floor((z-36)/19),mx=((X+(r&1)*14)%28+28)%28-14,my=17-((z-36)%19);const c=motif(mx,my),v=vn(X/30,z/20,8)*.1;
  const base=z>WH-14||z<38?'#3f1c3b':'#54264a';if(c==='o')return dk('#d9a85a');if(c==='#')return dk(motif(mx-1,my-1)!=='#'?'#a4596c':'#7f3e5e');
  const dm=Math.abs(Math.abs(mx)-14)*1+Math.abs(my-8);if(dm<2)return dk('#b98848');return dk(mix(base,'#2a1230',v*3))};
 const cast=(x,y)=>{const m=(RW[0]+RW[1])/2,t=y/.95,a=x-.38*t,z=t*34;const c=glass(0,(a-m)*28,z-36);return c};
 const cast2=(x,y)=>{const m=(LW[0]+LW[1])/2,t=x/1.15,a=y-.1*t,z=t*34;return glass(1,(a-m)*28,z-36)};
 const floor=(x,y,sx,sy)=>{let c;const e=Math.min(x,y,N-x,N-y);
  if(e<.34){c=e<.06||e>.28?'#1f2a35':(Math.abs(((x+y)*4%1)-.5)+Math.abs((e-.17)/.22)<.62)?'#c79a52':'#5a2a3c'}
  else{const u=(x-.34)/.887,v=(y-.34)/.887,i=Math.floor(u),j=Math.floor(v),p=u-i-.5,q=v-j-.5;const di=Math.abs(p)+Math.abs(q);const cor=1-di;c=((i+j)&1)?'#e2d3b8':'#2c4650';
   const mv=vn(x*3+i*5,y*3+j*7,5);if(Math.abs(mv-.5)<.035)c=((i+j)&1)?'#c4ad94':'#4a6a70';if(cor<.17)c=cor<.13?'#a8433f':'#dcb25e';else if(Math.abs(p)>.475||Math.abs(q)>.475)c='#1f2a35'}
  if(Math.min(x,y)<.5)c=mix(c,'#1c1430',Math.min(x,y)<.2?.45:.22);
  for(const g of[cast(x,y)]){if(g===null)c=mix(c,'#1c1430',.1);else if(g)c=mix(mix(c,g,.5),'#ffe9b0',.16)}
  return c};
 const stone=(d)=>(a,z)=>z>-3?mix('#cfc0ac','#1c1430',d):z>-4?'#5f586a':mix(((a*28|0)+(z<-9?9:0))%19===0?'#5f586a':'#9c9094','#1c1430',d);
 b.shell({depth:15,floor,wall,slabL:stone(.34),slabR:stone(.08),top:(x,y)=>{const v=x<0&&y<0?Math.max(x,y):x<0?x:y;return v>-.05||v<-T+.05?AU[1]:'#5a3340'},endL:(a,z)=>z<0?'#9c9094':z>WH-9?AU[2]:'#4c2d37',endR:(a,z)=>z<0?'#6b6272':z>WH-9?AU[3]:'#33202f'});
 // windows
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,dk=c=>s?mix(c,'#1c1430',.22):c;b.wall(s,m-1.15,m+1.15,30,WH-1,(a,z)=>{const X=(a-m)*28,Z=z-36;const g=Z>=0?glass(s,X,Z):undefined;if(g===null)return'#231a2c';if(g){const l=(X*.6+Z)%31;return dk(l>4&&l<8?mix(g,'#ffffff',.42):mix(g,'#ffe9b0',.12))}
   const d=Z<30?Math.abs(X)-25:Math.hypot(X,Z-30)-25;if(Z<0)return Z>-5&&Math.abs(X)<31?dk(Z>-1.2?AU[0]:Z>-4?AU[2]:'#33202f'):null;if(d<4)return dk(d<1?AU[3]:d<2.2?AU[0]:d<3.2?AU[1]:'#33202f');return null})}
 // double door under a fanlight
 {const[p,q]=DR,m=(p+q)/2,w=(q-p)*28;b.fy(0,p-.2,q+.2,0,WH-3,(a,z)=>{const X=(a-m)*28,x=Math.abs(X),hw=w/2;if(z<72){if(x>hw){return x<hw+1?AU[3]:x<hw+3?AU[1]:x<hw+4.5?AU[2]:null}if(x<.8)return'#14262c';const u=(hw/2-Math.abs(x-hw/2));if(z<9)return z>8?AU[2]:'#1c3a3e';const pan=z>12&&z<34||z>39&&z<68;if(u>2.4&&pan){const h=z<36?Math.min(z-12,34-z):Math.min(z-39,68-z),e=Math.min(u-2.4,h);return e<1?(h<1&&(z<20||z>39&&z<50)||X%1>2?AU[1]:AU[2]):'#234b4e'}return'#2f6060'}
    if(z<76)return x<hw+5?(z>75?AU[0]:z>73?AU[1]:AU[3]):null;const d=Math.hypot(X,(z-76)*1.0);if(d<hw){if(d<4)return AU[1];if(Math.abs(d-hw*.62)<.6)return AU[2];return Math.abs(((Math.atan2(z-76,X)/Math.PI*6)%1)-.0)<.09?AU[2]:d<hw*.62?'#f0b95e':'#e8d9a4'}return d<hw+1?AU[3]:d<hw+3?AU[1]:d<hw+4.5?AU[2]:null});
  for(const o of[-.1,.1]){const[a,c]=P(m+o,0,37);b.ell(a,c,1.6,1.6,[AU[0],AU[1]])}}
 return b}
export const moth=b=>stand(b,{sh:'#1c1430',st:.5,map:k=>mix(k,'#d8b890',.12)});
