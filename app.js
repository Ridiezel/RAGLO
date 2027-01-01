const SRC={m:'Mustgo',e:'EasyFlip',u:'Underpriced',f:'FlipTip',c:'Closo'};
const $=id=>document.getElementById(id),v=$('v'),usd=n=>'$'+Math.round(n).toLocaleString('en-US'),el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const range=x=>x.low?' ('+usd(x.low)+' to '+usd(x.high)+')':'';
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('raglo-'+k))??d}catch{return d}},set(k,x){try{localStorage.setItem('raglo-'+k,JSON.stringify(x))}catch{}}};
let DB=[],worker,ready,on=false,type='',hits=[],last=null,mute={},sound,lock,turn=0,prev=null,idle=0,looks=[],told=null;
let log=mem.get('found',[]);

const prices=fetch('prices.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{DB=d.items;$('about').textContent=DB.length+' kinds of tops from '+new Set(DB.map(x=>x.brand)).size+' brands. Newest check: '+d.checked+'.'});
prices.catch(()=>$('about').textContent='The prices didn\u2019t load. Check your connection and refresh.');
const offline=navigator.serviceWorker?Promise.race([navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready),new Promise(r=>setTimeout(r,4000))]).catch(()=>{}):Promise.resolve();

function setType(k){type=k;for(const b of $('types').children)b.setAttribute('aria-pressed',b.dataset.k===k)}
for(const[k,n]of[['','Not sure'],...Object.entries(TYPES)]){const b=el('button',n);b.dataset.k=k;b.onclick=()=>{setType(k);if(last){show(last);note(last)}};$('types').append(b)}setType('');
for(const k of['cost','want']){$(k).value=mem.get(k,$(k).value);$(k).oninput=()=>{mem.set(k,$(k).value);if(last)show(last)}}

