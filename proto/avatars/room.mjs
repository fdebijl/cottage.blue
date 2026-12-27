import {Buf,mix,hash} from '../core.mjs';
const W=512,H=384,CX=256,CY=158,HW=28,HH=14,N=6,WH=104,T=.22;
export const P=(x,y,z=0)=>[CX+(x-y)*HW,CY+(x+y)*HH-z];
export function room(v){
 const b=new Buf(W,H);
 const scan=(f)=>{for(let sy=0;sy<H;sy++)for(let sx=0;sx<W;sx++)f(sx,sy,(sx+.5-CX)/HW,sy+.5-CY)};
 const top=(x0,x1,y0,y1,z,c)=>scan((sx,sy,u,w)=>{const q=(w+z)/HH,x=(u+q)/2,y=(q-u)/2;if(x>=x0&&x<x1&&y>=y0&&y<y1)b.p(sx,sy,typeof c==='function'?c(x,y,sx,sy):c)});
 const fx=(x,y0,y1,z0,z1,c)=>scan((sx,sy,u,w)=>{const y=x-u,z=(x+y)*HH-w;if(y>=y0&&y<y1&&z>=z0&&z<z1)b.p(sx,sy,typeof c==='function'?c(y,z,sx,sy):c)});
 const fy=(y,x0,x1,z0,z1,c)=>scan((sx,sy,u,w)=>{const x=u+y,z=(x+y)*HH-w;if(x>=x0&&x<x1&&z>=z0&&z<z1)b.p(sx,sy,typeof c==='function'?c(x,z,sx,sy):c)});
 const box=(x0,x1,y0,y1,z0,z1,c,o={})=>{const lt=mix(c,'#fffdf5',.45),dk=mix(c,'#7a68a8',.3);
  fx(x1,y0,y1,z0,z1,o.fx||dk);fy(y1,x0,x1,z0,z1,o.fy||c);top(x0,x1,y0,y1,z1,o.top||lt);
  const e=mix(c,'#ffffff',.75);const l=(p,q)=>b.line(...p,...q,e);if(!o.noedge){l(P(x0,y1,z1),P(x1,y1,z1));l(P(x1,y1,z1),P(x1,y0,z1))}};
 const ln=(p,q,c,t)=>b.line(...P(...p),...P(...q),c,t);
 const shade=(x,y,rx,ry,t=.3)=>{const[a,c]=P(x,y);for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++)if((i/rx)**2+(j/ry)**2<=1)b.tint(Math.round(a+i),Math.round(c+j),'#6a5a98',t)};

 // ---- garden
 const G=['#c9ebb5','#bfe5ad','#b0daa2','#9ccb95'];
 scan((sx,sy,u,w)=>{const q=w/HH,x=(u+q)/2,y=(q-u)/2;let c=(Math.floor((x+100)/1.5)&1)?G[0]:G[1];
  const h=hash(sx>>1,sy,3);if(h>.965)c=G[2];else if(h<.015)c='#dcf5c6';b.p(sx,sy,c)});
 for(let i=0;i<420;i++){const x=Math.floor(hash(i,1)*W),y=Math.floor(hash(i,2)*H);b.art(x,y,['a.a','aba','.b.'],{a:G[2],b:G[3]})}
 const FL=['#ffb7cf','#fff3b0','#ffffff','#cdb7ff','#ffcba8'];
 const flower=(x,y,c)=>{b.p(x,y+2,'#85b885');b.p(x,y+3,'#85b885');b.art(x-1,y-1,['.c.','cyc','.c.'],{c,y:c==='#fff3b0'?'#ffb07a':'#ffe08a'})};
 for(let i=0;i<130;i++){const k=Math.floor(hash(i,5)*26),x=Math.floor(hash(k,6)*W+(hash(i,7)-.5)*46),y=Math.floor(hash(k,8)*H+(hash(i,9)-.5)*24);flower(x,y,FL[k%5])}
 // path from the door
 for(let i=0;i<9;i++){const X=5.05+(hash(i,20)-.5)*.35,Y=-.75-i*.95,[a,c]=P(X,Y);b.ell(a,c+2,13,6,'#93bf90',{n:2.5});b.ell(a,c,13,6,['#fbf1e4','#eee0d6','#dccbca'],{n:2.5,noise:.3})}
 // pond
 {const[a,c]=P(3.1,10.3);b.ell(a,c+1,63,30,'#8fbf90',{n:2.3});
  for(let i=0;i<44;i++){const t=i/44*6.283,r=3+hash(i,30)*3;b.ell(a+Math.cos(t)*58,c+Math.sin(t)*26,r+1,r*.8,['#fdf6ee','#e3d9df','#bfb4c9'])}
  b.ell(a,c+1,54,22.5,'#8cc6e2',{n:2.2});b.ell(a+1,c+3,52,20,'#a5daf0',{n:2.2});b.ell(a+4,c+6,42,14,'#b9e6f6',{n:2.2});
  [[-22,-4,12],[6,10,16],[24,-6,9],[-8,3,7]].forEach(([i,j,l])=>b.line(a+i,c+j,a+i+l,c+j,'#e6f9ff'));
  [[-30,6],[20,4],[33,-3]].forEach(([i,j],k)=>{b.ell(a+i,c+j,7,3.4,['#b5e0a4','#8fc791']);b.line(a+i,c+j,a+i+5,c+j-2,'#a5daf0');if(k<2)b.art(a+i-4,c+j-5,['..p..','p.p.p','ppwpp','.ppp.'],{p:'#ffb0cb',w:'#fff0b8'})})}
 // tulip bed
 {const X=8.3,Y=1.2;top(X-.15,X+3.4,Y-.15,Y+3.2,0,'#fbeee0');top(X,X+3.2,Y,Y+3,0,(x,y,sx,sy)=>hash(sx,sy)>.8?'#b28d8b':'#c4a09a');
  for(let j=0;j<5;j++)for(let i=0;i<8;i++){const[a,c]=P(X+.25+i*.4,Y+.3+j*.6);const k=['#ffa9c0','#ffe49a','#cbb2ff','#ffc09c','#fff6f8'][j];
   b.line(a,c,a,c-7,'#7fb586');b.p(a-1,c-2,'#9bd097');b.p(a+1,c-3,'#9bd097');b.p(a-2,c-3,'#9bd097');b.art(a-2,c-12,['k.k.k','kkkkd','kkkdd','.kdd.'],{k,d:mix(k,'#b06aa0',.3)})}}
 const bush=(X,Y,s,r=['#d6f3c0','#b4e0ab','#93cb9b','#74b08d'],dots)=>{const[a,c]=P(X,Y);b.ell(a+3,c+1,s*1.5,s*.55,'#93c492');
  [[-.7,-.35,.7],[.7,-.35,.7],[0,-.75,.85],[-.25,-.3,.75],[.35,-.25,.65]].forEach(([i,j,k],n)=>b.ell(a+i*s,c+j*s,k*s,k*s*.85,r,{noise:.5,seed:n+X*7|0}));
  if(dots)for(let i=0;i<s;i++)b.art(Math.round(a+(hash(i,X*9|0)-.5)*s*2),Math.round(c-hash(i,Y*9|0)*s*1.2),['dd','dd'],{d:dots})};
 const tree=(X,Y,s,r)=>{const[a,c]=P(X,Y);b.ell(a+5,c+1,s*.95,s*.4,'#a9d6a0');b.ell(a+4,c+1,s*.7,s*.28,'#9bcb97');b.cap(a,c-2,a,c-s*1.3,4.5,3,['#d9b5a0','#bf9891','#9c7a86']);b.ell(a,c,7,3,'#bf9891');
  [[-.65,-1.55,.62],[.7,-1.5,.6],[.1,-2.15,.72],[-.35,-1.95,.65],[.45,-1.85,.6],[0,-1.4,.66]].forEach(([i,j,k],n)=>b.ell(a+i*s,c+j*s,k*s,k*s*.86,r,{noise:.55,seed:n+3}))
  for(let i=0;i<14;i++)b.rect(Math.round(a+(hash(i,41,s)-.5)*s*2.6),Math.round(c+(hash(i,42,s)-.3)*s*.7),2,1,r[1])};
 const PK=['#ffe9ef','#ffcfdd','#f7b0c9','#dd93b8'],GR=['#dbf5c4','#b9e4b0','#95cf9f','#74b291'],PE=['#fff0d2','#ffdcb4','#f8bd9d','#dc9c94'];
 tree(-5,-.4,36,PK);bush(-1.7,-6.6,13,undefined,'#fff3b0');bush(-5.2,-3.9,12,undefined,'#ffc4d6');bush(-3.5,-3.2,15,undefined,'#ffffff');bush(-4,-2,12);
 tree(1.2,-6.2,38,PE);bush(-2.2,-4,14,undefined,'#ffc4d6');tree(-2.6,5.6,33,GR);bush(-1.3,3.2,13,undefined,'#ffc4d6');bush(-1.2,6.8,11);bush(2.2,-1.8,14);bush(3.4,-1.6,12,undefined,'#fff3b0');bush(7,-1.6,12);

 // ---- shell
 const dirt=mix('#cdb3b4',v.trim,.2);
 fx(N,-T,N,-9,0,mix(dirt,'#7a68a8',.25));fy(N,-T,N,-9,0,dirt);
 top(0,N,0,N,0,v.floor);
 fx(0,0,N,0,WH,(y,z)=>mix(v.wall(y,z,1),'#8b7ab8',.17));fy(0,0,N,0,WH,(x,z)=>v.wall(x,z,0));
 for(const[f,d]of[[fx,.18],[fy,0]]){f(0,0,N,0,7,mix(v.trim,'#8b7ab8',d));f(0,0,N,6,7,mix(v.trim,'#8b7ab8',d+.2));f(0,0,N,WH-4,WH,mix(v.trim,'#8b7ab8',d))}
 top(-T,0,-T,N,WH,'#fffaf4');top(-T,N,-T,0,WH,'#fffaf4');
 fy(N,-T,0,-9,WH,mix(v.trim,'#b9a3c9',.25));fx(N,-T,0,-9,WH,mix(v.trim,'#8b7ab8',.4));
 for(let i=0;i<5;i++)for(let k=0;k<200;k++)b.tint(Math.round(CX-1+ (k&1)),Math.round(CY-WH+4+k/2),'#8b7ab8',i===0?.12:0);
 // soft contact shade along walls
 top(0,.22,0,N,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#6a5a98',.18));top(.22,N,0,.22,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#6a5a98',.18));

 // ---- windows
 const win=(f,a0,a1,z0,z1,d)=>{const m=(a0+a1)/2,zm=z0+(z1-z0)*.6;
  f(0,a0-.13,a1+.13,z0-4,z1+4,mix('#fffaf2','#8b7ab8',d));
  f(0,a0,a1,z0,z1,(a,z)=>{const t=(a-a0)/(a1-a0);if(Math.abs(a-m)<.05||Math.abs(z-zm)<1.2)return mix('#fffaf2','#8b7ab8',d);
   const hl=z0+10+Math.sin(t*7+d*9)*3+Math.sin(t*15)*2;if(z<hl)return z<hl-5?'#a5d6a5':'#bfe6b3';
   const cl=z0+27+Math.sin(t*9)*4;if(z>cl-6&&z<cl&&t>.12&&t<.75)return'#ffffff';
   const s=(a-a0)*28+(z-z0)*.35;return s>21&&s<24||s>26&&s<27.5?'#d6f1fd':z>z1-12?'#aedcf7':'#bfe6fa'});
  f(0,a0-.2,a1+.2,z0-7,z0-4,mix('#fffaf2','#8b7ab8',d+.12))
  // curtains
  const cu=(e0,e1)=>f(0,e0,e1,z0-9,z1+5,(a,z)=>mix((Math.floor(a*14)&1)?v.accent:mix(v.accent,'#ffffff',.35),'#8b7ab8',d));cu(a0-.3,a0+.02);cu(a1-.02,a1+.3);
  f(0,a0-.4,a1+.4,z1+5,z1+8,mix('#d9b08f','#8b7ab8',d))};
 win(fx,1.1,2.4,44,86,.16);win(fy,2.35,3.85,44,86,0);
 // sunlight on floor
 const sun=(x0,y0)=>{for(const[a,c]of[[0,.68],[.78,1.46]])scan((sx,sy,u,w)=>{const q=w/HH,x=(u+q)/2,y=(q-u)/2,k=x-(y-y0)*.45-x0;if(k>a&&k<c&&y>y0&&y<y0+1.7&&Math.abs(y-y0-1)>.05)b.tint(sx,sy,'#fff8d0',.5)})};sun(2.6,.7);
 // door
 fy(0,4.5,5.7,0,88,'#fffaf2');fy(0,4.62,5.58,0,83,(x,z)=>{const a=(x-4.62)/.96;const c=v.door;
  if((z>10&&z<38||z>46&&z<76)&&a>.17&&a<.83){const ed=(z>10&&z<12)||(z>46&&z<48)||a>.78;return ed?mix(c,'#fff',.4):mix(c,'#6a5a98',.14)}return c});
 {const[a,c]=P(5.45,0,40);b.ell(a,c,2,2,['#fff2b8','#e8bd7a'])}
 top(4.6,5.6,.12,.75,0,(x,y,sx,sy)=>(x<4.68||x>5.52||y<.2||y>.67)?'#fff6ec':mix(v.accent,'#8b7ab8',.1));

 // rug
 {const[a,c]=P(3.25,3.25);const ring=(r,col)=>b.ell(a,c,r*2,r,col);ring(43,mix(v.rug,'#6a5a98',.35));b.ell(a,c-1,86,43,'#fffaf2');b.ell(a,c-1,81,40.5,v.rug);b.ell(a,c-1,66,33,mix(v.rug,'#ffffff',.55));b.ell(a,c-1,62,31,mix(v.rug,'#ffffff',.2));b.ell(a,c-1,38,19,mix(v.rug,'#ffffff',.6));
  for(let i=0;i<20;i++){const t=i/20*6.283;b.ell(a+Math.cos(t)*73.5,c-1+Math.sin(t)*36.7,2.6,1.4,'#fffaf2')}}

 // ---- bookshelf (right wall)
 {const y1=.62,x0=.55,x1=1.85;top(x0,x1+.15,0,y1+.2,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#6a5a98',.22));const w='#e9c3a2';
  box(x0,x1,0,y1,0,76,w,{fy:(x,z)=>{const s=z%24;if(x<x0+.09||x>x1-.09||s<3||z>73)return s>=2&&s<3?'#c99c86':w;
   const row=Math.floor(z/24),i=Math.floor((x-x0)*28/4),h=12+hash(i,row,5)*7,bk=['#ffb3c1','#a8d8ea','#ffe3a3','#c7b8f5','#b8e6c1','#ffcba8','#fff6ee'];
   if(row===1&&x>x1-.55||row===2&&x<x0+.4)return'#b98d80';
   return s-3<h?(Math.abs(s-3-h*.7)<1?'#fffaf0':(((x-x0)*28%4)<1?mix(bk[Math.floor(hash(i,row,9)*7)],'#6a5a98',.25):bk[Math.floor(hash(i,row,9)*7)])):'#b98d80'}});
  {const[a,c]=P(x1-.33,y1,28);b.ell(a,c-5,4,4,['#fff','#ffd0dc','#e79ab8']);b.p(a-1,c-5,'#5b4a78');b.p(a+1,c-4,'#5b4a78')}
  {const[a,c]=P(x0+.25,y1,51);b.rect(a-2,c-5,5,5,'#ffb08f');b.ell(a,c-8,3.5,3.5,['#c9efb8','#8fcb98'])}
  const[a,c]=P(1.15,.3,76);b.rect(a-5,c-7,10,7,'#fff6ee');b.rect(a+3,c-7,2,7,'#dccbe0');[[-9,-14],[-4,-19],[2,-20],[8,-15],[0,-12]].forEach(([i,j])=>b.ell(a+i,c+j,4.5,4,['#d2f2bf','#a8dba6','#7fbd92']));b.line(a-6,c-8,a-10,c+6,'#8fcb98',2);b.ell(a-10,c+7,2,2,'#a8dba6')}
 // framed butterfly
 {const f=(x,z)=>null;fx(0,5.05,5.85,48,80,mix('#fffaf2','#8b7ab8',.15));fx(0,5.12,5.78,51,77,'#8fc9f7');const[a,c]=P(0,5.45,64);b.art(a-6,c-6,['ww.......ww','www.....www','wwww...wwww','wwwww.wwwww','.wwwwwwwww.','..wwwwwww..','..www.www..','.wwww.wwww.','..ww...ww..'],{w:'#ffffff'})}
 // shelf over tv
 {fx(0,3.1,4.5,74,77,'#fffaf2');box(0,.3,3.1,4.5,74,77,'#e9c3a2');[[4.2,'#ffb3c1'],[3.95,'#ffe3a3'],[3.75,'#b8e6c1']].forEach(([y,c],i)=>box(.05,.25,y,y+.16,77,91-i*2,c,{noedge:1}));const[a,c]=P(.15,3.4,77);b.ell(a,c-5,5,5,['#fff','#e2d6fa','#b9a6e0'])}
 // ---- TV + console
 top(0,1,2.8,4.9,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#6a5a98',.22));
 box(.05,.8,2.9,4.8,3,18,'#f3d3b4',{fx:(y,z)=>{const k=(y-2.9)/1.9;if(Math.abs(k-.5)<.02||z<4.5||z>16.5)return'#c99f92';if(k<.5)return z<8||z>14?'#e0b8a4':'#a98290';return(Math.abs(k-.58)<.02&&z>9&&z<12)?'#fff2b8':'#e0b8a4'}});
 box(.3,.42,3.55,4.1,18,22,'#8f86ae');
 box(.28,.44,3.0,4.7,21,54,'#9c93bb',{fx:(y,z)=>{if(y<3.07||y>4.63||z<23.5||z>52)return'#655c86';const X=Math.floor((4.63-y)*18),Z=Math.floor((z-23.5)/1.6);
   if(Z<4)return'#8fd6a0';if(Z===4)return'#6dbb8b';if((X===6||X===7)&&Z<8)return'#ffb3c1';if(X>17&&X<22&&Z===9)return'#ffe08a';if(X===12&&Z>=5&&Z<9)return'#ff8fa8';if(X===13&&Z>=5&&Z<8)return'#ffd6b8';if(X>4&&X<10&&Z===14||X>5&&X<9&&Z===15)return'#fff';return'#9ad8f7'}});
 box(.5,.75,3.05,3.75,18,21.5,'#dcd9ea',{fx:(y,z)=>z>19&&z<20&&y<3.4?'#7fb8ff':'#a9a3c4'});
 // floor lamp
 {const[a,c]=P(.55,2.45);shade(.55,2.45,9,4);b.ell(a,c,7,3.5,['#fff6ee','#d9c4d4']);b.line(a,c-2,a,c-52,'#c9a6b4',2);b.poly([[a-6,c-68],[a+7,c-68],[a+12,c-50],[a-11,c-50]],(x)=>x<a-3?'#fffbe0':x<a+5?'#ffefb8':'#f7d59c');b.line(a-11,c-50,a+11,c-50,'#f0bf8e');for(let j=-90;j<-20;j++)for(let i=-34;i<=34;i++){const d=Math.hypot(i,j+58);if(d<32)b.tint(a+i,c+j,'#fff3b8',d<20?.2:.12)}}
 // plant under the window
 {const[a,c]=P(3.9,.6);shade(3.9,.6,13,6);b.poly([[a-9,c-16],[a+10,c-16],[a+7,c+1],[a-6,c+1]],x=>x<a-3?'#fff1ea':x<a+4?'#ffd0c2':'#eaa9ab');b.rect(a-10,c-18,21,4,'#ffdccf');
  [[-15,-34],[-9,-44],[1,-48],[11,-43],[16,-32],[-6,-30],[8,-30]].forEach(([i,j],k)=>{b.line(a,c-18,a+i*.8,c+j*.9,'#7fb58e');b.ell(a+i,c+j,5.5,7.5,['#cdf0bd','#a3d9a6','#7ebd95'],{n:1.6});b.line(a+i,c+j-5,a+i,c+j+5,'#8fcba0')})}
 // folding chair, back to the camera
 {const x0=1.45,x1=2.15,y0=4.1,y1=4.95,m='#a9a3c4',M='#d9d5ea';shade(1.85,4.55,24,11,.24);
  for(const y of[y0,y1]){ln([x0,y,0],[x1+.05,y,20],m,2);ln([x1+.05,y,0],[x0,y,20],M,2)}
  ln([x1+.05,y0,3],[x1+.05,y1,3],m,1);
  box(x0,x1,y0,y1,18,21,v.accent);ln([x1,y0,20],[x1+.15,y0,47],m,2);ln([x1,y1,20],[x1+.15,y1,47],M,2);
  fx(x1+.15,y0+.04,y1,30,47,(y,z)=>z>45?mix(v.accent,'#ffffff',.6):mix(v.accent,'#8b7ab8',z<32?.4:.18))}
 // coffee table
 {const x0=4.75,x1=5.65,y0=2.6,y1=4;shade(5.2,3.4,40,18,.2);for(const[x,y]of[[x0+.05,y1-.15],[x1-.15,y0+.05],[x1-.15,y1-.15]])box(x,x+.1,y,y+.1,0,14,'#cf9f8c',{noedge:1});box(x0,x1,y0,y1,14,17,'#edc6a6');
  const[a,c]=P(5.1,3.05,17);b.rect(a-4,c-7,7,7,'#ffb3c1');b.rect(a-4,c-7,2,7,'#ffd9e0');b.rect(a-4,c-8,7,2,'#a9767d');b.p(a+3,c-5,'#ffb3c1');b.p(a+4,c-4,'#ffb3c1');b.p(a+3,c-2,'#ffb3c1');[[0,-12],[1,-13],[1,-14],[0,-15],[0,-16],[1,-17]].forEach(([i,j])=>b.tint(a+i-1,c+j,'#ffffff',.8));
  const[d,e]=P(5.25,3.65,17);b.ell(d,e-1,9,4.5,['#ffffff','#dfe3f5']);b.ell(d-2,e-3,3.5,2.5,['#f3cf9c','#d6a37c']);b.ell(d+3,e-3,3.5,2.5,['#f3cf9c','#d6a37c']);b.ell(d,e-5,3.5,2.5,['#f3cf9c','#d6a37c']);b.p(d,e-6,'#8a5f63');b.p(d-3,e-3,'#8a5f63');b.p(d+3,e-3,'#8a5f63')}
 return{b,shade}
}
