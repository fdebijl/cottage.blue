import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
export function draw(){const b=new Scene();
 const G='#7fc4b0',GS='#4f9c98',S=[.62,.5]; // shadow falls toward +x,+y per z/34
 b.ground(9,(x,y)=>{const i=Math.floor(x/2+50),j=Math.floor(y/2+50);return(i+j)&1?'#86cab5':G});
 const sh=[];const shadowPoly=pts=>{const m=new Set();const q=new Scene();q.poly(pts,'#000000');q.d.forEach((v,i)=>v&&m.add(i));sh.push(m)};
 const gp=(x,y,h)=>P(x+S[0]*h/34,y-S[1]*h/34,-9);
 const flush=()=>{for(const m of sh)for(const i of m)b.d[i]=mix(b.d[i],GS,.78);sh.length=0};
 const flushAll=()=>{const u=new Set();for(const m of sh)for(const i of m)u.add(i);for(const i of u)b.d[i]=mix(b.d[i],GS,.8);sh.length=0};
 // each object: ground shadow first, bodies later (back to front)
 const objs=[];
 const cone=(X,Y,r,h,c)=>{const[a0,c0]=P(X,Y,-9);const[t,u]=gp(X,Y,h);shadowPoly([[a0,c0-r*.5],[t,u],[a0,c0+r*.5]]);objs.push([X+Y,()=>{const[a,d]=P(X,Y,-9);b.poly([[a-r,d],[a,d-h],[a+r,d],[a+r*.7,d+r*.36],[a,d+r*.5],[a-r*.7,d+r*.36]],(x,y)=>x<a-(y-d+h)/h*r*.18?c[0]:c[1])}])};
 const ball=(X,Y,r,st,c)=>{const[a0,c0]=P(X,Y,-9),[t,u]=gp(X,Y,st+r);const m=new Scene();m.ell(t,u,r*1.15,r*.58,'#000000');if(st)m.line(a0,c0,t,u,'#000000',3);const s=new Set();m.d.forEach((v,i)=>v&&s.add(i));sh.push(s);objs.push([X+Y,()=>{const[a,d]=P(X,Y,-9);if(st){b.rect(Math.round(a)-2,Math.round(d-st-2),2,Math.round(st)+3,'#f2d6b0');b.rect(Math.round(a),Math.round(d-st-2),2,Math.round(st)+3,'#c77d5e')}b.ell(a,d-st-r*.9,r,r,c[1]);b.ell(a-r*.2,d-st-r*1.06,r*.82,r*.82,c[0])}])};
 const cube=(X,Y,w,d,h,c)=>{const hh=h/34;const pts=[P(X,Y+d,-9),P(X,Y,-9),P(X+w,Y,-9),P(X+w,Y+d,-9)];const q=[[X,Y],[X+w,Y],[X+w,Y+d]].map(([x,y])=>gp(x,y,h));shadowPoly([P(X,Y,-9),q[0],q[1],q[2],P(X+w,Y+d,-9)]);objs.push([X+Y+w/2+d/2,()=>{b.fy(Y+d,X,X+w,-9,h-9,c[1]);b.fx(X+w,Y,Y+d,-9,h-9,c[2]);b.top(X,X+w,Y,Y+d,h-9,c[0])}])};
 const TE=['#3fa08e','#1f7378'],CO=['#ff8d6b','#d9574f'],MU=['#ffc64f','#e8973a'],CR=['#fff3dc','#e6c5a4'],NV=['#2f6f86','#1f4a68'];
 cone(-5.4,-.8,20,72,TE);cone(-4.2,-.2,14,46,NV);ball(-3.6,-3.2,15,0,CO);ball(1.1,-6.3,27,34,MU);cone(-1.7,-6.2,12,36,TE);ball(-2.6,-4,10,0,TE);ball(-2.6,5.4,23,34,CO);cone(-1.6,3.6,11,34,TE);cube(-1.9,7,1,1,20,['#ffe1a0','#ffc64f','#e8973a']);cone(7.3,-2,13,46,TE);cone(8.2,-1.6,9,28,NV);
 // slab path
 for(let i=0;i<9;i++){const Y=-1.15-i*1.02;b.top(4.3,5.25,Y,Y+.8,-9,'#fff3dc')}
 // rectangular pool
 b.top(1.4,5.2,8.3,11.6,-9,'#fff3dc');b.fx(1.75,8.6,11.3,-15,-9,'#e6c5a4');b.fy(8.62,1.75,4.9,-15,-9,'#f3d9ba');b.top(1.75,4.9,8.62,11.3,-9,(x,y)=>{if(x-1.75<.28&&y>8.85||y-8.62<.24)return'#1f7f9a';return Math.abs((x-y*.5+9)%1.3-.4)<.09&&y>9.4&&y<10.9?'#8fe0e0':'#35a7b8'});
 // parterre bottom-right
 {const X=8.2,Y=1;b.top(X,X+3.5,Y,Y+3.5,-9,'#f2b48c');for(let j=0;j<3;j++)for(let i=0;i<3;i++){(i+j)&1?ball(X+.62+i*1.13,Y+.62+j*1.13,9,0,[CO,MU,CR][(i+j*2)%3]):cube(X+.25+i*1.13,Y+.25+j*1.13,.72,.72,14,['#55b59b','#3fa08e','#1f7378'])}}
 // house shadow on the ground to the back/right
 shadowPoly([P(N,-T,-9),P(N,N,-9),P(N+S[0]*.27,N-S[1]*.27,-9),P(N+S[0]*.27,-T,-9)]);
 {const h=WH+9;shadowPoly([P(-T,-T,-9),gp(-T,-T,h),gp(N,-T,h),P(N,-T,-9)])}
 flushAll();
 objs.sort((a,c)=>a[0]-c[0]);const back=objs.filter(o=>o[0]<6);back.forEach(o=>o[1]());
 const AR=[LW,RW];
 const wall=(a,z,s)=>{if(z<5)return s?'#e6c5a4':'#fff3dc';if(s)return'#e2694f';return'#ff9a76'};
 const floor=(x,y)=>x<.0?null:'#ffd9ae';
 b.shell({depth:9,floor,wall,slabL:'#c9705a',slabR:'#f2b48c',top:'#fff8ea',endL:'#ffe3c2',endR:'#c98f7e'});
 // two-tone colour block: a big offset circle on the left wall
 b.fx(0,0,N,5,WH,(a,z)=>Math.hypot((a-3)*28,(z-62)*1.08)<58?'#cf5148':null);
 b.fy(0,0,N,5,WH,(a,z)=>z<36?'#ffb48c':null);b.fx(0,0,N,5,WH,(a,z)=>null);
 // floor: large slabs, one-step contrast
 b.top(0,N,0,N,0,(x,y)=>((Math.floor(x/1.5)+Math.floor(y/1.5))&1)?'#ffd2a3':'#ffdfb9');
 // window apertures with real depth, garden colours beyond
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,zm=(Z0+Z1)/2,R=(q-p)/2*28;
  const ins=(a,z,g=0)=>s?Math.hypot((a-m)*28,(z-zm)*1.05)<R+g-1:(a>p-g/28&&a<q+g/28&&z>Z0-g&&z<Z1+g);
  b.wall(s,p-.3,q+.3,Z0-9,Z1+9,(a,z)=>{if(!ins(a,z,3))return null;if(!ins(a,z))return s?'#e6c5a4':'#fff3dc';
   if(!ins(a-.2,z-(s?3:3)))return s?'#fff8ea':'#e6c5a4';
   if(!s&&Math.abs(a-m)<.04)return'#fff3dc';if(s&&Math.abs(a-m)<.04)return'#e6c5a4';
   const X=(a-p)*28,Z=z-Z0;const h=s?10+Math.max(0,14-Math.abs(X-34)*.9):8+Math.max(0,18-Math.abs(X-14)*1.3);
   if(Z<8)return'#7fc4b0';if(Z<h)return(s?X<34:X<14)?'#3fa08e':'#1f7378';if(s&&Math.hypot(X-16,Z-30)<6||!s&&Math.hypot(X-38,Z-30)<6)return'#ffc64f';return'#ffe9c4'})}
 // crisp sun through the glass, thrown across the floor
 b.top(0,N,0,N,0,(x,y,sx,sy)=>{ // sun through left (x=0) wall: light travels +x, -y
  const t=x/.95,a=y-.12*t,z=t*34,m=(LW[0]+LW[1])/2;const R=(LW[1]-LW[0])/2*28;if(Math.hypot((a-m)*28,(z-63)*1.05)<R-1&&Math.abs(a-m)>.04)return'#fff6d6';return null});
 // wall-cast ambient step
 b.top(0,.32,0,N,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#d9574f',.28));b.top(.32,N,0,.32,0,(x,y,sx,sy)=>mix(b.g(sx,sy),'#d9574f',.28));
 // arched doorway with flush door
 {const[p,q]=DR,m=(p+q)/2,R=(q-p)/2*28;const ins=(a,z,g=0)=>{const X=Math.abs(a-m)*28;return X<R+g&&(z<88-R||Math.hypot(X,z-88+R)<R+g)};
  b.fy(0,p-.2,q+.2,0,94,(a,z)=>{if(!ins(a,z,3))return null;if(!ins(a,z))return'#fff3dc';if(!ins(a-.14,z))return'#e6c5a4';return a>q-.3&&a<q-.17&&z>38&&z<44?'#ffc64f':(a-p)*28>R+2?'#1f7378':'#26848a'})}
 objs.filter(o=>o[0]>=6).forEach(o=>o[1]());
 return b}
export const moth=b=>stand(b,{sh:'#d9574f',st:.4});
