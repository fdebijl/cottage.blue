import fs from 'fs';import zlib from 'zlib';import {Buf,mix,hex} from '../core.mjs';import {P,readPng} from '../rooms/iso.mjs';import {draw} from '../rooms/storybook.mjs';import {moth,MOTHS,BODY_TYPES,PALETTES,BASE} from './moth.mjs';
const out=new URL('../../previews/round-6/',import.meta.url).pathname;fs.mkdirSync(out,{recursive:true});
if(process.argv.includes('--sizes'))for(const m of MOTHS){const s=moth(m,0);let t=0;while(!s.d.slice(t*140,t*140+140).some(Boolean))t++;console.log(m.name,'with antennae',BASE-t,'body',Math.round(BASE-m.head.y+m.head.ry+2))}
const FL=['#d9b88a','#cfab7c'];
const shade=(b,x,y,r,t=.32)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if((i/r)**2+(j/(r*.4))**2<=1)b.tint(x+i,y+j,'#5a3d3a',t)};
const put=(b,s,x,y,r)=>{shade(b,x,y,r);b.blit(s,x-69,y-BASE)};
const foot=m=>Math.round(m.mantle.p.reduce((a,p)=>Math.max(a,p[1]),0)*(1+(m.mantle.flare||0)))+5;
const cell=(b,x0,y0,w,h,k)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++)b.p(x0+x,y0+y,y>h*.62?(Math.floor((x+y*2)/22)+Math.floor((y*2-x+900)/22))&1?FL[0]:FL[1]:k&1?'#efe2c4':'#e9dab8');b.rect(x0,y0+Math.round(h*.62)-2,w,2,'#8f6743')};
{const W=136,H=122,b=new Buf(W*3+8,H*2+6);b.rect(0,0,b.w,b.h,'#4b3429');MOTHS.forEach((m,i)=>{const x=2+(i%3)*(W+2),y=2+(i/3|0)*(H+2);cell(b,x,y,W,H,i+(i/3|0));put(b,moth(m,0),x+W/2,y+H-10,foot(m))});b.png(out+'overview.png',4)}
MOTHS.forEach((m,i)=>{const W=112,H=122,b=new Buf(W*5+4,H+4);b.rect(0,0,b.w,b.h,'#4b3429');[0,45,90,135,180].forEach((d,j)=>{cell(b,2+j*W,2,W,H,1);});[0,45,90,135,180].forEach((d,j)=>put(b,moth(m,d),2+j*W+W/2,H-8,foot(m)));b.png(`${out}moth-${i+1}-${m.name}.png`,3)});
{const ps=Object.keys(PALETTES),W=94,H=112,b=new Buf(W*6+4,H*6+4);b.rect(0,0,b.w,b.h,'#4b3429');MOTHS.forEach((m,r)=>ps.forEach((p,c)=>{const x=2+c*W,y=2+r*H;cell(b,x,y,W,H,r+c)}));MOTHS.forEach((m,r)=>ps.forEach((p,c)=>put(b,moth(m,0,PALETTES[p]),2+c*W+W/2,2+r*H+H-15,Math.min(34,foot(m)))));b.png(out+'shapes-x-colours.png',3)}
{const b=draw(),M=Object.fromEntries(MOTHS.map(m=>[m.name,m]));const L=[['old',-4.1,5],['atlas',-1.35,3.9],['hawk',1.15,3.9],['ermine',3.75,5],['luna',-2.2,8.9],['pip',.15,9.4],['tiger',2.35,8.9]];
 for(const[n,d,s]of L){const[x,y]=P((s+d)/2,(s-d)/2).map(Math.round);if(n==='old'){shade(b,x,y,33);b.blit(readPng(new URL('../../docs/design/round-3/sprites/moth-s.png',import.meta.url)),x-69,y-118)}else put(b,moth(M[n],d>1?315:d<-1?45:0),x,y,foot(M[n]))}b.png(out+'lineup-in-room.png',3)}
// transparent sprites and the reference image for the locked body types
const rgba=(f,b)=>{const r=Buffer.alloc((b.w*4+1)*b.h);let o=0;for(let y=0;y<b.h;y++){o++;for(let x=0;x<b.w;x++,o+=4){const c=b.g(x,y);if(c)r.set([...hex(c),255],o)}}const ch=(t,d)=>{const q=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),k=Buffer.alloc(4);l.writeUInt32BE(d.length);k.writeUInt32BE(zlib.crc32(q)>>>0);return Buffer.concat([l,q,k])};const h=Buffer.alloc(13);h.writeUInt32BE(b.w,0);h.writeUInt32BE(b.h,4);h[8]=8;h[9]=6;fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(r,{level:9})),ch('IEND',Buffer.alloc(0))]))};
fs.mkdirSync(out+'sprites',{recursive:true});
for(const m of BODY_TYPES)['s','se','e','ne','n','nw','w','sw'].forEach((d,i)=>rgba(`${out}sprites/${m.name}-${d}.png`,moth(m,i*45)));
{const b=draw(),[luna,pip,atlas]=BODY_TYPES;for(const[m,d,s,a]of[[atlas,.2,4,0],[luna,-2.1,7,45],[pip,1.9,7.6,315]]){const[x,y]=P((s+d)/2,(s-d)/2).map(Math.round);put(b,moth(m,a),x,y,foot(m))}b.png(out+'storybook-with-moths.png',3)}
