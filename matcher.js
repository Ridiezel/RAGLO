// Turns words read by the camera into a brand, an item and a price. No page code in here, so it can be tested alone.
const STRICT=new Set(['CHAMPION','SUPREME','COLUMBIA','STARTER','BURTON','SCHOTT','MARMOT','MISSONI','EVERLANE','MADEWELL','WOOLRICH','MONCLER','EQUIPMENT','SUNDANCE','TALBOTS','ATHLETA','ORVIS','BONOBOS','EXPRESS','STAFFORD','NAUTICA','MAMMUT']);
const ALIAS={'LOFT':['LOFT','ANNTAYLORLOFT','LOFTOUTLET'],'The North Face':['THENORTHFACE','NORTHFACE'],'Polo Ralph Lauren':['POLOBYRALPHLAUREN','POLORALPHLAUREN','RALPHLAUREN'],'RRL':['RRL','DOUBLERL','RALPHLAURENRRL'],
"Levi's":['LEVIS','LEVISTRAUSS'],'BAPE':['BAPE','ABATHINGAPE','BATHINGAPE'],'Harley-Davidson':['HARLEYDAVIDSON'],'Fear of God Essentials':['FEAROFGODESSENTIALS','ESSENTIALSFEAROFGOD'],
'Stussy':['STUSSY'],'Versace':['GIANNIVERSACE','VERSACE'],'Alo Yoga':['ALOYOGA'],'Wilsons Leather':['WILSONSLEATHER','WILSONS'],'White + Warren':['WHITEWARREN'],'Hugo Boss':['HUGOBOSS','BOSSHUGOBOSS'],'Saint Laurent':['SAINTLAURENT','YVESSAINTLAURENT','SAINTLAURENTPARIS'],'Dior':['CHRISTIANDIOR','DIOR'],'Lafayette 148':['LAFAYETTE148'],'Langlitz Leathers':['LANGLITZ','LANGLITZLEATHERS'],'Vanson':['VANSON','VANSONLEATHERS'],'Lauren Ralph Lauren':['LAURENRALPHLAUREN'],'Ann Taylor':['ANNTAYLOR'],'St. John':['STJOHN','STJOHNCOLLECTION'],'Lululemon':['LULULEMON','LULULEMONATHLETICA'],'Off-White':['OFFWHITECOVIRGILABLOH','OFFWHITEVIRGILABLOH','VIRGILABLOH'],'Abercrombie & Fitch':['ABERCROMBIEFITCH','ABERCROMBIE'],'American Eagle':['AMERICANEAGLE'],'Ermenegildo Zegna':['ERMENEGILDOZEGNA','ZEGNA'],'BCBGMAXAZRIA':['BCBGMAXAZRIA','BCBG'],'DKNY':['DKNY','DONNAKARANNEWYORK'],'H&M':['HMDIVIDED','HENNESMAURITZ'],'Chaps':['CHAPS','CHAPSRALPHLAUREN']};
// Words that name a style. They only count together with the brand.
const MODEL={'Alpha jacket':['ALPHA'],'Atom jacket':['ATOM'],'Beta jacket':['BETA'],'Cerium jacket':['CERIUM'],'Proton jacket':['PROTON'],'Super Puff':['SUPERPUFF'],'Cocoon coat':['COCOON'],'TNA hoodie':['TNA'],
'Beaufort jacket':['BEAUFORT'],'Bedale jacket':['BEDALE'],'quilted jacket':['QUILTED'],'Chilliwack bomber':['CHILLIWACK'],'Expedition parka':['EXPEDITION'],'HyBridge jacket':['HYBRIDGE'],'Detroit jacket':['DETROITJACKET'],'chore coat':['CHORE'],
'Bugaboo jacket':['BUGABOO'],'PFG shirt':['PFG'],'vintage 3D Emblem tee':['3DEMBLEM'],'Rollneck sweater':['ROLLNECK'],'Maya jacket':['MAYA'],'Tech Fleece':['TECHFLEECE'],'ACG jacket':['ACG'],'Denali fleece':['DENALI'],'McMurdo parka':['MCMURDO'],'Nuptse jacket':['NUPTSE'],'ThermoBall jacket':['THERMOBALL'],
'Better Sweater':['BETTERSWEATER'],'Down Sweater':['DOWNSWEATER'],'Houdini jacket':['HOUDINI'],'Nano Puff':['NANOPUFF'],'Retro-X fleece':['RETROX'],'Synchilla Snap-T':['SYNCHILLA','SNAPT'],'Torrentshell':['TORRENTSHELL'],'Westerley cardigan':['WESTERLEY'],'rugby shirt':['RUGBY'],'cable-knit sweater':['CABLEKNIT'],'vintage satin jacket':['SATIN'],'box logo hoodie':['BOXLOGO'],'Define jacket':['DEFINE'],'Scuba hoodie':['SCUBA'],'Align tank':['ALIGN'],'Polo Bear sweater':['POLOBEAR'],'Hi Tech, Stadium or Snow Beach piece (1990s)':['HITECH','SNOWBEACH','STADIUM'],'Purple Label shirt or knit':['PURPLELABEL'],'Purple Label suit, sport coat or blazer':['PURPLELABEL'],'Better Sweater 1/4-zip':['BETTERSWEATER'],'Better Sweater vest':['BETTERSWEATER'],'Nano Puff vest':['NANOPUFF'],'Retro-X fleece vest':['RETROX'],'R1 fleece':['R1','REGULATOR'],'Capilene base layer':['CAPILENE'],'Board Shirt':['BOARDSHIRT'],'49er jacket':['49ER'],'LEAF jacket':['LEAF'],'Beta AR jacket':['BETAAR'],'Alpha SV jacket':['ALPHASV'],'Beta LT jacket':['BETALT'],'Shark full-zip hoodie':['SHARK'],'WIP Detroit jacket':['WIP','WORKINPROGRESS'],'WIP hoodie':['WIP','WORKINPROGRESS'],'Langford or Wyndham parka':['LANGFORD','WYNDHAM'],'Kensington, Shelburne or Rossclair parka':['KENSINGTON','SHELBURNE','ROSSCLAIR'],'Lodge or Crofton down jacket':['LODGE','CROFTON'],'Kensington trench coat':['KENSINGTON'],'vintage jacket (1990s)':['VINTAGE1990S'],'vintage shirt, tee or sweater (1990s)':['VINTAGE1990S'],'Supreme x The North Face jacket':['SUPREME'],'Mountain Jacket (Gore-Tex)':['MOUNTAINJACKET'],'vintage trucker jacket (Made in USA)':['MADEINUSA','MADEINTHEUSA'],'vintage soccer jersey':['VINTAGE1990S'],'vintage jacket or windbreaker':['VINTAGE1990S'],'vintage track jacket':['VINTAGE1990S'],'vintage Big E jacket':['BIGE'],'Swiftly Tech top':['SWIFTLY','SWIFTLYTECH'],'Metal Vent Tech top':['METALVENT'],'Polo Sport piece (1990s)':['POLOSPORT'],'Big Pony polo shirt':['BIGPONY'],'Active jacket':['ACTIVEJACKET'],'Reverse Weave':['REVERSEWEAVE']};
const FAKED=new Set(['Moncler','Canada Goose','Supreme','BAPE',"Arc'teryx",'Burberry','Versace','Stussy','Fear of God Essentials','Moose Knuckles','Polo Ralph Lauren','The North Face','Louis Vuitton','Gucci','Dior','Prada','Saint Laurent','Hermes','Chanel','Balenciaga','Loro Piana','Tom Ford']);
const clean=s=>s.normalize('NFD').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
const TYPES={jacket:'Jacket / coat / fleece',blazer:'Suit / blazer',vest:'Vest',quarterzip:'Quarter-zip',hoodie:'Hoodie / sweatshirt',sweater:'Sweater',shirt:'Dress shirt / button-up',polo:'Polo / rugby',tee:'T-shirt',tank:'Tank top'};
const MIXED=new Set(['shirt','polo','tee','tank']); // a 'top' price covers these when there is no exact one
function dist(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}
  return p[b.length];
}
const runs=t=>{const o=[];for(let i=0;i<t.length;i++)for(let n=1,s='';n<=5&&i+n<=t.length;n++)o.push(s+=t[i+n-1]);return o};
// Maker numbers printed on US care tags. They name the company, so they still work when the brand label is cut out.
const RN={51884:'Patagonia',41381:'Polo Ralph Lauren',14806:'Carhartt'};
function readBrand(words,db){
  const t=words.map(clean).filter(Boolean),r=runs(t);
  let best=null;
  for(const brand of new Set(db.map(x=>x.brand)))for(const a of ALIAS[brand]||[clean(brand)]){
    const slack=STRICT.has(a)||a.length<7?0:a.length>=12?2:1;
    for(const s of r){
      const d=s===a?0:slack?dist(s,a,slack):9;
      if(d<=slack&&(!best||a.length-d*3>best.score))best={brand,score:a.length-d*3,sure:d===0&&a.length>=8};
    }
  }
  // Under Armour's big chest print reads a few letters off when the shirt is creased. It's an everyday brand, so one look is enough.
  if(!best&&db.some(x=>x.brand==='Under Armour'))for(let i=0;i+1<t.length;i++)if(t[i+1].length>3&&t[i+1].includes('M')&&t[i+1].length<8&&dist(t[i],'UNDER',1)<2&&dist(t[i]+t[i+1],'UNDERARMOUR',3)<4)best={brand:'Under Armour',score:9,sure:true};
  if(!best){const n=words.join(' ').match(/\bRN[\s#:.NoO]*(\d{5,6})\b/i)?.[1];if(RN[n])best={brand:RN[n],sure:false,rn:n}}
  if(!best)return null;
  // Cheaper sister labels that share the famous name.
  const all=t.join('');
  if(best.brand==='Lauren Ralph Lauren'&&all.includes('POLO')&&!all.includes('LAURENRALPH'))best.brand='Polo Ralph Lauren';
  if(all.includes('RALPHLAUREN')&&all.includes('CHAPS'))best.brand='Chaps';
  const models=db.filter(x=>x.brand===best.brand&&(MODEL[x.item]||[]).some(k=>r.includes(k))).map(x=>x.item);
  return{brand:best.brand,sure:best.sure,rn:best.rn,score:best.score,models,usa:/MADEINUSA|MADEINTHEUSA/.test(all)};
}
// The wider brand list (brands.json): [name, group, [spellings], alone]. 'alone' names are also everyday words, so they must fill a whole line; spellings with + don't have to.
const GROUP={luxury:'Luxury brand',designer:'Designer brand',gem:'Sought-after vintage or specialist brand',streetwear:'Streetwear brand',band:'Band or pop-culture piece',mid:'Mid-range brand',common:'Everyday brand'};
const HOT=new Set(['luxury','designer','gem','streetwear','band']);
const blur=s=>s.replace(/[1L]/g,'I').replace(/0/g,'O').replace(/[58]/g,'S').replace(/3/g,'E'); // letters and digits that look alike
function readWide(lines,wide){
  const all=lines.flatMap(l=>l.text.split(/\s+/)).map(clean).filter(Boolean),r=new Set(runs(all)),single=new Set(all),whole=new Set(lines.filter(l=>l.score===undefined||l.score>=.8).map(l=>clean(l.text)));
  for(const s of[...whole])if(/[A-Z]{4}(\d\d|\d{4})$/.test(s))whole.add(s.replace(/\d+$/,'')); // the size printed right after the name
  const shape=new Set([...whole].filter(s=>s.length>4).map(blur)),clear=[...whole].filter(s=>s.length>5&&/^\D+$/.test(s));
  let best=null;
  for(const[name,group,spell,alone]of wide)for(let a of spell){
    const free=(!alone||a[0]==='+')&&a[0]!=='!';if(a[0]==='+'||a[0]==='!')a=a.slice(1); // ! must fill a whole line even if the brand's other spellings don't
    let d=9;
    if(!free)d=whole.has(a)?0:9;
    else if(a.length<6)d=single.has(a)||whole.has(a)?0:9;
    else if(r.has(a))d=0;
    else if(a.length>8){const k=a.length>12?2:1;for(const s of r)if(Math.abs(s.length-a.length)<=k&&(s[0]===a[0]||s.at(-1)===a.at(-1))){const e=dist(s,a,k);if(e<d)d=e}if(d>k)d=9}
    if(d===9&&free&&a.length>4&&shape.has(blur(a)))d=1;
    if(d===9&&free&&!HOT.has(group)&&a.length>5&&a.length<9&&clear.some(s=>(s[0]===a[0]||s.at(-1)===a.at(-1))&&dist(s,a,1)<2))d=1; // one letter off is fine for an everyday brand
    if(d<9&&(!best||a.length-d*3>best.score))best={brand:name,group,score:a.length-d*3,sure:d===0&&free&&a.length>(HOT.has(group)?7:6),models:[]};
  }
  return best;
}
// Fabric and product names that belong to one company, for tags where the logo is a picture or worn off.
const OWN={DRIFIT:'Nike',THERMAFIT:'Nike',STORMFIT:'Nike',CLIMAFIT:'Nike',TECHFLEECE:'Nike',AEROREACT:'Nike',CLIMALITE:'Adidas',CLIMACOOL:'Adidas',CLIMAWARM:'Adidas',AEROREADY:'Adidas',HEATGEAR:'Under Armour',COLDGEAR:'Under Armour',ALLSEASONGEAR:'Under Armour',DRYCELL:'Puma',WARMCELL:'Puma',PLAYDRY:'Reebok',SPEEDWICK:'Reebok',
OMNIHEAT:'Columbia',OMNITECH:'Columbia',OMNISHADE:'Columbia',OMNIWICK:'Columbia',OMNISHIELD:'Columbia',HYVENT:'The North Face',DRYVENT:'The North Face',FLASHDRY:'The North Face',NUPTSE:'The North Face',SUMMITSERIES:'The North Face',CAPILENE:'Patagonia',H2NO:'Patagonia',SYNCHILLA:'Patagonia',REVERSEWEAVE:'Champion',GHOSTWHISPERER:'Mountain Hardwear',RAINDEFENDER:'Carhartt'};
// One answer from both lists. The longer name wins, so Versace Jeans Couture doesn't pass as Versace.
function identify(lines,db,wide){
  const hit=name(lines,db,wide)||name([...lines].reverse(),db,wide);if(hit)return hit; // the second try is for names stacked on two lines and read bottom first
  const k=lines.filter(l=>!(l.score<.85)).map(l=>clean(l.text)).find(x=>OWN[x]);
  return k?{brand:OWN[k],group:wide.find(x=>x[0]===OWN[k])?.[1],score:5,sure:false,models:[]}:null;
}
function name(lines,db,wide){
  lines=lines.filter(l=>!/v[eê]tements\s+(de|d')/i.test(l.text)); // French for "clothing", not the brand
  const a=readBrand(lines.flatMap(l=>l.text.split(/\s+/)),db),b=readWide(lines,wide),group=n=>wide.find(x=>x[0]===n)?.[1];
  if(b&&(!a||b.brand!==a.brand&&b.score>a.score)&&!(a&&(a.models.length||a.rn)))return b;
  return a?{...a,group:group(a.brand)}:null;
}
const DULL=/MADEIN|HECHO|FABRIQU|CHIN[AE]$|^CHN|^(VIETNAM|BANGLADESH|INDIA|INDONESIA|CAMBODIA|PAKISTAN|MEXICO|HONDURAS|TURKEY|THAILAND|GUATEMALA|ELSALVADOR|NICARAGUA|JORDANIE|SRILANKA|USA)$|COTTON|COTON|ALGODON|POLYEST|SPANDEX|ELASTAN|NYLON|RAYON|VISCOSE|WOOL$|MACHINE|WASH|TUMBLE|BLEACH|^IRON|DRYCLEAN|DRYLOW|REVERSE|EXCLUSIVE|^ESTD?|^(X*SMALL|X*LARGE|MEDIUM|SIZE|TALLA|TAILLE|REGULAR|CLASSICFIT|SLIMFIT)$|^RN\d|^CA\d/;
// The clear words on a tag when no priced brand was found, as [{key,text}].
function readPlain(lines){
  return lines.map(l=>({key:clean(l.text),text:l.text.replace(/[^\p{L}\p{N}&' -]/gu,'').trim(),score:l.score})).filter(l=>l.score>=.88&&/^[A-Z]{5,}$/.test(l.key)&&/[AEIOUY]/.test(l.key)&&!DULL.test(l.key));
}
// A tag is there (size, fabric, care or country words), whether or not its brand can be read.
const hasTag=lines=>lines.some(l=>l.score>.85&&(DULL.test(clean(l.text))||/^(X{0,3}[SL]|[2-5]XL|(EUR|US|UK|CN) ?\d.*|\d{2,3} ?% ?[A-Za-z]{4,}.*)$/i.test(l.text.trim())));
// A picture logo counts when it is clear and no other logo comes close.
const LOGO_MIN=.7,LOGO_STRICT={Stussy:.8,'Harley-Davidson':.8,'Tommy Hilfiger':.8},LUX=new Set(['luxury','designer']); // checked on real photos: 150 of these brands, 599 of other brands, 900 from sports and 300 of plain clothes
function readLogo(logos,db,wide=[]){
  const[a,b]=logos||[];if(!a||b&&b.p>a.p*.7)return null;
  const w=wide.find(x=>x[0]===a.brand);if(a.p<(LOGO_STRICT[a.brand]||(LUX.has(w?.[1])?.8:LOGO_MIN)))return null; // a false luxury alarm costs money, so those must be surer
  return w||db.some(x=>x.brand===a.brand)?{brand:a.brand,group:w?.[1],sure:false,logo:true,p:a.p,models:[]}:null;
}
const keep=(m,cost)=>m*(1-.136)-.4-cost; // eBay fee, buyer pays postage
// Product lines printed on tags or fronts. They say which piece it is and often what type, even when there is no price for that exact line.
const LINES={Nike:[['Dri-FIT','DRIFIT'],['Therma-FIT','THERMAFIT','hoodie'],['Storm-FIT','STORMFIT','jacket'],['Clima-FIT','CLIMAFIT','jacket'],['Nike Pro','NIKEPRO','tee'],['Team Nike','TEAMNIKE'],['Nike SB','NIKESB'],['Nike Golf','NIKEGOLF','polo'],['Windrunner','WINDRUNNER','jacket']],
Adidas:[['Climalite','CLIMALITE'],['Climacool','CLIMACOOL'],['Climawarm','CLIMAWARM','hoodie'],['Originals','ADIDASORIGINALS'],['Terrex','TERREX','jacket'],['Firebird','FIREBIRD','jacket']],
'Under Armour':[['HeatGear','HEATGEAR','tee'],['ColdGear','COLDGEAR'],['AllSeasonGear','ALLSEASONGEAR'],['Storm','UASTORM','hoodie'],['Threadborne','THREADBORNE','tee']],
Columbia:[['Omni-Heat','OMNIHEAT','jacket'],['Omni-Tech','OMNITECH','jacket'],['Titanium','TITANIUM','jacket'],['Interchange','INTERCHANGE','jacket']],
Patagonia:[['Micro Puff','MICROPUFF','jacket'],['Micro D','MICROD','jacket'],['R2','R2','jacket'],['Worn Wear','WORNWEAR'],['H2No','H2NO','jacket']],
'The North Face':[['Summit Series','SUMMITSERIES','jacket'],['HyVent','HYVENT','jacket'],['DryVent','DRYVENT','jacket'],['Apex','APEXBIONIC','jacket'],['Steep Tech','STEEPTECH','jacket'],['FlashDry','FLASHDRY','tee']],
"Arc'teryx":[['Gamma','GAMMA','jacket'],['Zeta','ZETA','jacket'],['Kyanite','KYANITE','jacket'],['Covert','COVERT','jacket'],['Motus','MOTUS','tee']],
Carhartt:[['Rain Defender','RAINDEFENDER','hoodie'],['Force','FORCE','tee'],['Relaxed Fit','RELAXEDFIT'],['Loose Fit','LOOSEFIT'],['Santa Fe','SANTAFE','jacket']],
'Ralph Lauren':[],'Tommy Hilfiger':[['Tommy Jeans','TOMMYJEANS'],['Hilfiger Athletics','HILFIGERATHLETICS']],
Lululemon:[['Silverescent','SILVERESCENT','tee'],['Everlux','EVERLUX'],['Nulu','NULU'],['Luon','LUON']],"Levi's":[['Sherpa','SHERPA','jacket'],['Vintage Clothing','VINTAGECLOTHING']],Burberry:[['Brit','BURBERRYBRIT'],['London','BURBERRYLONDON']],
'Mountain Hardwear':[['Ghost Whisperer','GHOSTWHISPERER','jacket']],Marmot:[['PreCip','PRECIP','jacket']],Champion:[['Eco Fleece','ECOFLEECE','hoodie'],['Powerblend','POWERBLEND','hoodie']]};
function readLine(lines,brand){
  const l=LINES[brand];if(!l)return null;const r=new Set(runs(lines.flatMap(x=>x.text.split(/\s+/)).map(clean).filter(Boolean))),f=l.find(x=>r.has(x[1]));return f?{line:f[0],kind:f[2]||''}:null;
}
// The cheapest and dearest used piece this brand could be, each with a name. Ends without real sales are marked rough.
const NAMED={tee:'T-shirt',sweater:'sweater',jacket:'jacket'};
function ends(hit,type,rows,est){
  const e=rows.filter(x=>!/ x /.test(x.item)).map(x=>({name:x.item,low:x.low||x.median,high:x.high||x.median,at:x.median}));
  if(!type&&est){ // type not known: fill in the kinds of top we have no sales for
    const outer=rows.length&&rows.every(x=>/jacket|vest/.test(x.type))&&hit.group==='gem'; // a coat maker, so don't invent a T-shirt
    for(const t of Object.keys(NAMED)){if(outer||rows.some(x=>x.type===t||x.type==='top'&&t==='tee'))continue;const g=guess(hit,t,est);if(g)e.push({name:NAMED[t],low:g.low,high:g.high,at:(g.low+g.high)/2,rough:true})}
  }
  if(e.length<2)return null;const lo=e.reduce((a,b)=>b.low<a.low?b:a),hi=e.reduce((a,b)=>b.high>a.high?b:a);
  return lo===hi?null:{lo,hi};
}
// A rough used range when there is no sold price: built by scripts/estimates.mjs from the sold prices of similar brands. Never enough for a gem alert.
function guess(hit,type,est){
  if(!est)return null;const t=type||'top',nice=n=>n<50?Math.round(n):Math.round(n/5)*5;
  if(hit.group==='band'&&(!type||type==='tee'||type==='top'))return{low:30,high:130};
  const at=(g,own)=>est.type[t]+(est.level[g]??0)+own;
  if(!hit.group)return{low:nice(Math.exp(at('common',0)+est.far[0])),high:nice(Math.exp(at('mid',0)))}; // brand unknown: everyday, up to mid-range
  const g=hit.group==='band'?'mid':hit.group,own=est.own[hit.brand],r=own===undefined?est.far:est.near,m=at(g,own||0);
  return{low:nice(Math.exp(m+r[0])),high:nice(Math.exp(m+r[1])),more:HOT.has(g)}; // more: the best pieces go well past the usual range
}
function value(hit,type,db,cost,want,est){
  const all=db.filter(x=>x.brand===hit.brand),own=all.filter(x=>x.type!=='any'),rows=own.length?own:all;
  let inType=type?own.filter(x=>x.type===type):rows;
  if(!inType.length&&MIXED.has(type))inType=own.filter(x=>x.type==='top');
  const sure=own.filter(x=>hit.models.includes(x.item));if(type&&sure.length&&!inType.some(x=>sure.includes(x)))inType=sure; // the tag names the item, so it beats a type picked for an earlier top
  if(!inType.length)inType=all.filter(x=>x.type==='any');
  if(!inType.length)return{level:HOT.has(hit.group)?'check':'common',bare:true,rows,more:[],ends:type?null:ends(hit,type,rows,est)};
  const rough=inType.every(x=>x.type==='any'); // one price for everything the brand sells, so never a sure gem
  const named=inType.filter(x=>hit.models.includes(x.item));
  const plain=inType.filter(x=>!MODEL[x.item]);
  const use=named.length?named:plain.length?plain:inType;
  const floor=Math.min(...use.map(x=>x.median)),top=Math.max(...use.map(x=>x.median));
  const poor=top<30||!HOT.has(hit.group)?'common':'skip';
  const mixed=use.some(x=>x.mixed); // sales that may include unworn pieces, so the used price could be lower: never a sure gem
  const level=keep(floor,cost)>=want?rough||mixed?'check':'gem':keep(top,cost)>=want?'check':poor;
  const more=named.length?[]:inType.filter(x=>!use.includes(x)&&x.median>top&&keep(x.median,cost)>=want).sort((a,b)=>b.median-a.median);
  const span=named.length?null:ends(hit,type,inType,est),cheap=span?.lo.rough&&keep(span.lo.low,cost)<want; // could just as well be a cheap piece, so look closer first
  return{level:level===poor&&more.length||level==='gem'&&cheap?'check':level,ends:span,list:inType,use,more,floor,top,rough,mixed,profit:keep(floor,cost)};
}
