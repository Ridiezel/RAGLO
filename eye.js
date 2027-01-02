// What the whole top looks like: its type, color and pattern, which known piece it most resembles, and whether you have saved it before.
const SHAPES=['jacket','blazer','vest','quarterzip','hoodie','sweater','shirt','polo','tee','tank','none'],COLORS=['black','white','gray','blue','red','green','pink','yellow','beige','brown','purple','orange','multicolor'],PATTERNS=['','striped','checked','floral','graphic','animal print',''];
const EYE={model:4,type:.5,color:.5,pattern:.6,like:.7,same:.94}; // how sure it has to be
const soft=(a,k=1)=>{const m=Math.max(...a),e=a.map(x=>Math.exp((x-m)*k)),s=e.reduce((x,y)=>x+y);return e.map(x=>x/s)},mean=l=>l[0].map((_,i)=>l.reduce((s,a)=>s+a[i],0)/l.length);
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
const pack=v=>{const m=Math.max(...v.map(Math.abs))||1;return btoa(String.fromCharCode(...v.map(x=>Math.round(x/m*127)+128)))},unpack=s=>unit([...atob(s)].map(c=>c.charCodeAt(0)-128));
// Looks over the last few seconds, put together. One blurry or half-hidden view doesn't decide it.
function gather(looks){
  if(looks.length<2)return null;const p=mean(looks.map(x=>x.type)),i=p.indexOf(Math.max(...p));
  if(SHAPES[i]==='none'||p[i]<EYE.type)return null;
  const c=mean(looks.map(x=>x.color)),j=c.indexOf(Math.max(...c)),q=mean(looks.map(x=>x.pattern)),k=q.indexOf(Math.max(...q));
  return{type:SHAPES[i],p:p[i],color:c[j]>=EYE.color?COLORS[j]:'',pattern:q[k]>=EYE.pattern?PATTERNS[k]:'',emb:unit(mean(looks.map(x=>x.emb)))};
}
const see=r=>({type:soft([...r.type]),color:[...r.color].map(x=>1/(1+Math.exp(-x))),pattern:soft([...r.pattern]),emb:[...r.emb]});
// Of the pieces I have prices for from this brand, the one it looks most like.
function alikeTo(piece,brand,type,db,looks){
  const of=looks.filter(x=>x.brand===brand).map(x=>({...x,row:db.find(r=>r.brand===brand&&r.item===x.item)})).filter(x=>x.row&&(!type||x.row.type===type||x.row.type==='top'&&MIXED.has(type)));
  if(of.length<2)return null;const p=soft(of.map(x=>dot(piece.emb,x.emb)),100),i=p.indexOf(Math.max(...p));return p[i]>=EYE.like?{row:of[i].row,p:p[i]}:null;
}
// A piece I have a real photo of (known.json). With no brand read, only pieces with a look of their own count, and each has its own bar: higher than any of thousands of other tops came. A brand from the tag lowers the bar.
const kin=(a,b)=>a===b||/Ralph Lauren|^Polo |^RRL$/.test(a)&&/Ralph Lauren|^Polo |^RRL$/.test(b);
function knownPiece(piece,brand,type,refs){
  let best=null;for(const r of refs){if(brand?!kin(r.brand,brand):!r.alone)continue;if(type&&type!==r.type)continue;
    const s=Math.max(...r.e.map(e=>dot(piece.emb,e))),m=s-(brand?r.near:r.alone);if(m>=0&&(!best||m>best.m))best={r,m,s}}
  return best?.r||null;
}
// A top you saved earlier, if this is clearly the same one.
function savedLike(piece,saved){let best=null;for(const x of saved){if(x.m!==EYE.model)continue; // fingerprints from an older model don't compare
    const s=dot(piece.emb,x.v??=unpack(x.e));if(s>=EYE.same&&(!best||s>best.s))best={x,s}}return best?.x||null}
