const SRC={m:'Mustgo',e:'EasyFlip',u:'Underpriced',f:'FlipTip',c:'Closo'};
const $=id=>document.getElementById(id),v=$('v'),usd=n=>'$'+Math.round(n).toLocaleString('en-US'),el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const range=x=>x.low?' ('+usd(x.low)+' to '+usd(x.high)+')':'';
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('raglo-'+k))??d}catch{return d}},set(k,x){try{localStorage.setItem('raglo-'+k,JSON.stringify(x))}catch{}}};
let DB=[],WIDE=[],EST=null,workers,ready,on=false,type='',hits=[],last=null,mute={},sound,lock,turn=0,prev=null,idle=0,looks=[],told=null;
let log=mem.get('found',[]);

const get=f=>fetch(f).then(r=>{if(!r.ok)throw Error();return r.json()});
const prices=Promise.all([get('prices.json'),get('brands.json'),get('estimates.json')]).then(([d,w,e])=>{DB=d.items;WIDE=w;EST=e;$('about').textContent='I know '+new Set([...WIDE.map(x=>x[0]),...DB.map(x=>x.brand)]).size.toLocaleString('en-US')+' brands. '+DB.length+' kinds of tops from '+new Set(DB.map(x=>x.brand)).size+' of them have real resale prices. Everything else gets a rough used range, worked out from similar brands. Newest check: '+d.checked+'.'});
prices.catch(()=>$('about').textContent='The prices didn\u2019t load. Check your connection and refresh.');
const offline=navigator.serviceWorker?Promise.race([navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready),new Promise(r=>setTimeout(r,4000))]).catch(()=>{}):Promise.resolve();

function setType(k){type=k;for(const b of $('types').children)b.setAttribute('aria-pressed',b.dataset.k===k)}
for(const[k,n]of[['','Not sure'],...Object.entries(TYPES)]){const b=el('button',n);b.dataset.k=k;b.onclick=()=>{setType(k);if(last){show(last);note(last)}else if(told&&!told.hidden)paint()};$('types').append(b)}setType('');
for(const k of['cost','want']){$(k).value=mem.get(k,$(k).value);$(k).oninput=()=>{mem.set(k,$(k).value);if(last)show(last)}}

