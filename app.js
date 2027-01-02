const SRC={m:'Mustgo',e:'EasyFlip',u:'Underpriced',f:'FlipTip',c:'Closo'};
const $=id=>document.getElementById(id),v=$('v'),usd=n=>'$'+Math.round(n).toLocaleString('en-US'),el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('raglo-'+k))??d}catch{return d}},set(k,x){try{localStorage.setItem('raglo-'+k,JSON.stringify(x))}catch{}}};
let DB=[],WIDE=[],EST=null,workers,ready,on=false,type='',hits=[],last=null,mute={},sound,lock,turn=0,prev=null,idle=0,looks=[],told=null,faint=[],LOOKS=[],KNOWN=[],glances=[],piece=null,wholeOn=false,saved=mem.get('saved',[]);
let log=mem.get('found',[]);
const few=k=>k==='blazer'?'blazer':TYPES[k].split(' / ')[0].toLowerCase(),describe=p=>{const s=[p.color,p.pattern==='graphic'?'':p.pattern,few(p.type)].filter(Boolean).join(' ')+(p.pattern==='graphic'?' with a print':'');return s[0].toUpperCase()+s.slice(1)};
const fresh=()=>piece&&Date.now()-piece.t<20000;

const get=f=>fetch(f).then(r=>{if(!r.ok)throw Error();return r.json()});
const prices=Promise.all([get('prices.json'),get('brands.json'),get('estimates.json'),get('looks.json').catch(()=>[]),get('known.json').catch(()=>[])]).then(([d,w,e,l,k])=>{KNOWN=k.map(x=>({...x,e:x.e.map(unpack),row:x.as&&d.items.find(y=>y.brand===x.brand&&y.item===x.as)}));LOOKS=l.map(([brand,item,x])=>({brand,item,emb:unpack(x)}));DB=d.items;WIDE=w;EST=e;$('about').textContent='I know '+new Set([...WIDE.map(x=>x[0]),...DB.map(x=>x.brand)]).size.toLocaleString('en-US')+' brands. '+DB.length+' kinds of tops from '+new Set(DB.map(x=>x.brand)).size+' of them have real resale prices. Everything else gets a rough used range, worked out from similar brands. Newest check: '+d.checked+'.'});
prices.catch(()=>$('about').textContent='The prices didn\u2019t load. Check your connection and refresh.');
const offline=navigator.serviceWorker?Promise.race([navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready),new Promise(r=>setTimeout(r,4000))]).catch(()=>{}):Promise.resolve();

// Little drawings for the type buttons. Shapes are filled, and details are cut out in the button's own color.
const LONG='M11 4 5 8 2.5 24 7 25 9 14V28H23V14l2 11 4.5-1L27 8 21 4c-1 3-9 3-10 0z',TEE='M11 5 3.5 9 7 16l2.5-1.5V28h13V14.5L25 16l3.5-7L21 5c-1 3-9 3-10 0z',SLIM='M11 4 9 8c1 4 0 6-2 8v12h18V16c-2-2-3-4-2-8l-2-4c-1 3-9 3-10 0z';
const ICON={'':['','M16 11V9a3 3 0 1 1 3-3M16 11 3.5 21c-1.6 1.300-.8 3 1 3h23c1.800 0 2.600-1.700 1-3z'],jacket:[LONG,'M16 7v21M11.500 19v4M20.500 19v4'],blazer:[LONG,'M11.500 5 16 17l4.500-12M16 17v11M19 21h2.500'],vest:[SLIM,'M16 7v21M10 20h3M19 20h3'],quarterzip:[LONG,'M16 6v9M10.500 8c3 2 8 2 11 0'],hoodie:[LONG,'M10.500 6c1 7 10 7 11 0M14 11v4M18 11v4M11.500 24l2-4.500h5l2 4.500z'],sweater:[LONG,'M9 25h14M10.500 6.500c2 3 9 3 11 0M12 15l2 2 2-2 2 2 2-2'],shirt:[LONG,'M11.500 5 13 10l3-3 3 3 1.500-5M16 7v21M18.500 15h2.500'],polo:[TEE,'M11.500 5.500 13 11l3-3 3 3 1.500-5.500M16 8v7'],tee:[TEE,''],tank:['M10.500 4v6c0 3-1 4.500-2.500 6v12h16V16c-1.500-1.500-2.500-3-2.500-6V4H19c0 8-6 8-6 0z','']};
const icon=k=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="'+ICON[k][0]+'"/><path fill="none" stroke="'+(k?'var(--cut)':'currentColor')+'" stroke-width="'+(k?1.5:2.2)+'" stroke-linecap="round" stroke-linejoin="round" d="'+ICON[k][1]+'"/></svg>';
// While scanning, the camera fills the screen. Details ('more') and the type picker ('pick') slide up over it, and scanning waits while one is open.
const page=document.body.classList;
function sheet(name){page.remove('more','pick');if(name){page.add(name);$(name==='more'?'card':'hold').scrollTop=0}}
$('kind').onclick=()=>sheet('pick');$('back').onclick=$('shade').onclick=()=>sheet();
$('flag').onclick=()=>page.contains('scan-on')?sheet('more'):$('card').scrollIntoView({block:'nearest'});
$('card').addEventListener('click',e=>{if(e.target.closest('button'))sheet()});$('card').addEventListener('focusin',()=>{if(page.contains('scan-on')&&!page.contains('more'))sheet('more')});
addEventListener('keydown',e=>{if(e.key==='Escape')sheet()});
function setType(k){type=k;for(const b of $('types').children)b.setAttribute('aria-pressed',b.dataset.k===k);$('kind').innerHTML=icon(k);$('kind').append(el('span',k?TYPES[k].split(' / ')[0]:'What are you holding?'));if(!k)chip()}
for(const[k,n]of[['','Auto'],...Object.entries(TYPES)]){const b=el('button');b.innerHTML=icon(k);b.append(el('span',n));b.dataset.k=k;b.onclick=()=>{sheet();setType(k);if(last){show(last);note(last)}else if(told&&!told.hidden)paint()};$('types').append(b)}setType('');
for(const k of['cost','want']){$(k).value=mem.get(k,$(k).value);$(k).oninput=()=>{mem.set(k,$(k).value);if(last)show(last)}}

