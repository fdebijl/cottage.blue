import {Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,N,WH,T,LW,RW,DR,stand} from '../iso.mjs';import {kit} from './kit.mjs';
const INK='#38281f',D=22;
const KN=[[[DR[0]+.575,40,17],[(RW[0]+RW[1])/2,64,24]],[[(LW[0]+LW[1])/2,64,22],[.75,74,5],[5.2,48,7]]];
export function draw(){const b=new Scene(),k=kit(b,INK,D);
 k.grass(['#a3a65c','#87914f','#6b7b44','#52653b'],'#4a5c37','#5c6e40',900,.38);
 for(let i=0;i<260;i++){const x=hash(i,3)*W|0,y=hash(i,4)*H|0;b.rect(x,y,2,1,['#b5803f','#8f5634','#c9a04f'][i%3])}
 k.path(['#b9ae94','#9d927a','#7f7663','#5d5648']);
 const FN=['#b0bb62','#86994e','#5f7a43','#43603a'],SH='#3c4a2e';
 // the neighbours: trunks running out of the top of the frame
 const trunk=(X,Y,w,seed)=>{const[a,c]=k.at(X,Y);k.shade(a+6,c+2,w*2.2,w*.8,SH,.6,0);b.lay(q=>{for(const[i,j,r]of[[-1.7,.35,.3],[1.8,.3,.32],[-.8,.7,.3],[.7,.75,.3]])q.cap(a+i*w*.4,c-6,a+i*w,c+j*w*.6,w*r,1.6,['#8a6a4a','#6d5039','#50392c']);
   for(let y=0;y<c+2;y++){const f=w*(.78+.3*Math.exp(-(c-y)/16));for(let x=-f|0;x<=f;x++){const u=x/f,r=vn(Math.asin(cl(u,-1,1))*6+seed,y/26,seed),e=Math.abs(r-.5)<.05;const l=u*.55+.4+(r-.5)*.5;q.p(a+x,y,e?'#46322a':['#a58460','#876648','#6b4d38','#4f3a2e'][cl(Math.floor(l*4),0,3)])}}
   for(let n=0;n<60;n++){const y=c-hash(n,seed)*34,x=a+(hash(n,seed+1)-.7)*w*1.5;q.g(Math.round(x),Math.round(y))&&q.ell(x,y,3,1.8,FN[n&3])}},INK)};
 trunk(-4.6,-2.4,24,5);trunk(1.4,-5.6,29,9);trunk(-3.2,4.6,20,14);
 const fr=(X,Y,s,r=FN)=>{const[a,c]=k.at(X,Y);k.shade(a+3,c+1,s*1.1,s*.35,SH,.5,0);k.fern(a,c,s,r)};
 fr(-2.6,-5.4,26);fr(-1,-6.8,20);fr(-3.5,-3,28,['#c5c76c','#9dab55','#748a49']);fr(-1.7,-4.4,26);fr(.2,-5.8,22,['#c5c76c','#9dab55','#748a49']);fr(3.2,-4.6,22);fr(-5.6,.6,22);fr(-2.4,2.4,24);fr(-1.3,5.8,18,['#c5c76c','#9dab55','#748a49']);fr(6.9,-3.4,20);
 const TAN=['#e6c07a','#c9985a','#9a6b41'];
 {const[a,c]=k.at(-1.2,3.7);k.shroom(a-4,c+6,12);k.shroom(a-19,c+10,7);k.shroom(a+9,c+11,5)}
 {const[a,c]=k.at(7.4,-1.6);k.shroom(a,c,13,TAN,0);k.shroom(a-13,c+5,7,TAN,0);k.shroom(a+12,c+6,8,TAN,0)}
 // spring
 {const w=['#3d5a52','#557a6c','#739683','#c3d3a8'];const[a,c]=k.pond(w,['#a9a38a','#857f6a','#635e50']);k.pads(a,c,[[-28,7,8],[20,3,9],[34,-4,6]],['#a3a65c','#6b7b44'],w[1]);
  b.lay(q=>{for(let n=0;n<46;n++){const t=n/46*6.283;if(hash(n,12)>.4)q.ell(a+Math.cos(t)*60,c+Math.sin(t)*27-2,5,2.4,FN[n&3])}},INK)}
 {const[a,c]=[116,334];k.fern(a,c,20,['#c5c76c','#9dab55','#748a49'])}
 // fallen log, sprouting
 {const A=[388,356],B=[506,306];k.shade(452,346,72,20,SH,.5,0);b.lay(q=>{for(let t=0;t<=1;t+=.004){const x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t;for(let j=-17;j<=17;j++){const u=j/17,r=vn(t*9,Math.asin(u)*4,3);q.p(x+j*.12,y+j,Math.abs(r-.5)<.05?'#46322a':['#a58460','#876648','#6b4d38','#4f3a2e'][cl(Math.floor((u*.5+.5+(r-.5)*.4)*4),0,3)])}}
   for(let n=0;n<90;n++){const t=hash(n,31),y=-17+hash(n,32)**2*16;q.ell(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+y,4,2.2,FN[n&3])}
   q.ell(A[0],A[1],9,17.5,'#6b4d38');q.ell(A[0],A[1],7.6,15.6,'#d2b184');for(const r of[.78,.56,.34])for(let t=0;t<6.28;t+=.05)q.p(A[0]+Math.cos(t)*7.6*r,A[1]+Math.sin(t)*15.6*r,'#a07a52');q.ell(A[0],A[1],1,2,'#7d5a3f')},INK);
  k.shroom(430,322,8);k.shroom(444,318,5);k.shroom(478,304,7,TAN,0);k.fern(478,362,22,FN);k.shroom(412,372,6,TAN,0)}
 // --- shell: one stump, hollowed out
 const grain=(X,z,s)=>{let psi=X,ring=9;for(const[ka,kz,R]of KN[s]){const dx=X-ka*28,dz=z-kz,r2=Math.max(dx*dx+dz*dz,.1);psi-=dx*Math.min(1,R*R*1.15/r2);ring=Math.min(ring,(Math.sqrt(r2)-R)/6)}return[psi,ring]};
 const inner=(a,z,s)=>{const X=a*28,[psi,ring]=grain(X,z,s);const g=vn(psi/3.1+50,z/46,s+4),h=vn(psi/9+20,z/60,s+8);let c=h>.62?'#d9b27c':h>.36?'#cba06b':'#b98c5a';if(Math.abs(g-.5)<.045)c='#8a623f';else if(g>.8)c='#e6c694';
  if(ring<.55&&ring>0)c=mix(c,'#7d5538',.45);if(z<12)c=mix(c,'#6b4a35',.35*(1-z/12)+.1);if(z<vn(X/9,s,40)*11)c=hash(X>>1,z|0)>.5?'#7c8f4c':'#647a43';return s?mix(c,'#452c3a',.24):c};
 const bark=(a,z,d,sd)=>{const r=vn(a*9+sd,z/11,sd),m=z>-6-vn(a*5,1,sd)*10;if(m&&z<0)return hash(a*14|0,z|0,3)>.45?'#8a9a52':'#6d8246';let c=Math.abs(r-.5)<.06?'#3f2d26':['#8f6d4d','#75563f','#5d4334'][Math.floor(r*2.99)];return mix(c,'#2c1e24',d)};
 const C=[2.7,2.9];
 b.shell({depth:D,wall:inner,
  floor:(x,y)=>{const dx=x-C[0],dy=y-C[1],t=Math.atan2(dy,dx),r=Math.hypot(dx,dy)*(1+(vn(Math.cos(t)*2+5,Math.sin(t)*2+5,3)-.5)*.35)+(vn(x*1.5,y*1.5,5)-.5)*.18;
   const v=r*4.3,f=v%1,n=Math.floor(v);const wide=hash(n,2);let c=['#e3c08c','#dab37c','#e9cb9a'][Math.floor(hash(n,6)*3)];if(r>2.9)c=mix(c,'#a9774a',.3);if(f<.13+wide*.12)c=wide>.6?'#a27448':'#b98a59';else if(f>.86)c=mix(c,'#fff0c8',.4);if(r<.09)c='#7d5538';
   for(const[g,l0,l1]of[[.5,.15,1.9],[2.3,.1,1.4],[-1.9,.2,2.3],[-.6,2.2,3.6],[1.5,2,3.4]]){const d=Math.atan2(Math.sin(t-g),Math.cos(t-g));if(r>l0&&r<l1&&Math.abs(d*r)<.045*(1-(r-l0)/(l1-l0))+.012)c='#6b4733'}
   const e=Math.min(x,y);if(e<.2)c=mix(c,'#452c3a',.32);if(e<.1+vn((x+y)*3,2,6)*.18&&vn(x*3,y*3,9)>.45)c=hash(x*20|0,y*20|0)>.5?'#7c8f4c':'#647a43';return c},
  slabL:(a,z)=>bark(a,z,.26,7),slabR:(a,z)=>bark(a,z,.04,3),top:'#c49a66',endL:(a,z)=>bark(a*3,z,.1,5),endR:(a,z)=>bark(a*3,z,.34,8)});
 k.edges({skip:[0,1,2,3,8,9]});
 // splintered rim, mossed over
 for(const s of[1,0]){const rim=a=>WH+2+vn(a*3.4,s+2,21)*11+vn(a*13,s,22)*5-(a>5.3?(a-5.3)*7:0);
  b.wall(s,0,6,WH-3,WH+20,(a,z)=>{const r=rim(a);if(z>r)return null;return z>r-1?INK:z>r-3?'#efd3a2':inner(a,z,s)});
  b.lay(q=>{for(let n=0;n<150;n++){const a=hash(n,91,s)*6,z=rim(a)-hash(n,92,s)**2*13;if(vn(a*1.4,s*3,17)<.42)continue;const[x,y]=s?P(0,a,z):P(a,0,z);q.ell(x,y,3.6,2.2,FN[cl(Math.floor((rim(a)-z)/4),0,3)])}},INK)}
 // roots gripping the ground
 b.lay(q=>{for(const[p,e,r]of[[[1.2,N,-6],[.7,N+1.1,-D],6],[[3.4,N,-8],[3.6,N+.9,-D],5],[[5.2,N,-6],[5,N+1.3,-D],7],[[N,4.7,-6],[N+1.2,4.6,-D],6],[[N,2.6,-8],[N+.9,2.9,-D],5],[[N,.7,-6],[N+1.1,.4,-D],6]]){const B=['#8f6d4d','#75563f','#5d4334'],[x,y]=P(...p),[u,v]=P(...e),mx=x+(u-x)*.42,my=y+(v-y)*.72;q.cap(x,y,mx,my,r,r*.75,B);q.cap(mx,my,u,v,r*.75,1.4,B);q.cap(mx,my,mx+(u-x)*.2,my+9,r*.5,1,B);q.ell(x,y-1,r,2.5,'#8a9a52')}},INK);
 // knot-hole windows
 for(const s of[1,0]){const[ka,kz,R]=KN[s][s?0:1];b.wall(s,ka-1.1,ka+1.1,kz-R-5,kz+R+5,(a,z)=>{const X=(a-ka)*28,Z=z-kz,t=Math.atan2(Z,X),w=(vn(Math.cos(t)*1.6+4,Math.sin(t)*1.6+4,s+31)-.5)*5,d=Math.hypot(X,Z*1.06)+w;if(d>R+3)return null;if(d>R+2)return INK;const dk=c=>s?mix(c,'#452c3a',.2):c;
   if(d>R-1.6)return dk(X-Z>4?'#8a623f':'#e6c694');if(d>R-2.6)return INK;if(Math.hypot(X-2,Z+2)>R-3&&X<0)return dk('#7d5538');
   const L=vn(X/5+9,z/4,s+60);if(Z<-8+Math.sin(X/5)*3)return dk(L>.5?'#8fa256':'#748a49');return dk(L>.62?'#f3f0bf':L>.4?'#dbe3a4':'#b9cc84')});
  // twig mullion + a leaf
  const[x0,y0]=s?P(0,ka+R/28*.9,kz-4):P(ka-R/28*.9,0,kz+2),[x1,y1]=s?P(0,ka-R/28*.9,kz+3):P(ka+R/28*.9,0,kz-1);const[x2,y2]=s?P(0,ka+.08,kz+R*.92):P(ka-.05,0,kz+R*.92),[x3,y3]=s?P(0,ka-.05,kz-R*.92):P(ka+.08,0,kz-R*.92);
  b.lay(q=>{q.line(x0,y0,x1,y1,'#a07a52',2);q.line(x2,y2,x3,y3,'#a07a52',2)},INK)}
 // shelf fungus, climbing
 b.lay(q=>{for(const[s,a,z,w]of[[1,5.25,44,9],[1,5.5,58,7],[1,4.95,68,5],[0,3.45,40,8],[0,3.7,54,6],[0,.35,58,6]]){const[x,y]=s?P(0,a,z):P(a,0,z);q.ell(x,y,w,w*.55,['#f0d9a6','#d8ac6c','#b07a48'],{clip:(i,j)=>j<=y+1});q.line(x-w+1,y+1,x+w-1,y+1,'#fbeecb')}},INK);
 // round door
 {const m=DR[0]+.575,R=19,zc=30,H0=60;const ins=(a,z,g=0)=>{const X=Math.abs(a-m)*28;return X<R+g&&(z<H0?X<R+g:Math.hypot(X,z-H0)<R+g)};
  b.fy(0,m-1,m+1,0,96,(a,z)=>{const X=(a-m)*28+R;if(ins(a,z)){if(!ins(a,z,-1)||z<1)return INK;for(const h of[16,56])if(z>h&&z<h+4&&X<R*1.7)return z<h+1||z>h+3?INK:'#7f8b52';const wx=X-R,wz=z-64;const d=Math.hypot(wx,wz);if(d<8)return d>6.8?INK:Math.abs(wx)<.8||Math.abs(wz)<.8?'#6b4733':'#f3e3a0';const n=Math.floor(X/6.4),e=X-n*6.4;return e<1?'#41512f':e<2?'#94a45c':vn(X,z/11,n)>.68?'#5f7443':['#75894c','#6d8147','#7c9050'][n%3]}
   if(ins(a,z,5)){if(!ins(a,z,4))return INK;const r=vn(z/4,X/9,12);return r>.6?'#8f6d4d':r>.4?'#75563f':'#5d4334'}return null});
  const[a,c]=P(m+.44,0,36);b.lay(q=>{q.ell(a,c+1,2.2,2.8,'#c9985a');q.rect(Math.round(a)-2,Math.round(c)-2,5,2,'#6b4733')},INK)}
 // canopy dapple
 b.top(.3,5.8,.3,5.8,0,(x,y,sx,sy)=>{const v=vn(x*1.7+3,y*1.7+1,77);return v>.68?mix(b.g(sx,sy),'#fff2ae',.42):v>.64&&(sx+sy)%2?mix(b.g(sx,sy),'#fff2ae',.3):null});
 return b}
export const moth=b=>stand(b,{sh:'#452c3a',st:.42,map:c=>mix(c,'#e3cf8f',.1)});
