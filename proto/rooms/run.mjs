import fs from 'fs';import {Buf} from '../core.mjs';
const sets={
 4:{dir:'.',prefix:'room',names:['lamplight','storybook','riso','moth-scale','showroom','cabinet']},
 5:{dir:'./cottage',prefix:'storybook',names:['blossom','hollow','snowed-in','watercolour','glasshouse','folk']}};
const want=process.argv.slice(2);
for(const[round,{dir,prefix,names}]of Object.entries(sets)){
 const pick=names.filter(n=>!want.length||want.includes(n)||want.includes(round));if(!pick.length)continue;
 const out=new URL(`../../previews/round-${round}/`,import.meta.url).pathname;fs.mkdirSync(out+'with-moth',{recursive:true});
 const all=pick.length===names.length,sheets=['','with-moth/'].map(()=>new Buf(1042,1188));
 if(all)sheets.forEach(s=>s.rect(0,0,s.w,s.h,'#2a2438'));
 for(const n of pick){const i=names.indexOf(n),m=await import(`${dir}/${n}.mjs`);
  [m.draw(),m.moth(m.draw())].forEach((b,j)=>{const d=out+(j?'with-moth/':'');b.png(`${d}${prefix}-${i+1}-${n}.png`,3);if(all)sheets[j].blit(b,6+(i&1)*518,6+(i>>1)*394)})}
 if(all)sheets.forEach((s,j)=>s.png(`${out}${j?'with-moth/':''}overview.png`,2));
}