function beep(gem){navigator.vibrate?.([200,80,200]);if(gem){const s=$('stage');s.classList.remove('hit');void s.offsetWidth;s.classList.add('hit');clearTimeout(beep.t);beep.t=setTimeout(()=>s.classList.remove('hit'),1800)}if(!sound)return;if(sound.state!=='running')sound.resume();[880,1320].forEach((f,i)=>{const o=sound.createOscillator(),g=sound.createGain();o.frequency.value=f;g.gain.value=.25;o.connect(g).connect(sound.destination);o.start(sound.currentTime+i*.15);o.stop(sound.currentTime+i*.15+.13)})}
const sort=hit=>type||hit.kind||hit.auto||'',price=hit=>{const r=value(hit,sort(hit),DB,+$('cost').value||0,+$('want').value||0,EST);return hit.sight&&r.level==='gem'||hit.known?.hot&&(r.level==='common'||r.level==='skip')?{...r,level:'check'}:r}; // going by looks alone is never enough for a gem alert, but a known special piece is never passed over either
const span=g=>usd(g.low)+' to '+usd(g.high)+(g.more?'+':''),kind=hit=>{const k=type||hit?.auto;return k?' \u00b7 '+TYPES[k].split(' / ')[0]:''};
function roughly(hit){ // the rough range on the card, for the chosen type or for the usual ones
  const g=guess(hit,sort(hit),EST);if(!g)return[];const why=hit.brand&&EST.own[hit.brand]!==undefined?'this brand\u2019s other tops':hit.group?'similar brands':'everyday brands';
  const o=sort(hit)?[]:[el('p','That range covers most tops.')];
  if(!sort(hit)&&!hit.brand)o.push(el('p','Sweater or hoodie: '+span(guess(hit,'sweater',EST))+'. Jacket: '+span(guess(hit,'jacket',EST))+'.'));
  o.push(el('small','Worked out from '+why+', not from sales of this exact top.'));return o;
}
const label=(hit,r)=>hit.brand+(hit.line&&!hit.models.length?' '+hit.line:r.use?.length===1&&!r.ends?' '+r.use[0].item:'');
const both=e=>(e.lo.rough&&e.hi.rough?'rough ':'')+usd(e.lo.low)+' to '+usd(e.hi.high);
const WORD={gem:'Gem',check:'Check this',skip:'Skip',common:'Common'};
// A price as [amount, what kind of price it is]
const worth=(hit,r)=>{const g=r.bare&&!r.ends&&guess(hit,sort(hit),EST),k=r.mixed?'resale':'used';
  return r.ends?[both(r.ends).replace('rough ',''),k+(both(r.ends).startsWith('rough')?', rough guess':'')]:r.bare?g&&[span(g),'used, rough guess']:[usd(r.floor)===usd(r.top)?'About '+usd(r.top):usd(r.floor)+' to '+usd(r.top),k]};
const ballpark=hit=>{const g=guess(hit,sort(hit),EST);return g&&[span(g),'used, rough guess']};
const cash=(e,m)=>{e.append(m[0],el('small',m[1]));return e};
function head(tag,name,money){const d=el('div',null,'top');d.append(el('span',tag,'kind'),el('b',name,'big'));if(money)d.append(cash(el('div',null,'money'),money));return d}
function scale(lo,hi,mid){ // a price line with what sits at each end
  const d=el('div',null,'span'),i=el('i');if(mid!=null){const u=el('u');u.style.left=Math.max(4,Math.min(96,(mid-lo[0])/(hi[0]-lo[0]||1)*100))+'%';i.append(u)}d.append(i);
  for(const[n,t]of[lo,hi]){const x=el('div');x.append(el('b',usd(n)),t);d.append(x)}return d}