function beep(gem){navigator.vibrate?.([200,80,200]);if(gem){const s=$('stage');s.classList.remove('hit');void s.offsetWidth;s.classList.add('hit');clearTimeout(beep.t);beep.t=setTimeout(()=>s.classList.remove('hit'),1800)}if(!sound)return;if(sound.state!=='running')sound.resume();[880,1320].forEach((f,i)=>{const o=sound.createOscillator(),g=sound.createGain();o.frequency.value=f;g.gain.value=.25;o.connect(g).connect(sound.destination);o.start(sound.currentTime+i*.15);o.stop(sound.currentTime+i*.15+.13)})}
const sort=hit=>type||hit.kind||'',price=hit=>value(hit,sort(hit),DB,+$('cost').value||0,+$('want').value||0,EST);
const span=g=>usd(g.low)+' to '+usd(g.high)+(g.more?'+':''),kind=()=>type?' \u00b7 '+TYPES[type].split(' / ')[0]:'';
const rough=hit=>{const g=guess(hit,sort(hit),EST);return g?'Rough '+span(g)+' used':''};
function roughly(hit){ // the rough range on the card, for the chosen type or for the usual ones
  const g=guess(hit,sort(hit),EST);if(!g)return[];const why=hit.brand&&EST.own[hit.brand]!==undefined?'this brand\u2019s other tops':hit.group?'similar brands':'everyday brands';
  const o=[el('p','Rough guess: '+span(g)+' used'+(sort(hit)?'.':' for most tops.'))];
  if(!sort(hit)&&!hit.brand)o.push(el('p','Sweater or hoodie: '+span(guess(hit,'sweater',EST))+'. Jacket: '+span(guess(hit,'jacket',EST))+'.'));
  o.push(el('small','Worked out from '+why+', not from sales of this exact top.'));return o;
}
const label=(hit,r)=>hit.brand+(hit.line&&!hit.models.length?' '+hit.line:r.use?.length===1&&!r.ends?' '+r.use[0].item:'');
const both=e=>(e.lo.rough&&e.hi.rough?'rough ':'')+usd(e.lo.low)+' to '+usd(e.hi.high);
// The answer, right on the camera picture, so nobody has to scroll to see the price. It goes away once the top is out of view.
function flag(level,name,money,more){const f=$('flag');clearTimeout(flag.t);if(level!=='gem')$('stage').classList.remove('hit');f.className=level||'';f.replaceChildren();if(!level)return;f.append(el('b',name));if(money)f.append(el('span',money));if(more)f.append(el('i',more));flag.hold()}
flag.hold=()=>{if(!$('flag').className)return;clearTimeout(flag.t);flag.t=setTimeout(()=>flag(),8000)};
function raise(hit,r){flag(r.level,{gem:'GEM: ',check:'CHECK THIS: ',skip:'Skip: ',common:'Common: '}[r.level]+label(hit,r)+kind(),r.ends?both(r.ends).replace(/^r/,'R')+(r.mixed?' resale':' used'):r.bare?rough(hit):(usd(r.floor)===usd(r.top)?'About '+usd(r.top):usd(r.floor)+' to '+usd(r.top))+(r.mixed?' resale':' used'),r.ends?r.ends.lo.name+' to '+r.ends.hi.name:'')}
function show(hit){
  last=hit;const c=$('card');c.replaceChildren();
  const r=price(hit),one=r.use?.length===1&&!r.ends?r.use[0]:null,name=label(hit,r);c.className=r.level;raise(hit,r);
  c.append(el('b',{gem:'GEM: ',check:'CHECK THIS: ',skip:'Skip: ',common:'Common: '}[r.level]+name,'big'));
  if(hit.group&&(r.bare||HOT.has(hit.group)))c.append(el('p',GROUP[hit.group]+'.'));
  if(r.ends){const{lo,hi}=r.ends,q=x=>usd(x===lo?x.low:x.high)+' ('+x.name+(x.rough?', rough guess':'')+')';c.append(el('p',(r.mixed?'Resells':'Sells used')+' for about '+q(lo)+' to '+q(hi)+'.'))}
  if(r.bare){
    c.append(el('p',r.level==='check'?(hit.group==='band'?'Older originals can be worth a lot and new reprints usually aren\u2019t. Look at the neck tag and the print year, then check sold listings. As a rough guide, vintage single-stitch band tees sell used for about $60 ($30 to $130).':'It could be worth a lot, so check sold listings before you pass.'):'Usually not worth much used.'),...(r.ends?[el('small','Rough guesses come from similar brands, not from sales of this exact top.')]:roughly(hit)));
    if(r.rows.length)c.append(el('p','Prices I do have: '+r.rows.slice(0,5).map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  }
  else if(one){c.append(el('p',(one.mixed?'Resells for about ':'Used ones sell for about ')+usd(one.median)+range(one)+'.'),el('p',r.profit>0?'You\u2019d keep about '+usd(r.profit)+' after a 13.6% selling fee and the thrift price, if the buyer pays shipping.':'You\u2019d lose money at the typical price.'),...(r.mixed?[el('p','Those sales may include unworn pieces, so a used one could go for less. Check the used sales below.')]:[]),...(r.rough?[el('p','That is the typical price for everything this brand sells, not just tops, so treat it as a rough guide.')]:[]),el('small',(one.sales?one.sales.toLocaleString('en-US')+' sales, ':'')+'checked '+one.checked+', '+SRC[one.source]))}
  else{c.append(el('p','Typical used prices for each. Tap the type below to narrow it down:'));const u=el('ul');for(const x of[...new Set([...r.use,...(r.list||[])])].sort((a,b)=>b.median-a.median))u.append(el('li',x.item+': about '+usd(x.median)+range(x)));c.append(u)}
  if(r.more?.length&&one)c.append(el('p','Worth more if it\u2019s the '+r.more.slice(0,4).map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  if(hit.logo)c.append(el('p','I recognized the picture logo, not a word. Check the tag to be sure.'));
  if(hit.rn)c.append(el('p','I got this from the maker number on the care tag (RN '+hit.rn+'). The same company can own cheaper labels, so check the brand label too.'));
  if(hit.usa&&r.level!=='common')c.append(el('p','The tag says Made in USA. It may be older and worth more, so check sold listings.'));
  if(FAKED.has(hit.brand))c.append(el('p','Often faked. Check the stitching and labels before you pay up.'));
  const a=el('a','See used ones that sold on eBay'),p=el('p'),no=el('button','Wrong brand');
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&LH_ItemCondition=3000&_nkw='+encodeURIComponent(one?name:hit.brand+' '+(TYPES[type]||'').split(' / ')[0]);a.target='_blank';a.rel='noopener';p.append(a);
  no.onclick=()=>{mute[hit.brand]=Date.now();log=log.filter(x=>x.id!==hit.id);save();last=null;hits=[];c.className='';flag();$('status').textContent='OK, ignoring '+hit.brand+' for a minute.'};
  c.append(p,no);return r;
}
function save(){log=log.slice(0,100);mem.set('found',log);$('clear').style.display=log.length?'block':'none';$('log').replaceChildren(...(log.length?log.map(x=>el('li',x.text)):[el('li','Nothing yet.','dim')]))}
function note(hit){const r=price(hit),text=({gem:'GEM ',check:'Check ',skip:'Skip ',common:'Common: '}[r.level])+label(hit,r)+(r.ends?' '+both(r.ends):r.use?.length?' '+usd(r.floor)+(usd(r.top)!==usd(r.floor)?' to '+usd(r.top):''):r.bare&&EST?' rough '+span(guess(hit,sort(hit),EST)):''),i=log.findIndex(x=>x.id===hit.id);if(i<0)log.unshift({id:hit.id,text,brand:hit.brand});else log[i].text=text;save()}
save();$('clear').onclick=()=>{log=[];save()};

function seen(hit){
  if(!hit)return false;const now=Date.now(),key=hit.brand;
  if(now-(mute[key]||0)<60000)return false;
  hits=hits.filter(x=>now-x.t<8000);hits.push({key,t:now});
  const same=last&&last.brand===key&&now-last.t<30000;
  if(!same&&!hit.sure&&hits.filter(x=>x.key===key).length<(hit.logo?3:2)){$('status').textContent='Maybe '+key+'. Hold it steady\u2026';idle=Math.min(idle,3);return false}
  if(same){
    last.t=now;if(hit.line&&!last.line){last.line=hit.line;last.kind=hit.kind;show(last);note(last)}if(last.logo&&!hit.logo){last.logo=false;show(last)}const add=(hit.models||[]).filter(m=>!last.models.includes(m));
    if(add.length||hit.usa&&!last.usa){last.models.push(...add);last.usa||=hit.usa;const before=price({...last,models:last.models.filter(m=>!add.includes(m))}).level,r=show(last);note(last);if(r.level==='gem'&&before!=='gem')beep(true)}
    else raise(last,price(last));
    return true;
  }
  if(told&&now-told.t<3000)log=log.filter(x=>x.id!==told.id); // same tag, now recognized
  told=null;looks=[];const old=log.find(x=>x.brand===key&&now-x.id<10000),next={...hit,id:old?old.id:now,t:now},r=show(next);note(next);if(!old&&r&&(r.level==='gem'||r.level==='check'))beep(r.level==='gem');return true;
}

// A tag that reads clearly but isn't a brand on either list: most likely something ordinary.
const alike=(a,b)=>dist(a,b,a.length>7?2:1)<(a.length>7?3:2);
function title(){ // the look whose words turned up most often in the other looks, so one misread letter doesn't stick
  const n={},wide={};for(const f of looks)for(const g of f.got){n[g.key]=(n[g.key]||0)+1;if(!wide[g.key]||g.text.length>wide[g.key].length)wide[g.key]=g.text}
  const best=looks.reduce((a,f)=>{const s=f.got.reduce((t,g)=>t+(n[g.key]>1?n[g.key]:.1),0);return s>a.s?{s,f}:a},{s:-1}).f;
  return best.lines.filter(l=>wide[clean(l.text)]||/^[A-Za-z]{0,6} ?& ?[A-Za-z]{0,6}$/.test(l.text.trim())).map(l=>wide[clean(l.text)]||l.text.trim()).join(' ').split(/\s+/).slice(0,6).join(' ');
}
function plain(lines){
  const now=Date.now(),got=readPlain(lines);if(told?.blank&&now-told.id<4000)return; // the person just said there is no tag
  if(!got.length)return;
  if(got.length===1&&dist(got[0].key,'UNDER',1)<2){seen({brand:'Under Armour',group:'common',sure:false,models:[]});return}
  looks=looks.filter(f=>now-f.t<5000);
  const again=looks.some(f=>f.got.some(x=>got.some(g=>alike(x.key,g.key))));
  const same=told&&now-told.t<30000&&got.some(g=>told.keys.some(k=>alike(k,g.key)));
  if(!same&&!again)looks=looks.filter(f=>now-f.t<2000);
  looks.push({t:now,lines,got});
  if(!same&&!again){idle=Math.min(idle,3);return} // seen once: look again before deciding
  if(last&&now-last.t<5000||hits.some(x=>now-x.t<4000)){idle=0;return} // too soon after the last top: keep looking, even if the phone is held still
  const name=title();
  if(same){told.t=now;told.keys.push(...got.map(g=>g.key).filter(k=>!told.keys.includes(k)));if(told.hidden)return;flag('common','Probably common: '+told.name+kind(),rough({}));if(name===told.name)return}
  else told={id:now,t:now,keys:looks.flatMap(f=>f.got.map(g=>g.key))};
  told.name=name;last=null;paint();
}
function paint(){ // the card for a brand I don't know, or for a top with no readable tag
  const me=told,name=me.name,head=me.blank?'No tag':'Probably common: '+name;
  const c=$('card'),a=el('a','See used ones that sold on eBay'),p=el('p'),no=el('button','Hide this');c.className='common';
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&LH_ItemCondition=3000&_nkw='+encodeURIComponent(me.blank?(TYPES[type]||'top').split(' / ')[0]:name);a.target='_blank';a.rel='noopener';p.append(a);
  no.onclick=()=>{me.hidden=true;log=log.filter(x=>x.id!==me.id);save();c.replaceChildren();c.className='';flag()};
  c.replaceChildren(el('b',head,'big'),el('p',me.blank?'No brand to go on, so this is the usual range for an everyday top. Look for Made in USA, single stitching, old prints, leather, wool or silk, which can be worth more.':'It isn\u2019t one of the '+WIDE.length.toLocaleString('en-US')+' brands I know, so it\u2019s most likely ordinary. If it looks special, check what it sold for.'),...roughly({}),p,no);
  const g=guess({},type,EST),text=head+kind()+(g?' rough '+span(g):'');flag('common',head+kind(),rough({}));const row=log.find(x=>x.id===me.id);if(row)row.text=text;else log.unshift({id:me.id,text});save();
}

$('blank').onclick=()=>{told={id:Date.now(),t:0,keys:[],name:'',blank:true};last=null;paint();$('card').scrollIntoView({block:'nearest'})};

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
  if(busy||v.readyState<2||!v.videoWidth||document.hidden)return;busy=true;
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
let parts=0,looked=0;
const quit=()=>{workers?.forEach(w=>w.terminate());workers=null};
if(mem.get('two',0)==='on')mem.set('two','died');addEventListener('pagehide',()=>{if(mem.get('two',0)==='on')mem.set('two',0)});
async function boot(){
  parts=0;$('bar').style.display='block';$('bar').firstChild.style.width='5%';$('status').textContent='Loading the tag reader. The first time is about 25 MB, so use Wi-Fi\u2026';
  await offline;workers=[new Worker('reader.js'),new Worker('reader.js')];await Promise.all([ask(workers[0],{load:'words'}),ask(workers[1],{load:'logos'})]);$('bar').style.display='none';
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
  const before=line;let done;line=new Promise(r=>done=r);
  try{const r=await words(x,w0);await before;if(r)tell(r)}finally{done()}
}
async function words(x,w0){
  const W=x.pic.width,H=x.pic.height,full=turn++%3===2,w=Math.round(full?W:W*.76),h=Math.round(full?H:H*.56);
  const cut=()=>createImageBitmap(x.pic,(W-w)>>1,(H-h)>>1,w,h),[f,g]=await Promise.all([cut(),cut()]);toss(x);
  const[{lines},{logos}]=await Promise.all([ask(w0,{frame:f,side:full?1088:736},[f]),ask(workers[1],{frame:g},[g])]);return on?{lines,logos}:null;
}
function tell({lines,logos}){
  const said=lines.map(l=>l.text).filter(t=>/[A-Za-z]{3}/.test(t));
  $('status').textContent=said.length?'Reading: '+said.slice(0,4).join(' \u00b7 ').slice(0,90):'Scanning\u2026 move closer to a tag or logo.';
  const hit=identify(lines,DB,WIDE)||readLogo(logos,DB,WIDE);if(hit)seen(hit.logo?hit:{...hit,...readLine(lines,hit.brand)});else plain(lines);
}
async function loop(){
  let fails=0;const me=++run,timer=setInterval(sample,90);shots=[];before=null;extra();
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
  v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}});await v.play();
  const t=v.srcObject.getVideoTracks()[0],can=t.getCapabilities?.()||{};
  if(can.focusMode?.includes('continuous'))t.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});
  $('light').style.display=can.torch?'block':'none';$('light').textContent='Light on';
  try{lock=await navigator.wakeLock?.request('screen')}catch{}
}
$('light').onclick=async()=>{const t=v.srcObject?.getVideoTracks()[0],go=$('light').textContent==='Light on';try{await t.applyConstraints({advanced:[{torch:go}]});$('light').textContent=go?'Light off':'Light on'}catch{}};
function stop(msg){on=false;flag();if(mem.get('two',0)==='on')mem.set('two',0);v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;lock?.release?.();lock=null;$('light').style.display='none';$('bar').style.display='none';$('cam').textContent='Start scanning';$('status').textContent=msg}
$('cam').onclick=async()=>{
  if(on)return stop('Stopped.');
  $('cam').disabled=true;
  try{
    sound??=new(window.AudioContext||window.webkitAudioContext)();sound.resume();
    $('status').textContent='Starting camera\u2026';await camera();await prices;
    try{await(ready??=boot())}catch(e){ready=null;quit();throw e}
    on=true;prev=null;idle=0;$('cam').textContent='Stop scanning';loop().catch(e=>{ready=null;quit();stop('The reader stopped: '+e.message+'. Tap Start to try again.')});
  }catch(e){stop(e.name==='NotAllowedError'?'I need the camera. Allow it in your browser settings, then tap Start again.':'Couldn\u2019t start: '+(e.message||'check your connection')+'.')}
  $('cam').disabled=false;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden||!on)return;prev=null;const t=v.srcObject?.getVideoTracks()[0];if(!t||t.readyState==='ended'||v.paused)camera().catch(()=>stop('The camera closed. Tap Start to go again.'));else navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{})});
$('search').oninput=()=>{const q=clean($('search').value);$('list').replaceChildren(...(q?DB.filter(x=>clean(x.brand+x.item).includes(q)).slice(0,40):[]).map(x=>el('li',x.brand+' '+x.item+': about '+usd(x.median)+range(x))))};