function beep(){navigator.vibrate?.([200,80,200]);if(!sound)return;[880,1320].forEach((f,i)=>{const o=sound.createOscillator(),g=sound.createGain();o.frequency.value=f;g.gain.value=.25;o.connect(g).connect(sound.destination);o.start(sound.currentTime+i*.15);o.stop(sound.currentTime+i*.15+.13)})}
const price=hit=>value(hit,type,DB,+$('cost').value||0,+$('want').value||0);
const label=(hit,r)=>hit.brand+(r.use?.length===1?' '+r.use[0].item:'');
function show(hit){
  last=hit;const c=$('card');c.replaceChildren();
  const r=price(hit),one=r.use?.length===1?r.use[0]:null,name=label(hit,r);c.className=r.level;
  c.append(el('b',{gem:'GEM: ',check:'CHECK THIS: ',skip:'Skip: ',unknown:'No price: '}[r.level]+name,'big'));
  if(r.level==='unknown')c.append(el('p','I know this brand, but not that kind of item. I have: '+r.rows.map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  else if(one){c.append(el('p','Usually sells for about '+usd(one.median)+range(one)+'.'),el('p',r.profit>0?'You\u2019d keep about '+usd(r.profit)+' after a 13.6% selling fee and the thrift price, if the buyer pays shipping.':'You\u2019d lose money at the typical price.'),...(r.rough?[el('p','That is the typical price for everything this brand sells, not just tops, so treat it as a rough guide.')]:[]),el('small',(one.sales?one.sales.toLocaleString('en-US')+' sales, ':'')+'checked '+one.checked+', '+SRC[one.source]))}
  else{c.append(el('p','It depends what it is. Tap the type below to narrow it down:'));const u=el('ul');for(const x of[...r.use].sort((a,b)=>b.median-a.median))u.append(el('li',x.item+': about '+usd(x.median)+range(x)));c.append(u)}
  if(r.more?.length)c.append(el('p','Worth more if it\u2019s the '+r.more.slice(0,4).map(x=>x.item+' ('+usd(x.median)+')').join(', ')+'.'));
  if(hit.logo)c.append(el('p','I recognized the picture logo, not a word. Check the tag to be sure.'));
  if(hit.rn)c.append(el('p','I got this from the maker number on the care tag (RN '+hit.rn+'). The same company can own cheaper labels, so check the brand label too.'));
  if(hit.usa)c.append(el('p','The tag says Made in USA. It may be older and worth more, so check sold listings.'));
  if(FAKED.has(hit.brand))c.append(el('p','Often faked. Check the stitching and labels before you pay up.'));
  const a=el('a','See sold listings on eBay'),p=el('p'),no=el('button','Wrong brand');
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&_nkw='+encodeURIComponent(one?name:hit.brand+' '+(TYPES[type]||'').split(' / ')[0]);a.target='_blank';a.rel='noopener';p.append(a);
  no.onclick=()=>{mute[hit.brand]=Date.now();log=log.filter(x=>x.id!==hit.id);save();last=null;hits=[];c.className='';$('status').textContent='OK, ignoring '+hit.brand+' for a minute.'};
  c.append(p,no);return r;
}
function save(){log=log.slice(0,100);mem.set('found',log);$('clear').style.display=log.length?'block':'none';$('log').replaceChildren(...(log.length?log.map(x=>el('li',x.text)):[el('li','Nothing yet.','dim')]))}
function note(hit){const r=price(hit),text=({gem:'GEM ',check:'Check ',skip:'Skip ',unknown:''}[r.level])+label(hit,r)+(r.use?' '+usd(r.floor)+(usd(r.top)!==usd(r.floor)?' to '+usd(r.top):''):''),i=log.findIndex(x=>x.id===hit.id);if(i<0)log.unshift({id:hit.id,text});else log[i].text=text;save()}
save();$('clear').onclick=()=>{log=[];save()};

function seen(hit){
  if(!hit)return false;const now=Date.now(),key=hit.brand;
  if(now-(mute[key]||0)<60000)return false;
  hits=hits.filter(x=>now-x.t<8000);hits.push({key,t:now});
  const same=last&&last.brand===key&&now-last.t<30000;
  if(!same&&!hit.sure&&hits.filter(x=>x.key===key).length<(hit.logo?3:2)){$('status').textContent='Maybe '+key+'. Hold it steady\u2026';return false}
  if(same){
    last.t=now;if(last.logo&&!hit.logo){last.logo=false;show(last)}const add=(hit.models||[]).filter(m=>!last.models.includes(m));
    if(add.length||hit.usa&&!last.usa){last.models.push(...add);last.usa||=hit.usa;const before=price({...last,models:last.models.filter(m=>!add.includes(m))}).level,r=show(last);note(last);if(r.level==='gem'&&before!=='gem')beep()}
    return true;
  }
  if(told&&now-told.t<3000)log=log.filter(x=>x.id!==told.id); // same tag, now recognized
  told=null;looks=[];setType('');const next={...hit,id:now,t:now},r=show(next);note(next);if(r&&(r.level==='gem'||r.level==='check'))beep();return true;
}

// A tag that reads clearly but has no price still gets an answer, so you can tell it apart from a tag that wasn't read.
const alike=(a,b)=>dist(a,b,a.length>7?2:1)<(a.length>7?3:2);
function title(){ // the look whose words turned up most often in the other looks, so one misread letter doesn't stick
  const n={},wide={};for(const f of looks)for(const g of f.got){n[g.key]=(n[g.key]||0)+1;if(!wide[g.key]||g.text.length>wide[g.key].length)wide[g.key]=g.text}
  const best=looks.reduce((a,f)=>{const s=f.got.reduce((t,g)=>t+(n[g.key]>1?n[g.key]:.1),0);return s>a.s?{s,f}:a},{s:-1}).f;
  return unpriced(Object.keys(n))||best.lines.filter(l=>wide[clean(l.text)]||/^[A-Za-z]{0,6} ?& ?[A-Za-z]{0,6}$/.test(l.text.trim())).map(l=>wide[clean(l.text)]||l.text.trim()).join(' ').split(/\s+/).slice(0,6).join(' ');
}
function plain(lines){
  const now=Date.now(),got=readPlain(lines);if(!got.length)return;
  if(got.some(g=>dist(g.key,'UNDER',1)<2)){$('status').textContent='Maybe Under Armour. Hold it flat and steady\u2026';return}
  looks=looks.filter(f=>now-f.t<5000);
  const again=looks.some(f=>f.got.some(x=>got.some(g=>alike(x.key,g.key)))),brand=unpriced(got.map(g=>g.key));
  const same=told&&now-told.t<30000&&got.some(g=>told.keys.some(k=>alike(k,g.key)));
  if(!same&&!again)looks=looks.filter(f=>now-f.t<2000);
  looks.push({t:now,lines,got});
  if(!same&&!again&&!brand||last&&now-last.t<8000||hits.some(x=>now-x.t<4000))return;
  const name=title();
  if(same){told.t=now;told.keys.push(...got.map(g=>g.key).filter(k=>!told.keys.includes(k)));if(told.hidden||name===told.name||unpriced(told.keys)===told.name)return}
  else told={id:now,t:now,keys:looks.flatMap(f=>f.got.map(g=>g.key))};
  const me=told;me.name=name;last=null;
  const c=$('card'),a=el('a','See what it sold for on eBay'),p=el('p'),no=el('button','Hide this');c.className='unknown';
  a.href='https://www.ebay.com/sch/i.html?LH_Sold=1&LH_Complete=1&_nkw='+encodeURIComponent(name);a.target='_blank';a.rel='noopener';p.append(a);
  no.onclick=()=>{me.hidden=true;log=log.filter(x=>x.id!==me.id);save();c.replaceChildren();c.className=''};
  c.replaceChildren(el('b','No price yet: '+name,'big'),el('p','I can read this one, but it isn\u2019t in my price list, so I can\u2019t say if it\u2019s a gem.'),p,no);
  const row=log.find(x=>x.id===me.id);if(row)row.text='No price yet: '+name;else log.unshift({id:me.id,text:'No price yet: '+name});save();
}

const tiny=document.createElement('canvas');tiny.width=32;tiny.height=24;const tg=tiny.getContext('2d',{willReadFrequently:true});
function moved(){ // skips the heavy reading while the picture stays the same
  tg.drawImage(v,0,0,32,24);const d=tg.getImageData(0,0,32,24).data;let s=0;
  if(prev)for(let i=0;i<d.length;i+=4)s+=Math.abs(d[i]-prev[i])+Math.abs(d[i+1]-prev[i+1])+Math.abs(d[i+2]-prev[i+2]);
  const go=!prev||s/2304>3;if(go)prev=d;return go;
}
function ask(msg,move){return new Promise((ok,no)=>{const t=msg.load?0:setTimeout(()=>no(Error('the reader got stuck')),30000);
  worker.onmessage=({data})=>{if(data.loaded){$('bar').firstChild.style.width=data.loaded/4*100+'%';return}clearTimeout(t);data.error?no(Error(data.error)):ok(data)};
  worker.onerror=e=>{clearTimeout(t);no(Error(e.message||'the reader couldn\u2019t load'))};worker.postMessage(msg,move||[])})}
async function boot(){
  $('bar').style.display='block';$('bar').firstChild.style.width='5%';$('status').textContent='Loading the tag reader. The first time is about 25 MB, so use Wi-Fi\u2026';
  await offline;worker=new Worker('reader.js');await ask({load:1});$('bar').style.display='none';
}
async function loop(){
  let fails=0;
  while(on){
    if(v.readyState>=2&&v.videoWidth&&!document.hidden){
      idle=moved()?0:idle+1;
      if(idle<6){
        const W=v.videoWidth,H=v.videoHeight,full=turn++%3===2,w=Math.round(full?W:W*.76),h=Math.round(full?H:H*.56);
        try{
          const f=await createImageBitmap(v,(W-w)>>1,(H-h)>>1,w,h),{lines,logos}=await ask({frame:f,id:turn,side:full?1088:736},[f]);fails=0;if(!on)break;
          const said=lines.map(l=>l.text).filter(t=>/[A-Za-z]{3}/.test(t));
          $('status').textContent=said.length?'Reading: '+said.slice(0,4).join(' \u00b7 ').slice(0,90):'Scanning\u2026 move closer to a tag or logo.';
          const hit=readBrand(lines.flatMap(l=>l.text.split(/\s+/)),DB)||readLogo(logos,DB);if(hit)seen(hit);else plain(lines);
        }catch(e){if(++fails>2)throw e;worker.terminate();await boot()}
      }
    }
    await new Promise(r=>setTimeout(r,idle<6?60:250));
  }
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
function stop(msg){on=false;v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null;lock?.release?.();lock=null;$('light').style.display='none';$('bar').style.display='none';$('cam').textContent='Start scanning';$('status').textContent=msg}
$('cam').onclick=async()=>{
  if(on)return stop('Stopped.');
  $('cam').disabled=true;
  try{
    sound??=new(window.AudioContext||window.webkitAudioContext)();sound.resume();
    $('status').textContent='Starting camera\u2026';await camera();await prices;
    try{await(ready??=boot())}catch(e){ready=null;worker?.terminate();throw e}
    on=true;prev=null;idle=0;$('cam').textContent='Stop scanning';loop().catch(e=>{ready=null;worker.terminate();stop('The reader stopped: '+e.message+'. Tap Start to try again.')});
  }catch(e){stop(e.name==='NotAllowedError'?'I need the camera. Allow it in your browser settings, then tap Start again.':'Couldn\u2019t start: '+(e.message||'check your connection')+'.')}
  $('cam').disabled=false;
};
document.addEventListener('visibilitychange',()=>{if(document.hidden||!on)return;prev=null;const t=v.srcObject?.getVideoTracks()[0];if(!t||t.readyState==='ended'||v.paused)camera().catch(()=>stop('The camera closed. Tap Start to go again.'));else navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{})});
$('search').oninput=()=>{const q=clean($('search').value);$('list').replaceChildren(...(q?DB.filter(x=>clean(x.brand+x.item).includes(q)).slice(0,40):[]).map(x=>el('li',x.brand+' '+x.item+': about '+usd(x.median)+range(x))))};
