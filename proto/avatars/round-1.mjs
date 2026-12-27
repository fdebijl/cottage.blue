import {mix,hash} from '../core.mjs';import {room,P} from './room.mjs';import * as A from './avatars.mjs';import fs from 'fs';
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const planks=(a,c)=>(x,y,sx,sy)=>{const r=Math.floor(y/.5),o=(r*1.7)%3,k=Math.floor((x+o)/2),e=(y%.5)<.045||((x+o)%2)<.035;return e?mix(a,'#8b6a90',.35):mix(a,c,hash(k,r,2)*.8)};
const check=(a,c)=>(x,y)=>{const e=x%1<.035||y%1<.035;return e?mix(a,'#8b7ab8',.2):((Math.floor(x)+Math.floor(y))&1?a:c)};
const herr=(a,c)=>(x,y)=>{const i=Math.floor(x*2),j=Math.floor(y*2),h=(i+j)&1,e=h?(y*2%1)*2%1<.12:(x*2%1)*2%1<.12;return e?mix(c,'#8b6a90',.2):h?a:c};
const wains=(up,lo,trim)=>(a,z,l)=>z<34?((a*28|0)%9===0?mix(lo,'#8b7ab8',.15):lo):z<37?trim:up(a,z,l);
const stripes=(a,c)=>(u)=>Math.floor(u*4)&1?a:c;
const dots=(a,c)=>(u,z)=>{const X=Math.floor(u*28),Z=Math.floor(z),r=Math.floor(Z/12),x=(X+(r&1)*7)%14,q=Z%12;return(q===5||q===6)&&x>5&&x<9||(q===4||q===7)&&x===7?c:a};
const hearts=(a,c)=>(u,z)=>{const X=Math.floor(u*28),Z=Math.floor(z),r=Math.floor(Z/14),x=(X+(r&1)*8)%16,q=Z%14;const R=['...x...','..xxx..','.xxxxx.','.xx.xx.'][q-4];return R&&R[x-4]==='x'?c:a};
const V={
 'avatar-1-blob':{av:A.blob,sh:[42,17],wall:wains(stripes('#ffdfe2','#ffd2d9'),'#fff3ea','#fffaf4'),trim:'#fff6ee',floor:planks('#f3d2b3','#e6bb9f'),rug:'#c9b8f4',accent:'#ffc58f',door:'#b9e3d0'},
 'avatar-2-humanoid':{av:A.human,sh:[27,11],wall:wains(dots('#cfeee3','#f4fff8'),'#fff6e6','#fffaf4'),trim:'#fff8ee',floor:herr('#f0cdb0','#e6bd9f'),rug:'#ffc3cc',accent:'#ffe09a',door:'#ffc9b5'},
 'avatar-3-stick-figure':{av:A.stick,sh:[27,10],wall:wains(stripes('#d3e6fb','#c5dcf7'),'#f3f0ff','#fffaf4'),trim:'#fbf8ff',floor:check('#fff2e6','#f3cfd6'),rug:'#b5e5cf',accent:'#c9b6f5',door:'#ffe2a6'},
 'avatar-4-moth':{av:A.moth,sh:[30,12],glow:1,wall:wains(hearts('#e3d8fb','#f3ecff'),'#fff0ee','#fffaf4'),trim:'#fff8f4',floor:planks('#eec8b2','#dfb09f'),rug:'#ffd9a0',accent:'#a9dcc9',door:'#a9d3f5'}};
for(const[n,v]of Object.entries(V)){const{b,shade}=room(v);shade(3.25,3.25,...v.sh,.38);const[a,c]=P(3.25,3.25);const X=Math.round(a)-70,Y=Math.round(c)-118;b.blit(v.av(),X,Y);
 if(v.glow)for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){const d=Math.hypot(i,j);if(d<24)b.tint(X+98+i,Y+102+j,'#ffefa0',d<13?.22:.13)}
 b.png(`${out}/${n}.png`,3);}
