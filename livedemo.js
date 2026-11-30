'use strict';
/* Live demo: real in-browser detection with onnxruntime-web + two YOLOX models (Apache-2.0).
   Nothing is scripted; nothing leaves the machine. See MODELS.md. */
(function(){
function tok(n,f){try{var v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();return v||f;}catch(e){return f;}}
function pal(){return [tok('--a1','#C8F560'),tok('--a2','#8EE3EF'),tok('--a3','#D9C2FF'),tok('--a4','#FFB36B'),tok('--a5','#FF8A8A'),tok('--ink','#F1F3EC')];}
const COCO=['person','bicycle','car','motorcycle','airplane','bus','train','truck','boat','traffic light','fire hydrant','stop sign','parking meter','bench','bird','cat','dog','horse','sheep','cow','elephant','bear','zebra','giraffe','backpack','umbrella','handbag','tie','suitcase','frisbee','skis','snowboard','sports ball','kite','baseball bat','baseball glove','skateboard','surfboard','tennis racket','bottle','wine glass','cup','fork','knife','spoon','bowl','banana','apple','sandwich','orange','broccoli','carrot','hot dog','pizza','donut','cake','chair','couch','potted plant','bed','dining table','toilet','tv','laptop','mouse','remote','keyboard','cell phone','microwave','oven','toaster','sink','refrigerator','book','clock','vase','scissors','teddy bear','hair drier','toothbrush'];
const INP=416,MODELS=[{name:'YOLOX-Tiny',file:'models/yolox_tiny.onnx'},{name:'YOLOX-Nano',file:'models/yolox_nano.onnx'}];
let sessions=null,loading=null,backend='';
const pre=document.createElement('canvas'),pctx=pre.getContext('2d',{willReadFrequently:true});

async function ensureModels(onStatus){
 if(sessions)return sessions;
 if(loading)return loading;
 loading=(async()=>{
  ort.env.wasm.wasmPaths=new URL('lib/ort/',document.baseURI).href;ort.env.wasm.numThreads=1;ort.env.wasm.simd=true;
  const eps=[];try{if(navigator.gpu)eps.push('webgpu');}catch(e){}eps.push('wasm');
  const out=[];
  for(const m of MODELS){onStatus&&onStatus('Loading '+m.name+' ...');
   let s=null;for(const ep of eps){try{s=await ort.InferenceSession.create(m.file,{executionProviders:[ep]});backend=ep;break;}catch(e){}}
   if(!s)throw new Error('Could not start '+m.name);
   out.push({name:m.name,s,inName:s.inputNames[0],outName:s.outputNames[0]});}
  sessions=out;return out;
 })();
 return loading;
}
function preprocess(src,w0,h0){
 const r=Math.min(INP/h0,INP/w0),nw=Math.round(w0*r),nh=Math.round(h0*r);
 pre.width=INP;pre.height=INP;pctx.fillStyle='rgb(114,114,114)';pctx.fillRect(0,0,INP,INP);
 pctx.drawImage(src,0,0,w0,h0,0,0,nw,nh);
 const d=pctx.getImageData(0,0,INP,INP).data,chw=new Float32Array(3*INP*INP),P=INP*INP;
 for(let p=0;p<P;p++){const i=p*4;chw[p]=d[i+2];chw[P+p]=d[i+1];chw[2*P+p]=d[i];}
 return {chw,ratio:r};
}
function decode(out,ratio,conf){
 const strides=[8,16,32],res=[];let idx=0;
 for(const s of strides){const g=INP/s;for(let yy=0;yy<g;yy++)for(let xx=0;xx<g;xx++){
  const o=idx*85;idx++;const obj=out[o+4];if(obj<0.1)continue;
  let best=0,bc=0;for(let c=0;c<80;c++){const v=out[o+5+c];if(v>best){best=v;bc=c;}}
  const score=obj*best;if(score<conf)continue;
  const cx=(out[o+0]+xx)*s,cy=(out[o+1]+yy)*s,w=Math.exp(out[o+2])*s,h=Math.exp(out[o+3])*s;
  res.push({x0:(cx-w/2)/ratio,y0:(cy-h/2)/ratio,x1:(cx+w/2)/ratio,y1:(cy+h/2)/ratio,score,cls:bc});
 }}
 return res;
}
function iou(a,b){const x0=Math.max(a.x0,b.x0),y0=Math.max(a.y0,b.y0),x1=Math.min(a.x1,b.x1),y1=Math.min(a.y1,b.y1);const i=Math.max(0,x1-x0)*Math.max(0,y1-y0);const ua=(a.x1-a.x0)*(a.y1-a.y0)+(b.x1-b.x0)*(b.y1-b.y0)-i;return i<=0?0:i/ua;}
function nms(boxes,thr){boxes.sort((a,b)=>b.score-a.score);const keep=[];for(const b of boxes){let ok=true;for(const k of keep){if(k.cls===b.cls&&iou(k,b)>thr){ok=false;break;}}if(ok)keep.push(b);}return keep;}
async function runModel(m,chw){
 const t=new ort.Tensor('float32',chw,[1,3,INP,INP]);const o=await m.s.run({[m.inName]:t});return o[m.outName].data;
}
async function detect(src,w0,h0,conf){
 const ms=await ensureModels();const {chw,ratio}=preprocess(src,w0,h0);
 const per=[];for(const m of ms){const out=await runModel(m,chw);per.push(nms(decode(out,ratio,conf||0.3),0.45));}
 // ensemble: match boxes across the two models (same class, IoU>0.5)
 const [A,B]=per,used=new Array(B.length).fill(false),fused=[];
 A.forEach(a=>{let bi=-1,bv=0.5;B.forEach((b,j)=>{if(!used[j]&&b.cls===a.cls){const v=iou(a,b);if(v>bv){bv=v;bi=j;}}});
  if(bi>=0){used[bi]=true;const b=B[bi];fused.push({x0:(a.x0+b.x0)/2,y0:(a.y0+b.y0)/2,x1:(a.x1+b.x1)/2,y1:(a.y1+b.y1)/2,score:Math.max(a.score,b.score),cls:a.cls,agree:2});}
  else fused.push({...a,agree:1});});
 B.forEach((b,j)=>{if(!used[j])fused.push({...b,agree:1});});
 return {fused,counts:count(fused),backend};
}
function count(boxes){const c={};boxes.forEach(b=>{if(b.agree===2||b.score>0.35){c[COCO[b.cls]]=(c[COCO[b.cls]]||0)+1;}});return c;}
function draw(ox,boxes,sx,sy){ox.lineWidth=3;ox.font='800 13px Avenir,sans-serif';const PAL=pal();boxes.forEach(b=>{
 const x=b.x0*sx,y=b.y0*sy,w=(b.x1-b.x0)*sx,h=(b.y1-b.y0)*sy;const two=b.agree===2;const col=PAL[b.cls%PAL.length];
 ox.strokeStyle=col;ox.lineWidth=two?3:1.5;ox.setLineDash(two?[]:[5,4]);ox.strokeRect(x,y,w,h);ox.setLineDash([]);
 const lbl=COCO[b.cls]+' '+Math.round(b.score*100)+'%'+(two?'':' (1 model)');ox.font='800 12px Avenir,sans-serif';const tw=ox.measureText(lbl).width+10;
 ox.fillStyle=col;ox.fillRect(x,Math.max(0,y-17),tw,17);ox.fillStyle='#fff';ox.fillText(lbl,x+5,Math.max(11,y-5));
});}

/* ---------- UI ---------- */
window.renderLiveDemo=function(host){
 host.innerHTML=`
 <div class="greet"><h1>Live demo · real models in your browser</h1></div>
 <div class="block"><div style="font-weight:800">Upload your own image or short video, or pick a sample. Two open-source detectors run here, in this page. Nothing is scripted and nothing leaves your machine.</div>
  <div class="row" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
   <label class="btn pri" style="cursor:pointer">Upload image or video<input id="ldfile" type="file" accept="image/*,video/*" style="display:none"></label>
   <button class="btn" data-s="media/samples/supermarket.jpg">Sample: supermarket</button>
   <button class="btn" data-s="media/samples/warehouse.jpg">Sample: warehouse</button>
   <button class="btn" data-s="media/samples/aisle_clip.mp4">Sample: aisle clip</button>
   <span id="ldstatus" style="font-size:13px;color:var(--sub)"></span>
  </div>
  <div style="position:relative;width:100%;max-width:860px;background:#000" id="ldstage">
   <img id="ldimg" style="display:none;width:100%" crossorigin="anonymous">
   <video id="ldvid" style="display:none;width:100%" muted playsinline></video>
   <canvas id="ldcanvas" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
  </div>
  <div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
   <button class="btn pri" id="ldrun">Run detection</button>
   <button class="btn" id="ldzone">Draw a zone</button>
   <span id="ldbackend" style="font-size:12px;color:var(--sub)"></span>
  </div>
 </div>
 <div class="lower">
  <div class="reg"><div class="cap">WHAT THE MODELS FOUND · COUNTS BY CLASS</div><div class="tablewrap"><table id="ldcounts"><tbody><tr><td style="color:var(--sub);padding:14px 7px">Run detection to see counts.</td></tr></tbody></table></div>
   <div class="cap" style="margin-top:8px">AGREEMENT</div><div class="block" id="ldagree" style="font-size:14px">Solid box = both models agree. Thin dashed box = one model only, lower confidence.</div></div>
  <div class="insight"><div class="cap">COMING WITH THE PROVISION INFERENCE SERVICE</div><div class="block"><div style="font-weight:800">Text-prompted detection</div><p style="color:var(--sub);font-size:14px">A GPU service running SAM 3 and the detectors will let you type a prompt, for example "find every bolt" or "count the pallets", and get masks and boxes back. SAM 3 is a GPU model and is not run in the browser here. See SERVER_PLAN.md.</p></div>
   <div class="concl" style="font-weight:500;font-size:14px;color:var(--sub)">General models find people, vehicles and common objects in any video. Finding faults on your own parts needs a model trained on your parts, which is what Prowesstics builds.</div></div>
 </div>`;
 const img=host.querySelector('#ldimg'),vid=host.querySelector('#ldvid'),cv=host.querySelector('#ldcanvas'),ox=cv.getContext('2d');
 const status=host.querySelector('#ldstatus'),countsT=host.querySelector('#ldcounts');
 let mode='none',zone=null,drawing=null,tracks=[],nextId=1,vidLoop=null;
 function setStatus(s){status.textContent=s;}
 function sizeCanvas(w,h){cv.width=w;cv.height=h;}
 function showImg(src){stopVid();vid.style.display='none';img.style.display='block';mode='img';img.onload=()=>{sizeCanvas(img.naturalWidth,img.naturalHeight);ox.clearRect(0,0,cv.width,cv.height);};img.src=src;}
 function showVid(src){img.style.display='none';vid.style.display='block';mode='vid';vid.onloadeddata=()=>{sizeCanvas(vid.videoWidth,vid.videoHeight);ox.clearRect(0,0,cv.width,cv.height);};vid.src=src;vid.load();}
 function stopVid(){if(vidLoop){clearTimeout(vidLoop);vidLoop=null;}try{vid.pause();}catch(e){}}
 host.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const s=b.dataset.s;if(/\.mp4$/.test(s))showVid(s);else showImg(s);});
 host.querySelector('#ldfile').onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);if(/video/.test(f.type))showVid(u);else showImg(u);};
 function renderCounts(counts,backend){const ent=Object.entries(counts).sort((a,b)=>b[1]-a[1]);countsT.innerHTML=ent.length?`<thead><tr><th>CLASS</th><th>COUNT</th></tr></thead><tbody>${ent.map(e=>`<tr><td>${e[0]}</td><td class="n" style="font-weight:800">${e[1]}</td></tr>`).join('')}</tbody>`:`<tbody><tr><td style="color:var(--sub);padding:14px 7px">No objects over the confidence threshold.</td></tr></tbody>`;host.querySelector('#ldbackend').textContent=backend?('Running on '+backend.toUpperCase()+' · offline'):'';}
 function drawFrame(boxes){ox.clearRect(0,0,cv.width,cv.height);if(zone){ox.strokeStyle=tok('--a2','#8EE3EF');ox.setLineDash([8,5]);ox.lineWidth=2;ox.strokeRect(zone.x,zone.y,zone.w,zone.h);ox.setLineDash([]);ox.fillStyle='rgba(255,255,255,.08)';ox.fillRect(zone.x,zone.y,zone.w,zone.h);}draw(ox,boxes,1,1);}
 host.querySelector('#ldrun').onclick=async()=>{
  try{setStatus('Starting models ...');await ensureModels(setStatus);setStatus('Detecting ...');
   if(mode==='img'){const r=await detect(img,img.naturalWidth,img.naturalHeight,0.3);drawFrame(r.fused);renderCounts(r.counts,r.backend);setStatus('Done. '+r.fused.length+' detections.');}
   else if(mode==='vid'){runVideo();}
   else setStatus('Pick a sample or upload a file first.');
  }catch(e){setStatus('Model error: '+e.message);}
 };
 async function runVideo(){
  stopVid();tracks=[];nextId=1;let zoneHits=new Set();vid.currentTime=0;await vid.play().catch(()=>{});
  async function step(){
   if(vid.paused||vid.ended){setStatus('Clip finished. Unique objects tracked: '+trackCount()+(zone?'. In zone: '+zoneHits.size:''));return;}
   const r=await detect(vid,vid.videoWidth,vid.videoHeight,0.35);
   trackUpdate(r.fused);
   if(zone)r.fused.forEach(b=>{const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;if(cx>=zone.x&&cx<=zone.x+zone.w&&cy>=zone.y&&cy<=zone.y+zone.h&&b._id)zoneHits.add(b._id);});
   drawFrame(r.fused);renderCounts(r.counts,r.backend);setStatus('Tracking · unique: '+trackCount()+(zone?' · in zone: '+zoneHits.size:''));
   vidLoop=setTimeout(step,120);
  }
  step();
 }
 function trackUpdate(boxes){boxes.forEach(b=>{let bi=-1,bv=0.3;tracks.forEach((t,j)=>{if(t.cls===b.cls){const v=iou(t,b);if(v>bv){bv=v;bi=j;}}});if(bi>=0){b._id=tracks[bi].id;tracks[bi]={...b,id:b._id,age:0};}else{b._id=nextId;tracks.push({...b,id:nextId,age:0});nextId++;}});tracks.forEach(t=>t.age=(t.age||0)+1);tracks=tracks.filter(t=>t.age<8);}
 function trackCount(){return nextId-1;}
 // zone drawing
 let zoneMode=false;host.querySelector('#ldzone').onclick=()=>{zoneMode=!zoneMode;host.querySelector('#ldzone').classList.toggle('pri',zoneMode);setStatus(zoneMode?'Drag on the picture to draw a zone.':'');};
 function pos(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*cv.width,y:(e.clientY-r.top)/r.height*cv.height};}
 cv.style.pointerEvents='auto';
 cv.onpointerdown=e=>{if(!zoneMode)return;const p=pos(e);drawing={x:p.x,y:p.y};cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(!drawing)return;const p=pos(e);zone={x:Math.min(drawing.x,p.x),y:Math.min(drawing.y,p.y),w:Math.abs(p.x-drawing.x),h:Math.abs(p.y-drawing.y)};drawFrame([]);};
 cv.onpointerup=()=>{drawing=null;zoneMode=false;host.querySelector('#ldzone').classList.remove('pri');setStatus('Zone set. Run detection on a clip to count objects in the zone.');};
 setStatus('Pick a sample to begin.');
};
/* expose the real detection pipeline so ProScan AI reuses the exact same models */
window.PV={detect,ensureModels,COCO};
})();
