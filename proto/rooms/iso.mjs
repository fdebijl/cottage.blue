import zlib from 'zlib';import fs from 'fs';
import {Buf,mix,hash,hex} from '../core.mjs';
export {Buf,mix,hash,hex};
export const W=512,H=384,CX=256,CY=158,HW=28,HH=14,N=6,WH=104,T=.22;
export const LW=[2.1,3.9],RW=[1.15,2.95],DR=[4.2,5.35],Z0=42,Z1=84;
export const P=(x,y,z=0)=>[CX+(x-y)*HW,CY+(x+y)*HH-z];
const B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export const bay=(x,y)=>(B4[(y&3)*4+(x&3)]+.5)/16;
export const vn=(x,y,s=1)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (hash(i,j,s)*(1-u)+hash(i+1,j,s)*u)*(1-v)+(hash(i,j+1,s)*(1-u)+hash(i+1,j+1,s)*u)*v};
export const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ramp=(r,t,sx,sy,d=.8)=>r[cl(Math.floor(t*r.length+(bay(sx,sy)-.5)*d),0,r.length-1)];
export class Scene extends Buf{
 constructor(){super(W,H)}
 scan(pts,f){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const a=cl(Math.floor(Math.min(...xs))-1,0,W),b=cl(Math.ceil(Math.max(...xs))+1,0,W),c=cl(Math.floor(Math.min(...ys))-1,0,H),d=cl(Math.ceil(Math.max(...ys))+1,0,H);
  for(let sy=c;sy<d;sy++)for(let sx=a;sx<b;sx++)f(sx,sy,(sx+.5-CX)/HW,sy+.5-CY)}
 put(c,a,b,sx,sy){const v=typeof c==='function'?c(a,b,sx,sy):c;if(v)this.p(sx,sy,v)}
 ground(z,c){this.scan([[0,0],[W,H]],(sx,sy,u,w)=>{const q=(w+z)/HH;this.put(c,(u+q)/2,(q-u)/2,sx,sy)})}
 top(x0,x1,y0,y1,z,c){this.scan([P(x0,y0,z),P(x1,y0,z),P(x0,y1,z),P(x1,y1,z)],(sx,sy,u,w)=>{const q=(w+z)/HH,x=(u+q)/2,y=(q-u)/2;if(x>=x0&&x<x1&&y>=y0&&y<y1)this.put(c,x,y,sx,sy)})}
 fx(x,y0,y1,z0,z1,c){this.scan([P(x,y0,z0),P(x,y1,z0),P(x,y0,z1),P(x,y1,z1)],(sx,sy,u,w)=>{const y=x-u,z=(x+y)*HH-w;if(y>=y0&&y<y1&&z>=z0&&z<z1)this.put(c,y,z,sx,sy)})}
 fy(y,x0,x1,z0,z1,c){this.scan([P(x0,y,z0),P(x1,y,z0),P(x0,y,z1),P(x1,y,z1)],(sx,sy,u,w)=>{const x=u+y,z=(x+y)*HH-w;if(x>=x0&&x<x1&&z>=z0&&z<z1)this.put(c,x,z,sx,sy)})}
 // wall(side): side 0 = right wall (y=0), 1 = left wall (x=0)
 wall(s,a0,a1,z0,z1,c){s?this.fx(0,a0,a1,z0,z1,c):this.fy(0,a0,a1,z0,z1,c)}
 ln(p,q,c,t){this.line(...P(...p),...P(...q),c,t)}
 lay(f,o){const q=new Scene();f(q);if(o)q.outline(typeof o==='string'?o:undefined);this.blit(q,0,0)}
 shell(m){ // m: slabL slabR depth floor wall top endL endR
  const D=m.depth||9;
  this.fx(N,-T,N,-D,0,m.slabL);this.fy(N,-T,N,-D,0,m.slabR);
  this.top(0,N,0,N,0,m.floor);
  this.fx(0,0,N,0,WH,(a,z,x,y)=>m.wall(a,z,1,x,y));this.fy(0,0,N,0,WH,(a,z,x,y)=>m.wall(a,z,0,x,y));
  this.top(-T,0,-T,N,WH,m.top);this.top(-T,N,-T,0,WH,m.top);
  this.fy(N,-T,0,-D,WH,m.endL);this.fx(N,-T,0,-D,WH,m.endR)}
}
export function readPng(f){const d=fs.readFileSync(f);let o=8,w,h,id=[];while(o<d.length){const l=d.readUInt32BE(o),t=d.toString('latin1',o+4,o+8),c=d.subarray(o+8,o+8+l);if(t==='IHDR'){w=c.readUInt32BE(0);h=c.readUInt32BE(4)}if(t==='IDAT')id.push(c);o+=12+l}
 const r=zlib.inflateSync(Buffer.concat(id)),n=w*4,px=Buffer.alloc(n*h);for(let y=0;y<h;y++){const ft=r[y*(n+1)];for(let i=0;i<n;i++){const v=r[y*(n+1)+1+i],a=i>3?px[y*n+i-4]:0,b=y?px[(y-1)*n+i]:0,c=i>3&&y?px[(y-1)*n+i-4]:0;let p=0;if(ft===1)p=a;if(ft===2)p=b;if(ft===3)p=(a+b)>>1;if(ft===4){const q=a+b-c,x=Math.abs(q-a),z=Math.abs(q-b),k=Math.abs(q-c);p=x<=z&&x<=k?a:z<=k?b:c}px[y*n+i]=v+p}}
 const b=new Buf(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(px[i+3]>127)b.p(x,y,'#'+[0,1,2].map(k=>px[i+k].toString(16).padStart(2,'0')).join(''))}return b}
export const MOTH=new URL('../../docs/design/round-3/sprites/moth-se.png',import.meta.url);
export function stand(b,o={}){const m=readPng(o.sprite||MOTH),[a,c]=P(...(o.at||[3.2,3.2]));const X=Math.round(a)-70,Y=Math.round(c)-118;
 if(o.shadow!==0)for(let j=-13;j<=13;j++)for(let i=-32;i<=32;i++)if((i/32)**2+(j/13)**2<=1)b.tint(Math.round(a)+i,Math.round(c)+j,o.sh||'#6a5a98',o.st||.35);
 for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){let k=m.g(i,j);if(k){if(o.map)k=o.map(k,i,j,X+i,Y+j);k&&b.p(X+i,Y+j,k)}}return b}
