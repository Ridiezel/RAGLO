// Turns scripts/brands.txt into brands.json: [name, group, [spellings], whole-line-only]. A spelling marked ! must fill a whole line, one marked + doesn't have to
import fs from 'node:fs';
const clean=s=>s.normalize('NFD').replace(/[^A-Za-z0-9]/g,'').toUpperCase(),out=new Map();let g='';
for(const line of fs.readFileSync(new URL('brands.txt',import.meta.url),'utf8').split('\n')){
  if(!line||line[0]==='#')continue;const m=line.match(/^\[(\w+)\]$/);if(m){g=m[1];continue}
  for(const part of line.split(/,\s*/)){if(!part)continue;const[a,b]=part.split('='),solo=a.trim().endsWith('*'),name=a.trim().replace(/\*$/,'');
    if(out.has(name))continue; // first, more valuable group wins
    out.set(name,[name,g,solo?[clean(name),...(b?b.split('|').map(x=>x[0]==='!'?x:'+'+x):[])]:b?b.split('|'):[clean(name)],solo?1:0])}
}
fs.writeFileSync(new URL('../brands.json',import.meta.url),JSON.stringify([...out.values()]).replace(/\],\[(?=")/g,'],\n[')+'\n');
const n={};for(const x of out.values())n[x[1]]=(n[x[1]]||0)+1;console.log(out.size,n);
