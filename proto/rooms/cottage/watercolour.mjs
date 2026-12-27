import {Buf,Scene,P,mix,hash,hex,vn,cl,W,H,CX,CY,N,WH,T,LW,RW,DR,Z0,Z1,stand} from '../iso.mjs';import {kit,POSTS} from './kit.mjs';
const KEY='#010203',PAPER='#fcf7ea',D=12;
// Painted twice: once as flat washes, once with a key-coloured outline that becomes the pencil drawing.
function scene(ink){const b=new Scene(),k=kit(b,ink,D),I=c=>ink||c;
 b.ground(D,(x,y,sx,sy)=>{const v=vn(sx/62,sy/30,2);return v>.6?'#a3b56a':v>.36?'#bcc67c':'#d3cf8a'});
 k.path(['#d9cbb4','#c9b89f','#c9b89f','#b3a08c'],'#d6bd88');
 const OC=['#ecc062','#dfa045','#cc7f3c','#ad5f3c'],SG=['#b3c67a','#93ad64','#748f56','#587450'],RO=['#eab0a2','#d98a82','#bf6769','#97495a'];
 k.tree(-5,-.4,36,OC,11,'#7f9155',{fall:0});k.bush(-5.4,-3.7,13,SG,'#c8505a');k.bush(-3.4,-3.3,14,SG);k.tree(1.2,-6.2,38,RO,29,'#7f9155',{fall:0});k.bush(-2.3,-4,13,SG,'#e3a24a');k.tree(-2.6,5.6,33,SG,47,'#7f9155',{fall:0});k.bush(-1.8,-6.6,13,SG);k.bush(7.3,-1.9,14,SG,'#c8505a');
 {const[a,c]=k.at(-1.1,3.9);k.shroom(a,c,11);k.shroom(a-15,c+4,7);k.shroom(a+11,c+7,6)}
 {const w=['#5f8fa3','#7fadb8','#a0c6c8','#e6f1ea'];const[a,c]=k.pond(w,['#d9cdbb','#bcae9e','#978b84']);k.pads(a,c,[[-26,8,8],[16,10,7]],['#a9bd6c','#7f9b58'],w[1]);k.reeds(a,c-8,[[44,34],[49,26],[53,38]],['#7f8f4e','#a3b56a','#96603f'])}
 {const[a,c]=[414,322];for(let i=0;i<30;i++){const x=a+(hash(i,1)-.5)*112,y=c+(hash(i,2)-.35)*52,h=15+hash(i,3)*13,q=['#d8606a','#e7a045','#7f86c4','#c884b4','#d8606a'][i%5];b.line(x,y,x+(i%3)-1,y-h,'#7f9b58',2);b.lay(z=>{z.ell(x-3,y-5,4,1.8,'#8fa95f');z.ell(x+4,y-8,4,1.8,'#8fa95f');z.ell(x-2,y-h,4.6,3.8,q);z.ell(x+3,y-h-1,3.8,3.4,mix(q,'#ffffff',.28));z.ell(x+.5,y-h,1.8,1.5,'#6a4a50')},ink)}}
 // --- shell
 const beam=s=>s?'#94694c':'#b0835a';
 const wall=(a,z,s)=>{const X=a*28;if(z>93)return z<94.2?I(beam(s)):beam(s);for(const[p,q]of POSTS[s?0:1])if(a>=p&&a<q){const e=(a-p)*28,f=(q-a)*28;return(e<1&&p>0)||(f<1&&q<6)?I(beam(s)):beam(s)}
  if(z>30&&z<36)return z<31.1||z>35?I(beam(s)):beam(s);if(z<=30){const n=Math.floor(X/10),e=X-n*10;return e<1?I('#7d9a94'):mix(['#93b0a6','#8aa8a0','#9db8aa'][n%3],'#4f5f7a',s?.28:0)}
  const v=cl(vn(X/26,z/22,s+4)*1.3-.15);return mix(mix('#f3d9a0','#efbfa4',v),'#7a6a86',s?.22:0)};
 const offs=[0,.62,1.3,1.86,2.5,3.2,3.8,4.46,5.1,5.6,6.01];
 b.shell({depth:D,wall,floor:(x,y)=>{let r=0;while(offs[r+1]<=y)r++;const o=hash(r,4)*2.4,n=Math.floor((x+o)/2.9),e=(x+o)%2.9;if(y-offs[r]<.05||e<.045)return I('#c08f62');return mix(['#d9a873','#cf9a66','#e2b583'][Math.floor(hash(n,r,7)*3)],'#7a5a68',Math.min(x,y)<.24?.26:0)},
  slabL:(a,z)=>(a%.8)*28<1.2||(-z)%6<1&&z<-2?I('#94888a'):'#94888a',slabR:(a,z)=>(a%.8)*28<1.2||(-z)%6<1&&z<-2?I('#b3a69a'):'#b3a69a',top:'#c79a6c',endL:'#a87d58',endR:'#7d5a48'});
 if(ink)k.edges();
 // painted climbers on the plaster
 const climb=(s,a0,z0,h,ln,q)=>{const pt=(a,z)=>s?P(0,a,z):P(a,0,z);b.lay(z=>{let p=null;for(let t=0;t<=1;t+=.03){const c=pt(a0+Math.sin(t*4+a0)*ln,z0+t*h);if(p)z.line(...p,...c,'#6f8a58');p=c}},false);
  b.lay(z=>{for(let i=0;i<9;i++){const t=.06+i*.105,d=i&1?1:-1,c=pt(a0+Math.sin(t*4+a0)*ln+d*.12,z0+t*h+2);z.ell(c[0],c[1],4,2.4,i%3?'#8fa95f':'#6f8a58')}for(const t of[.45,.72,1]){const c=pt(a0+Math.sin(t*4+a0)*ln+(t<.9?.1:0),z0+t*h+1);z.ell(...c,3.6,3.4,q);z.ell(...c,1.3,1.2,'#f3dc8a')}},ink)};
 climb(1,.85,37,48,.18,'#d8606a');climb(1,1.28,37,34,.08,'#7f86c4');climb(1,4.8,37,42,.12,'#7f86c4');climb(1,5.4,37,50,.16,'#d8606a');climb(0,.4,37,46,.06,'#d8606a');climb(0,3.68,37,48,.06,'#7f86c4');
 for(const s of[1,0]){const[p,q]=s?LW:RW,m=(p+q)/2,w=(q-p)*28;b.wall(s,p-.17,q+.17,Z0-5,Z1+5,(a,z)=>{const e=Math.min(a-p+.17,q+.17-a)*28,f=Math.min(z-Z0+5,Z1+5-z);return e<1||f<1?I(beam(s)):s?'#a87d58':'#c79a6c'});
  b.wall(s,p,q,Z0,Z1,(a,z)=>{const X=(a-p)*28,Z=z-Z0;if(X<1||Z<1||Z>41||X>w-1)return I('#7fadb8');if(Math.abs(a-m)<.05||Math.abs(Z-24)<1.1)return s?'#a87d58':'#c79a6c';const hl=13+Math.sin(X/8+s*2)*5;return Z<hl?(Z<hl-7?'#93ad64':'#b3c67a'):vn(X/9,Z/6,s+3)>.58?'#f4f3e6':'#8fc0cf'});
  b.wall(s,p-.26,q+.26,Z0-10,Z0-5,(a,z)=>z<Z0-9||z>Z0-6||a<p-.23||a>q+.23?I(beam(s)):s?'#a87d58':'#c79a6c')}
 {const[p,q]=DR,m=(p+q)/2,R=(q-p)/2*28;const ar=(a,z,g=0)=>{const X=Math.abs(a-m)*28;return X<R+g&&(z<86-R||Math.hypot(X,z-86+R)<R+g)};b.fy(0,p-.3,q+.3,0,94,(a,z)=>{if(ar(a,z)){const X=(a-p)*28,n=Math.floor(X/6.4),e=X-n*6.4;if(!ar(a,z,-1)||z<1||e<1)return I('#a34a52');return['#c4636a','#b8565f','#cd7273'][n%3]}if(ar(a,z,5))return ar(a,z,4)?'#c79a6c':I('#c79a6c');return null});const[a,c]=P(q-.2,0,40);b.lay(z=>z.ell(a,c,2.4,2.4,'#ecc062'),ink)}
 b.top(1.7,4.3,.75,2.65,0,(x,y,sx,sy)=>{const q=x-(y-.75)*.45-1.7;return q<0||q>1.5||Math.abs(q-.75)<.06?null:b.g(sx,sy)===KEY?null:'#f6e3a6'});
 return b}
