import {Buf,Scene,P,mix,hash,vn,bay,cl,ramp,W,H,CX,CY,HW,HH,N,WH,T,LW,RW,DR,Z0,Z1,stand} from './iso.mjs';
const INK='#4b3429';
const segd=(x,y,a,b,c,d)=>{const t=cl(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2));return Math.hypot(x-a-(c-a)*t,y-b-(d-b)*t)};
const wob=(v,s)=>(vn(v/7,s*3.1,9)-.5)*1.8;
export function draw(){const b=new Scene();
 const G=['#c3bf78','#b1b169','#9ca25d','#869053'];
 b.ground(9,(x,y,sx,sy)=>{const v=vn(sx/38,sy/17,2)*.6+vn(sx/11,sy/5,5)*.4;return ramp(G,cl((v-.22)*1.35),sx,sy,.25)});
 // hatch-like tufts
 for(let i=0;i<780;i++){const x=Math.floor(hash(i,1)*W),y=Math.floor(hash(i,2)*H),k=vn(x/40,y/18,7);if(k<.42)continue;const c=k>.62?'#6f7b45':'#7f8a4e';b.line(x,y,x-1,y-3,c);b.line(x+2,y,x+2,y-4-(i&1),c);b.line(x+4,y,x+5,y-3,c)}
 // trodden dirt path + flagstones
 for(let i=0;i<9;i++){const X=4.78+(hash(i,20)-.5)*.5,Y=-.75-i*.95,[a,c]=P(X,Y,-9);b.ell(a,c+1,20,9,'#b79a68',{n:2.4})}
 for(let i=0;i<9;i++){const X=4.78+(hash(i,20)-.5)*.5,Y=-.75-i*.95,[a,c]=P(X,Y,-9);b.lay(q=>{q.ell(a,c+2,13,6,'#7d7263',{n:3});q.ell(a,c,13,6,['#e2d7bd','#cbbd9f','#ae9f86'],{n:3,noise:.7,seed:i})},INK)}
 const tree=(X,Y,s,r,seed)=>{const[a,c]=P(X,Y,-9);
  for(let j=-s*.4|0;j<s*.4;j++)for(let i=-s*1.1|0;i<s*1.1;i++)if((i/s/1.1)**2+(j/s/.4)**2<1&&((i+j*2)%5+5)%5<3)b.tint(Math.round(a+i+4),Math.round(c+j),'#5d6438',.6);
  b.lay(q=>{q.cap(a-1,c-1,a+2,c-s*1.2,6,4,['#a87f55','#86603f','#64452f']);q.cap(a,c-s*.7,a-s*.5,c-s*1.25,3,2,['#86603f','#64452f']);q.cap(a,c-s*.7,a+s*.5,c-s*1.2,3,2,['#86603f','#64452f']);q.cap(a-5,c,a-11,c+3,3,1.5,'#86603f');q.cap(a+4,c,a+11,c+2,3,1.5,'#64452f')},INK);
  b.lay(q=>{for(let k=0;k<150;k++){const t=k/150,g=hash(k,seed)*6.283,rr=Math.sqrt(hash(k,seed+1));const x=a+Math.cos(g)*rr*s*1.12,y=c-s*1.62+Math.sin(g)*rr*s*.78;const l=cl(.42+(y-(c-s*1.62))/s*.42+(x-a)/s*.2+(hash(k,seed+2)-.5)*.4);
    q.ell(x,y,4.5+hash(k,seed+3)*3,3.6+hash(k,seed+4)*2,r[Math.floor(l*3.99)])}
   for(let k=0;k<260;k++){const g=hash(k,seed+7)*6.283,rr=Math.sqrt(hash(k,seed+8)),x=Math.round(a+Math.cos(g)*rr*s*1.05),y=Math.round(c-s*1.62+Math.sin(g)*rr*s*.74);const l=(y-(c-s*1.62))/s*.6+(x-a)/s*.3;q.g(x,y)&&q.art(x,y,k&1?['aa.','.aa']:['.aa','aa.'],{a:l<0?r[hash(k,3)>.5?0:1]:r[hash(k,4)>.5?3:2]})}},INK);
  for(let k=0;k<22;k++)b.rect(Math.round(a+(hash(k,41,s)-.5)*s*3),Math.round(c+(hash(k,42,s)-.4)*s*.9),2,1,r[k&3])};
 const bush=(X,Y,s,r,berry)=>{const[a,c]=P(X,Y,-9);b.lay(q=>{for(let k=0;k<46;k++){const g=hash(k,X*7|0)*6.283,rr=Math.sqrt(hash(k,Y*5|0,3)),x=a+Math.cos(g)*rr*s*1.15,y=c-s*.55+Math.sin(g)*rr*s*.6;const l=cl(.4+(y-c+s*.55)/s*.6+(hash(k,8)-.5)*.5);q.ell(x,y,3.6,3,r[Math.floor(l*3.99)])}if(berry)for(let k=0;k<s;k++){const x=Math.round(a+(hash(k,17)-.5)*s*2),y=Math.round(c-hash(k,19)*s);if(q.g(x,y)){q.rect(x,y,2,2,berry);q.p(x,y,'#fbe9c8')}}},INK)};
 const OR=['#eab35a','#d98c3f','#bd6a35','#94492f'],RU=['#d98a5c','#bf6343','#9c4638','#732f30'],OL=['#c0bd68','#9aa152','#77854a','#566840'];
 const shroom=(x,y,s,c=['#d9694a','#bd4938','#94352f'])=>b.lay(q=>{x=Math.round(x);y=Math.round(y);q.cap(x,y,x,y-s,s*.32,s*.25,['#f3e6c8','#dcc8a2','#b79f7c']);q.ell(x,y-s,s*.95,s*.75,c,{clip:(i,j)=>j<=y-s*.85});[[-.45,-1.25],[.2,-1.5],[.5,-1.1],[-.05,-1.05]].forEach(([i,j])=>q.rect(Math.round(x+i*s),Math.round(y+j*s),s>8?3:2,s>8?2:1,'#f7ecd2'))},INK);
 const fern=(X,Y,s)=>{const[a,c]=P(X,Y,-9);b.lay(q=>{for(let k=-3;k<=3;k++){for(let t=0;t<1;t+=.07){const x=a+k*s*.33*t*1.3,y=c-Math.sin(t*2.2)*s*(1-Math.abs(k)*.16);const l=(1-t)*4+1;q.line(x-l,y+1,x,y,k<0?'#8d9c4f':'#6d7f45');q.line(x+l,y+1,x,y,k<0?'#a3ad58':'#7d8d4b')}}},INK)};
 tree(-5,-.4,36,OR,11);bush(-1.8,-6.6,13,OL);bush(-5.4,-3.7,13,OL,'#c4493c');bush(-3.4,-3.3,14,OL);tree(1.2,-6.2,38,RU,29);bush(-2.3,-4,13,OL,'#c4493c');tree(-2.6,5.6,33,OL,47);
 {const[a,c]=P(-1.2,3.7,-9);shroom(a,c,10);shroom(a-13,c+4,6);shroom(a+10,c+7,5)}
 bush(7.3,-1.9,14,OL,'#e0b24c');{const[a,c]=P(-.9,7.2,-9);shroom(a+9,c-5,6,['#e6bd6a','#cf9a48','#a87636']);shroom(a,c,9,['#e6bd6a','#cf9a48','#a87636']);shroom(a-12,c+3,5,['#e6bd6a','#cf9a48','#a87636'])}
 // wattle fence, upper right
 // stream-fed pond with reeds
 {const[a,c]=P(3.1,10.3);b.lay(q=>{for(let i=0;i<38;i++){const t=i/38*6.283,r=3.5+hash(i,30)*3.5;q.ell(a+Math.cos(t)*58,c+Math.sin(t)*26,r+1.5,r*.85,['#d8ccb2','#b5a88f','#8d816f'],{noise:.6,seed:i})}},INK);
  for(let i=0;i<38;i+=1){const t=(i+.5)/38*6.283;b.tint(Math.round(a+Math.cos(t)*58),Math.round(c+Math.sin(t)*26),INK,.7)}
  b.ell(a,c+1,54,22.5,'#4c6f6c',{n:2.2});b.ell(a+1,c+3,52,20,'#6d9288',{n:2.2});b.ell(a+4,c+7,40,13,'#86a698',{n:2.2});
  [[-22,-4,16],[6,10,20],[22,-7,12],[-10,3,9],[-34,8,10]].forEach(([i,j,l])=>{b.line(a+i,c+j,a+i+l,c+j,'#c9d6bd');b.line(a+i+3,c+j+2,a+i+l-3,c+j+2,'#4c6f6c')});
  b.lay(q=>{for(const[i,j,s]of[[-28,7,8],[24,3,8],[36,-4,6]]){q.ell(a+i,c+j,s,s*.48,['#a6ad5c','#7f8d4d']);q.line(a+i,c+j,a+i+s,c+j-2,'#6d9288')}},'#40544a');
  b.lay(q=>{for(const[i,h]of[[44,34],[49,26],[53,38],[58,22]]){q.line(a+i,c-8,a+i+2,c-8-h,'#6d7f45');q.rect(Math.round(a+i),Math.round(c-8-h),3,8,'#8a5a3a')}for(const[i,k]of[[46,-6],[51,7],[56,12]])q.line(a+i,c-8,a+i+k,c-30,'#8d9c4f')},INK)}
 // pumpkin patch
 {const X=8.3,Y=1.2;b.top(X-.1,X+3.3,Y-.1,Y+3.1,-9,(x,y,sx,sy)=>{const r=(y%.6)/.6;return r<.16?'#5f4231':r<.55?'#8b6648':hash(sx>>1,sy)>.85?'#a07a56':'#7a573e'});
  const rail=(p,q)=>b.lay(k=>{const[a,c]=P(...p,-9),[d,e]=P(...q,-9);for(const h of[5,11])k.line(a,c-h,d,e-h,'#b08a5c',2);for(let t=0;t<=1.001;t+=1/7){const x=Math.round(a+(d-a)*t),y=Math.round(c+(e-c)*t);k.rect(x,y-16,4,17,'#c9a470');k.rect(x+3,y-16,1,17,'#8f6b47');k.rect(x+1,y-17,2,1,'#c9a470')}},INK);
  rail([X-.15,Y-.15],[X+3.3,Y-.15]);rail([X-.15,Y-.15],[X-.15,Y+3.1]);
  const pk=(x,y,s)=>{const[a,c]=P(x,y,-9);b.lay(q=>{q.ell(a-s*.5,c-s*.6,s*.6,s*.7,['#efb052','#dd8a38']);q.ell(a+s*.55,c-s*.6,s*.6,s*.7,['#cf7431','#a9522c']);q.ell(a,c-s*.6,s*.55,s*.78,['#f3bd62','#e2923b','#c56d31']);q.cap(a,c-s*1.3,a+2,c-s*1.65,1.4,1,'#6d7f45');q.line(a+2,c-s*1.3,a+s*1.4,c-1,'#6d7f45')},INK)};
  pk(8.9,1.9,9);pk(9.9,1.75,7);pk(9.5,2.9,10);pk(10.6,2.4,8);pk(8.8,3.7,8);pk(10.3,3.6,7)}
 // --- shell
 const posts=[[[0,.16],[1.55,1.78],[4.22,4.45],[5.8,6]],[[0,.16],[.62,.84],[3.26,3.48],[3.86,4.08],[5.48,5.68],[5.84,6]]];
 const brace=[[4.45*28,96,5.8*28,37],[3.48*28,37,3.86*28,37]];
 const wood=(a,z,s,v,seed)=>{const g=v?vn(a*28*.9,z/13,seed):vn(a*2.2,z*.9,seed);const c=g>.66?'#a57c52':g>.36?'#8f6743':'#7a5538';return s?mix(c,'#4b3040',.2):c};
 const wall=(a,z,s,sx,sy)=>{const X=a*28;const ps=posts[s?0:1];
  if(z>93)return z<94.2?INK:wood(a,z,s,0,3);
  for(const[p,q]of ps){if(a>=p&&a<q){const e=(a-p)*28,f=(q-a)*28;return(e<1&&p>0)||(f<1&&q<6)?INK:wood(a,z,s,1,p*9|0)}}
  const rz=z+wob(X,s+1)*.5;if(rz>30&&rz<37)return rz<31.1||rz>36?INK:wood(a,z,s,0,5);
  if(s&&z>=37&&a>4.45){const d=segd(X,z,...brace[0]);if(d<3)return wood(a,z,s,0,8);if(d<4)return INK}
  if(z<=30){if(z<5)return z>4?INK:wood(a,z,s,0,12);const k=Math.floor(X/7),e=X-k*7;const c=['#93a07a','#8a9874','#9aa682','#8c9c7c'][Math.floor(hash(k,s,4)*4)];return e<1?'#5d6a50':mix(e<2.2?'#adb891':(vn(X,z/9,6)>.7?'#808e6b':c),'#4b3040',s?.18:0)}
  const v=vn(X/17,z/10,s+20)*.65+vn(X/5,z/4,s+30)*.35;let c=v>.62?'#f6e9cb':v>.4?'#eedfbd':v>.27?'#e4d2ac':'#d8c298';
  const near=ps.some(([p,q])=>a>q&&a<q+.11)||z>89;if(near)c=mix(c,'#a5815c',.35);
  if(hash(X|0,z|0,5)>.992)c='#c9b086';return s?mix(c,'#8a6a70',.2):c};
 const offs=[0,.52,1.14,1.6,2.2,2.78,3.24,3.9,4.42,5.06,5.52,6.01];
 const floor=(x,y,sx,sy)=>{const wy=y+(vn(x*2.3,y*.7,3)-.5)*.05;let r=0;while(offs[r+1]<=wy)r++;const o=hash(r,4)*2.4,L=2.7,k=Math.floor((x+o)/L),e=(x+o)%L;
  if(wy-offs[r]<.055||e<.045)return'#6d4a35';if(((e>.1&&e<.17)||(e>L-.14&&e<L-.07))&&Math.abs(wy-offs[r]-.27)<.06)return INK;
  const g=vn(x*1.8+k*9,y*17,r+2);const base=['#c99e6b','#c09261','#d1a874','#b98a5c'][Math.floor(hash(k,r,7)*4)];let c=g>.7?mix(base,'#7d5438',.28):g<.25?mix(base,'#f3d9a2',.35):base;
  if(x<.2||y<.2)c=mix(c,'#5a3d3a',.35);return c};
 const stone=(d)=>(a,z)=>{const r=Math.floor((-z)/7),o=r*.31,k=Math.floor((a+o)/.62),e=((a+o)%.62)*28,f=(-z)%7;if(e<1.2||f<1)return INK;const c=['#b3a78f','#a3967f','#c2b69c','#978b78'][Math.floor(hash(k,r,3)*4)];return mix(f<2.3?mix(c,'#fff3d6',.35):c,'#4b3040',d)};
 b.shell({depth:14,floor,wall,slabL:stone(.3),slabR:stone(.08),top:(x,y)=>{const t=x<0?y:x;return vn(t*1.5,(x<0?x:y)*40,4)>.55?'#b08a5e':'#c19b6c'},endL:(a,z)=>z<0?'#8b7f6c':vn(a*30,z/12,2)>.5?'#94704a':'#86623f',endR:(a,z)=>z<0?'#6f6559':vn(a*30,z/12,2)>.5?'#6d4d36':'#60422f'});
 const E=[[[-T,-T,WH],[N,-T,WH]],[[-T,-T,WH],[-T,N,WH]],[[0,0,WH],[N,0,WH]],[[0,0,WH],[0,N,WH]],[[-T,N,WH],[-T,N,-14]],[[0,N,WH],[0,N,0]],[[N,-T,WH],[N,-T,-14]],[[N,0,WH],[N,0,0]],[[-T,N,WH],[0,N,WH]],[[N,-T,WH],[N,0,WH]],[[0,0,0],[0,0,WH]],[[0,N,0],[N,N,0]],[[N,0,0],[N,N,0]],[[0,0,0],[N,0,0]],[[0,0,0],[0,N,0]],[[N,N,0],[N,N,-14]],[[-T,N,-14],[N,N,-14]],[[N,-T,-14],[N,N,-14]]];
 E.forEach(e=>b.ln(...e,INK));
 // windows: leaded diamonds
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,d=c=>s?mix(c,'#4b3040',.2):c;
  b.wall(s,p-.16,q+.16,Z0-5,Z1+5,(a,z)=>{const e=Math.min(a-p+.16,q+.16-a)*28,f=Math.min(z-Z0+5,Z1+5-z);return e<1||f<1?INK:d(vn(a*9,z/3,4)>.6?'#b98f5f':'#a57c50')});
  b.wall(s,p,q,Z0,Z1,(a,z,sx,sy)=>{const X=(a-p)*28,Z=z-Z0;if(X<1||Z<1||Z>41||X>(q-p)*28-1)return INK;if(Math.abs(a-m)<.055)return Math.abs(a-m)>.035?INK:d('#b98f5f');
   const D=9,u=(((X*1.25+Z)%D)+D)%D,v=(((X*1.25-Z)%D)+D)%D;if(u<1.1||v<1.1)return d('#5d5348');const k=hash(Math.floor((X*1.25+Z)/D),Math.floor((X*1.25-Z)/D+20),s+2);
   if(Z<12+Math.sin(X/7)*3)return d(k>.5?'#a9b27a':'#97a36c');return d(k>.8?'#f8edc6':k>.4?'#d9dfc0':'#c5d3bd')});
  b.wall(s,p-.26,q+.26,Z0-10,Z0-5,(a,z)=>z<Z0-9||z>Z0-6||a<p-.23||a>q+.23?INK:d('#c49b69'));}
 // sun patches as loose hatching
 {const pat=(x0,y0)=>b.top(x0,x0+2.5,y0,y0+1.9,0,(x,y,sx,sy)=>{const k=x-(y-y0)*.45-x0;if(k<0||k>1.5||Math.abs(k-.75)<.05)return null;return mix(b.g(sx,sy),'#ffe9ad',(sx+sy)%4<2?.42:.26)});pat(1.6,.75)}
 // round-topped plank door
 {const[p,q]=DR,m=(p+q)/2,R=(q-p)/2*28;const arch=(a,z,g,top)=>{const X=Math.abs(a-m)*28;return X<R+g&&(z<top-R||Math.hypot(X,(z-top+R)*1)<R+g)};
  b.wall(0,p-.3,q+.3,0,96,(a,z)=>{if(arch(a,z,0,86)){const X=(a-p)*28,k=Math.floor(X/5.4),e=X-k*5.4;if(!arch(a,z,-1,86))return INK;if(z<1)return INK;
     for(const h of[20,64])if(z>h&&z<h+5&&X<R*1.55)return z<h+1||z>h+4||X>R*1.55-1?INK:(X%7<1.6?'#a9a294':'#5f5a57');
     return e<1?'#4c3240':vn(X,z/11,k)>.68?'#8f4a3c':['#a85a45','#b2634b','#a05340'][k%3]}
    if(arch(a,z,4.6,86)){if(!arch(a,z,3.6,86))return INK;const an=z<86-R?Math.floor(z/9)*2:Math.floor(Math.atan2(z-86+R,(a-m)*28)*4);const fr=z<86-R?z%9<1:(Math.atan2(z-86+R,(a-m)*28)*4+20)%1<.12;return fr?INK:['#c9bda2','#b9ac92','#d6cbb0'][Math.floor(hash(an,3)*3)]}});
  const[a,c]=P(q-.2,0,42);b.ell(a,c,2.4,2.4,INK);b.p(a-1,c-1,'#e9cf8b');b.p(a,c,'#c79f55');
  b.wall(0,m-.09,m+.12,58,64,(a,z)=>null)}
 b.top(DR[0]-.05,DR[1]+.05,.1,.75,0,(x,y)=>{const e=Math.min(x-DR[0]+.05,DR[1]+.05-x,y-.1,.75-y);return e<.04?INK:Math.floor(x*9)&1?'#b9975f':'#a5834f'});
 return b}
export const moth=b=>stand(b,{sh:'#5a3d3a',st:.4,map:k=>mix(k,'#e8c98f',.13)});
