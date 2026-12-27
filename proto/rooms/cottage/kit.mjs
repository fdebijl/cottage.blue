import {P,mix,hash,vn,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T} from '../iso.mjs';
export const POSTS=[[[0,.16],[1.55,1.78],[4.22,4.45],[5.8,6]],[[0,.16],[.62,.84],[3.26,3.48],[3.86,4.08],[5.48,5.68],[5.84,6]]];
export const segd=(x,y,a,b,c,d)=>{const t=cl(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2));return Math.hypot(x-a-(c-a)*t,y-b-(d-b)*t)};
export const world=(sx,sy,D=9)=>{const u=(sx-CX)/HW,q=(sy-CY-D)/HH;return[(u+q)/2,(q-u)/2]};
export const nearRoom=(sx,sy,m=.4)=>{const[x,y]=world(sx,sy);return x>-m&&y>-m&&x<N+m&&y<N+m};
export function kit(b,ink,D=9){const lay=(f,c=ink)=>b.lay(f,c),at=(X,Y)=>P(X,Y,-D);const k={at,
 grass(r,ta,tb,n=780,thr=.42){b.ground(D,(x,y,sx,sy)=>ramp(r,cl((vn(sx/38,sy/17,2)*.6+vn(sx/11,sy/5,5)*.4-.22)*1.35),sx,sy,.25));
  for(let i=0;i<n;i++){const x=Math.floor(hash(i,1)*W),y=Math.floor(hash(i,2)*H),v=vn(x/40,y/18,7);if(v<thr)continue;const c=v>.62?ta:tb;b.line(x,y,x-1,y-3,c);b.line(x+2,y,x+2,y-4-(i&1),c);b.line(x+4,y,x+5,y-3,c)}},
 path(r,dirt){const q=[];for(let i=0;i<9;i++)q.push([4.78+(hash(i,20)-.5)*.5,-.75-i*.95]);if(dirt)q.forEach(([X,Y])=>{const[a,c]=at(X,Y);b.ell(a,c+1,20,9,dirt,{n:2.4})});
  q.forEach(([X,Y],i)=>{const[a,c]=at(X,Y);lay(z=>{z.ell(a,c+2,13,6,r[3],{n:3});z.ell(a,c,13,6,r.slice(0,3),{n:3,noise:.7,seed:i})})})},
 shade(a,c,rx,ry,col,t=.6,hatch=1){for(let j=-ry|0;j<ry;j++)for(let i=-rx|0;i<rx;i++)if((i/rx)**2+(j/ry)**2<1&&(!hatch||((i+j*2)%5+5)%5<3))b.tint(Math.round(a+i),Math.round(c+j),col,t)},
 trunk(a,c,s,w=['#a87f55','#86603f','#64452f']){lay(q=>{q.cap(a-1,c-1,a+2,c-s*1.2,6,4,w);q.cap(a,c-s*.7,a-s*.5,c-s*1.25,3,2,w.slice(1));q.cap(a,c-s*.7,a+s*.5,c-s*1.2,3,2,w.slice(1));q.cap(a-5,c,a-11,c+3,3,1.5,w[1]);q.cap(a+4,c,a+11,c+2,3,1.5,w[2])})},
 tree(X,Y,s,r,seed,sh,o={}){const[a,c]=at(X,Y);k.shade(a+4,c,s*1.1,s*.4,sh);k.trunk(a,c,s,o.wood);
  lay(q=>{for(let n=0;n<150;n++){const g=hash(n,seed)*6.283,rr=Math.sqrt(hash(n,seed+1)),x=a+Math.cos(g)*rr*s*1.12,y=c-s*1.62+Math.sin(g)*rr*s*.78,l=cl(.42+(y-(c-s*1.62))/s*.42+(x-a)/s*.2+(hash(n,seed+2)-.5)*.4);q.ell(x,y,4.5+hash(n,seed+3)*3,3.6+hash(n,seed+4)*2,r[Math.floor(l*3.99)])}
   for(let n=0;n<260;n++){const g=hash(n,seed+7)*6.283,rr=Math.sqrt(hash(n,seed+8)),x=Math.round(a+Math.cos(g)*rr*s*1.05),y=Math.round(c-s*1.62+Math.sin(g)*rr*s*.74),l=(y-(c-s*1.62))/s*.6+(x-a)/s*.3;q.g(x,y)&&q.art(x,y,o.leaf||(n&1?['aa.','.aa']:['.aa','aa.']),{a:l<0?r[hash(n,3)>.5?0:1]:r[hash(n,4)>.5?3:2]})}
   if(o.fruit)for(let n=0;n<22;n++){const g=hash(n,seed+12)*6.283,rr=Math.sqrt(hash(n,seed+13))*.85,x=Math.round(a+Math.cos(g)*rr*s),y=Math.round(c-s*1.6+Math.sin(g)*rr*s*.7);q.ell(x,y,2,2,o.fruit)}});
  for(let n=0;n<(o.fall??22);n++)b.rect(Math.round(a+(hash(n,41,s)-.5)*s*3.2),Math.round(c+(hash(n,42,s)-.4)*s),2,1,r[n&3])},
 bush(X,Y,s,r,berry){const[a,c]=at(X,Y);lay(q=>{for(let n=0;n<46;n++){const g=hash(n,X*7|0)*6.283,rr=Math.sqrt(hash(n,Y*5|0,3)),x=a+Math.cos(g)*rr*s*1.15,y=c-s*.55+Math.sin(g)*rr*s*.6,l=cl(.4+(y-c+s*.55)/s*.6+(hash(n,8)-.5)*.5);q.ell(x,y,3.6,3,r[Math.floor(l*3.99)])}if(berry)for(let n=0;n<s*1.4;n++){const x=Math.round(a+(hash(n,17)-.5)*s*2),y=Math.round(c-hash(n,19)*s);if(q.g(x,y)){q.rect(x,y,2,2,berry);q.p(x,y,'#fff6e4')}}})},
 shroom(x,y,s,c=['#d9694a','#bd4938','#94352f'],dots=1){x=Math.round(x);y=Math.round(y);lay(q=>{q.cap(x,y,x,y-s,s*.32,s*.25,['#f3e6c8','#dcc8a2','#b79f7c']);q.ell(x,y-s,s*.95,s*.75,c,{clip:(i,j)=>j<=y-s*.85});if(dots)[[-.45,-1.25],[.2,-1.5],[.5,-1.1],[-.05,-1.05]].forEach(([i,j])=>q.rect(Math.round(x+i*s),Math.round(y+j*s),s>8?3:2,s>8?2:1,'#f7ecd2'))})},
 fern(x,y,s,r){lay(q=>{for(const[g,l]of[[-2.75,.8],[-.4,.8],[-2.35,.95],[-.8,.95],[-1.95,1],[-1.2,1],[-1.57,1.05]]){for(let t=.08;t<1;t+=.045){const px=x+Math.cos(g)*s*l*t*1.15,py=y+Math.sin(g)*s*l*t+t*t*s*.42,w=(1-t)*s*.2+1;const c=r[g<-1.6?(t>.6?0:1):(t>.6?1:2)];q.line(px,py,px-w*.7,py+w*.55,c);q.line(px,py,px+w*.7,py+w*.55,c)}}})},
 rail(p,q,c=['#c9a470','#b08a5c','#8f6b47'],h=17){const[a,d]=at(...p),[e,f]=at(...q);lay(z=>{for(const g of[5,11])z.line(a,d-g,e,f-g,c[1],2);for(let t=0;t<=1.001;t+=1/7){const x=Math.round(a+(e-a)*t),y=Math.round(d+(f-d)*t);z.rect(x,y-h+1,4,h,c[0]);z.rect(x+3,y-h+1,1,h,c[2]);z.rect(x+1,y-h,2,1,c[0])}})},
 pond(w,st,o={}){const[a,c]=P(3.1,10.3);lay(q=>{for(let i=0;i<38;i++){const t=i/38*6.283,r=3.5+hash(i,30)*3.5;q.ell(a+Math.cos(t)*58,c+Math.sin(t)*26,r+1.5,r*.85,st,{noise:.6,seed:i})}});
  b.ell(a,c+1,54,22.5,w[0],{n:2.2});b.ell(a+1,c+3,52,20,w[1],{n:2.2});b.ell(a+4,c+7,40,13,w[2],{n:2.2});if(o.still)return[a,c];
  [[-22,-4,16],[6,10,20],[22,-7,12],[-10,3,9],[-34,8,10]].forEach(([i,j,l])=>{b.line(a+i,c+j,a+i+l,c+j,w[3]);b.line(a+i+3,c+j+2,a+i+l-3,c+j+2,w[0])});return[a,c]},
 pads(a,c,L,g,wtr){lay(q=>{for(const[i,j,s]of L){q.ell(a+i,c+j,s,s*.48,g);q.line(a+i,c+j,a+i+s,c+j-2,wtr)}})},
 reeds(a,c,L,g=['#6d7f45','#8d9c4f','#8a5a3a']){lay(q=>{for(const[i,h]of L){q.line(a+i,c,a+i+2,c-h,g[0]);q.rect(Math.round(a+i),Math.round(c-h),3,8,g[2])}for(const[i,d]of[[2,-6],[7,7],[12,12]])q.line(a+L[0][0]+i,c,a+L[0][0]+i+d,c-22,g[1])})},
 duck(x,y,d=1,c=['#fffaf0','#ece0cf','#c8b8a8']){lay(q=>{q.ell(x,y,8,4.6,c);q.cap(x-d*7,y-2,x-d*9,y-4,2,1,c[1]);q.cap(x+d*5,y-2,x+d*6,y-7,2.4,2.4,c[0]);q.ell(x+d*6.5,y-8,3.4,3.2,c);q.rect(Math.round(x+d*9.5)-(d<0?2:0),Math.round(y-8),3,2,'#e8a04a')});b.p(x+d*7,y-9,ink);b.line(x-9,y+5,x+9,y+5,'#ffffff')},
 foxglove(x,y,h,c,g='#6f8a52'){lay(q=>{q.line(x,y,x,y-h,g,2);q.ell(x-3,y-2,4,1.8,g);q.ell(x+4,y-1,4,1.8,g);for(let j=0;j<h*.62;j+=3){const w=1+j/h*3.4;q.rect(Math.round(x-w),Math.round(y-h+j),Math.round(w)+1,2,c[0]);q.rect(Math.round(x+1),Math.round(y-h+j+1),Math.round(w)+1,2,c[1])}})},
 blooms(x,y,h,c,g='#6f8a52'){b.line(x,y,x,y-h,g);b.p(x-1,y-3,g);b.p(x+1,y-4,g);b.p(x+2,y-5,g);b.art(Math.round(x)-1,Math.round(y-h)-1,['.c.','cwc','.c.'],{c,w:'#fff3cf'})},
 rock(X,Y,s,r){const[a,c]=at(X,Y);lay(q=>{q.ell(a,c-s*.4,s,s*.65,r,{n:2.6,noise:.4,seed:X*5|0});q.ell(a+s*.8,c-s*.15,s*.5,s*.35,r,{n:2.6})})},
 edges(o={}){const E=[[[-T,-T,WH],[N,-T,WH]],[[-T,-T,WH],[-T,N,WH]],[[0,0,WH],[N,0,WH]],[[0,0,WH],[0,N,WH]],[[-T,N,WH],[-T,N,-D]],[[0,N,WH],[0,N,0]],[[N,-T,WH],[N,-T,-D]],[[N,0,WH],[N,0,0]],[[-T,N,WH],[0,N,WH]],[[N,-T,WH],[N,0,WH]],[[0,0,0],[0,0,WH]],[[0,N,0],[N,N,0]],[[N,0,0],[N,N,0]],[[0,0,0],[N,0,0]],[[0,0,0],[0,N,0]],[[N,N,0],[N,N,-D]],[[-T,N,-D],[N,N,-D]],[[N,-T,-D],[N,N,-D]]];
  E.forEach((e,i)=>o.skip?.includes(i)||b.ln(...e,ink))},
 vine(s,a0,a1,g,fl,o={}){ // foliage spilling over the wall top, s: 0 right wall, 1 left
  const pt=(a,z)=>s?P(0,a,z):P(a,0,z);lay(q=>{for(let n=0;n<(o.n||130);n++){const t=hash(n,81,s),a=a0+(a1-a0)*t,prof=.35+.65*vn(a*2.4,s*5,33),z=WH+5-hash(n,82,s)**1.6*(o.drop||30)*prof;const[x,y]=pt(a,z);const l=cl(.25+(WH-z)/40+(hash(n,83)-.5)*.5);q.ell(x,y,3.4,2.7,g[Math.floor(l*3.99)])}
   if(fl)for(let n=0;n<(o.f||26);n++){const a=a0+(a1-a0)*hash(n,85,s),prof=.35+.65*vn(a*2.4,s*5,33),z=WH+4-hash(n,86,s)*(o.drop||30)*.8*prof;const[x,y]=pt(a,z);const X=Math.round(x),Y=Math.round(y);q.ell(X,Y,2.8,2.6,fl);q.p(X,Y,fl[fl.length-1])}})}};
 return k}
