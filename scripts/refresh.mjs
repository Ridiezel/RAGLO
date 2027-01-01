// Rebuilds prices.json from Mustgo's open price data (CC BY 4.0) plus scripts/extras.json. Stops without changing anything if the data looks wrong.
import fs from 'node:fs';
const URL_='https://getmustgo.com/data/mustgo-resale-prices.csv';
const text=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):await(async()=>{const r=await fetch(URL_);if(!r.ok)throw Error('Mustgo answered '+r.status);return r.text()})();
const parse=l=>[...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m=>(m[1]??m[2]).replaceAll('""','"'));
const [head,...body]=text.trim().split(/\r?\n/).map(parse);
if(head.join()!=='month,month_final,item_id,brand,item,type,median_usd,low_usd,high_usd,sales_count,date_checked')throw Error('The columns changed: '+head);
const KINDS=new Set(['Coats, jackets and fleece','Tops, shirts and hoodies','Sweaters','Activewear']);
const type=(item,kind)=>{const s=item.toLowerCase();
  if(/kids|bodysuit|bra\b|legging|jogger|short(s)?$|pants|dress/.test(s))return null;
  if(/quarter-zip|half-zip/.test(s))return'quarterzip';if(/vest/.test(s))return'vest';if(/hoodie|sweatshirt|reverse weave|tech fleece/.test(s))return'hoodie';
  if(/polo|rugby/.test(s))return'polo';if(/tank/.test(s))return'tank';if(/t-shirt|\btee\b/.test(s))return'tee';
  if(kind==='Coats, jackets and fleece'||/jacket|windbreaker/.test(s))return'jacket';
  if(kind==='Sweaters')return'sweater';if(kind==='Tops, shirts and hoodies')return'shirt';return null};
const NAMES={'North Face':'The North Face'},rows=new Map();
for(const r of body){
  const[month,,id,brand,item,kind,...n]=r;if(!KINDS.has(kind))continue;const t=type(item,kind);if(!t)continue;
  const[median,low,high,sales]=n.slice(0,4).map(Number),checked=n[4];
  if(![median,low,high,sales].every(Number.isFinite)||median<=0||low>median||median>high||!/^\d{4}-\d\d-\d\d$/.test(checked)||!/^[\p{L}\p{N} .'&+\/-]{1,60}$/u.test(brand+item))continue;
  const old=rows.get(id);if(!old||old.checked<checked)rows.set(id,{brand:NAMES[brand]||brand,item,type:t,median,low,high,sales,checked,source:'m'});
}
const all=[...rows.values(),...JSON.parse(fs.readFileSync(new URL('extras.json',import.meta.url)))].sort((a,b)=>a.brand.localeCompare(b.brand)||a.item.localeCompare(b.item));
const out=new URL('../prices.json',import.meta.url),before=fs.existsSync(out)?JSON.parse(fs.readFileSync(out)).items.length:0;
if(all.length<100||all.length<before*.85)throw Error('Only '+all.length+' items, was '+before);
fs.writeFileSync(out,JSON.stringify({checked:all.map(x=>x.checked).sort().at(-1),items:all},null,0).replaceAll('},{','},\n{')+'\n');
console.log(all.length,'items,',new Set(all.map(x=>x.brand)).size,'brands');