const far=(a,b)=>{a=hex(a);b=hex(b);return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])>44};
const inside=(x,y)=>x>80&&x<431&&y>Math.abs(x-256)/2+48&&y<342-Math.abs(x-256)/2;
const rn=(x,y,s,seed)=>vn((x*.83+y*.62+vn(x/11,y/11,seed+5)*9)/s,(y*.95-x*.44+vn(x/11,y/11,seed+6)*9)/s,seed);
export function wash(F,K){const o=new Buf(W,H);
 const S=(x,y)=>F.g(cl(x,0,W-1),cl(y,0,H-1));const paper=(x,y)=>{const h=vn(x/2.2,y/2.2,90)*.6+hash(x,y,91)*.4;return h>.66?'#fffcf3':h<.34?'#f3ecdb':PAPER};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=x+Math.round((vn(x/9,y/9,71)-.5)*3.4),Y=y+Math.round((vn(x/9,y/9,72)-.5)*3.4),c=S(X,Y);const in_=inside(x,y);
  const v=in_?0:((Math.abs(x-256)/252)**5+(Math.abs(y-192)/190)**5)+(vn(x/26,y/22,73)-.5)*.75+(vn(x/7,y/7,74)-.5)*.16;
  if(v>.92){const sp=hash(x>>1,y>>1,75)>.9975;o.p(x,y,sp?mix(PAPER,c,.7):paper(x,y));continue}
  const e=far(c,S(X+1,Y))||far(c,S(X-1,Y))||far(c,S(X,Y+1))||far(c,S(X,Y-1));
  if(e&&rn(x,y,12,76)>.8){o.p(x,y,paper(x,y));continue}
  let w=.74+(rn(x,y,30,77)-.5)*.7+(vn(x/10,y/8,78)-.5)*.22+(e?.24:0)+(v>.8?.3:v>.72?-.12:0);
  const bl=rn(x,y,19,79);if(bl>.78)w-=.17;else if(bl>.745)w+=.13;const g=vn(x/2.2,y/2.2,90)*.6+hash(x,y,91)*.4;w+=g<.36?.12:g>.66?-.12:0;
  w=Math.round(cl(w,.22,1.24)*9)/9;o.p(x,y,w<=1?mix(PAPER,c,w):mix(c,'#5a4a68',(w-1)*.9))}
 // pencil, slightly off-register and lifting off the paper
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(K.g(x,y)===KEY){const p=vn(x/11,y/11,81);if(p<.3&&hash(x,y,82)>.25)continue;const v=inside(x,y)?0:((Math.abs(x-256)/252)**5+(Math.abs(y-192)/190)**5);if(v>1.05)continue;const g=vn(x/2.2,y/2.2,90)*.6+hash(x,y,91)*.4;o.tint(x,y,'#4a4048',g>.62?.34:p>.6?.8:.6)}
 return o}
export const draw=()=>wash(scene(false),scene(KEY));
export const moth=b=>stand(b,{sh:'#6a5a78',st:.34,map:(c,i,j)=>{const g=vn(i/2.2,j/2.2,90)*.6+hash(i,j,91)*.4,w=(vn(i/13,j/11,77)-.5)*.5;return mix(c,PAPER,cl(.1+w+(g>.62?.12:0),0,.42))}});
