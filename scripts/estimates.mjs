// Rough used ranges for tops with no sold price of their own. Learned only from the sold prices in prices.json:
// log price = type of top + brand level + how this brand's other tops compare. Medians throughout, so a few famous pieces don't pull it up.
import {readFileSync,writeFileSync} from 'node:fs';
const items=JSON.parse(readFileSync('prices.json')).items,group=new Map(JSON.parse(readFileSync('brands.json')).map(x=>[x[0],x[1]]));
const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length;return n?(s[(n-1)>>1]+s[n>>1])/2:0},pct=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.max(0,Math.round(p*(s.length-1))))]};
// One point per brand and type, so a brand with ten jackets counts once.
const by={};for(const x of items){const g=group.get(x.brand);if(!g||x.type==='any')continue;(by[x.brand+'|'+x.type]??=[]).push(Math.log(x.median))}
const all=Object.entries(by).map(([k,v])=>{const[b,t]=k.split('|');return{b,t,g:group.get(b),y:med(v)}});
const TYPES=['jacket','blazer','vest','quarterzip','hoodie','sweater','shirt','polo','tee','tank','top'];
function fit(pts){
  const type={},level={},K=2; // K pulls thin groups toward the middle
  const mid=med(pts.map(p=>p.y));for(const t of TYPES)type[t]=mid;for(const p of pts)level[p.g]=0;
  const shrink=r=>med(r)*r.length/(r.length+K);
  for(let i=0;i<30;i++){for(const t of TYPES)type[t]=mid+shrink(pts.filter(p=>p.t===t).map(p=>p.y-mid-level[p.g]));for(const g in level)level[g]=shrink(pts.filter(p=>p.g===g).map(p=>p.y-type[p.t]))}
  const own={};for(const b of new Set(pts.map(p=>p.b))){const r=pts.filter(p=>p.b===b).map(p=>p.y-type[p.t]-level[p.g]);own[b]=med(r)*r.length/(r.length+1)}
  return{type,level,own};
}
const say=(m,p)=>m.type[p.t]+(m.level[p.g]??0)+(m.own[p.b]??0);
// Honest check: hide each brand completely, or only the one type, and see how close the guess lands.
const test=hide=>all.map(p=>({...p,e:p.y-say(fit(all.filter(q=>hide==='brand'?q.b!==p.b:q!==p)),p)})).filter(p=>hide==='brand'||all.some(q=>q.b===p.b&&q!==p));
const fresh=test('brand'),other=test('type');
const lo=pct(fresh.map(p=>p.e),.2),hi=pct(fresh.map(p=>p.e),.8),lo2=pct(other.map(p=>p.e),.2),hi2=pct(other.map(p=>p.e),.8);
const m=fit(all),r=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+v.toFixed(3)]));
writeFileSync('estimates.json',JSON.stringify({type:r(m.type),level:r(m.level),own:r(m.own),far:[+lo.toFixed(3),+hi.toFixed(3)],near:[+lo2.toFixed(3),+hi2.toFixed(3)]}));
const rep=(n,a)=>console.log(n,a.length,'typical miss x'+Math.exp(med(a.map(p=>Math.abs(p.e)))).toFixed(2),'within half to double',Math.round(100*a.filter(p=>Math.abs(p.e)<Math.log(2)).length/a.length)+'%');
rep('unknown price, hidden brand',fresh);rep('hidden type, same brand',other);console.log('range',[lo,hi,lo2,hi2].map(x=>Math.exp(x).toFixed(2)));
for(const g of Object.keys(m.level))rep('  '+g,fresh.filter(p=>p.g===g));
console.log(Object.fromEntries(Object.entries(m.level).map(([g,l])=>[g,TYPES.map(t=>t+' '+Math.round(Math.exp(m.type[t]+l))).join(', ')])));
