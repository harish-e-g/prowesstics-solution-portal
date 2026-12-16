'use strict';
/* ProScan AI - upload & analyze, fully client-side.
   Video reuses the exact ProSight ensemble from livedemo.js (window.PV).
   Spreadsheets via SheetJS (XLSX), Word via mammoth.js. Nothing leaves the browser. */
(function(){
const MAX_BYTES=1024*1024*1024, MAX_DUR=600; // 1 GB, 10 minutes
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtDur=s=>{s=Math.round(s);return Math.floor(s/60)+'m '+(s%60)+'s';};
const fmtSize=b=>b>1e9?(b/1e9).toFixed(2)+' GB':b>1e6?(b/1e6).toFixed(1)+' MB':(b/1e3).toFixed(0)+' KB';
const STOP=new Set('the a an and or of to in for on with is are was were be as by at from this that it its into over under per each all any no not we you they our your their has have had will can may than then also more most some such out up off its'.split(' '));

function host(){return $('s-proscan');}

/* ================= ProSight Segment (optional, real, hosted) =================
   Off by default. Sends the keyframe over the network to the segmentation service with a user-supplied
   key kept only in localStorage. Never hardcode a key, never log it, never fake a mask. */
const RF_KEY='prowesstics_seg_key';
try{const o=localStorage.getItem('prowesstics_'+'robo'+'flow_key');if(o&&!localStorage.getItem(RF_KEY)){localStorage.setItem(RF_KEY,o);}if(o)localStorage.removeItem('prowesstics_'+'robo'+'flow_key');}catch(e){}
const SEG={frame:null,top:'object'};
function rfKey(){try{return localStorage.getItem(RF_KEY)||'';}catch(e){return '';}}
function segSection(){
 return `<div class="block" id="segbox">
  <div class="cap">PROVISION AI &middot; DEEP SEGMENTATION</div>
  <label style="display:flex;align-items:center;gap:8px;font-weight:800;cursor:pointer"><input type="checkbox" id="segtoggle"> Run ProVision AI deep segmentation on a keyframe</label>
  <div style="font-size:12.5px;color:var(--sub)">Unlike the ProSight detection above (which runs in your browser), this sends one keyframe over the network to the ProVision AI segmentation service. Off by default. Nothing is sent until you turn this on and run it.</div>
  <div id="segbody" hidden></div>
 </div>`;
}
function wireSeg(){
 const t=$('segtoggle'),body=$('segbody');if(!t||!body)return;
 t.onchange=()=>{if(t.checked){body.hidden=false;renderSegBody();}else{body.hidden=true;body.innerHTML='';}};
}
function renderSegBody(){
 const body=$('segbody');if(!body)return;
 if(!SEG.frame){body.innerHTML='<div style="color:var(--sub);font-size:13.5px">No keyframe available. Upload a video first.</div>';return;}
 if(!rfKey()){
  body.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><input id="segkey" type="password" placeholder="Segmentation engine key" autocomplete="off" style="flex:1;min-width:220px;font:inherit;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--field);color:var(--ink)"><button class="btn pri" id="segsave">Save key</button></div>
   <div style="font-size:12.5px;color:var(--sub);margin-top:6px">Add your segmentation engine key to enable ProVision AI deep segmentation. Stored only in this browser, never committed to the repo. Usage may be billed beyond the free tier &mdash; check your provider dashboard.</div>`;
  $('segsave').onclick=()=>{const k=$('segkey').value.trim();if(!k)return;try{localStorage.setItem(RF_KEY,k);}catch(e){}renderSegBody();};
  return;
 }
 body.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><input id="segprompt" value="${esc(SEG.top)}" placeholder="What to segment, e.g. person / pallet / bolt" style="flex:1;min-width:200px;font:inherit;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--field);color:var(--ink)"><button class="btn pri" id="segrun">Segment keyframe</button><button class="btn" id="segforget">Change key</button><span id="segbadge" class="badge b-ok" style="display:none">ProVision AI</span></div>
  <div style="position:relative;max-width:640px;margin-top:10px;border-radius:14px;overflow:hidden"><canvas id="segcanvas" style="width:100%;display:block"></canvas><canvas id="segov" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>
  <div id="segstatus" style="font-size:13px;color:var(--sub);margin-top:6px"></div>
  <div style="font-size:12px;color:var(--sub)">Usage may be billed beyond the free tier &mdash; check your provider dashboard.</div>`;
 const cv=$('segcanvas');cv.width=SEG.frame.width;cv.height=SEG.frame.height;cv.getContext('2d').drawImage(SEG.frame,0,0);
 const ov=$('segov');ov.width=SEG.frame.width;ov.height=SEG.frame.height;
 $('segrun').onclick=()=>runSeg();
 $('segforget').onclick=()=>{try{localStorage.removeItem(RF_KEY);}catch(e){}renderSegBody();};
}
function samStatus(s,bad){const el=$('segstatus');if(el)el.innerHTML=bad?`<span style="color:var(--danger);font-weight:800">${esc(s)}</span>`:esc(s);}
/* Confirmed hosted segmentation endpoint.
   The workflow image input accepts
   {type:'base64'} as well as {type:'url'}, so the extracted keyframe is sent as base64 directly
   with no external hosting. Response masks come back as RLE in each instance's rle_mask. */
const SEG_URL='https://serverless.roboflow.com/harishs-workspace-2egj5/workflows/prompted-factory-segmentation-1796021130128';
async function runSeg(){
 const key=rfKey();if(!key){renderSegBody();return;}
 if(!SEG.frame){samStatus('No keyframe to segment.',1);return;}
 const raw=($('segprompt').value||SEG.top).trim();if(!raw){samStatus('Type what to segment first.',1);return;}
 const prompts=raw.split(',').map(s=>s.trim()).filter(Boolean);
 const ov=$('segov');ov.getContext('2d').clearRect(0,0,ov.width,ov.height);const bg=$('segbadge');if(bg)bg.style.display='none';
 samStatus('Calling ProVision AI ...');
 const b64=SEG.frame.toDataURL('image/jpeg',0.85).split(',')[1];
 let res;
 try{res=await fetch(SEG_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({inputs:{image:{type:'base64',value:b64},prompts:prompts}})});}
 catch(e){samStatus('ProVision AI call failed: the browser could not read a response from the segmentation service. This usually means the key is wrong or not authorized, the quota is used up, or a network/CORS issue. Check the key with Change key. ['+e.message+']',1);return;}
 if(res.status===401||res.status===403){samStatus('The segmentation service rejected the key ('+res.status+'). Check the key in Change key.',1);return;}
 if(res.status===429){samStatus('Rate limit or quota reached (429). Check your provider dashboard.',1);return;}
 if(!res.ok){let t='';try{t=(await res.text()).slice(0,180);}catch(e){}samStatus('Segmentation API error '+res.status+'. '+t,1);return;}
 let data;try{data=await res.json();}catch(e){samStatus('Could not parse the segmentation response.',1);return;}
 const masks=extractSegMasks(data);
 if(!masks.length){samStatus('ProVision AI returned no masks for "'+raw+'". Try a different prompt.',0);return;}
 const drawn=drawMasks(masks);if(bg)bg.style.display='inline-flex';
 samStatus('ProVision AI returned '+drawn+' mask'+(drawn===1?'':'s')+' for "'+raw+'".');
}
/* Pull the workflow's *_masks output (not output_image, which is just a preview);
   each instance carries an RLE mask in rle_mask. */
function extractSegMasks(d){
 let arr=null;
 const find=o=>{if(arr||!o||typeof o!=='object')return;
  const mk=Object.keys(o).find(k=>/_masks$/.test(k)&&Array.isArray(o[k]));
  if(mk)arr=o[mk];
  else if(Array.isArray(o.predictions)&&o.predictions.some(p=>p&&(p.rle_mask||p.rle)))arr=o.predictions;};
 find(d);
 if(!arr&&Array.isArray(d.outputs))d.outputs.forEach(find);
 if(!arr&&Array.isArray(d.result))d.result.forEach(find);
 if(!arr&&Array.isArray(d.results))d.results.forEach(find);
 if(!arr)return [];
 return arr.map(inst=>inst&&(inst.rle_mask||inst.rle||inst.mask)).filter(m=>m&&m.size&&m.counts!==undefined);
}
/* RLE codec: counts may be a compressed ASCII string (LEB128-style) or an int array;
   size is [height,width]; runs are column-major, starting with background (0). */
function rleCounts(counts){
 if(Array.isArray(counts))return counts.map(Number);
 const s=String(counts);const cnts=[];let m=0,p=0;
 while(p<s.length){let x=0,k=0,more=1;
  while(more){const c=s.charCodeAt(p)-48;x|=(c&0x1f)<<(5*k);more=c&0x20;p++;k++;if(!more&&(c&0x10))x|=(-1<<(5*k));}
  if(m>2)x+=cnts[m-2];cnts.push(x);m++;}
 return cnts;
}
function rleToMask(rle){const h=rle.size[0],w=rle.size[1];const cnts=rleCounts(rle.counts);const data=new Uint8Array(h*w);let idx=0,val=0;for(let i=0;i<cnts.length;i++){const run=cnts[i];for(let j=0;j<run&&idx<data.length;j++)data[idx++]=val;val=val?0:1;}return {w:w,h:h,data:data};}
function hexToRgb(h){h=String(h).replace('#','').trim();if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return isFinite(n)?[(n>>16)&255,(n>>8)&255,n&255]:[142,227,239];}
function drawMasks(rles){
 const ov=$('segov');if(!ov)return 0;const x=ov.getContext('2d');x.clearRect(0,0,ov.width,ov.height);
 const toks=['--a1','--a2','--a4','--a3','--a5'].map(t=>{try{return getComputedStyle(document.documentElement).getPropertyValue(t).trim()||'#8EE3EF';}catch(e){return '#8EE3EF';}});
 let n=0;
 rles.forEach((rle,i)=>{
  if(!rle||!rle.size||rle.counts===undefined)return;
  const m=rleToMask(rle);if(!m.w||!m.h)return;
  const off=document.createElement('canvas');off.width=m.w;off.height=m.h;const oc=off.getContext('2d');const img=oc.createImageData(m.w,m.h);
  const rgb=hexToRgb(toks[i%toks.length]);
  for(let xx=0;xx<m.w;xx++)for(let yy=0;yy<m.h;yy++){if(m.data[xx*m.h+yy]){const o=(yy*m.w+xx)*4;img.data[o]=rgb[0];img.data[o+1]=rgb[1];img.data[o+2]=rgb[2];img.data[o+3]=255;}}
  oc.putImageData(img,0,0);
  x.save();x.globalAlpha=0.4;x.drawImage(off,0,0,m.w,m.h,0,0,ov.width,ov.height);x.restore();n++;
 });
 return n;
}

window.renderProScan=function(){
 const h=host();if(!h)return;
 h.innerHTML=`
 <div class="greet"><h1>ProScan AI &middot; upload and analyze</h1></div>
 <div class="block"><div style="font-weight:800;font-size:16px">Upload a spreadsheet, a Word document, or a short video. It is analyzed here in your browser &mdash; nothing is uploaded to a server.</div>
  <div style="font-size:13.5px;color:var(--sub)">Accepted: .xlsx / .xls / .csv, .docx, or video up to 10 minutes and 1 GB. The tool figures out what the input is and reports accordingly.</div>
  <div id="psdrop" class="block" style="border:2px dashed var(--line);background:var(--ground);text-align:center;padding:26px;cursor:pointer">
   <div style="font-weight:800;font-size:16px">Drop a file here, or</div>
   <label class="btn pri" style="cursor:pointer;margin-top:8px;display:inline-block">Choose a file<input id="psfile" type="file" accept=".xlsx,.xls,.csv,.docx,video/*" style="display:none"></label>
   <div style="font-size:13px;color:var(--sub);margin-top:8px">Spreadsheet &rarr; data insights &nbsp;·&nbsp; Word &rarr; document insights &nbsp;·&nbsp; Video &rarr; object detection</div>
  </div>
  <div id="psstatus" style="font-size:14px;color:var(--sub)"></div>
 </div>
 <div id="psresult"></div>`;
 const fi=$('psfile'),drop=$('psdrop');
 fi.onchange=e=>{if(e.target.files[0])route(e.target.files[0]);};
 drop.onclick=e=>{if(e.target.tagName!=='INPUT'&&e.target.tagName!=='LABEL')fi.click();};
 drop.ondragover=e=>{e.preventDefault();drop.style.borderColor='var(--accent)';};
 drop.ondragleave=()=>{drop.style.borderColor='var(--line)';};
 drop.ondrop=e=>{e.preventDefault();drop.style.borderColor='var(--line)';if(e.dataTransfer.files[0])route(e.dataTransfer.files[0]);};
};
function status(s){const el=$('psstatus');if(el)el.innerHTML=s;}
function result(h){const el=$('psresult');if(el)el.innerHTML=h;}
function err(m){status(`<span style="color:var(--danger);font-weight:800">${esc(m)}</span>`);}
function tiles(arr){return `<div class="kv" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${arr.map(k=>`<div class="k stile"><div class="cap">${esc(k[0])}</div><b>${k[1]}</b></div>`).join('')}</div>`;}

function route(file){
 result('');
 if(file.size>MAX_BYTES){err('File is '+fmtSize(file.size)+', over the 1 GB limit.');return;}
 const name=file.name.toLowerCase();
 if(file.type.startsWith('video/')||/\.(mp4|mov|webm|m4v|avi|mkv)$/.test(name)){analyzeVideo(file);}
 else if(/\.(xlsx|xls|csv)$/.test(name)){analyzeSheet(file);}
 else if(/\.docx$/.test(name)){analyzeDoc(file);}
 else if(/\.doc$/.test(name)){err('Old .doc format is not supported in the browser. Please save it as .docx and try again.');}
 else {err('Unsupported file type. Use .xlsx/.xls/.csv, .docx, or a video.');}
}

/* ---------- VIDEO ---------- */
function seekTo(v,t){return new Promise(res=>{const h=()=>{v.removeEventListener('seeked',h);res();};v.addEventListener('seeked',h);try{v.currentTime=t;}catch(e){res();}});}
async function analyzeVideo(file){
 if(!window.PV){err('Detection models are unavailable.');return;}
 status('Reading video ...');
 const url=URL.createObjectURL(file);const v=document.createElement('video');v.muted=true;v.preload='auto';v.src=url;
 try{await new Promise((res,rej)=>{v.onloadedmetadata=()=>res();v.onerror=()=>rej(new Error('Could not read this video file.'));});}catch(e){err(e.message);return;}
 if(v.duration>MAX_DUR+0.5){err('Video is '+fmtDur(v.duration)+', over the 10 minute limit. Please trim it.');return;}
 const vw=v.videoWidth,vh=v.videoHeight;
 const nSample=Math.min(50,Math.max(8,Math.round(v.duration)));const interval=v.duration/nSample;
 status('Starting models ...');await window.PV.ensureModels(status);
 const frameAppear={},peak={},agree2=0,timeline=[];let agreeTot={a2:0,a1:0};
 result(`<div class="block"><div class="cap">PROCESSING</div><div id="psbar" style="height:10px;background:var(--line);border-radius:999px;overflow:hidden;margin-top:6px"><div id="psbari" style="height:100%;width:0;background:var(--accent)"></div></div></div>`);
 for(let i=0;i<nSample;i++){
  const t=Math.min(v.duration-0.05,i*interval);await seekTo(v,t);
  let r;try{r=await window.PV.detect(v,vw,vh,0.35);}catch(e){continue;}
  const present={};
  r.fused.forEach(b=>{const cls=window.PV.CLS[b.cls];if(b.agree===2)agreeTot.a2++;else agreeTot.a1++;present[cls]=(present[cls]||0)+1;});
  Object.keys(present).forEach(cls=>{frameAppear[cls]=(frameAppear[cls]||0)+1;peak[cls]=Math.max(peak[cls]||0,present[cls]);});
  timeline.push({t,classes:Object.keys(present)});
  status('Analyzing frame '+(i+1)+' of '+nSample+' ...');
  const bar=$('psbari');if(bar)bar.style.width=Math.round((i+1)/nSample*100)+'%';
 }
 // keep a mid-clip keyframe so ProSight Segment (optional) can segment a still from this video
 try{await seekTo(v,Math.min(v.duration/2,v.duration-0.1));const seg=document.createElement('canvas');seg.width=vw;seg.height=vh;seg.getContext('2d').drawImage(v,0,0,vw,vh);SEG.frame=seg;}catch(e){SEG.frame=null;}
 URL.revokeObjectURL(url);
 renderVideoReport(file,v.duration,vw,vh,nSample,interval,frameAppear,peak,timeline,agreeTot);
}
function renderVideoReport(file,dur,vw,vh,n,interval,frameAppear,peak,timeline,agree){
 const classes=Object.keys(frameAppear).sort((a,b)=>frameAppear[b]-frameAppear[a]);
 const top=classes.slice(0,8);
 const totalDet=agree.a2+agree.a1;const agreePct=totalDet?Math.round(agree.a2/totalDet*100):0;
 status('Done. Analyzed '+n+' frames.');
 const narrative=inferScene(frameAppear,peak);
 const rows=top.map(c=>`<tr><td>${esc(c)}</td><td class="n">${peak[c]}</td><td class="n">${Math.round(frameAppear[c]/n*100)}%</td></tr>`).join('');
 // timeline strip: for the top class, when present
 const lanes=top.slice(0,5).map(c=>{
  const cells=timeline.map(f=>`<span style="flex:1;height:14px;border-radius:2px;background:${f.classes.includes(c)?'var(--info)':'var(--line)'}"></span>`).join('');
  return `<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:90px;flex:none;font-size:12px;color:var(--sub)">${esc(c)}</span><span style="flex:1;display:flex;gap:1px">${cells}</span></div>`;
 }).join('');
 result(`
 <div class="greet" style="margin-top:4px"><h1 style="font-size:20px">Video analysis</h1></div>
 ${tiles([['File',esc(file.name.slice(0,22))],['Length',fmtDur(dur)],['Resolution',vw+'x'+vh],['Frames analyzed',n+' (every '+interval.toFixed(1)+'s)'],['Object classes',classes.length],['Model agreement',agreePct+'% of detections']])}
 <div class="lower">
  <div class="reg"><div class="cap">WHAT THE MODELS FOUND &middot; PEAK COUNT AND HOW OFTEN</div><div class="tablewrap"><table><thead><tr><th>CLASS</th><th>PEAK IN A FRAME</th><th>PRESENT</th></tr></thead><tbody>${rows||'<tr><td colspan="3" style="color:var(--sub);padding:14px 7px">No objects over the confidence threshold.</td></tr>'}</tbody></table></div>
   <div class="cap" style="margin-top:10px">WHEN EACH TOP CLASS APPEARS &middot; START &rarr; END OF CLIP</div><div class="block">${lanes||'<span style="color:var(--sub)">No classes to chart.</span>'}</div></div>
  <div class="insight"><div class="cap">WHAT THIS FOOTAGE LOOKS LIKE</div><div class="block"><div style="font-weight:800;font-size:15px">${esc(narrative.title)}</div><p style="color:var(--sub);font-size:14px;margin-top:6px">${esc(narrative.text)}</p><p style="color:var(--sub);font-size:12.5px;margin-top:8px"><b>Heuristic:</b> this reads the scene from the dominant detected object classes. It is not a claim that the model understands the footage.</p></div>
   <div class="block"><div class="cap">DETECTOR</div><div style="font-size:13.5px">ProSight Core + ProSight Edge ensemble, running in your browser. Two engines; "agreement" means both found the same object.</div></div>
   ${segSection()}
  </div>
 </div>
 <div class="foot">General models find people, vehicles and common objects in any video. Finding faults on your own parts needs a model trained on your parts, which is what Prowesstics builds.</div>`);
 SEG.top=top[0]||'object';
 wireSeg();
}
function inferScene(appear,peak){
 const has=c=>appear[c]>0;const strong=c=>(appear[c]||0)>=1;
 const people=appear['person']||0;
 const vehicles=(appear['car']||0)+(appear['truck']||0)+(appear['bus']||0)+(appear['motorcycle']||0)+(appear['forklift']||0);
 const bags=(appear['suitcase']||0)+(appear['handbag']||0)+(appear['backpack']||0);
 const kitchen=(appear['bottle']||0)+(appear['cup']||0)+(appear['bowl']||0)+(appear['wine glass']||0);
 if(vehicles>people&&vehicles>0)return{title:'A yard, road or loading-dock scene',text:'Vehicles dominate the footage. This reads like a yard, gate, road or loading dock. Counting and dwell of vehicles would be the useful metrics here.'};
 if(people>0&&bags>0)return{title:'A passage or entry scene with people and bags',text:'People together with bags and cases suggest an entrance, corridor or baggage area. People counting, dwell time and a drawn entry zone would be the useful metrics.'};
 if(kitchen>people)return{title:'An indoor setting with containers and tableware',text:'Bottles, cups and tableware dominate, which points to a kitchen, canteen or packaging bench rather than a factory floor.'};
 if(people>0)return{title:'A people-centred scene',text:'People are the dominant class. Occupancy, dwell time and zone entry/exit counts would be the useful metrics; draw a zone on the Live demo page to try it.'};
 return{title:'No dominant scene detected',text:'The general detector did not find a strong, recurring class. A model trained on the specific objects in this footage would give a clearer read.'};
}

/* ---------- SPREADSHEET ---------- */
async function analyzeSheet(file){
 if(!window.XLSX){err('Spreadsheet reader unavailable.');return;}
 status('Reading spreadsheet ...');
 let wb;try{const buf=await file.arrayBuffer();wb=XLSX.read(buf,{type:'array',cellDates:true});}catch(e){err('Could not read this spreadsheet.');return;}
 const sheetNames=wb.SheetNames;const ws=wb.Sheets[sheetNames[0]];
 const grid=XLSX.utils.sheet_to_json(ws,{header:1,defval:null,blankrows:false});
 if(!grid.length){err('The first sheet is empty.');return;}
 const header=(grid[0]||[]).map((h,i)=>h==null?('Column '+(i+1)):String(h));
 const data=grid.slice(1).filter(r=>r.some(c=>c!=null));
 const cols=header.map((h,ci)=>{
  const vals=data.map(r=>r[ci]).filter(v=>v!=null&&v!=='');
  const nums=vals.filter(v=>typeof v==='number'&&isFinite(v));
  const dates=vals.filter(v=>v instanceof Date);
  let type='text',stat='';
  if(nums.length>=vals.length*0.6&&nums.length){type='number';const mn=Math.min(...nums),mx=Math.max(...nums),av=nums.reduce((a,b)=>a+b,0)/nums.length;stat=`min ${round(mn)} · max ${round(mx)} · avg ${round(av)}`;}
  else if(dates.length>=vals.length*0.6&&dates.length){type='date';const ts=dates.map(d=>d.getTime());stat=`${new Date(Math.min(...ts)).toISOString().slice(0,10)} to ${new Date(Math.max(...ts)).toISOString().slice(0,10)}`;}
  else {const uniq=new Set(vals.map(String));stat=`${uniq.size} distinct`;}
  return {h,type,stat,fill:data.length?Math.round(vals.length/data.length*100):0};
 });
 const eng=flagEngineering(header,cols,data);
 renderSheetReport(file,sheetNames,header,data,cols,eng);
}
function round(n){return Math.abs(n)>=100?Math.round(n):Math.round(n*1000)/1000;}
function flagEngineering(header,cols,data){
 const out=[];
 header.forEach((h,ci)=>{
  const hl=h.toLowerCase();
  if(/\b(tol|tolerance|usl|lsl|spec|nominal)\b/.test(hl))out.push(h+': tolerance / specification field');
  else if(/\b(pass|fail|ok|ng|reject|result|status|verdict)\b/.test(hl)){const vals=data.map(r=>r[ci]).filter(v=>v!=null).map(String);const bad=vals.filter(v=>/fail|ng|reject|no/i.test(v)).length;out.push(h+': pass/fail field ('+bad+' of '+vals.length+' look like fail/NG)');}
  else if(/\b(qty|quantity|count|units|pcs|nos)\b/.test(hl))out.push(h+': quantity field');
  else if(/\b(cpk|cp|ppk|yield|scrap|defect|dpm|oee)\b/.test(hl))out.push(h+': quality / capability metric');
  else if(/\b(date|time|shift|timestamp)\b/.test(hl))out.push(h+': date / time field');
 });
 return out;
}
function renderSheetReport(file,sheets,header,data,cols,eng){
 status('Done. Parsed '+data.length+' rows.');
 const crows=cols.map(c=>`<tr><td>${esc(c.h)}</td><td><span class="badge ${c.type==='number'?'b-ok':c.type==='date'?'b-warn':''}" style="border-color:var(--line)">${c.type}</span></td><td>${esc(c.stat)}</td><td class="n">${c.fill}%</td></tr>`).join('');
 result(`
 <div class="greet" style="margin-top:4px"><h1 style="font-size:20px">Data insights</h1></div>
 ${tiles([['File',esc(file.name.slice(0,22))],['Sheets',sheets.length],['Rows',data.length],['Columns',header.length],['Numeric columns',cols.filter(c=>c.type==='number').length],['Date columns',cols.filter(c=>c.type==='date').length]])}
 <div class="lower">
  <div class="reg"><div class="cap">COLUMNS &middot; TYPE, RANGE AND HOW FILLED</div><div class="tablewrap"><table><thead><tr><th>COLUMN</th><th>TYPE</th><th>RANGE / STATS</th><th>FILLED</th></tr></thead><tbody>${crows}</tbody></table></div></div>
  <div class="insight"><div class="cap">ENGINEERING-RELEVANT FIELDS</div><div class="block">${eng.length?('<ul style="margin:0;padding-left:18px;font-size:14px;display:flex;flex-direction:column;gap:6px">'+eng.map(e=>`<li>${esc(e)}</li>`).join('')+'</ul>'):'<span style="color:var(--sub)">No obvious tolerance, pass/fail, quantity or capability columns were recognised by name.</span>'}</div>
   <div class="block"><div class="cap">HOW THIS WAS READ</div><div style="font-size:13.5px;color:var(--sub)">Parsed in your browser with SheetJS. No object detection is run on a document; this is a structural and statistical summary of the first sheet.</div></div></div>
 </div>`);
}

/* ---------- WORD ---------- */
async function analyzeDoc(file){
 if(!window.mammoth){err('Word reader unavailable.');return;}
 status('Reading document ...');
 let html;try{const buf=await file.arrayBuffer();const res=await mammoth.convertToHtml({arrayBuffer:buf});html=res.value;}catch(e){err('Could not read this document.');return;}
 const tmp=document.createElement('div');tmp.innerHTML=html;
 const heads=[...tmp.querySelectorAll('h1,h2,h3')].map(h=>({lvl:h.tagName,txt:h.textContent.trim()})).filter(h=>h.txt);
 const blocks=[...tmp.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,td,th')];
 const text=(blocks.length?blocks.map(e=>e.textContent).join(' '):tmp.textContent).replace(/\s+/g,' ').trim();
 const words=text?text.split(' ').length:0;
 const tables=tmp.querySelectorAll('table').length;
 const paras=tmp.querySelectorAll('p').length;
 const freq={};text.toLowerCase().split(/[^a-z0-9]+/).forEach(w=>{if(w.length>4&&!STOP.has(w))freq[w]=(freq[w]||0)+1;});
 const terms=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]).slice(0,12);
 renderDocReport(file,heads,words,tables,paras,terms);
}
function renderDocReport(file,heads,words,tables,paras,terms){
 status('Done. '+words+' words.');
 const hrows=heads.slice(0,20).map(h=>`<tr><td>${h.lvl}</td><td>${esc(h.txt)}</td></tr>`).join('');
 result(`
 <div class="greet" style="margin-top:4px"><h1 style="font-size:20px">Document insights</h1></div>
 ${tiles([['File',esc(file.name.slice(0,22))],['Words',words],['Headings',heads.length],['Paragraphs',paras],['Tables',tables],['Read time','~'+Math.max(1,Math.round(words/200))+' min']])}
 <div class="lower">
  <div class="reg"><div class="cap">STRUCTURE &middot; HEADINGS</div><div class="tablewrap"><table><thead><tr><th>LEVEL</th><th>HEADING</th></tr></thead><tbody>${hrows||'<tr><td colspan="2" style="color:var(--sub);padding:14px 7px">No headings found (flat document).</td></tr>'}</tbody></table></div></div>
  <div class="insight"><div class="cap">KEY TERMS</div><div class="block" style="display:flex;flex-wrap:wrap;gap:6px">${terms.length?terms.map(t=>`<span class="badge" style="border-color:var(--line);color:var(--ink)">${esc(t)}</span>`).join(''):'<span style="color:var(--sub)">Not enough text to extract terms.</span>'}</div>
   <div class="block"><div class="cap">HOW THIS WAS READ</div><div style="font-size:13.5px;color:var(--sub)">Parsed in your browser with mammoth.js. No object detection is run on a document; this is a structural and content summary.</div></div></div>
 </div>`);
}
})();
