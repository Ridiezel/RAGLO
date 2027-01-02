// Reads words and spots picture logos in a camera frame, in the background, on the device. Word models: PaddleOCR PP-OCRv4 and v6 (Apache 2.0). Logo model: trained for RAGLO. Engine: ONNX Runtime Web (MIT).
importScripts('vendor/ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('vendor/',location.href).href;ort.env.wasm.numThreads=1;
let det,rec,cls,logo,keys,top,det6;
const LOGOS=[];
async function file(name){const r=await fetch(new URL('models/'+name,location.href));if(!r.ok)throw Error('download failed: '+name);return r}
async function load(part){ // words and logos run in separate workers, so neither waits for the other
  const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};let n=0;
  const model=async f=>{const s=await ort.InferenceSession.create(new Uint8Array(await(await file(f)).arrayBuffer()),o);postMessage({loaded:++n});return s};
  if(part==='top'){top=await model('top-4.onnx');return}
  if(part==='hard'){det6??=await model('det-6.onnx');return} // finds faint and small words better but takes longer, so only for tags that stay unread
  if(part==='logos'){LOGOS.push(...(await(await file('logos-3.txt')).text()).trim().split('\n'));logo=await model('logo-3.onnx');return}
  keys=['',...(await(await file('keys-6.txt')).text()).replace(/\r/g,'').replace(/\n$/,'').split('\n'),' '];
  det=await model('det.onnx');rec=await model('rec-6.onnx');cls=await model('cls.onnx');
}
const run=async(s,t)=>{const o=await s.run({[s.inputNames[0]]:t});return o[s.outputNames[0]]};
function tensor(img,mean,std){ // RGBA to planar BGR
  const{data:d,width:w,height:h}=img,n=w*h,a=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let c=0;c<3;c++)a[c*n+i]=(d[i*4+2-c]/255-mean[c])/std[c];
  return new ort.Tensor('float32',a,[1,3,h,w]);
}
function rect(pts){ // smallest rotated box around the points
  pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=p=>{const h=[];for(const q of p){while(h.length>1&&x(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q)}h.pop();return h};
  const h=[...half(pts),...half([...pts].reverse())];let best;
  for(let i=0;i<h.length;i++){
    const a=h[i],b=h[(i+1)%h.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!l)continue;
    const ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
    for(const p of h){const u=p[0]*ux+p[1]*uy,v=p[1]*ux-p[0]*uy;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const w=u1-u0,g=v1-v0;if(!best||w*g<best.w*best.h){const u=(u0+u1)/2,v=(v0+v1)/2;best={w,h:g,cx:u*ux-v*uy,cy:u*uy+v*ux,a:Math.atan2(uy,ux)}}
  }
  return best;
}
function boxes(p,w,h){
  const seen=new Uint8Array(w*h),out=[],q=new Int32Array(w*h);
  for(let s=0;s<w*h;s++){
    if(seen[s]||p[s]<.3)continue;
    let a=0,b=0,sum=0;const edge=[];q[b++]=s;seen[s]=1;
    while(a<b){const i=q[a++],x=i%w,y=i/w|0;sum+=p[i];let rim=x===0||y===0||x===w-1||y===h-1;
      for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(p[j]<.3){rim=true;continue}if(!seen[j]){seen[j]=1;q[b++]=j}}
      if(rim)edge.push([x,y],[x+1,y+1])}
    if(b<12||sum/b<.5)continue;
    const r=rect(edge);if(!r||Math.min(r.w,r.h)<3)continue;
    if(r.h>r.w){[r.w,r.h]=[r.h,r.w];r.a+=Math.PI/2}
    while(r.a>Math.PI*.75)r.a-=Math.PI;while(r.a<=-Math.PI/4)r.a+=Math.PI; // upright, or reading downwards
    const grow=1.6*r.w*r.h/(r.w+r.h);r.w+=grow;r.h+=grow;out.push(r);
  }
  return out;
}
// The same few canvases are used for every look. Safari is slow to give back the memory of new ones.
const kept={};
function canvas(name,w,h){
  const g=kept[name]??=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:name!=='photo'}),c=g.canvas;
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}else{g.resetTransform();g.clearRect(0,0,w,h)}
  return g;
}
function cut(src,r,k,w,flip){ // straightens one line of text to 48 pixels tall
  const g=canvas('line',w,48),s=48/(r.h*k);g.fillStyle='#808080';g.fillRect(0,0,w,48);
  g.translate(r.w*k*s/2,24);g.rotate(-r.a+(flip?Math.PI:0));g.scale(s,s);g.drawImage(src,-r.cx*k,-r.cy*k);return g.getImageData(0,0,w,48);
}
async function spot(bmp){ // strongest match for each picture logo, in a detailed look and a small one that catches logos filling the picture
  const best=new Map();
  for(const N of[448,224]){
    const k=N/Math.max(bmp.width,bmp.height),g=canvas('spot'+N,N,N),n=N*N,a=new Float32Array(n*3);g.fillStyle='#7f7f7f';g.fillRect(0,0,N,N);g.imageSmoothingQuality='high';
    g.drawImage(bmp,0,0,bmp.width*k,bmp.height*k);const d=g.getImageData(0,0,N,N).data;
    for(let i=0;i<n;i++)for(let c=0;c<3;c++)a[c*n+i]=d[i*4+c];
    const o=await run(logo,new ort.Tensor('float32',a,[1,3,N,N])),m=o.data,each=m.length/LOGOS.length;
    LOGOS.forEach((brand,i)=>{let p=best.get(brand)||0;for(let j=i*each;j<(i+1)*each;j++)if(m[j]>p)p=m[j];best.set(brand,p)});
  }
  return[...best].map(([brand,p])=>({brand,p})).filter(x=>x.p>.3).sort((x,y)=>y.p-x.p);
}
async function whole(bmp){ // the whole top: scores for its type, color and pattern, and a fingerprint of how it looks
  const N=224,g=canvas('top',N,N),k=N/Math.max(bmp.width,bmp.height),w=bmp.width*k,h=bmp.height*k;g.fillStyle='#727272';g.fillRect(0,0,N,N);g.imageSmoothingQuality='high';g.drawImage(bmp,(N-w)/2,(N-h)/2,w,h);
  const d=g.getImageData(0,0,N,N).data,n=N*N,a=new Float32Array(n*3),M=[.4815,.4578,.4082],S=[.2686,.2613,.2758];for(let i=0;i<n;i++)for(let c=0;c<3;c++)a[c*n+i]=(d[i*4+c]/255-M[c])/S[c];
  const o=await top.run({image:new ort.Tensor('float32',a,[1,3,N,N])});return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Array.from(v.data)]));
}
async function line(src,r,k,len,flip){ // the words in one box, and how clear they are
  const t=await run(rec,tensor(cut(src,r,k,Math.max(len,160),flip),[.5,.5,.5],[.5,.5,.5])),[,T,C]=t.dims,d=t.data;
  let text='',p=0,n=0,prev=0;
  for(let i=0;i<T;i++){let b=0;for(let c=1;c<C;c++)if(d[i*C+c]>d[i*C+b])b=c;if(b&&b!==prev){text+=keys[b]??'';p+=d[i*C+b];n++}prev=b}
  return{text,score:n?p/n:0};
}
function even(g,w,h){ // evens out the light: every spot compared with its surroundings, so glare and dark tags both become readable
  const s=canvas('tiny',w/24|0,h/24|0),b=canvas('blur',w,h);s.imageSmoothingQuality='high';s.drawImage(g.canvas,0,0,s.canvas.width,s.canvas.height);b.imageSmoothingQuality='high';b.drawImage(s.canvas,0,0,w,h);
  const a=g.getImageData(0,0,w,h),d=a.data,m=b.getImageData(0,0,w,h).data;for(let i=0;i<d.length;i++)if(i%4<3)d[i]=128+(d[i]-m[i])*2.6;g.putImageData(a,0,0);
}
async function read(bmp,side,hard){
  const W=bmp.width,H=bmp.height,S=Math.min(1,side/Math.max(W,H)),w=Math.max(32,Math.round(W*S/32)*32),h=Math.max(32,Math.round(H*S/32)*32);
  const k=W/w,photo=canvas('photo',W,Math.round(h*k)),src=photo.canvas;photo.drawImage(bmp,0,0,src.width,src.height);if(hard==='even')even(photo,src.width,src.height);
  const g=canvas('page',w,h);g.drawImage(src,0,0,w,h);
  const map=await run(hard&&det6||det,tensor(g.getImageData(0,0,w,h),[.485,.456,.406],[.229,.224,.225]));
  const found=boxes(map.data,w,h).sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,10),lines=[];
  for(const r of found){
    const len=Math.min(960,Math.max(48,Math.ceil(r.w/r.h*48)));
    const turned=await run(cls,tensor(cut(src,r,k,192,false),[.5,.5,.5],[.5,.5,.5])),flip=turned.data[1]>.9;
    let got=await line(src,r,k,len,flip),over=flip;
    if(got.score<.9){const other=await line(src,r,k,len,!flip);if(other.score>got.score+.05){got=other;over=!flip}} // unsure: try it upside down too
    if(got.score>.5)lines.push({...got,x:r.cx,y:r.cy,a:r.a+(over?Math.PI:0)});
  }
  if(lines.length){const a=lines[0].a,nx=-Math.sin(a),ny=Math.cos(a);lines.sort((p,q)=>p.x*nx+p.y*ny-q.x*nx-q.y*ny)}
  return lines;
}
onmessage=async({data})=>{
  try{if(data.load){await load(data.load);postMessage({ready:true})}else{const t=performance.now(),out=data.whole?{top:await whole(data.frame)}:logo?{logos:await spot(data.frame)}:{lines:await read(data.frame,data.side||736,data.hard)};data.frame.close();postMessage({...out,ms:performance.now()-t})}}
  catch(e){postMessage({error:e.message})}
};
