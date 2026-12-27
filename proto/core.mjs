import zlib from 'zlib'; import fs from 'fs';
export const hex=h=>{if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))};
export const mix=(a,b,t)=>{a=hex(a);b=hex(b);return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('')};
export const hash=(x,y,s=0)=>{let h=(x*374761393+y*668265263+s*982451653)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
export class Buf{
 constructor(w,h){this.w=w;this.h=h;this.d=new Array(w*h).fill(null)}
 p(x,y,c){x=Math.round(x);y=Math.round(y);if(c&&x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=c}
 g(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.d[y*this.w+x]:null}
 tint(x,y,c,t){const o=this.g(x,y);if(o)this.p(x,y,mix(o,c,t))}
 rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.p(x+i,y+j,c)}
 line(x0,y0,x1,y1,c,t=1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);
  const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;
  for(;;){for(let a=0;a<t;a++)for(let b=0;b<t;b++)this.p(x0+a,y0+b,c);if(x0===x1&&y0===y1)break;const q=2*e;if(q>=dy){e+=dy;x0+=sx}if(q<=dx){e+=dx;y0+=sy}}}
 poly(pts,c){const f=typeof c==='function'?c:()=>c;const ys=pts.map(p=>p[1]),xs=pts.map(p=>p[0]);
  for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++)for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++){
   let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[a,b]=pts[i],[u,v]=pts[j];if((b>y+.01)!==(v>y+.01)&&x<(u-a)*(y+.01-b)/(v-b)+a)ins=!ins}
   if(ins)this.p(x,y,f(x,y))}}
 // ramp: light -> dark
 ell(cx,cy,rx,ry,ramp,o={}){const n=o.n||2;if(typeof ramp==='string')ramp=[ramp];
  for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){
   const nx=(x-cx)/rx,ny=(y-cy)/ry,r=Math.abs(nx)**n+Math.abs(ny)**n;if(r>1||(rx>2.5&&Math.abs(nx)>.999)||(ry>2.5&&Math.abs(ny)>.999))continue;if(o.clip&&!o.clip(x,y))continue;
   const nz=Math.sqrt(Math.max(0,1-Math.min(1,nx*nx+ny*ny)));let l=-.5*nx-.65*ny+.57*nz;
   if(o.noise)l+=(hash(x>>1,y>>1,o.seed||1)-.5)*o.noise;
   const i=Math.max(0,Math.min(ramp.length-1,Math.floor((.95-l)/1.5*ramp.length)));this.p(x,y,ramp[i])}}
 cap(x0,y0,x1,y1,r0,r1,ramp){const L=Math.hypot(x1-x0,y1-y0)||1,m=Math.max(r0,r1)+1;if(typeof ramp==='string')ramp=[ramp];
  for(let y=Math.floor(Math.min(y0,y1)-m);y<=Math.max(y0,y1)+m;y++)for(let x=Math.floor(Math.min(x0,x1)-m);x<=Math.max(x0,x1)+m;x++){
   const t=Math.max(0,Math.min(1,((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/L/L)),px=x0+(x1-x0)*t,py=y0+(y1-y0)*t,r=r0+(r1-r0)*t,d=Math.hypot(x-px,y-py);
   if(d>r)continue;const l=(-(x-px)*.75-(y-py)*.5)/r;this.p(x,y,ramp[Math.max(0,Math.min(ramp.length-1,Math.floor((1-l)/2*ramp.length)))])}}
 art(x,y,rows,map){rows.forEach((r,j)=>[...r].forEach((c,i)=>map[c]&&this.p(x+i,y+j,map[c])))}
 outline(c){const o=[];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(!this.g(x,y)){const n=this.g(x+1,y)||this.g(x-1,y)||this.g(x,y+1)||this.g(x,y-1);if(n)o.push([x,y,c||mix(n,'#3a2a55',.62)])}o.forEach(a=>this.p(...a))}
 blit(b,x,y){for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++){const c=b.g(i,j);if(c)this.p(x+i,y+j,c)}}
 png(f,s=1,crop){const[X,Y,W,H]=crop||[0,0,this.w,this.h];const raw=Buffer.alloc((W*s*3+1)*H*s);let o=0;
  for(let y=0;y<H*s;y++){raw[o++]=0;for(let x=0;x<W*s;x++){const c=hex(this.g(X+Math.floor(x/s),Y+Math.floor(y/s))||'#ff00ff');raw[o++]=c[0];raw[o++]=c[1];raw[o++]=c[2]}}
  const ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),k=Buffer.alloc(4);l.writeUInt32BE(d.length);k.writeUInt32BE(zlib.crc32(b)>>>0);return Buffer.concat([l,b,k])};
  const h=Buffer.alloc(13);h.writeUInt32BE(W*s,0);h.writeUInt32BE(H*s,4);h[8]=8;h[9]=2;
  fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(raw,{level:9})),ch('IEND',Buffer.alloc(0))]))}
}
