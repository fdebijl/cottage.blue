import {Buf,mix,hash} from '../core.mjs';import {room,P} from './room.mjs';import * as A from './variants.mjs';import fs from 'fs';
const src=fs.readFileSync(new URL('round-1.mjs',import.meta.url),'utf8').split('\n');
const helpers=src.filter(l=>/^const (planks|check|herr|wains|stripes|dots|hearts)=/.test(l)).join('\n');
const {planks,wains,stripes,hearts}=new Function('mix','hash',helpers+';return{planks,wains,stripes,hearts}')(mix,hash);
const BR={wall:wains(stripes('#ffdfe2','#ffd2d9'),'#fff3ea','#fffaf4'),trim:'#fff6ee',floor:planks('#f3d2b3','#e6bb9f'),rug:'#c9b8f4',accent:'#ffc58f',door:'#b9e3d0'};
const MR={wall:wains(hearts('#e3d8fb','#f3ecff'),'#fff0ee','#fffaf4'),trim:'#fff8f4',floor:planks('#eec8b2','#dfb09f'),rug:'#ffd9a0',accent:'#a9dcc9',door:'#a9d3f5'};
const GL={B:['11110','10001','11110','10001','10001','11110'],M:['10001','11011','10101','10001','10001','10001'],1:['00100','01100','00100','00100','00100','01110'],2:['01110','10001','00010','00100','01000','11111'],3:['11110','00001','01110','00001','00001','11110'],4:['10010','10010','10010','11111','00010','00010']};
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
for(const[k,sp,R,L]of[['B','blob',BR,[['puddle',50,16],['droplet',34,14],['mochi',35,14],['aquarium',40,16]]],['M','moth',MR,[['puff',35,14],['cloak',34,13],['tall',25,10],['jelly',34,14]]]]){
 const sheet=new Buf(284,264);sheet.rect(0,0,284,264,'#fffaf4');
 L.forEach(([n,rx,ry],i)=>{const{b,shade}=room(R);shade(3.25,3.25,rx,ry,.38);const[a,c]=P(3.25,3.25),X=Math.round(a)-70,Y=Math.round(c)-118,s=A[n]();
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){let q=s.g(x,y);if(!q)continue;if(s.glass?.has(q))q=mix(b.g(X+x,Y+y),q,s.alpha);b.p(X+x,Y+y,q)}
  if(s.glow){const[g,h]=s.glow;for(let y=-34;y<=34;y++)for(let x=-34;x<=34;x++){const d=Math.hypot(x,y);if(d<34)b.tint(X+g+x,Y+h+y,'#fff2a0',d<14?.2:d<24?.14:.08)}}
  b.png(`${out}/${sp}-${i+1}-${n}.png`,3);
  const ox=2+(i&1)*142-(i&1)*2+(i&1)*0,oy=2+(i>>1)*131;for(let y=0;y<129;y++)for(let x=0;x<139;x++)sheet.p(ox+x,oy+y,b.g(X+x,Y+y));
  sheet.rect(ox+3,oy+3,17,12,'#43345f');[k,i+1].forEach((ch,j)=>GL[ch].forEach((r,y)=>[...r].forEach((v,x)=>v==='1'&&sheet.p(ox+6+j*6+x,oy+6+y,'#fffaf4'))))});
 sheet.png(`${out}/${sp}-overview.png`,5)}