const row=(name,money,more)=>{const l=el('li'),b=el('b',money);if(more)b.append(el('small',more));l.append(el('span',name),b);return l};
// The answer, right on the camera picture, so nobody has to scroll to see the price. It goes away once the top is out of view.
function flag(level,name,money,more,tag){const f=$('flag');clearTimeout(flag.t);if(level!=='gem')$('stage').classList.remove('hit');f.className=level||'';f.replaceChildren();if(!level)return;f.append(el('b',(tag||WORD[level])+(name?': '+name:'')));if(money)f.append(cash(el('span'),money));if(more)f.append(el('i',more));f.append(el('em','Tap for details'));flag.hold()}
flag.hold=()=>{if(!$('flag').className)return;clearTimeout(flag.t);flag.t=setTimeout(()=>flag(),8000)};
function raise(hit,r){flag(r.level,label(hit,r)+(label(hit,r).toLowerCase().includes(few(sort(hit)||'tee'))?'':kind(hit)),worth(hit,r),hit.known?'Looks like: '+hit.known.name+(hit.known.row?', about '+usd(hit.known.row.median):''):hit.like?'Looks like: '+hit.like.item+', about '+usd(hit.like.median):r.ends?r.ends.lo.name+' to '+r.ends.hi.name:'')}
function show(hit){
  last=hit;const card=$('card'),c=el('div',null,'in');
  const r=price(hit),one=r.use?.length===1&&!r.ends?r.use[0]:null,name=label(hit,r);card.className=r.level;raise(hit,r);card.replaceChildren(head(WORD[r.level],name,worth(hit,r)),c);
  if(hit.group&&(r.bare||HOT.has(hit.group)))c.append(el('p',GROUP[hit.group]+'.'));
  if(r.ends){const{lo,hi}=r.ends,q=x=>x.name+(x.rough?' (rough guess)':'');c.append(scale([lo.low,q(lo)],[hi.high,q(hi)]))}
  if(r.bare){
    c.append(el('p',r.level==='check'?(hit.group==='band'?'Older originals can be worth a lot and new reprints usually aren\u2019t. Look at the neck tag and the print year, then check sold listings. As a rough guide, vintage single-stitch band tees sell used for about $60 ($30 to $130).':'It could be worth a lot, so check sold listings before you pass.'):'Usually not worth much used.'),...(r.ends?[el('small','Rough guesses come from similar brands, not from sales of this exact top.')]:roughly(hit)));
    if(r.rows.length)c.append(el('p','Prices I do have: '+r.rows.slice(0,5).map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  }
  else if(one){if(one.low)c.append(scale([one.low,'low end'],[one.high,'high end'],one.median));c.append(el('p',(one.mixed?'Resells for about ':'Used ones sell for about ')+usd(one.median)+'.'),el('p',r.profit>0?'You\u2019d keep about '+usd(r.profit)+' after a 13.6% selling fee and the thrift price, if the buyer pays shipping.':'You\u2019d lose money at the typical price.'),...(r.mixed?[el('p','Those sales may include unworn pieces, so a used one could go for less. Check the used sales below.')]:[]),...(r.rough?[el('p','That is the typical price for everything this brand sells, not just tops, so treat it as a rough guide.')]:[]),el('small',(one.sales?one.sales.toLocaleString('en-US')+' sales, ':'')+'checked '+one.checked+', '+SRC[one.source]))}
  else{c.append(el('p','Typical used prices for each. Tap the type below to narrow it down:'));const u=el('ul');for(const x of[...new Set([...r.use,...(r.list||[])])].sort((a,b)=>b.median-a.median))u.append(row(x.item,usd(x.median),x.low?usd(x.low)+' to '+usd(x.high):''));c.append(u)}
  if(hit.known){
    const k=hit.known,a=el('a','Photo by '+k.by);a.href=k.url;a.target='_blank';a.rel='noopener';const q=el('p',(hit.sight?'No tag read yet. I know this one by sight: it':'It')+' looks just like a '+k.brand+' piece I have a photo of, the '+k.name+'. '+(k.row?k.brand+' '+k.as+(/s$|sweater$/.test(k.as)?'':'s')+(k.row.mixed?' resell':' sell used')+' for about '+usd(k.row.median)+(k.row.low?' ('+usd(k.row.low)+' to '+usd(k.row.high)+')':'')+'. ':'')+'I have no sold price for that exact one, so check sold listings. ');q.append(a);c.append(q);
  }
  else if(hit.like)c.append(el('p','From the shape and color it looks most like the '+hit.like.item+', which '+(hit.like.mixed?'resells':'sells used')+' for about '+usd(hit.like.median)+(hit.like.low?' ('+usd(hit.like.low)+' to '+usd(hit.like.high)+')':'')+'. That is my best guess, so check the tag or sold listings.'));
  else if(hit.look&&!type)c.append(el('p','Your top looks like this to me: '+hit.look.toLowerCase()+'. If that is wrong, pick the right type.'));
  if(r.more?.length&&one)c.append(el('p','Worth more if it\u2019s the '+r.more.slice(0,4).map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  if(hit.logo)c.append(el('p','I recognized the picture logo, not a word. Check the tag to be sure.'));
  if(hit.rn)c.append(el('p','I got this from the maker number on the care tag (RN '+hit.rn+'). The same company can own cheaper labels, so check the brand label too.'));
  if(hit.usa&&r.level!=='common')c.append(el('p','The tag says Made in USA. It may be older and worth more, so check sold listings.'));
  if(FAKED.has(hit.brand))c.append(el('p','Often faked. Check the stitching and labels before you pay up.'));
  const a=el('a','See used ones that sold on eBay'),p=el('p',null,'buy'),no=el('button','Wrong brand');
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&LH_ItemCondition=3000&_nkw='+encodeURIComponent(hit.known?hit.known.brand+' '+hit.known.name:one?name:hit.brand+' '+(TYPES[type]||'').split(' / ')[0]);a.target='_blank';a.rel='noopener';p.append(a,no);c.append(...keeper(name));
  no.onclick=()=>{mute[hit.brand]=Date.now();log=log.filter(x=>x.id!==hit.id);save();last=null;hits=[];card.className='';flag();$('status').textContent='OK, ignoring '+hit.brand+' for a minute.'};
  c.append(p);return r;
}
function save(){log=log.slice(0,100);mem.set('found',log);$('clear').style.display=log.length?'block':'none';$('log').replaceChildren(...(log.length?log.map(x=>{if(!x.name)return el('li',x.text);const l=row(x.name,x.money?.[0]||'',x.money?.[1]);l.className=x.level;l.firstChild.append(el('small',x.tag||WORD[x.level]));return l}):[el('li','Nothing yet.','dim')]))}
function note(hit){const r=price(hit),x={id:hit.id,level:r.level,name:label(hit,r)+(sort(hit)&&!r.use?.length?' \u00b7 '+TYPES[sort(hit)].split(' / ')[0]:''),money:worth(hit,r),brand:hit.brand},i=log.findIndex(y=>y.id===hit.id);if(i<0)log.unshift(x);else log[i]=x;save()}
save();$('clear').onclick=()=>{log=[];save()};

function seen(hit){
  if(!hit)return false;const now=Date.now(),key=hit.brand;
  if(now-(mute[key]||0)<60000)return false;
  hits=hits.filter(x=>now-x.t<8000);hits.push({key,t:now});
  const same=last&&last.brand===key&&now-last.t<30000;
  if(!same&&!hit.sure&&hits.filter(x=>x.key===key).length<(hit.logo&&hit.p<.88?3:2)){$('status').textContent='Maybe '+key+'. Hold it steady\u2026';idle=Math.min(idle,3);return false}
  if(same){
    if(dress(last)){show(last);note(last)}
    last.t=now;if(hit.line&&!last.line){last.line=hit.line;last.kind=hit.kind;show(last);note(last)}if(last.logo&&!hit.logo){last.logo=false;show(last)}if(last.sight&&!hit.sight){last.sight=false;show(last);note(last)}const add=(hit.models||[]).filter(m=>!last.models.includes(m));
    if(add.length||hit.usa&&!last.usa){last.models.push(...add);last.usa||=hit.usa;const before=price({...last,models:last.models.filter(m=>!add.includes(m))}).level,r=show(last);note(last);if(r.level==='gem'&&before!=='gem')beep(true)}
    else raise(last,price(last));
    return true;
  }
  if(told&&!told.seen&&now-told.t<3000)log=log.filter(x=>x.id!==told.id); // same tag, now recognized
  told=null;looks=[];const old=log.find(x=>x.brand===key&&now-x.id<10000),next={...hit,id:old?old.id:now,t:now},r=(dress(next),show(next));note(next);if(!old&&r&&(r.level==='gem'||r.level==='check'))beep(r.level==='gem');return true;
}

// A tag that reads clearly but isn't a brand on either list: most likely something ordinary.
const alike=(a,b)=>dist(a,b,a.length>7?2:1)<(a.length>7?3:2);
function title(){ // the look whose words turned up most often in the other looks, so one misread letter doesn't stick
  const n={},wide={};for(const f of looks)for(const g of f.got){n[g.key]=(n[g.key]||0)+1;if(!wide[g.key]||g.text.length>wide[g.key].length)wide[g.key]=g.text}
  const best=looks.reduce((a,f)=>{const s=f.got.reduce((t,g)=>t+(n[g.key]>1?n[g.key]:.1),0);return s>a.s?{s,f}:a},{s:-1}).f;
  return best.lines.filter(l=>wide[clean(l.text)]||/^[A-Za-z]{0,6} ?& ?[A-Za-z]{0,6}$/.test(l.text.trim())).map(l=>wide[clean(l.text)]||l.text.trim()).join(' ').split(/\s+/).slice(0,6).join(' ');
}
function plain(lines){
  const now=Date.now(),got=readPlain(lines);if(told?.blank&&!told.dim&&!told.seen&&now-told.id<4000)return; // the person just said there is no tag
  if(!got.length){ // a tag whose brand can't be read still gets a price, once it has had a fair chance
    if(!hasTag(lines))return;faint=faint.filter(t=>now-t<7000);faint.push(now);
    if(told?.blank&&!told.seen&&now-told.t<30000){told.t=now;flag.hold();return}
    if(last&&now-last.t<8000||told&&!told.seen&&now-told.t<8000||hits.some(x=>now-x.t<4000)||looks.some(f=>now-f.t<4000)||faint.length<4||now-faint[0]<3000){idle=Math.min(idle,3);return}
    told={id:now,t:now,keys:[],name:'',blank:true,dim:true};dress(told);last=null;faint=[];paint();return;
  }
  if(got.length===1&&dist(got[0].key,'UNDER',1)<2){seen({brand:'Under Armour',group:'common',sure:false,models:[]});return}
  looks=looks.filter(f=>now-f.t<5000);
  const again=looks.some(f=>f.got.some(x=>got.some(g=>alike(x.key,g.key))));
  const same=told&&now-told.t<30000&&got.some(g=>told.keys.some(k=>alike(k,g.key)));
  if(!same&&!again)looks=looks.filter(f=>now-f.t<2000);
  looks.push({t:now,lines,got});
  if(!same&&!again){idle=Math.min(idle,3);return} // seen once: look again before deciding
  if(last&&now-last.t<5000||hits.some(x=>now-x.t<4000)){idle=0;return} // too soon after the last top: keep looking, even if the phone is held still
  const name=title();
  if(same){told.t=now;told.keys.push(...got.map(g=>g.key).filter(k=>!told.keys.includes(k)));if(told.hidden)return;flag('common',told.name+kind(told),ballpark({auto:told.auto}),'','Probably common');if(name===told.name)return}
  else told={id:now,t:now,keys:looks.flatMap(f=>f.got.map(g=>g.key))};dress(told);
  told.name=name;last=null;paint();
}
function paint(){ // the card for a brand I don't know, or for a top with no readable tag
  const me=told,name=me.name,tag=me.seen?'No brand yet':me.dim?'Can\u2019t read the brand':me.blank?'No tag':'Probably common',what=me.blank?me.look||(type?TYPES[type].split(' / ')[0]:'Everyday top'):name+kind(me),money=ballpark({auto:me.auto});
  const c=$('card'),box=el('div',null,'in'),a=el('a','See used ones that sold on eBay'),p=el('p',null,'buy'),no=el('button','Hide this');c.className='common';
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&LH_ItemCondition=3000&_nkw='+encodeURIComponent(me.blank?me.look||(TYPES[type]||'top').split(' / ')[0]:name);a.target='_blank';a.rel='noopener';p.append(a,no);
  no.onclick=()=>{me.hidden=true;log=log.filter(x=>x.id!==me.id);save();c.replaceChildren();c.className='';flag()};
  box.append(el('p',me.blank?(me.seen?'Show me the neck tag for a better price. Until then,':me.dim?'I see a tag but not its brand. Get closer or try better light. Until then,':'No brand to go on, so')+' this is the usual range for an everyday top. Look for Made in USA, single stitching, old prints, leather, wool or silk, which can be worth more.':'It isn\u2019t one of the '+WIDE.length.toLocaleString('en-US')+' brands I know, so it\u2019s most likely ordinary. If it looks special, check what it sold for.'),...roughly({auto:me.auto}),...keeper(what),p);c.replaceChildren(head(tag,what,money),box);
  flag('common',what,money,me.seen?'Show me the tag for a better price':'',tag);if(me.seen)return;const x={id:me.id,level:'common',tag,name:what,money},i=log.findIndex(y=>y.id===me.id);if(i<0)log.unshift(x);else log[i]=x;save();
}

// The whole top: what it is, and how that fits with the tag.
function dress(x){ // adds what the whole top looked like to the answer from its tag. True when that changed something.
  if(!fresh()||piece.used&&piece.used!==x.id)return false;piece.used=x.id;
  const sum=()=>x.auto+'|'+x.look+'|'+x.like?.item+'|'+x.known?.name,was=sum();x.seen0=piece.emb;x.auto=piece.p>=.65?piece.type:x.auto;x.look=describe(piece);
  if(x.brand)x.like=x.models?.length||piece.p<.65?null:alikeTo(piece,x.brand,type||x.kind||x.auto,DB,LOOKS)?.row;
  if(x.brand)x.known=knownPiece(piece,x.brand,type,KNOWN)||(x.sight?x.known:null);if(x.known)x.auto=x.known.type;
  return was!==sum();
}
function chip(){if(!type){$('kind').innerHTML=icon(fresh()?piece.type:'');$('kind').append(el('span',fresh()?describe(piece):'What are you holding?'))}}
function glimpse(r){
  const now=Date.now();const g={...see(r),t:now};if(glances.length&&dot(unit(glances.at(-1).emb),unit(g.emb))<.72)glances=[]; // something else is in view
  glances=glances.filter(x=>now-x.t<4000).slice(-3);glances.push(g);
  const mid=glances.length>1&&unit(mean(glances.map(x=>x.emb))),sure=mid&&knownPiece({emb:mid},'',type,KNOWN); // one I know by sight, no tag needed
  const p=sure?{...gather(glances)||{color:'',pattern:''},type:sure.type,p:.9,emb:mid}:gather(glances);if(!p){if(piece&&!fresh()){piece=null;chip()}return}
  const same=piece&&dot(piece.emb,p.emb)>.8;piece={...p,t:now,used:same&&piece.type===p.type?piece.used:0,from:same&&piece.type===p.type?piece.from:now};chip();
  const old=savedLike(piece,saved);if(old)return recall(old);
  const other=x=>x?.seen0&&(x.auto!==piece.type||dot(x.seen0,piece.emb)<.8); // a different top than the one that answer was for
  for(const x of[last,told])if(x&&!x.seen&&other(x)){
    if(x.t>piece.from+500){x.auto=undefined;piece.used=0;continue} // its words are still in view, so it is this top after all
    if(now-x.t<1500)return;if(x===last)last=null;else told=null;flag()}
  if(sure&&!(last&&!last.sight&&now-last.t<5000)){
    if(last?.known!==sure||now-last.t>30000)last=null;if(told)log=log.filter(x=>!(told.seen&&x.id===told.id));
    seen({brand:sure.brand,group:WIDE.find(x=>x[0]===sure.brand)?.[1]||'mid',models:[],sure:true,sight:true,known:sure,kind:sure.type});return}
  if(last&&now-last.t<5000){if(dress(last)){const was=price(last).level;show(last);note(last);if(was==='gem')flag.hold()}return}
  if(told&&!told.seen&&now-told.t<8000){if(!told.hidden&&dress(told))paint();return}
  if(hits.some(x=>now-x.t<3000)||looks.some(f=>now-f.t<2000)||now-piece.from<1200){idle=Math.min(idle,3);return}
  const look=describe(piece);if(told?.seen&&now-told.t<10000&&told.auto===piece.type){told.t=now;flag.hold();return}
  told={id:now,t:now,keys:[],name:'',blank:true,seen:true,auto:piece.type,look};last=null;paint();
}
glimpse.at=0;
// Tops you have saved yourself: the start of matching exact pieces by sight.
function keeper(name){
  if(!fresh())return[];const b=el('button','Remember this top'),v=piece.emb,a=el('p',null,'buy');a.append(b);
  b.onclick=()=>{const n=prompt('What is it?',name);if(!n)return;const m=parseFloat(prompt('What does it sell for used, in dollars?','')?.replace(/[^0-9.]/g,''));if(!(m>=0))return;saved.unshift({name:n.slice(0,80),price:m,e:pack(v),t:Date.now(),m:EYE.model});saved=saved.slice(0,500);mem.set('saved',saved.map(({name,price,e,t,m})=>({name,price,e,t,m})));b.textContent='Saved. I\u2019ll know it next time.';b.disabled=true};
  return[a];
}
function recall(x){
  const now=Date.now();if(recall.x===x&&now-recall.t<30000&&!last&&!told){recall.t=now;flag.hold();return}const again=recall.x===x&&now-recall.t<60000;recall.x=x;recall.t=now;last=null;told=null;
  const win=keep(x.price,+$('cost').value||0)>=(+$('want').value||0),lv=win?'gem':'common',c=$('card'),box=el('div',null,'in'),m=['About '+usd(x.price),'the price you saved'],no=el('button','Forget this one'),a=el('p',null,'buy');c.className=lv;a.append(no);
  no.onclick=()=>{saved=saved.filter(y=>y!==x);mem.set('saved',saved.map(({name,price,e,t,m})=>({name,price,e,t,m})));c.replaceChildren();c.className='';flag()};
  box.append(el('p','This looks like the one you saved on '+new Date(x.t).toLocaleDateString()+'.'),a);c.replaceChildren(head('Seen before',x.name,m),box);flag(lv,x.name,m,'','Seen before');
  log=log.filter(y=>y.id!==x.t);log.unshift({id:x.t,level:lv,tag:'Seen before',name:x.name,money:m});save();if(!again)beep(win);
}

$('blank').onclick=()=>{told={id:Date.now(),t:0,keys:[],name:'',blank:true};last=null;sheet();paint();if(!page.contains('scan-on'))$('card').scrollIntoView({block:'nearest'})};

// Between looks, keep the sharpest picture of each thing the camera passes, so a quick sweep still gets read.
const small=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
const tg=small(32,24),sg=small(256,256);let shots=[],before=null,busy=false;
const gap=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)s+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);return s/2304};
function sharp(){ // edge strength in the middle of the picture, where the tag is
  const W=v.videoWidth,H=v.videoHeight,n=Math.min(W,H)*.8;sg.drawImage(v,(W-n)/2,(H-n)/2,n,n,0,0,256,256);const d=sg.getImageData(0,0,256,256).data;let s=0;
  for(let y=1;y<255;y+=2)for(let x=1;x<255;x++){const i=(y*256+x)*4+1,e=4*d[i]-d[i-4]-d[i+4]-d[i-1024]-d[i+1024];s+=e*e}return s;
}
const toss=x=>x.pic.close();
async function sample(){
  if(busy||v.readyState<2||!v.videoWidth||document.hidden||page.contains('more')||page.contains('pick'))return;busy=true;
  try{
    tg.drawImage(v,0,0,32,24);const sig=tg.getImageData(0,0,32,24).data,move=before?gap(sig,before):0,now=Date.now();before=sig;
    if(prev&&gap(sig,prev)<=3&&idle>5&&now-looked<1500)return flag.hold(); // nothing has changed since the last few looks; still check now and then, as two tags can look alike
    const s=sharp(),last=shots.at(-1),same=last&&gap(sig,last.sig)<14;if(same&&s<=last.s*1.05&&now-last.t<700)return;
    const pic=await createImageBitmap(v),x={pic,sig,move,s,t:now};
    const at=same?shots.indexOf(last):-1;if(at>=0){toss(last);shots[at]=x}else shots.push(x);
    while(shots.length>3){const worst=shots.slice(0,-1).reduce((a,b)=>b.move>a.move?b:a);shots.splice(shots.indexOf(worst),1);toss(worst)}
  }catch{}finally{busy=false}
}
function pick(){ // oldest steady picture first; a smeared one only when there is nothing better
  const now=Date.now();shots=shots.filter(x=>now-x.t<3000||(toss(x),false));if(!shots.length)return null;
  const x=shots.find(x=>x.move<8)||shots.reduce((a,b)=>b.move<a.move?b:a);shots.splice(shots.indexOf(x),1);return x;
}
// One question at a time for each reader, also across a quick Stop and Start.
const ask=(w,msg,move)=>w.turn=(w.turn||Promise.resolve()).catch(()=>{}).then(()=>send(w,msg,move));
function send(worker,msg,move){return new Promise((ok,no)=>{const t=msg.load?0:setTimeout(()=>no(Error('the reader got stuck')),30000);
  worker.onmessage=({data})=>{if(data.loaded){$('bar').firstChild.style.width=Math.min(4,++parts)/4*100+'%';return}clearTimeout(t);data.error?no(Error(data.error)):ok(data)};
  worker.onerror=e=>{clearTimeout(t);no(Error(e.message||'the reader couldn\u2019t load'))};worker.postMessage(msg,move||[])})}
let parts=0,looked=0,hardOn=false,hardBusy=false,stuck={n:0,sig:null};
const quit=()=>{wholeOn=hardOn=false;workers?.forEach(w=>w.terminate());workers=null};
if(mem.get('two',0)==='on')mem.set('two','died');addEventListener('pagehide',()=>{if(mem.get('two',0)==='on')mem.set('two',0)});
async function boot(){
  parts=0;$('bar').style.display='block';$('bar').firstChild.style.width='5%';$('status').textContent='Loading the tag reader. The first time is about 60 MB, so use Wi-Fi\u2026';
  await offline;workers=[new Worker('reader.js'),new Worker('reader.js')];await Promise.all([ask(workers[0],{load:'words'}),ask(workers[1],{load:'logos'})]);$('bar').style.display='none';
}
async function wake(){ // the part that knows whole tops loads after scanning has started, so it never holds up the tag reader
  if(wholeOn)return;const mine=workers;try{await ask(mine[1],{load:'top'});wholeOn=workers===mine}catch{}
}
async function tough(){ // the slower look for hard tags. Downloaded first, so the reader isn't held up while it arrives
  if(hardOn||mem.get('two',0)==='died')return;const mine=workers;try{const r=await fetch('models/det-6.onnx');if(!r.ok)return;await r.arrayBuffer();if(workers!==mine)return;await ask(mine[0],{load:'hard'});hardOn=workers===mine}catch{}
}
// The same tag has stayed in view and nothing came of it: try evened-out light, then closer up, then full detail. Then a few normal looks, and round again.
function harder(x){
  const now=Date.now(),known=last&&now-last.t<5000||told&&!told.blank&&now-told.t<5000;if(known||!stuck.sig||gap(stuck.sig,x.sig)>=14){stuck={n:0,sig:x.sig};return''}
  stuck.sig=x.sig;if(!hardOn||hardBusy||x.move>=8)return'';const redo=stuck.redo;stuck.redo='';if(redo)return redo;return['even','zoom','plain'][(++stuck.n-3)%7]||'';
}
async function hardLook(x,how){
  hardBusy=true;try{
    const W=x.pic.width,H=x.pic.height,near=how==='zoom',w=Math.round(near?W*(W>H?.45:.62):W),h=Math.round(near?H*(W>H?.5:.35):H),f=await createImageBitmap(x.pic,(W-w)>>1,(H-h)>>1,w,h,near?{resizeWidth:w*2,resizeHeight:h*2,resizeQuality:'high'}:{});toss(x);
    const{lines}=await ask(workers[0],{frame:f,side:how==='plain'?1280:1088,hard:how},[f]);
    if(on&&lines.length&&before&&gap(before,x.sig)<14){ // only if that tag is still what the camera sees
      tell({lines,logos:[]});const hit=identify(lines,DB,WIDE);if(hit&&last?.brand!==hit.brand)stuck.redo=how; // a name seen once: look the same way again to be sure
    }
  }finally{hardBusy=false}
}
async function extra(){ // a second word reader, started once the first is running. If the page died last time with two, stay with one.
  if((navigator.hardwareConcurrency||2)<4||mem.get('two',0)==='died')return;
  const mine=workers,me=run,w=mine[2]||new Worker('reader.js');
  try{if(!mine[2])await ask(w,{load:'words'});if(!on||workers!==mine)return w.terminate();mine[2]=w;mem.set('two','on');
    while(on&&run===me&&workers===mine){const x=pick();if(x)await look(x,w);await new Promise(r=>setTimeout(r,x?10:60))}
  }catch{w.terminate();if(mine[2]===w)mine.length=2}
}
let line=Promise.resolve(),run=0;
async function look(x,w0=workers[0]){ // answers are given in the order the pictures were taken, even when two readers overlap
  const how=w0===workers[0]?harder(x):'';if(how)return hardLook(x,how);
  const before=line;let done;line=new Promise(r=>done=r);
  try{const r=await words(x,w0);await before;if(r)tell(r)}finally{done()}
}
async function words(x,w0){
  const W=x.pic.width,H=x.pic.height,full=turn++%3===2,w=Math.round(full?W:W*.76),h=Math.round(full?H:H*.56);
  const cut=()=>createImageBitmap(x.pic,(W-w)>>1,(H-h)>>1,w,h),[f,g]=await Promise.all([cut(),cut()]);if(wholeOn&&Date.now()-glimpse.at>600){glimpse.at=Date.now();const th=Math.min(H,W*1.3),tw=Math.min(W,H*1.3);createImageBitmap(x.pic,(W-tw)/2,(H-th)/2,tw,th).then(b=>{toss(x);return ask(workers[1],{frame:b,whole:true},[b])}).then(r=>{glimpse.ms=r.ms;if(on)glimpse(r.top)}).catch(()=>{})}else toss(x);
  const[{lines},{logos}]=await Promise.all([ask(w0,{frame:f,side:full?1088:736},[f]),ask(workers[1],{frame:g},[g])]);return on?{lines,logos}:null;
}
function tell({lines,logos}){
  const said=lines.map(l=>l.text).filter(t=>/[A-Za-z]{3}/.test(t));
  $('status').textContent=said.length?'Reading: '+said.slice(0,4).join(' \u00b7 ').slice(0,90):'Scanning\u2026 move closer to a tag or logo.';
  const hit=identify(lines,DB,WIDE)||readLogo(logos,DB,WIDE);if(hit)seen(hit.logo?hit:{...hit,...readLine(lines,hit.brand)});else plain(lines);
}
async function loop(){
  let fails=0;const me=++run,timer=setInterval(sample,90);shots=[];before=null;glances=[];piece=null;wake().then(()=>{if(on&&run===me){extra();tough()}});
  try{while(on&&run===me){
    const x=pick();
    if(x){idle=prev&&gap(x.sig,prev)<=3?idle+1:0;prev=x.sig;looked=Date.now();
      try{await look(x);fails=0}catch(e){if(++fails>2)throw e;quit();await boot()}
    }
    await new Promise(r=>setTimeout(r,x?10:60));
  }}finally{clearInterval(timer);if(run===me){shots.forEach(toss);shots=[]}}
}
async function camera(){
  v.srcObject?.getTracks().forEach(t=>t.stop());
  v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}});await v.play();$('stage').classList.add('live');page.add('scan-on');if(!on)$('cam').textContent='Loading\u2026';
  const t=v.srcObject.getVideoTracks()[0],can=t.getCapabilities?.()||{};
  if(can.focusMode?.includes('continuous'))t.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});
  $('light').style.display=can.torch?'block':'none';$('light').textContent='Light on';
  try{lock=await navigator.wakeLock?.request('screen')}catch{}
}
$('light').onclick=async()=>{const t=v.srcObject?.getVideoTracks()[0],go=$('light').textContent==='Light on';try{await t.applyConstraints({advanced:[{torch:go}]});$('light').textContent=go?'Light off':'Light on'}catch{}};
function stop(msg){on=false;flag();if(mem.get('two',0)==='on')mem.set('two',0);v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;$('stage').classList.remove('live','scan');sheet();page.remove('scan-on');scrollTo(0,0);lock?.release?.();lock=null;$('light').style.display='none';$('bar').style.display='none';$('cam').textContent='Start scanning';$('status').textContent=msg}
$('cam').onclick=async()=>{
  if(on)return stop('Stopped.');
  $('cam').disabled=true;
  try{
    sound??=new(window.AudioContext||window.webkitAudioContext)();sound.resume();
    $('status').textContent='Starting camera\u2026';await camera();await prices;
    try{await(ready??=boot())}catch(e){ready=null;quit();throw e}
    on=true;prev=null;idle=0;$('stage').classList.add('scan');$('cam').textContent='Stop';loop().catch(e=>{ready=null;quit();stop('The reader stopped: '+e.message+'. Tap Start to try again.')});
  }catch(e){stop(e.name==='NotAllowedError'?'I need the camera. Allow it in your browser settings, then tap Start again.':'Couldn\u2019t start: '+(e.message||'check your connection')+'.')}
  $('cam').disabled=false;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden||!on)return;prev=null;const t=v.srcObject?.getVideoTracks()[0];if(!t||t.readyState==='ended'||v.paused)camera().catch(()=>stop('The camera closed. Tap Start to go again.'));else navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{})});
$('search').oninput=()=>{const q=clean($('search').value);$('list').replaceChildren(...(q?DB.filter(x=>clean(x.brand+x.item).includes(q)).slice(0,40):[]).map(x=>row(x.brand+' '+x.item,usd(x.median),x.low?usd(x.low)+' to '+usd(x.high):'')))};
