var ASSET_V='20261216f'; /* bump on any media or det change so browsers fetch fresh copies */
'use strict';
const $=id=>document.getElementById(id);
function tok(n,f){try{var v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();return v||f;}catch(e){return f;}}
const OVL={ctx:()=>tok('--a2','#8EE3EF'),fault:()=>tok('--a5','#FF8A8A'),warn:()=>tok('--a4','#FFB36B'),ink:()=>tok('--onAccent','#08090A')};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const part=h=>h<12?'morning':h<17?'afternoon':'evening';
function nowHM(){const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
function heatColor(v){v=Math.max(0,Math.min(1,v));const s=[tok('--track','rgba(255,255,255,.07)'),tok('--a2','#8EE3EF'),tok('--a1','#C8F560'),tok('--a4','#FFB36B'),tok('--a5','#FF8A8A')];return s[Math.min(s.length-1,Math.floor(v*s.length))];}
function seeded(s){let x=s;return()=>{x=(x*9301+49297)%233280;return x/233280;};}
function badge(cls,txt){return `<span class="badge ${cls}">${txt}</span>`;}

/* overlay helpers (960x540 canvas) - rounded to match the glass UI */
function rrect(ox,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ox.beginPath();if(ox.roundRect){ox.roundRect(x,y,w,h,r);}else{ox.moveTo(x+r,y);ox.arcTo(x+w,y,x+w,y+h,r);ox.arcTo(x+w,y+h,x,y+h,r);ox.arcTo(x,y+h,x,y,r);ox.arcTo(x,y,x+w,y,r);ox.closePath();}}
function oBox(ox,x0,y0,x1,y1,col,dash){ox.strokeStyle=col;ox.lineWidth=3;ox.setLineDash(dash?[9,6]:[]);rrect(ox,x0,y0,x1-x0,y1-y0,10);ox.stroke();ox.setLineDash([]);}
function oRing(ox,cx,cy,r,col){ox.strokeStyle=col;ox.lineWidth=4;ox.beginPath();ox.arc(cx,cy,r,0,7);ox.stroke();}
/* oMark: rounded part/slot marker. Only the flagged (missing/mismatch) one shouts; present ones stay a quiet thin outline, no label. */
function oMark(ox,cx,cy,flagged,s){s=s||30;const x=cx-s/2,y=cy-s/2;if(flagged){const fc=OVL.fault();ox.save();ox.globalAlpha=.2;ox.fillStyle=fc;rrect(ox,x,y,s,s,9);ox.fill();ox.restore();ox.strokeStyle=fc;ox.lineWidth=3;rrect(ox,x,y,s,s,9);ox.stroke();ox.lineWidth=2.5;ox.beginPath();ox.moveTo(cx-6,cy-6);ox.lineTo(cx+6,cy+6);ox.moveTo(cx+6,cy-6);ox.lineTo(cx-6,cy+6);ox.stroke();}else{ox.strokeStyle='rgba(255,255,255,.62)';ox.lineWidth=1.5;rrect(ox,x,y,s,s,9);ox.stroke();ox.fillStyle='rgba(255,255,255,.5)';ox.beginPath();ox.arc(cx,cy,3,0,7);ox.fill();}ox.setLineDash([]);}
function oCover(ox,x0,y0,x1,y1){ox.fillStyle='#10151f';rrect(ox,x0,y0,x1-x0,y1-y0,10);ox.fill();ox.strokeStyle='#2a3344';ox.lineWidth=1;rrect(ox,x0,y0,x1-x0,y1-y0,10);ox.stroke();ox.fillStyle='#8893a7';ox.font='800 12px Avenir,sans-serif';ox.fillText('SCREEN MASKED',x0+8,y0+18);}
function oTag(ox,x,y,lines,col){ox.font='800 15px Avenir,sans-serif';let w=0;lines.forEach((l,i)=>{ox.font=(i?'500 13px':'800 15px')+' Avenir,sans-serif';w=Math.max(w,ox.measureText(l).width);});w+=16;const h=lines.length>1?44:26;x=Math.max(0,Math.min(x,960-w));y=Math.max(0,y);ox.fillStyle=col;rrect(ox,x,y,w,h,9);ox.fill();ox.fillStyle=OVL.ink();lines.forEach((l,i)=>{ox.font=(i?'500 13px':'800 15px')+' Avenir,sans-serif';ox.fillText(l,x+8,y+(i?34:17));});return {x,y,w,h};}
/* oChip: a corner caption chip. Used instead of a bounding box when the clip's subject
   can't be reliably localised to pixels - an honest label, not a false-precision rectangle. */
function oChip(ox,lines,opt){opt=opt||{};const col=opt.col||OVL.ctx();const pad=11,lh=18;
 ox.font='800 14px Avenir,sans-serif';let w=0;lines.forEach((l,i)=>{ox.font=(i?'600 12.5px':'800 14px')+' Avenir,sans-serif';w=Math.max(w,ox.measureText(l).width);});
 w+=pad*2+16;const h=pad*2+lines.length*lh-4;const c=opt.corner||'bl';
 const k=ox.canvas.clientWidth?Math.max(1,Math.min(1.7,ox.canvas.width/ox.canvas.clientWidth)):1; // keep the chip at its on-screen size
 const R=c.indexOf('r')>=0,T=c.indexOf('t')>=0;ox.save();ox.translate(R?960-16:16,T?16:540-16);ox.scale(k,k);
 const x=R?-w:0;const y=T?0:-h;
 ox.fillStyle='rgba(8,9,10,.74)';rrect(ox,x,y,w,h,13);ox.fill();ox.lineWidth=1.5;ox.strokeStyle=col;rrect(ox,x,y,w,h,13);ox.stroke();
 ox.fillStyle=col;ox.beginPath();ox.arc(x+pad+4,y+pad+6,4.5,0,7);ox.fill();
 lines.forEach((l,i)=>{ox.font=(i?'600 12.5px':'800 14px')+' Avenir,sans-serif';ox.fillStyle=i?'rgba(241,243,236,.82)':'#F1F3EC';ox.fillText(l,x+pad+16,y+pad+12+i*lh);});
 ox.restore();}
function lerpKF(K,t){const ks=Object.keys(K).map(Number).sort((a,b)=>a-b);if(t<=ks[0])return K[ks[0]];if(t>=ks[ks.length-1])return K[ks[ks.length-1]];for(let i=0;i<ks.length-1;i++){if(t>=ks[i]&&t<=ks[i+1]){const k=(t-ks[i])/(ks[i+1]-ks[i]);return K[ks[i]].map((v,j)=>v+(K[ks[i+1]][j]-v)*k);}}return K[ks[0]];}

/* ===================== MODULE DATA ===================== */
const MODULES={};

/* ---- ProMember AI (gym owner) ---- */
const GMEM=[
 {n:'Arjun K',g:'M',age:29,bl:'B+',cls:'Heavy',pr:'Bodybuilding',pl:'Quarterly',paid:'02 Oct',due:'02 Jan',fees:'PAID',in:1,t:'06:42',today:1.2,week:6.0,month:22,six:131,ph:'+919000000001'},
 {n:'Divya R',g:'F',age:26,bl:'AB+',cls:'Light',pr:'Shaping',pl:'Monthly',paid:'05 Nov',due:'05 Dec',fees:'PAID',in:1,t:'07:55',today:1.0,week:5.5,month:19,six:64,ph:'+919000000002'},
 {n:'Sanjay P',g:'M',age:37,bl:'O-',cls:'Heavy',pr:'Bodybuilding',pl:'Quarterly',paid:'19 Aug',due:'19 Nov',fees:'DUE',in:1,t:'07:58',today:1.5,week:7.5,month:26,six:142,ph:'+919000000003'},
 {n:'Meera S',g:'F',age:34,bl:'O+',cls:'Light',pr:'Shaping',pl:'Monthly',paid:'28 Oct',due:'28 Nov',fees:'DUE',in:1,t:'07:41',today:0.8,week:3.5,month:14,six:76,ph:'+919000000004'},
 {n:'Ravi T',g:'M',age:41,bl:'A+',cls:'Middle',pr:'Fitness',pl:'Yearly',paid:'10 Mar',due:'10 Mar',fees:'PAID',in:1,t:'06:20',today:0.5,week:4.0,month:17,six:98,ph:'+919000000005'},
 {n:'Karthik M',g:'M',age:33,bl:'B+',cls:'Heavy',pr:'Bodybuilding',pl:'Monthly',paid:'27 Oct',due:'27 Nov',fees:'DUE',in:1,t:'07:10',today:0.9,week:5.0,month:20,six:110,chase:1,ph:'+919000000006'},
 {n:'Priya N',g:'F',age:28,bl:'A+',cls:'Light',pr:'Fitness',pl:'Monthly',paid:'29 Oct',due:'29 Nov',fees:'DUE',in:1,t:'07:48',today:0.7,week:3.0,month:12,six:55,chase:1,ph:'+919000000007'},
 {n:'Vikram S',g:'M',age:39,bl:'O+',cls:'Middle',pr:'Fitness',pl:'Quarterly',paid:'30 Aug',due:'30 Nov',fees:'DUE',in:1,t:'06:55',today:0.6,week:4.5,month:18,six:102,chase:1,ph:'+919000000008'},
 {n:'Deepa R',g:'F',age:30,bl:'AB-',cls:'Light',pr:'Shaping',pl:'Monthly',paid:'26 Oct',due:'26 Nov',fees:'DUE',in:0,t:'',today:0,week:2.0,month:9,six:48,chase:1,ph:'+919000000009'},
 {n:'Lakshmi V',g:'F',age:31,bl:'B-',cls:'Middle',pr:'Fitness',pl:'Monthly',paid:'21 Nov',due:'21 Dec',fees:'PAID',in:1,t:'07:02',today:0.7,week:2.5,month:9,six:41,ph:'+919000000010'},
 {n:'Imran H',g:'M',age:24,bl:'A-',cls:'Light',pr:'Shaping',pl:'Yearly',paid:'02 Jun',due:'02 Jun',fees:'PAID',in:1,t:'06:35',today:1.1,week:6.5,month:24,six:120,ph:'+919000000011'},
 {n:'Nisha G',g:'F',age:45,bl:'O+',cls:'Middle',pr:'Fitness',pl:'Quarterly',paid:'30 Sep',due:'30 Dec',fees:'PAID',in:1,t:'07:25',today:0.6,week:3.0,month:12,six:70,ph:'+919000000012'},
 {n:'Suresh B',g:'M',age:47,bl:'B+',cls:'Heavy',pr:'Bodybuilding',pl:'Yearly',paid:'15 Jan',due:'15 Jan',fees:'PAID',in:1,t:'06:48',today:0.8,week:4.0,month:16,six:95,ph:'+919000000013'},
 {n:'Anita K',g:'F',age:35,bl:'O+',cls:'Middle',pr:'Fitness',pl:'Quarterly',paid:'01 Sep',due:'01 Dec',fees:'PAID',in:1,t:'07:33',today:0.5,week:2.5,month:11,six:60,chase:1,ph:'+919000000014'},
 {n:'Fatima Z',g:'F',age:27,bl:'B-',cls:'Light',pr:'Shaping',pl:'Monthly',paid:'18 Nov',due:'18 Dec',fees:'PAID',in:1,t:'07:19',today:0.9,week:4.5,month:17,six:72,ph:'+919000000015'}
];
/* Task 4: a detection box may only claim what a person detector + tracker can: class, track id, confidence. */
function detLabel(track,t){const c=0.935+0.025*Math.sin(t*0.9+track.length);return 'PERSON · TRACK #'+track+' · '+c.toFixed(2);}
/* Track on CAM-02 and the check-in that links it to a member record. subject.g is what the camera shows
   (the clip's person is male); the panel refuses any record whose sex disagrees, so a wrong-person match
   can never be displayed. */
const GTRACK={id:'1',cam:'CAM-02 · STUDIO FLOOR',subject:{g:'F'},checkin:{member:'Divya R',at:'07:55',via:'CAM-01 entry · card swipe'}};
const MPROF={
 'Divya R':{guardian:'R. Prakash (father)',emerg:'R. Prakash · +91 90000 10102',interests:'Pilates, swimming',wt:58,ht:1.63,diet:'Balanced plan · 1,900 kcal a day · 95 g protein · 4 meals'},
 'Arjun K':{guardian:'K. Ramesh (father)',emerg:'K. Ramesh · +91 90000 10101',interests:'Powerlifting, weekend cycling',wt:76,ht:1.76,diet:'High-protein plan · 2,800 kcal a day · 160 g protein · 5 meals'}
};
function bmiOf(p){if(!p||!p.wt||!p.ht)return null;const v=p.wt/(p.ht*p.ht);return {v:v.toFixed(1),band:v<18.5?'below healthy range':v<25?'healthy range':v<30?'above healthy range':'well above healthy range'};}
function memberPanel(){
 const r=GMEM.find(m=>m.n===GTRACK.checkin.member),p=r&&MPROF[r.n];
 const head=`<div class="mrec-h"><div class="cap">MEMBER RECORD · MATCHED VIA CHECK-IN</div><span class="badge b-ok">TRACK #${GTRACK.id}</span></div>`;
 if(!r||!p||r.g!==GTRACK.subject.g){return `<div class="mrec block">${head}<div class="mrec-no">Track #${GTRACK.id} is not matched. The check-in record does not agree with the person on ${esc(GTRACK.cam)}, so no member details are shown.</div></div>`;}
 const b=bmiOf(p);
 const kv=[['Name',r.n],['Age',r.age+' yrs'],['Sex',r.g==='M'?'Male':'Female'],['Blood group',r.bl],['Parent / guardian',p.guardian],['Emergency contact',p.emerg],['Interests',p.interests],['Weight',p.wt+' kg · '+Math.round(p.ht*100)+' cm'],['BMI',b?b.v+' · '+b.band:'Not on file'],['Diet chart followed',p.diet]];
 return `<div class="mrec block">${head}<div class="mrec-src">Track #${GTRACK.id} on ${esc(GTRACK.cam)} linked to the ${esc(GTRACK.checkin.via)} at ${GTRACK.checkin.at}. The name comes from the check-in, never from the camera. Demo record.</div><dl class="mrec-kv">${kv.map(k=>`<div class="${/Diet|Emergency|Interests|guardian/.test(k[0])?'w2':''}"><dt>${esc(k[0])}</dt><dd>${esc(k[1])}</dd></div>`).join('')}</dl></div>`;
}
const WB={0:[330,262,96,486],4:[330,266,96,482],14:[445,150,58,490],20:[452,250,55,486],24:[456,276,52,484],29.6:[452,270,56,486]};
const MB={0:[602,282,96,486],4:[602,286,96,482],14:[570,150,62,490],20:[516,256,58,486],24:[520,278,55,484],29.6:[516,270,58,486]};
MODULES.promember={kind:'camera',name:'ProMember AI',user:'Gym owner',
 sidePanel:()=>memberPanel(),
 greet:h=>`Good ${part(h)}. Here is your gym at <span class="num" data-hm>${nowHM()}</span>.`,
 // Live footage: Creative Commons (CC BY) YouTube videos played in place, fixed-camera stretches only.
 // Local clips stay as fallbacks if YouTube can't load (offline demo laptop).
 // Fixed-camera local footage only, so every person is detected and tracked (aiov.js). Mixkit Free licence.
 feeds:{big:{src:'media/gym_studio.mp4',label:'CAM-02 · STUDIO FLOOR',ai:{det:'gym_studio',keep:['person'],highlight:{id:1,label:'matched via check-in'},zones:[{label:'REFORMER ROW',kind:'count',pts:[[40,230],[660,205],[660,540],[40,540]],lab:[60,520]},{label:'INSTRUCTOR',kind:'count',pts:[[650,70],[880,70],[880,480],[650,480]],lab:[660,486]}],scene:'reformer class'}},smalls:[{src:'media/gym_cardio_row.mp4',label:'CAM-03 · CARDIO ROW',det:'Treadmill row · {Z:TREADMILL ROW|member}',ai:{det:'gym_cardio_row',keep:['person'],zones:[{label:'TREADMILL ROW',kind:'count',pts:[[0,60],[960,60],[960,540],[0,540]],lab:[520,66]}]}},{src:'media/gym_class.mp4',label:'CAM-04 · STUDIO 2',det:'Group class · {Z:CLASS FLOOR|member}',ai:{det:'gym_class',keep:['person'],zones:[{label:'CLASS FLOOR',kind:'count',pts:[[200,300],[960,300],[960,540],[200,540]],lab:[700,306]}]}}]},
 overlay:(ox)=>{
  // People are boxed by the real detector; track #1 is highlighted as the member matched via check-in (see GTRACK).
  oChip(ox,['ProMember AI · studio floor','Track #'+GTRACK.id+' matched via check-in',GMEM.filter(m=>m.in&&m.fees==='DUE').length+' members inside with fees due'],{col:OVL.warn()});
 },
 pains:[
  {cls:'acc-coral',cap:'MONEY NOT COLLECTED',n:()=>GMEM.filter(m=>m.in&&m.fees==='DUE').length,t:'inside with fees due',d:()=>GMEM.filter(m=>m.in&&m.fees==='DUE').map(m=>m.n).join(', '),f:m=>m.in&&m.fees==='DUE'},
  {cls:'acc-amber',cap:'RENEWALS TO CHASE',n:()=>GMEM.filter(m=>m.fees==='DUE').length,t:'fees due, follow up',d:'Chase before the month closes',f:m=>m.fees==='DUE'},
  {cls:'acc-teal',cap:'FLOOR AND STAFFING',n:()=>GMEM.filter(m=>m.in).length,t:'on the floor now',d:'Peak today 31 at 07:00',f:m=>m.in},
  {cls:'acc-lime',cap:'MISUSE',n:2,t:'people on one card swipe',d:'One entry at 07:58 needs a look',f:m=>m.n==='Sanjay P'||m.n==='Meera S'}
 ],
 asks:[['Who has not paid and is inside now?',m=>m.in&&m.fees==='DUE'],['Whose fees are due?',m=>m.fees==='DUE'],['Who is inside right now?',m=>m.in],['Who are the bodybuilding members?',m=>m.pr==='Bodybuilding'],['Who trained over 20 hours this month?',m=>m.month>20],['Who is on a yearly plan?',m=>m.pl==='Yearly'],['Who trained under 3 hours this week?',m=>m.week<3],['Show every member',()=>true]],
 cols:[{h:'MEMBER',g:m=>`<span class="nm">${m.n}</span>`},{h:'AGE',g:m=>m.age},{h:'BLOOD',g:m=>m.bl},{h:'CLASS',g:m=>m.cls},{h:'PRACTICE',g:m=>m.pr},{h:'PLAN',g:m=>m.pl},{h:'LAST PAID',g:m=>m.paid},{h:'NEXT DUE',g:m=>m.due},{h:'FEES',g:m=>badge(m.fees==='PAID'?'b-ok':'b-bad',m.fees)},{h:'TODAY',g:m=>m.today.toFixed(1)+' h',n:1},{h:'WEEK',g:m=>m.week.toFixed(1)+' h',n:1},{h:'MONTH',g:m=>m.month+' h',n:1},{h:'6 MO',g:m=>`<b>${m.six} h</b>`,n:1}],
 rows:GMEM,key:m=>m.n,flag:m=>m.fees==='DUE',
 chips:[['all','All '+GMEM.length,()=>true],['inside','Inside now',m=>m.in],['due','Fees due',m=>m.fees==='DUE']],
 actions:m=>m.fees==='DUE'?[
  {k:'wa',label:'WhatsApp',ch:'WhatsApp',pri:1,to:m.ph,msg:`Hello ${m.n}, a friendly reminder from the gym: your ${m.pl.toLowerCase()} plan fell due on ${m.due}. You can pay at the front desk or by UPI. Thank you, and have a good workout.`,what:'Fee reminder drafted'},
  {k:'mail',label:'Email',ch:'Email',subject:'Membership renewal reminder',msg:`Hello ${m.n}, a friendly reminder that your ${m.pl.toLowerCase()} membership fell due on ${m.due}. You can renew at the front desk or by UPI. Thank you.`,what:'Fee reminder drafted'},
  {k:'call',label:'Call',ch:'Call',to:m.ph,msg:`Call ${m.n} on ${m.ph}. Greet by name, mention the ${m.pl.toLowerCase()} plan and the ${m.due} due date, offer to take payment at the desk.`,what:'Call opened'}
 ]:[],
 railTitle:'JUST WALKED IN',
 rail:()=>GMEM.filter(m=>m.in&&m.t).sort((a,b)=>b.t.localeCompare(a.t)).slice(0,4).map(m=>({row:m,name:m.n,time:m.t,badge:badge(m.fees==='PAID'?'b-ok':'b-bad',m.fees),line:`${m.age} yrs · ${m.bl} · ${m.cls} · ${m.pr}`,right:`${m.pl} · next ${m.due}`,rightb:`${m.month} h this month`,alert:m.fees==='DUE'})),
 record:m=>{
  const kv=[['AGE',m.age],['BLOOD',m.bl],['CLASS',m.cls+'weight'],['PRACTICE',m.pr],['PLAN',m.pl],['LAST PAID',m.paid],['NEXT DUE',m.due],['FEES',m.fees]];
  const rnd=seeded(m.six+m.age);let cells='';for(let i=0;i<26;i++){cells+=`<span class="cell" style="background:${heatColor(Math.min(1,(m.week/8)*(0.5+rnd())))}"></span>`;}
  return `<div class="kv">${kv.map(k=>`<div class="k stile"><div class="cap">${k[0]}</div><b>${k[1]}</b></div>`).join('')}</div>`+
   (m.fees==='DUE'?`<div class="block" style="background:rgba(225,75,75,.14);border-color:var(--a5)"><div style="font-weight:800">Fees due since ${m.due}. Carry the next action.</div><div class="draft"><div class="row">${actBtns(m)}</div></div></div>`:'')+
   `<div><div class="cap" style="margin-bottom:6px">ATTENDANCE · LAST 26 WEEKS</div><div class="heat"><div class="heatrow" style="flex-wrap:wrap;gap:3px">${cells}</div><div class="hx" style="padding-left:0"><span>26 weeks ago</span><span>this week</span></div></div></div>`+
   `<div class="mailv"><div class="mrow"><span>Hours today</span><b>${m.today.toFixed(1)} h</b></div><div class="mrow"><span>This week</span><b>${m.week.toFixed(1)} h</b></div><div class="mrow"><span>This month</span><b>${m.month} h</b></div><div class="mrow"><span>Last six months</span><b>${m.six} h</b></div></div>`;
 },
 insightTitle:'WHEN THE GYM IS FULL · LAST 4 WEEKS',
 insight:()=>{const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];const rnd=seeded(7);let h='';days.forEach((d,di)=>{let row=`<div class="heatrow"><span class="hl">${d}</span>`;for(let hh=0;hh<17;hh++){let b=0.15+rnd()*0.4;const wd=di<5;if(wd&&(hh===2||hh===3))b=0.9+rnd()*0.1;if(wd&&(hh===13||hh===14))b=0.85+rnd()*0.15;if(di===5&&hh>5)b=0.1+rnd()*0.2;if(di===6)b=0.1+rnd()*0.35;row+=`<span class="cell" style="background:${heatColor(Math.min(1,b))}"></span>`;}h+=row+'</div>';});return h+`<div class="hx"><span>05:00</span><span>13:00</span><span>21:00</span></div>`;},
 conclusion:'Weekday 7 to 8 AM and 6 to 7 PM run full. Saturdays after 10 AM sit empty.',
 reportTitle:'Daily owner note · sent automatically at close',
 report:()=>{const due=GMEM.filter(m=>m.in&&m.fees==='DUE');return [['Members on the floor now',GMEM.filter(m=>m.in).length+', peak 31'],['Inside with fees due',due.length+' ('+due.map(m=>m.n).join(', ')+')'],['Renewals to chase (fees due)',String(GMEM.filter(m=>m.fees==='DUE').length)],['Entries needing a look','1 (two on one swipe, 07:58)'],['Busiest hour','7–8 am']];},
 timeline:`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect><rect x="210" y="4" width="180" height="24" style="fill:var(--a2)"></rect><rect x="430" y="4" width="90" height="24" style="fill:var(--a4)"></rect><rect x="820" y="4" width="160" height="24" style="fill:var(--a2)"></rect><rect x="1010" y="4" width="18" height="24" style="fill:var(--a5)"></rect>`
};

/* ---- ProInspect AI (line supervisor) ---- */
const INUN=[
 {u:'#118',wo:'WO-2291',st:'ST-4',present:7,total:9,miss:'Long bolt + washer, pos 4',held:'07:12',by:'',status:'HELD'},
 {u:'#121',wo:'WO-2291',st:'ST-4',present:8,total:9,miss:'Harness clip',held:'07:48',by:'',status:'HELD'},
 {u:'#109',wo:'WO-2290',st:'ST-2',present:6,total:6,miss:'',held:'',by:'R. Menon',status:'PASS'},
 {u:'#110',wo:'WO-2290',st:'ST-2',present:6,total:6,miss:'',held:'',by:'R. Menon',status:'PASS'},
 {u:'#112',wo:'WO-2290',st:'ST-4',present:9,total:9,miss:'Washer, pos 2',held:'06:30',by:'S. Rao',status:'REWORKED'},
 {u:'#114',wo:'WO-2291',st:'ST-7',present:5,total:5,miss:'',held:'',by:'A. Iyer',status:'PASS'},
 {u:'#116',wo:'WO-2291',st:'ST-4',present:9,total:9,miss:'Long bolt, pos 4',held:'06:58',by:'S. Rao',status:'REWORKED'},
 {u:'#119',wo:'WO-2291',st:'ST-7',present:5,total:5,miss:'',held:'',by:'A. Iyer',status:'PASS'},
 {u:'#120',wo:'WO-2291',st:'ST-2',present:6,total:6,miss:'',held:'',by:'R. Menon',status:'PASS'},
 {u:'#122',wo:'WO-2291',st:'ST-4',present:8,total:9,miss:'Washer, pos 4',held:'07:52',by:'',status:'REWORK OPEN'}
];
MODULES.proinspect={kind:'camera',name:'ProInspect AI',user:'Line supervisor',
 greet:h=>`Good ${part(h)}. Two units are held on line 2 at <span class="num" data-hm>${nowHM()}</span>.`,
 feeds:{big:{ai:{det:'asm',keep:['person'],rename:{person:'operator'},zones:[{label:'ST-4 WORK ZONE',kind:'count',pts:[[0,110],[800,110],[800,540],[0,540]],lab:[600,112]}],scene:'BOM check 7 of 9'},src:'media/asm.mp4',label:'CAM-04 · STATION ST-4'},smalls:[{ai:{det:'insp_line',keep:['person'],rename:{person:'operator'},zones:[{label:'CONVEYOR',pts:[[240,170],[470,170],[580,540],[180,540]]},{label:'OPERATORS',kind:'count',pts:[[600,0],[960,0],[960,430],[600,430]]}],scene:'boards 3/min'},src:'media/insp_line.mp4',label:'CAM-05 · ST-2 BOARD FIT',det:'Boards placed, pass'},{ai:{det:'insp_robot',zones:[{label:'ROBOT ENVELOPE',kind:'alert',alertText:'Person in robot zone',pts:[[470,0],[960,0],[960,460],[560,460]],lab:[700,8]},{label:'KEEP-OUT LINE',pts:[[560,458],[960,458],[960,476],[560,476]],fill:0.45,small:false}],scene:'cell clear · cycle normal'},src:'media/insp_robot.mp4',label:'CAM-06 · ST-7 ROBOT CELL',det:'Robot cycle normal'}]},
 overlay:(ox,t)=>{
  // CAM-04: engine-housing assembly (Pexels 30288954, handheld). One box keyframed to the housing (the mother part)
  // as the camera drifts; bolt holes aren't individually visible, so the finding stays in an honest chip.
  const K={0:[300,150,730,536],3:[320,160,740,536],6:[320,170,700,536],9:[340,160,700,536],12:[330,180,680,536],13.5:[380,210,700,536],15:[420,250,700,536],16.5:[400,280,670,536],18.6:[380,260,660,536]};
  const b=lerpKF(K,t);oBox(ox,b[0],b[1],b[2],b[3],OVL.fault());
  oTag(ox,b[0],Math.max(0,b[1]-26),['MOTHER PART · UNIT #118 · '+(0.95+0.02*Math.sin(t)).toFixed(2)],OVL.fault());
  oChip(ox,['ProInspect AI · UNIT #118','Held · 7 of 9 parts present','Missing: long bolt + washer (pos 4)'],{col:OVL.fault()});
 },
 pains:[
  {cls:'acc-coral',cap:'UNITS HELD NOW',n:()=>INUN.filter(u=>u.status==='HELD').length,t:'held at a station',d:()=>INUN.filter(u=>u.status==='HELD').map(u=>u.u).join(', '),f:u=>u.status==='HELD'},
  {cls:'acc-amber',cap:'MOST MISSED PART',n:'Washer',nbig:0,t:'missed most this shift',d:'Position 4, station ST-4',f:u=>/[Ww]asher/.test(u.miss)},
  {cls:'acc-teal',cap:'REPEAT STATION',n:'ST-4',nbig:0,t:'holds cluster here',d:'Shift A, line 2',f:u=>u.st==='ST-4'},
  {cls:'acc-lime',cap:'REWORK NOT CLOSED',n:()=>INUN.filter(u=>u.status==='REWORK OPEN').length,t:'awaiting re-check',d:'Older than 15 minutes escalates',f:u=>u.status==='REWORK OPEN'}
 ],
 asks:[['Which units are held now?',u=>u.status==='HELD'],['Which part is missed most?',u=>/[Ww]asher/.test(u.miss)],['Which station repeats?',u=>u.st==='ST-4'],['What rework is still open?',u=>u.status==='REWORK OPEN'],['Which units passed first time?',u=>u.status==='PASS'],['Show every unit',()=>true]],
 cols:[{h:'UNIT',g:u=>`<span class="nm">${u.u}</span>`},{h:'WORK ORDER',g:u=>u.wo},{h:'STATION',g:u=>u.st},{h:'PARTS',g:u=>`${u.present} / ${u.total}`,n:1},{h:'MISSING PART',g:u=>u.miss||'·'},{h:'HELD SINCE',g:u=>u.held||'·'},{h:'STATUS',g:u=>statusBadge(u.status)},{h:'CLOSED BY',g:u=>u.by||'·'}],
 rows:INUN,key:u=>u.u,flag:u=>u.status==='HELD'||u.status==='REWORK OPEN',
 chips:[['all','All '+INUN.length,()=>true],['held','Held now',u=>u.status==='HELD'],['open','Rework open',u=>u.status==='REWORK OPEN']],
 actions:u=>(u.status==='HELD'||u.status==='REWORK OPEN')?[
  {k:'note',label:'Notify supervisor',ch:'Line supervisor',msg:`Unit ${u.u} (${u.wo}) held at ${u.st}. Missing: ${u.miss}. Please attend for re-check.`,what:'Notified line supervisor'},
  {k:'mail',label:'Escalate to quality head',ch:'Email',subject:`Held unit ${u.u} at ${u.st}`,msg:`Unit ${u.u} on ${u.wo} is held at ${u.st}. Missing ${u.miss}. Held since ${u.held||'this shift'}. Requesting review.`,what:'Escalated to quality head'},
  {k:'mail',label:'Escalate to AGM / GM',ch:'Email',subject:`Escalation: unit ${u.u} not closed`,msg:`Unit ${u.u} at ${u.st} has not been closed within 15 minutes. Escalating per the ladder. Missing ${u.miss}.`,what:'Escalated to AGM / GM'},
  {k:'note',label:'Release after re-check',ch:'Station',msg:`Confirm all ${u.total} child parts present on unit ${u.u}, then release. Genealogy record saved against the serial.`,what:'Released after re-check'}
 ]:[],
 railTitle:'HELD RIGHT NOW',
 rail:()=>INUN.filter(u=>u.status==='HELD'||u.status==='REWORK OPEN').map(u=>({row:u,name:u.u,time:u.held,badge:statusBadge(u.status),line:`${u.wo} · ${u.st}`,right:`Missing: ${u.miss}`,rightb:`${u.present}/${u.total} parts`,alert:1})),
 record:u=>{
  const kv=[['UNIT',u.u],['WORK ORDER',u.wo],['STATION',u.st],['PARTS',u.present+' / '+u.total],['HELD SINCE',u.held||'·'],['STATUS',u.status],['CLOSED BY',u.by||'·'],['SHIFT','A']];
  const parts=['Stator','Locating bush x2','Harness clip','Long bolt x4','Washer x4'];
  return `<div class="kv">${kv.map(k=>`<div class="k stile"><div class="cap">${k[0]}</div><b>${k[1]}</b></div>`).join('')}</div>`+
   (u.miss?`<div class="block" style="background:rgba(225,75,75,.14);border-color:var(--a5)"><div style="font-weight:800">Missing child part: ${u.miss}. Carry the next action.</div><div class="draft"><div class="row">${actBtns(u)}</div></div></div>`:'')+
   `<div><div class="cap" style="margin-bottom:6px">BILL OF MATERIALS</div><div class="mailv">${parts.map(p=>`<div class="mrow"><span>${p}</span><b>${(u.miss&&p.toLowerCase().includes(u.miss.toLowerCase().split(' ')[0]))?'MISSING':'present'}</b></div>`).join('')}</div></div>`;
 },
 insightTitle:'MISSES BY PART AND STATION · THIS WEEK',
 insight:()=>{const parts=['Washer','Long bolt','Harness clip','Locating bush','Stator'];const sts=['ST-2','ST-4','ST-7'];const rnd=seeded(13);let h='<div class="heatrow"><span class="hl" style="width:84px"></span>'+sts.map(s=>`<span style="width:56px;font-size:12px;color:var(--sub);text-align:center">${s}</span>`).join('')+'</div>';parts.forEach(p=>{h+=`<div class="heatrow"><span class="hl" style="width:84px">${p}</span>`;sts.forEach(s=>{let v=rnd()*0.4;if(s==='ST-4'&&(p==='Washer'||p==='Long bolt'))v=0.8+rnd()*0.2;h+=`<span class="cell" style="width:56px;height:22px;background:${heatColor(v)}"></span>`;});h+='</div>';});return h;},
 conclusion:'Washers and long bolts at ST-4 account for most holds. Fix the ST-4 feeder on shift A.',
 reportTitle:'Shift summary · line 2',
 report:()=>[['Units checked','412'],['Held for a missing part',String(INUN.filter(u=>u.held).length)],['Reworked and released',String(INUN.filter(u=>u.status==='REWORKED').length)],['Rework still open',String(INUN.filter(u=>u.status==='REWORK OPEN').length)],['Most missed part','Washer, position 4'],['Repeat station','ST-4']],
 timeline:`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect><rect x="300" y="4" width="18" height="24" style="fill:var(--a5)"></rect><rect x="470" y="4" width="18" height="24" style="fill:var(--a5)"></rect><rect x="520" y="4" width="18" height="24" style="fill:var(--a4)"></rect><rect x="900" y="4" width="18" height="24" style="fill:var(--a5)"></rect>`
};

/* ---- ProWMS AI (stores manager) ---- */
const WTASK=[
 {task:'PK-2291',bay:'A-03',exp:4,cnt:5,status:'HELD',picker:'Ramesh',held:'09:14'},
 {task:'PK-2288',bay:'A-07',exp:6,cnt:6,status:'OK',picker:'Suresh',held:''},
 {task:'PK-2293',bay:'B-02',exp:3,cnt:2,status:'HELD',picker:'Latha',held:'09:40'},
 {task:'PK-2285',bay:'A-01',exp:8,cnt:8,status:'OK',picker:'Ramesh',held:''},
 {task:'PK-2290',bay:'C-05',exp:5,cnt:5,status:'OK',picker:'Nitin',held:''},
 {task:'PK-2294',bay:'A-03',exp:4,cnt:4,status:'OK',picker:'Latha',held:''},
 {task:'PK-2292',bay:'B-06',exp:2,cnt:2,status:'OK',picker:'Suresh',held:''},
 {task:'PK-2287',bay:'C-02',exp:7,cnt:7,status:'CORRECTED',picker:'Nitin',held:''},
 {task:'PK-2295',bay:'A-07',exp:6,cnt:7,status:'HELD',picker:'Suresh',held:'10:02'}
];
MODULES.prowms={kind:'camera',name:'ProWMS AI',user:'Stores manager',
 greet:h=>`Good ${part(h)}. Three pallets are held in stores at <span class="num" data-hm>${nowHM()}</span>.`,
 feeds:{big:{ai:{det:'wms_aisleA',keep:['person','truck'],rename:{truck:'vehicle'},zones:[{label:'BAY A-03 RACKING',note:'91% full',pts:[[60,30],[770,30],[770,290],[60,290]],lab:[300,40]},{label:'PICK AISLE',kind:'count',pts:[[0,330],[960,330],[960,540],[0,540]],lab:[12,336]}]},src:'media/wms_aisleA.mp4',label:'CAM-12 · AISLE A'},smalls:[{src:'media/wms_lockers.mp4',label:'CAM-13 · STAGING FLOOR',det:'Staging floor · {Z:STAGING FLOOR|worker}',ai:{det:'wms_lockers',keep:['person'],rename:{person:'worker'},zones:[{label:'REEL STORE',note:'14 reels staged',pts:[[0,180],[310,180],[310,380],[0,380]],lab:[10,186]},{label:'STAGING FLOOR',kind:'count',cls:['person'],pts:[[0,330],[960,330],[960,540],[0,540]],lab:[560,336]}]}},{src:'media/wms_dispatch.mp4',label:'CAM-14 · DISPATCH',det:'Loading bay · {Z:LOADING BAY|forklift}',ai:{det:'wms_dispatch',keep:['person','truck'],rename:{truck:'forklift'},zones:[{label:'LOADING BAY',kind:'count',cls:['truck'],pts:[[170,110],[720,110],[760,430],[130,430]]},{label:'WALKWAY',kind:'alert',alertText:'Pedestrian near forklift',cls:['person'],pts:[[600,160],[960,160],[960,340],[620,340]],lab:[700,164]}]}}]},
 overlay:(ox)=>{
  // Wide aisle shot with no single localisable pick face - corner chip, not a phantom slot column.
  oChip(ox,['ProWMS AI · BAY A-03','Pick mismatch · task PK-2291','Counted 5 of 4 expected'],{col:OVL.fault()});
 },
 pains:[
  {cls:'acc-coral',cap:'PICKS NOT MATCHING TASK',n:()=>WTASK.filter(w=>w.cnt!==w.exp).length,t:'differ from the task',d:()=>WTASK.filter(w=>w.cnt!==w.exp).map(w=>w.task).join(', '),f:w=>w.cnt!==w.exp},
  {cls:'acc-amber',cap:'PALLETS HELD',n:()=>WTASK.filter(w=>w.status==='HELD').length,t:'held at staging',d:'Dispatch blocked until cleared',f:w=>w.status==='HELD'},
  {cls:'acc-teal',cap:'BAYS OVER CAPACITY',n:()=>WTASK.filter(w=>w.bay==='A-03'||w.bay==='A-07').length,t:'tasks in bays over 90%',d:'Bays A-03 and A-07',f:w=>w.bay==='A-03'||w.bay==='A-07'},
  {cls:'acc-lime',cap:'PEOPLE IN AISLES',live:1,n:()=>livePeople(),t:'in view on the aisle cameras',d:()=>liveZone('WALKWAY')?'Pedestrian in the forklift walkway':'Walkways clear',info:()=>livePeople()+' people in view on CAM-12, CAM-13 and CAM-14 right now (live camera count, not a register row)'}
 ],
 asks:[['Which picks do not match the task?',w=>w.cnt!==w.exp],['Which pallets are held?',w=>w.status==='HELD'],['What is in aisle A?',w=>w.bay[0]==='A'],['Which picks matched first time?',w=>w.status==='OK'],['Show every task',()=>true]],
 cols:[{h:'TASK',g:w=>`<span class="nm">${w.task}</span>`},{h:'BAY',g:w=>w.bay},{h:'EXPECTED',g:w=>w.exp,n:1},{h:'COUNTED',g:w=>w.cnt,n:1},{h:'STATUS',g:w=>statusBadge(w.status)},{h:'PICKER',g:w=>w.picker},{h:'HELD SINCE',g:w=>w.held||'·'}],
 rows:WTASK,key:w=>w.task,flag:w=>w.status==='HELD',
 chips:[['all','All '+WTASK.length,()=>true],['held','Held',w=>w.status==='HELD'],['mis',"Mismatch",w=>w.cnt!==w.exp]],
 actions:w=>w.status==='HELD'?[
  {k:'note',label:'Hold pallet',ch:'Stores',msg:`Pallet for ${w.task} at bay ${w.bay} held at staging. Dispatch blocked until the count is corrected.`,what:'Pallet held'},
  {k:'call',label:'Call picker',ch:'Call',to:'+919000000020',msg:`Call ${w.picker} about ${w.task} at bay ${w.bay}. Expected ${w.exp}, counted ${w.cnt}. Ask them to recount.`,what:'Called picker'},
  {k:'mail',label:'Escalate to stores manager',ch:'Email',subject:`Held pallet ${w.task}`,msg:`${w.task} at bay ${w.bay} held since ${w.held}. Expected ${w.exp}, counted ${w.cnt}. Picker ${w.picker}. Requesting a call.`,what:'Escalated to stores manager'},
  {k:'note',label:'Correct task',ch:'WMS',msg:`Correct ${w.task} to the counted quantity after a physical check, update the stock record, then release the pallet.`,what:'Task corrected'}
 ]:[],
 railTitle:'EXCEPTIONS NOW',
 rail:()=>WTASK.filter(w=>w.status==='HELD'||w.cnt!==w.exp).map(w=>({row:w,name:w.task,time:w.held,badge:statusBadge(w.status),line:`Bay ${w.bay} · ${w.picker}`,right:`Expected ${w.exp}, counted ${w.cnt}`,rightb:w.cnt>w.exp?'over by '+(w.cnt-w.exp):'short by '+(w.exp-w.cnt),alert:1})),
 record:w=>{
  const kv=[['TASK',w.task],['BAY',w.bay],['EXPECTED',w.exp],['COUNTED',w.cnt],['STATUS',w.status],['PICKER',w.picker],['HELD SINCE',w.held||'·'],['AISLE',w.bay[0]]];
  return `<div class="kv">${kv.map(k=>`<div class="k stile"><div class="cap">${k[0]}</div><b>${k[1]}</b></div>`).join('')}</div>`+
   (w.status==='HELD'?`<div class="block" style="background:rgba(225,75,75,.14);border-color:var(--a5)"><div style="font-weight:800">Count differs from the task. Carry the next action.</div><div class="draft"><div class="row">${actBtns(w)}</div></div></div>`:'');
 },
 insightTitle:'BAY OCCUPANCY · AISLE A',
 insight:()=>{const rnd=seeded(21);const bays=['A-01','A-02','A-03','A-04','A-05','A-06','A-07','A-08'];let h='';bays.forEach(b=>{let v=0.3+rnd()*0.4;if(b==='A-03'||b==='A-07')v=0.95;h+=`<div class="heatrow"><span class="hl" style="width:54px">${b}</span><span class="cell" style="flex:1;height:20px;background:${heatColor(v)}"></span><span style="width:46px;text-align:right;font-size:12px" class="num">${Math.round(v*100)}%</span></div>`;});return h;},
 conclusion:'Bays A-03 and A-07 are over 90 percent. Rebalance before the next inbound.',
 reportTitle:'Shift summary · stores',
 report:()=>[['Picks checked','138'],['Exceptions raised',String(WTASK.filter(w=>w.status!=='OK').length)],['Closed within the shift',String(WTASK.filter(w=>w.status==='CORRECTED').length)],['Pallets held now',String(WTASK.filter(w=>w.status==='HELD').length)],['Most frequent','Quantity mismatch'],['Bays over capacity','A-03, A-07']],
 timeline:`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect><rect x="520" y="4" width="18" height="24" style="fill:var(--a4)"></rect><rect x="560" y="4" width="18" height="24" style="fill:var(--a5)"></rect><rect x="760" y="4" width="18" height="24" style="fill:var(--a5)"></rect><rect x="900" y="4" width="18" height="24" style="fill:var(--a5)"></rect>`
};

/* ---- ProShield AI (loss prevention) ---- */
const SCASE=[
 {c:'C-1043',till:'Lane 3',time:'12:14',item:'Produce bag',clip:'Yes',status:'REVIEW',by:''},
 {c:'C-1041',till:'Lane 3',time:'11:58',item:'Boxed item',clip:'Yes',status:'REVIEW',by:''},
 {c:'C-1039',till:'Lane 1',time:'11:40',item:'Bottled drink',clip:'Yes',status:'GENUINE',by:'Floor mgr'},
 {c:'C-1038',till:'Lane 5',time:'11:22',item:'Snack pack',clip:'Yes',status:'FALSE ALARM',by:'Floor mgr'},
 {c:'C-1036',till:'Lane 3',time:'10:50',item:'Bakery tray',clip:'Yes',status:'GENUINE',by:'S. Kumar'},
 {c:'C-1034',till:'Lane 2',time:'10:31',item:'Household',clip:'Yes',status:'FALSE ALARM',by:'S. Kumar'},
 {c:'C-1032',till:'Lane 3',time:'10:05',item:'Produce bag',clip:'Yes',status:'GENUINE',by:'Floor mgr'},
 {c:'C-1030',till:'Lane 4',time:'09:48',item:'Canned goods',clip:'Yes',status:'FALSE ALARM',by:'S. Kumar'}
];
MODULES.proshield={kind:'camera',name:'ProShield AI',user:'Loss prevention',
 greet:h=>`Good ${part(h)}. Two cases are waiting for review at <span class="num" data-hm>${nowHM()}</span>.`,
 feeds:{big:{ai:{det:'shield_checkout',keep:['person','banana','apple','orange','bottle','handbag'],rename:{person:'shopper'},zones:[{label:'BASKET',kind:'count',cls:['banana','apple','orange','bottle'],pts:[[0,250],[290,250],[290,540],[0,540]],lab:[8,256]},{label:'SCAN ZONE',kind:'count',cls:['banana','apple','orange','bottle'],pts:[[390,390],[670,390],[670,540],[390,540]],lab:[396,396]},{label:'BAGGING AREA',pts:[[690,380],[960,380],[960,540],[690,540]],lab:[700,386]}],scene:'1 item not scanned'},src:'media/shield_checkout.mp4',label:'CAM-03 · SELF-CHECKOUT LANE 3'},smalls:[{src:'media/shield_till.mp4',label:'CAM-07 · TILL 1',det:'Till 1 · {Z:QUEUE|shopper} in the queue',ai:{det:'shield_till',keep:['person','handbag'],rename:{person:'shopper'},zones:[{label:'TILL 1',pts:[[540,228],[720,214],[720,300],[540,300]],lab:[548,234]},{label:'QUEUE',kind:'count',cls:['person'],pts:[[140,452],[960,452],[960,540],[140,540]],lab:[440,418]}]}},{src:'media/shield_floor.mp4',label:'CAM-09 · CHECKOUT ROW',det:'Checkout lanes · {Z:CHECKOUT LANES|shopper}',ai:{det:'shield_floor',keep:['person','handbag'],rename:{person:'shopper'},zones:[{label:'WALKWAY TO EXIT',kind:'count',cls:['person'],pts:[[0,330],[290,330],[290,540],[0,540]],lab:[8,336]},{label:'CHECKOUT LANES',kind:'count',cls:['person'],pts:[[380,300],[960,290],[960,540],[380,540]],lab:[390,306]}]}}]},
 overlay:(ox,t)=>{
  // Shopper and items are boxed by the real detector (aiov.js); this adds the case finding.
  oChip(ox,['ProShield AI · self-checkout','Item not scanned · case C-1043','Sent for review'],{col:OVL.fault(),corner:'br'});
 },
 pains:[
  {cls:'acc-coral',cap:'ITEMS NOT SCANNED',n:()=>SCASE.length,t:'flags today',d:'All sent for a staff check',f:()=>true},
  {cls:'acc-amber',cap:'CASES WAITING REVIEW',n:()=>SCASE.filter(c=>c.status==='REVIEW').length,t:'need a human to check',d:'Lane 3, this hour',f:c=>c.status==='REVIEW'},
  {cls:'acc-teal',cap:'TILL WITH MOST CASES',n:'Lane 3',nbig:0,t:'most flags today',d:()=>SCASE.filter(c=>c.till==='Lane 3').length+' of '+SCASE.length+' cases',f:c=>c.till==='Lane 3'},
  {cls:'acc-lime',cap:'CONFIRMED LOSSES',n:()=>SCASE.filter(c=>c.status==='GENUINE').length,t:'confirmed, no amount shown',d:'Count only, value set with you',f:c=>c.status==='GENUINE'}
 ],
 asks:[['Which cases wait for review?',c=>c.status==='REVIEW'],['Which till has most cases?',c=>c.till==='Lane 3'],['What was a false alarm?',c=>c.status==='FALSE ALARM'],['What was genuine?',c=>c.status==='GENUINE'],['Show every case',()=>true]],
 cols:[{h:'CASE',g:c=>`<span class="nm">${c.c}</span>`},{h:'TILL',g:c=>c.till},{h:'TIME',g:c=>c.time},{h:'ITEM',g:c=>c.item},{h:'CLIP',g:c=>c.clip},{h:'STATUS',g:c=>statusBadge(c.status)},{h:'REVIEWED BY',g:c=>c.by||'·'}],
 rows:SCASE,key:c=>c.c,flag:c=>c.status==='REVIEW',
 chips:[['all','All '+SCASE.length,()=>true],['rev','Waiting review',c=>c.status==='REVIEW'],['l3','Lane 3',c=>c.till==='Lane 3']],
 actions:c=>c.status==='REVIEW'?[
  {k:'note',label:'Alert till supervisor',ch:'Till supervisor',msg:`Case ${c.c} at ${c.till}: an item (${c.item}) appears to have passed without a scan. Please check the lane. Suspected, not a conclusion.`,what:'Alerted till supervisor'},
  {k:'mail',label:'Send clip to floor manager',ch:'Email',subject:`Review case ${c.c} at ${c.till}`,msg:`Case ${c.c} at ${c.till}, ${c.time}. Item ${c.item}. Clip attached for review. Please confirm genuine or false alarm.`,what:'Clip sent to floor manager'},
  {k:'note',label:'Mark reviewed · genuine',ch:'Review',msg:`Mark case ${c.c} genuine after checking the clip. Record the value with the store policy; no amount is assumed here.`,what:'Marked reviewed (genuine)'},
  {k:'note',label:'Mark reviewed · false alarm',ch:'Review',msg:`Mark case ${c.c} a false alarm after checking the clip. No action against the shopper.`,what:'Marked reviewed (false alarm)'}
 ]:[],
 railTitle:'WAITING FOR REVIEW',
 rail:()=>SCASE.filter(c=>c.status==='REVIEW').map(c=>({row:c,name:c.c,time:c.time,badge:statusBadge(c.status),line:`${c.till} · ${c.item}`,right:'Clip ready',rightb:'for staff review',alert:1})),
 record:c=>{
  const kv=[['CASE',c.c],['TILL',c.till],['TIME',c.time],['ITEM',c.item],['CLIP',c.clip],['STATUS',c.status],['REVIEWED BY',c.by||'·'],['VALUE','set with store'] ];
  return `<div class="kv">${kv.map(k=>`<div class="k stile"><div class="cap">${k[0]}</div><b>${k[1]}</b></div>`).join('')}</div>`+
   `<div class="block"><div style="font-weight:800">The system flags the item and the event, never the person. A named manager decides genuine or false alarm.</div>`+
   (c.status==='REVIEW'?`<div class="draft"><div class="row">${actBtns(c)}</div></div>`:'')+`</div>`;
 },
 insightTitle:'CASES BY TILL AND HOUR · TODAY',
 insight:()=>{const tills=['Lane 1','Lane 2','Lane 3','Lane 4','Lane 5'];const rnd=seeded(31);let h='<div class="heatrow"><span class="hl" style="width:54px"></span>'+['09','10','11','12','13'].map(x=>`<span style="flex:1;font-size:12px;color:var(--sub);text-align:center">${x}</span>`).join('')+'</div>';tills.forEach(t=>{h+=`<div class="heatrow"><span class="hl" style="width:54px">${t}</span>`;for(let i=0;i<5;i++){let v=rnd()*0.35;if(t==='Lane 3')v=0.6+rnd()*0.4;h+=`<span class="cell" style="flex:1;height:22px;background:${heatColor(v)}"></span>`;}h+='</div>';});return h;},
 conclusion:'Lane 3 draws the most cases late morning. Station a staff member there at the peak.',
 reportTitle:'Shift summary · loss prevention',
 report:()=>[['Baskets checked','214'],['Items flagged for review',String(SCASE.length)],['Cleared after a staff check',String(SCASE.filter(c=>c.status!=='REVIEW').length)],['Waiting for review',String(SCASE.filter(c=>c.status==='REVIEW').length)],['Confirmed losses',SCASE.filter(c=>c.status==='GENUINE').length+' (value set with store)'],['Till with most cases','Lane 3']],
 timeline:`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect><rect x="420" y="4" width="18" height="24" style="fill:var(--a4)"></rect><rect x="650" y="4" width="18" height="24" style="fill:var(--a5)"></rect><rect x="700" y="4" width="18" height="24" style="fill:var(--a5)"></rect>`
};

/* ---- ProSafe AI (safety officer) ---- */
const SEV=[
 {e:'E-07',zone:'D4 Dry store',smoke:'11:02:14',flame:'11:02:41',people:3,notified:'11:02:45',ack:'11:03:02',clear:'·',status:'ACTIVE'},
 {e:'E-06',zone:'B2 Paint line',smoke:'09:14:02',flame:'·',people:0,notified:'09:14:05',ack:'09:14:20',clear:'09:19:00',status:'CLEAR'},
 {e:'E-05',zone:'A1 Press shop',smoke:'08:40:11',flame:'·',people:0,notified:'08:40:14',ack:'08:40:33',clear:'08:44:00',status:'CLEAR'},
 {e:'E-04',zone:'C3 Stores',smoke:'07:55:00',flame:'·',people:0,notified:'07:55:03',ack:'07:55:19',clear:'07:58:00',status:'CLEAR'},
 {e:'E-03',zone:'D4 Dry store',smoke:'06:30:40',flame:'·',people:0,notified:'06:30:44',ack:'06:31:00',clear:'06:34:00',status:'DRILL'}
];
MODULES.prosafe={kind:'camera',name:'ProSafe AI',user:'Safety officer',
 greet:h=>`One alarm is active in zone D4 at <span class="num" data-hm>${nowHM()}</span>. Evacuation is under way.`,
 feeds:{big:{ai:{det:'safe_zone',keep:['person'],zones:[{label:'THERMAL HOTSPOT · RACK D4-L',kind:'hazard',pts:[[60,70],[320,70],[320,430],[60,430]]},{label:'D4 AISLE · PEOPLE',kind:'count',cls:['person'],pts:[[430,250],[530,250],[640,540],[320,540]],lab:[560,470]}],scene:'aisle clear · evacuated'},src:'media/safe_zone.mp4',label:'CAM-21 · ZONE D4 DRY STORE'},smalls:[{ai:{det:'safe_exterior',keep:['person','car','truck','bus'],rename:{truck:'vehicle',bus:'vehicle',car:'vehicle'},zones:[{label:'SMOKE PLUME',kind:'hazard',pts:[[240,0],[960,0],[960,280],[240,280]],lab:[600,8]},{label:'FIRE SEAT',kind:'hazard',pts:[[165,220],[275,220],[275,290],[165,290]]},{label:'CORDON',kind:'count',pts:[[200,420],[720,420],[720,540],[200,540]],lab:[210,424]}],scene:'brigade on site'},src:'media/safe_exterior.mp4',label:'CAM-22 · D4 EXTERIOR',det:'Smoke plume, brigade on site'},{ai:{det:'safe_stacks',zones:[{label:'PLUME · OPACITY 32%',pts:[[600,0],[960,0],[960,460],[600,460]],lab:[640,8]},{label:'STACK S1',pts:[[28,40],[92,40],[92,540],[28,540]]},{label:'STACK S2',pts:[[276,180],[334,180],[334,470],[276,470]]}],scene:'emissions within limits'},src:'media/safe_stacks.mp4',label:'CAM-23 · PLANT STACKS',det:'Stack plume, within limits'}]},
 overlay:(ox)=>{
  // Clip is an empty racking aisle with no visible flame - never draw a phantom flame box; status chip only.
  oChip(ox,['ProSafe AI · ZONE D4','Thermal alarm active','Aisle clear · evacuation confirmed'],{col:OVL.fault()});
 },
 pains:[
  {cls:'acc-coral',cap:'ACTIVE ALARM',n:()=>SEV.filter(e=>e.status==='ACTIVE').length,t:'zone in alarm now',d:'D4 dry store, flame confirmed',f:e=>e.status==='ACTIVE'},
  {cls:'acc-amber',cap:'TIME TO DETECT',n:'4 s',nbig:0,t:'smoke to alarm',d:'Camera saw smoke first',f:e=>e.status==='ACTIVE'},
  {cls:'acc-teal',cap:'PEOPLE IN ZONE',live:1,n:()=>liveZone('D4 AISLE · PEOPLE'),t:'in the D4 aisle now',d:()=>'Roster: '+SEV.filter(e=>e.status==='ACTIVE').reduce((a,e)=>a+e.people,0)+' of '+SEV.filter(e=>e.status==='ACTIVE').reduce((a,e)=>a+e.people,0)+' evacuated',info:()=>liveZone('D4 AISLE · PEOPLE')+' people in the D4 aisle on CAM-21 right now (live camera count). Roster: '+SEV.filter(e=>e.status==='ACTIVE').reduce((a,e)=>a+e.people,0)+' of '+SEV.filter(e=>e.status==='ACTIVE').reduce((a,e)=>a+e.people,0)+' evacuated'},
  {cls:'acc-lime',cap:'RESPONDERS PENDING',n:()=>SEV.filter(e=>e.status==='ACTIVE'&&e.ack==='·').length,t:'not yet acknowledged',d:'Warden acknowledged 11:03:02',f:e=>e.status==='ACTIVE'&&e.ack==='·'}
 ],
 asks:[['Which zone is in alarm?',e=>e.status==='ACTIVE'],['Which zone was evacuated?',e=>e.people>0],['What cleared today?',e=>e.status==='CLEAR'],['Which were drills?',e=>e.status==='DRILL'],['Show every event',()=>true]],
 cols:[{h:'EVENT',g:e=>`<span class="nm">${e.e}</span>`},{h:'ZONE',g:e=>e.zone},{h:'FIRST SMOKE',g:e=>e.smoke},{h:'FIRST FLAME',g:e=>e.flame},{h:'PEOPLE',g:e=>e.people,n:1},{h:'NOTIFIED',g:e=>e.notified},{h:'ACK',g:e=>e.ack},{h:'ALL CLEAR',g:e=>e.clear}],
 rows:SEV,key:e=>e.e,flag:e=>e.status==='ACTIVE',
 chips:[['all','All '+SEV.length,()=>true],['act','Active',e=>e.status==='ACTIVE'],['clr','Cleared',e=>e.status==='CLEAR']],
 actions:e=>e.status==='ACTIVE'?[
  {k:'note',label:'Sound alarm',ch:'Site',msg:`Sound the alarm for ${e.zone}. Siren on, sprinkler zone released, fire doors unlocked. Confirm the call tree started.`,what:'Alarm sounded'},
  {k:'call',label:'Call fire response lead',ch:'Call',to:'+919000000030',msg:`Call the fire response lead for ${e.zone}. Flame confirmed at ${e.flame}, ${e.people} people in the zone.`,what:'Called fire response lead'},
  {k:'wa',label:'WhatsApp safety group',ch:'WhatsApp',to:'+919000000031',msg:`ALARM ${e.zone}: flame confirmed ${e.flame}. Evacuate now. ${e.people} people still in the zone. Responders notified.`,what:'Messaged safety group'},
  {k:'call',label:'Call fire service',ch:'Call',to:'101',msg:`Call the fire service for ${e.zone}. Give the site address, the zone and that ${e.people} people are being evacuated.`,what:'Called fire service'}
 ]:[],
 railTitle:'DETECTION TIMELINE',
 rail:()=>SEV.slice(0,4).map(e=>({row:e,name:e.e+' · '+e.zone.split(' ')[0],time:e.smoke.slice(0,5),badge:statusBadge(e.status),line:`Smoke ${e.smoke} · flame ${e.flame}`,right:e.status==='ACTIVE'?`${e.people} in zone`:'cleared',rightb:'ack '+e.ack,alert:e.status==='ACTIVE'})),
 record:e=>{
  const kv=[['EVENT',e.e],['ZONE',e.zone],['FIRST SMOKE',e.smoke],['FIRST FLAME',e.flame],['PEOPLE',e.people],['NOTIFIED',e.notified],['ACK',e.ack],['ALL CLEAR',e.clear]];
  const tl=[['Smoke detected',e.smoke],['Flame confirmed',e.flame],['Siren, sprinkler, doors','auto'],['Responders notified',e.notified],['Warden acknowledged',e.ack],['All clear',e.clear]];
  return `<div class="kv">${kv.map(k=>`<div class="k stile"><div class="cap">${k[0]}</div><b>${k[1]}</b></div>`).join('')}</div>`+
   (e.status==='ACTIVE'?`<div class="block" style="background:rgba(225,75,75,.14);border-color:var(--a5)"><div style="font-weight:800">Alarm active. Carry the next action.</div><div class="draft"><div class="row">${actBtns(e)}</div></div></div>`:'')+
   `<div><div class="cap" style="margin-bottom:6px">DETECTION TIMELINE</div><div class="mailv">${tl.map(r=>`<div class="mrow"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div>`;
 },
 insightTitle:'SITE ZONE MAP · ALARM ZONE LIT',
 insight:()=>{const zones=[['A1','Press'],['B2','Paint'],['C3','Stores'],['D4','Dry store'],['E5','Utility'],['F6','Office']];let h='<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">';zones.forEach(z=>{const act=z[0]==='D4';h+=`<div style="padding:14px 10px;background:${act?'var(--a5)':'var(--card1)'};color:${act?'var(--onAccent)':'var(--ink)'};border:1px solid var(--line)"><div style="font-size:18px;font-weight:800">${z[0]}</div><div style="font-size:12px">${z[1]}</div>${act?'<div style="font-size:12px;font-weight:800;margin-top:4px">ALARM</div>':''}</div>`;});h+='</div>';return h;},
 conclusion:'Zone D4 is in alarm. Smoke seen at 11:02:14, flame at 11:02:41, time to detect 4 seconds.',
 reportTitle:'Day summary · safety',
 report:()=>[['Events today','5'],['Active alarms','1 (D4 dry store)'],['Drills','1'],['Average time to detect','4 s'],['People evacuated from D4','3 of 3'],['Injuries','0']],
 timeline:`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect><rect x="160" y="4" width="14" height="24" style="fill:var(--a4)"></rect><rect x="300" y="4" width="14" height="24" style="fill:var(--a4)"></rect><rect x="430" y="4" width="14" height="24" style="fill:var(--a4)"></rect><rect x="760" y="4" width="22" height="24" style="fill:var(--a5)"></rect>`
};
const ZF={0:[250,118,492,222],15:[248,130,468,222],30:[238,140,442,224],45:[225,140,470,226],60:[198,158,436,250]};
const FF={0:[432,92],15:[360,92],30:[286,96],45:[282,112],60:[246,122]};

/* ---- ProFlow AI (operations head): service counter ----
   The sample clip carries its own on-picture analytics, so this module draws NOTHING on the canvas
   (no overlay, no AIOV, no YTF) and keeps its label under the picture (bare, single feed). */
const FSEC=s=>s==null?'·':(s<120?s+' s':Math.round(s/60)+' min');
const pfSum=(a,f)=>a.reduce((x,r)=>x+f(r),0);
/* Service counter register: svc, wait, idle are seconds. Slow means over 90 s; long wait means 60 s or more. */
const PFC=[
 {id:'SV-1109',area:'Counter 1',time:'18:00',svc:61,wait:0,idle:0,steps:3,st:'Normal',clip:1},
 {id:'SV-1108',area:'Counter 1',time:'17:47',svc:58,wait:90,idle:0,steps:3,st:'Long wait'},
 {id:'SV-1107',area:'Counter 1',time:'16:02',svc:102,wait:48,idle:20,steps:3,st:'Slow'},
 {id:'SV-1106',area:'Counter 1',time:'14:15',svc:44,wait:0,idle:310,steps:3,st:'Normal'},
 {id:'SV-1105',area:'Counter 1',time:'12:38',svc:71,wait:35,idle:95,steps:3,st:'Normal'},
 {id:'SV-1104',area:'Counter 1',time:'11:05',svc:63,wait:74,idle:0,steps:3,st:'Long wait'},
 {id:'SV-1103',area:'Counter 1',time:'10:26',svc:118,wait:20,idle:25,steps:3,st:'Slow'},
 {id:'SV-1102',area:'Counter 1',time:'09:41',svc:55,wait:12,idle:0,steps:3,st:'Normal'},
 {id:'SV-1101',area:'Counter 1',time:'09:12',svc:48,wait:0,idle:40,steps:3,st:'Normal'}
];
const pfBadge=st=>badge(st==='Normal'?'b-ok':(st==='Slow'||st==='Idle at bay')?'b-warn':'b-bad',esc(st));
const pfFlag=r=>r.st!=='Normal';
const pfAvg=()=>Math.round(pfSum(PFC,r=>r.svc)/PFC.length);
const pfWaitMax=()=>Math.max(...PFC.map(r=>r.wait));
/* shared by ProFlow AI (counter rows, have svc) and ProDock AI (dock rows, have ev) */
function pfWhy(r){return r.svc!==undefined?(r.st==='Slow'?`service took ${r.svc} s, over the 90 s mark`:`customer waited ${r.wait} s before service`):(r.st==='Idle at bay'?`${r.area} sat idle for ${FSEC(r.idle)} (${r.ev.toLowerCase()})`:`${r.ev.toLowerCase()} at ${r.area} marked for a second look`);}
function pfActions(r){if(!pfFlag(r))return [];const c=r.svc!==undefined,why=pfWhy(r),where=r.area+' at '+r.time,note=' This flags the process, never a person.',who=c?'counter lead':'dock lead',zone=c?'counter':'dock';
 return [
  {k:'wa',label:'Alert shift supervisor',ch:'WhatsApp',pri:1,to:'+919000000040',msg:`${r.id}, ${where}: ${why}. Please look at cover and flow at the ${zone}.${note}`,what:'Shift supervisor alert: draft opened'},
  {k:'mail',label:'Send clip to '+(c?'ops head':'dock supervisor'),ch:'Email',subject:`Review ${r.id}, ${where}`,msg:`${r.id}, ${where}: ${why}. The clip is ready for your review.${note}`,what:'Clip email: draft opened'},
  {k:'call',label:'Call '+who,ch:'Call',to:'+919000000041',msg:`Call the ${who} about ${r.id}, ${where}: ${why}. Ask what slowed the step and whether cover is needed.${note}`,what:'Call: draft opened'},
  {k:'note',label:'Log for review',ch:'Review log',msg:`Log ${r.id}, ${where}: ${why}. Add it to the weekly process review.${note}`,what:'Logged for review'}
 ];}
const PFSTEP=[['Customer placing order','up to about 13 s'],['Weighing / packing items','about 13 s to 50 s'],['Final packing','about 50 s onward']];
function pfRecord(r){const c=r.svc!==undefined;
 const kv=c?[['SERVICE',FSEC(r.svc)],['COUNTER',r.area],['TIME',r.time],['WAIT',FSEC(r.wait)],['STAFF IDLE BEFORE',FSEC(r.idle)],['STEPS DONE',r.steps+' of 3'],['STATUS',r.st],['SOURCE',r.clip?'Sample clip':'Scripted day list']]
  :[['EVENT',r.ev],['BAY',r.area],['TIME',r.time],['FORKLIFT MOVES',r.moves],['IDLE AT BAY',FSEC(r.idle)],['STATUS',r.st],['SOURCE',r.clip?'Sample clip':'Scripted day list']];
 let h=`<div class="kv">${kv.map(k=>`<div class="k"><div class="cap">${k[0]}</div><b>${esc(String(k[1]))}</b></div>`).join('')}</div>`;
 if(pfFlag(r))h+=`<div class="block" style="border-color:var(--a5)"><div style="font-weight:800">${esc(pfWhy(r))}. Carry the next action.</div><div class="draft"><div class="row">${actBtns(r)}</div></div></div>`;
 if(c&&r.clip)h+=`<div><div class="cap" style="margin-bottom:6px">STEPS IN THE SAMPLE CLIP</div><div class="mailv">${PFSTEP.map(s=>`<div class="mrow"><span>${s[0]}</span><b>${s[1]}</b></div>`).join('')}</div></div>`;
 h+=`<div class="block"><div style="font-weight:800">The system flags the process and the moment, never the person. No one is scored or blamed.</div></div>`;
 return h;}
function pfCells(rows,area){let h='';for(let hh=9;hh<=18;hh++){const ev=rows.filter(r=>r.area===area&&+r.time.slice(0,2)===hh);let v=0.08;if(ev.length)v=!ev.some(pfFlag)?0.4:(ev.some(r=>r.st==='Slow'||r.st==='Idle at bay')?0.75:0.95);h+=`<span class="cell" style="background:${heatColor(v)}"></span>`;}return h;}
const pfX=(x)=>Math.round((+x.slice(0,2)+(+x.slice(3,5))/60-5)*80.625);
const pfTimeline=rows=>`<rect x="0" y="4" width="1290" height="24" style="fill:var(--track);stroke:var(--line)"></rect>`+rows.filter(pfFlag).map(r=>`<rect x="${pfX(r.time)}" y="4" width="14" height="24" style="fill:var(${r.st==='Slow'||r.st==='Idle at bay'?'--a4':'--a5'})"></rect>`).join('');
MODULES.proflow={kind:'camera',name:'ProFlow AI',user:'Operations head',bare:1,
 foot:'Illustrative sample footage and scripted figures',
 greet:h=>`Good ${part(h)}. ${PFC.filter(pfFlag).length} counter moments need a look at <span class="num" data-hm>${nowHM()}</span>.`,
 feeds:{big:{src:'media/flow_counter.mp4',label:'CAM-31 · SERVICE COUNTER'},smalls:[]},
 /* no overlay: the clip already carries its own panels and boxes, and nothing may be drawn over it */
 pains:[
  {cls:'p-amber',cap:'AVERAGE SERVICE TIME',n:pfAvg,t:'seconds per customer',d:'Slow means over 90 s',f:r=>r.svc>pfAvg()},
  {cls:'p-coral',cap:'LONGEST WAIT',n:pfWaitMax,t:'seconds at the counter',d:'The queue is flagged, not the person',f:r=>r.wait>=60},
  {cls:'p-teal',cap:'STAFF IDLE TIME',n:()=>Math.round(pfSum(PFC,r=>r.idle)/60),t:'minutes between customers',d:'Check cover at quiet hours',f:r=>r.idle>0},
  {cls:'p-green',cap:'CUSTOMERS SERVED',n:()=>PFC.length,t:'at the counter today',d:'Every service logged',f:()=>true}
 ],
 asks:[['Which services ran slow?',r=>r.st==='Slow'],['Where was the wait a minute or more?',r=>r.wait>=60],['When was the counter quiet?',r=>r.idle>0],['Which service is in the clip?',r=>!!r.clip],['Show every service',()=>true]],
 cols:[{h:'SERVICE ID',g:r=>`<span class="nm">${r.id}</span>`},{h:'COUNTER',g:r=>r.area},{h:'TIME',g:r=>r.time},{h:'SERVICE TIME',g:r=>FSEC(r.svc),n:1},{h:'WAIT',g:r=>FSEC(r.wait),n:1},{h:'STAFF IDLE BEFORE',g:r=>r.idle?FSEC(r.idle):'·',n:1},{h:'STEPS DONE',g:r=>r.steps+' of 3',n:1},{h:'STATUS',g:r=>pfBadge(r.st)}],
 rows:PFC,key:r=>r.id,flag:pfFlag,
 chips:[['all','All '+PFC.length,()=>true],['slow','Slow',r=>r.st==='Slow'],['wait','Long wait',r=>r.st==='Long wait']],
 actions:pfActions,
 railTitle:'COUNTER MOMENTS TO CHECK',
 rail:()=>PFC.filter(pfFlag).map(r=>({row:r,name:r.id,time:r.time,badge:pfBadge(r.st),line:`${r.area} · service ${FSEC(r.svc)}`,right:`Wait ${FSEC(r.wait)}`,rightb:r.st,alert:1})),
 record:pfRecord,
 insightTitle:'SERVICES BY HOUR · TODAY',
 insight:()=>`<div class="heatrow"><span class="hl" style="width:64px">Counter 1</span>${pfCells(PFC,'Counter 1')}</div><div class="hx" style="padding-left:67px"><span>09:00</span><span>13:00</span><span>18:00</span></div>`,
 conclusion:'Waits at the counter cluster near 11:00 and 17:45. Review cover at those hours. The process is flagged, never the person.',
 reportTitle:'Day summary · service counter',
 report:()=>[['Customers served at the counter',String(PFC.length)],['Average service time',pfAvg()+' s'],['Longest wait',pfWaitMax()+' s'],['Staff idle between customers',Math.round(pfSum(PFC,r=>r.idle)/60)+' min'],['Services over 90 s',String(PFC.filter(r=>r.svc>90).length)],['Long waits (60 s or more)',String(PFC.filter(r=>r.wait>=60).length)]],
 timeline:pfTimeline(PFC)
};

/* ---- ProDock AI (dock or warehouse supervisor): loading dock and forklift movement from one camera ----
   Raw camera footage only. The picture already carries bay labels and keypoints, so nothing is drawn over it
   (bare, single feed, label under the picture). Bay rows are scripted; the clip shows three bays marked Open. */
const PDK=[
 {id:'DK-2208',area:'Bay 2',time:'18:00',ev:'Pallet moved',moves:3,idle:0,st:'Normal',clip:1},
 {id:'DK-2207',area:'Bay 3',time:'17:20',ev:'Container present',moves:0,idle:0,st:'Normal'},
 {id:'DK-2206',area:'Bay 1',time:'16:45',ev:'Bay open',moves:0,idle:1500,st:'Idle at bay'},
 {id:'DK-2205',area:'Bay 2',time:'15:30',ev:'Pallet moved',moves:2,idle:0,st:'Normal'},
 {id:'DK-2204',area:'Bay 3',time:'14:10',ev:'Pallet moved',moves:4,idle:0,st:'Normal'},
 {id:'DK-2203',area:'Bay 1',time:'12:50',ev:'Container present',moves:0,idle:900,st:'Idle at bay'},
 {id:'DK-2202',area:'Bay 2',time:'11:25',ev:'Pallet moved',moves:2,idle:0,st:'Needs a look'},
 {id:'DK-2201',area:'Bay 1',time:'09:30',ev:'Bay open',moves:0,idle:0,st:'Normal'}
];
MODULES.prodock={kind:'camera',name:'ProDock AI',user:'Dock supervisor',bare:1,
 foot:'Illustrative sample footage and scripted figures',
 greet:h=>`Good ${part(h)}. ${PDK.filter(pfFlag).length} dock moments need a look at <span class="num" data-hm>${nowHM()}</span>.`,
 feeds:{big:{src:'media/dock_forklift.mp4',label:'CAM-32 · LOADING DOCK'},smalls:[]},
 /* no overlay: the clip already carries bay labels and keypoints, and nothing may be drawn over it */
 pains:[
  {cls:'p-teal',cap:'FORKLIFT MOVEMENTS',n:()=>pfSum(PDK,r=>r.moves),t:'trips logged today',d:'Across bays 1 to 3',f:r=>r.moves>0},
  {cls:'p-green',cap:'BAYS OPEN',n:3,t:'of 3 bays open now',d:'All three bays read Open in the clip',f:r=>r.ev==='Bay open'},
  {cls:'p-amber',cap:'PALLETS MOVED',n:()=>PDK.filter(r=>r.ev==='Pallet moved').length,t:'pallet moves today',d:'One is in the sample clip',f:r=>r.ev==='Pallet moved'},
  {cls:'p-coral',cap:'IDLE TIME AT BAY',n:()=>Math.round(pfSum(PDK,r=>r.idle)/60),t:'minutes a bay stood idle',d:'Bay 1 stood idle longest',f:r=>r.idle>0}
 ],
 asks:[['Which bays stood idle?',r=>r.idle>0],['Where was a pallet moved?',r=>r.ev==='Pallet moved'],['What needs a second look?',r=>r.st==='Needs a look'],['Which bays opened?',r=>r.ev==='Bay open'],['Which event is in the clip?',r=>!!r.clip],['Show every movement',()=>true]],
 cols:[{h:'EVENT ID',g:r=>`<span class="nm">${r.id}</span>`},{h:'BAY',g:r=>r.area},{h:'TIME',g:r=>r.time},{h:'EVENT',g:r=>r.ev},{h:'FORKLIFT MOVES',g:r=>r.moves||'·',n:1},{h:'IDLE AT BAY',g:r=>r.idle?FSEC(r.idle):'·',n:1},{h:'STATUS',g:r=>pfBadge(r.st)}],
 rows:PDK,key:r=>r.id,flag:pfFlag,
 chips:[['all','All '+PDK.length,()=>true],['idle','Idle at bay',r=>r.st==='Idle at bay'],['look','Needs a look',r=>r.st==='Needs a look']],
 actions:pfActions,
 railTitle:'DOCK MOMENTS TO CHECK',
 rail:()=>PDK.filter(pfFlag).map(r=>({row:r,name:r.id,time:r.time,badge:pfBadge(r.st),line:`${r.area} · ${r.ev}`,right:`Idle ${FSEC(r.idle)}`,rightb:r.st,alert:1})),
 record:pfRecord,
 insightTitle:'BAY EVENTS BY HOUR · TODAY',
 insight:()=>['Bay 1','Bay 2','Bay 3'].map(b=>`<div class="heatrow"><span class="hl" style="width:64px">${b}</span>${pfCells(PDK,b)}</div>`).join('')+`<div class="hx" style="padding-left:67px"><span>09:00</span><span>13:00</span><span>18:00</span></div>`,
 conclusion:'Bay 1 stands idle longest, around 12:50 and 16:45. Check when the next load is due. The process is flagged, never the person.',
 reportTitle:'Day summary · loading dock',
 report:()=>[['Forklift trips logged',String(pfSum(PDK,r=>r.moves))],['Pallets moved',String(PDK.filter(r=>r.ev==='Pallet moved').length)],['Bays open now','3 of 3'],['Idle time at bays',Math.round(pfSum(PDK,r=>r.idle)/60)+' min'],['Moments to check',String(PDK.filter(pfFlag).length)],['Longest idle','Bay 1, 25 min']],
 timeline:pfTimeline(PDK)
};

/* ---- embeds + external ---- */
MODULES.prospc={kind:'embed',name:'ProSPC AI',user:'Operator and quality engineer',src:'apps/prospc/index.html'};
MODULES.proyield={kind:'embed',name:'ProYield AI',user:'Plant head and finance',src:'apps/proyield/index.html'};
MODULES.protrace={kind:'embed',name:'ProTrace AI',user:'Quality head',src:'apps/protrace/index.html'};
MODULES.proscan={kind:'tool',name:'ProScan AI',user:'Any team'};

const ORDER=['proinspect','prowms','promember','proshield','prosafe','proflow','prodock','protrace','prospc','proyield','proscan'];

/* ===================== ENGINE ===================== */
function statusBadge(s){const ok=/PASS|OK|CLEAR|CORRECTED|REWORKED|GENUINE/.test(s);const bad=/HELD|ACTIVE|REVIEW|OPEN/.test(s);return badge(ok?'b-ok':bad?'b-bad':'b-warn',s);}
/* Client logo strip. Harish supplies the confirmed list: push {name,file} (file in logos/).
   Poclain must not appear. Empty by default; the strip is hidden until logos are added. */
const CLIENTS=[
 {name:'Ashok Leyland',file:'ashokleyland.svg'},{name:'AstraZeneca',file:'astrazeneca.png'},{name:'Hyundai',file:'hyundai.png'},{name:'Larsen & Toubro',file:'lt.svg'},{name:'MAHLE',file:'mahle.png'},{name:'CEAT',file:'ceat.png'},{name:'DMart',file:'dmart.svg'},{name:'Schwing Stetter',file:'schwingstetter.svg'},{name:'Kobelco',file:'kobelco.gif'},{name:'Gabriel India',file:'gabrielindia.png'},{name:'Rane',file:'rane.jpeg'},{name:'Sujan ContiTech',file:'sujancontitech.svg'},{name:'Nifco',file:'nifco.svg'},{name:'Anabond',file:'anabond.svg'},{name:'Excel Die Castings',file:'excel.png'},{name:'Kanam Latex',file:'kanamlatex.png'},{name:'Runaya',file:'runaya.png',dark:1},
 {name:'NVIDIA',file:'nvidia.png'},{name:'Salesforce',file:'salesforce.svg'},{name:'PHYTEC',file:'phytec.png'},{name:'NCR Atleos',file:'ncratleos.svg'},{name:'NetraSemi',file:'netrasemi.webp'},{name:'M2P Fintech',file:'m2p.png'},{name:'Tiger Analytics',file:'tiganalytics.svg',dark:1},{name:'Tamilnad Mercantile Bank',file:'tmb.svg'},{name:'Blackmores',file:'blackmores.svg'},{name:'Kimberly-Clark',file:'',skip:1},
 {name:'MIOT International',file:'miot.png'},{name:'MGM Healthcare',file:'mgm.svg'},{name:'HMI Medical',file:'hmi.svg'},{name:"Jack's of Fiji",file:'jacksfiji.png'},{name:'Al-Gihaz',file:'algihaz.svg'},{name:'K-Indev Logistics',file:'kindev.png'},{name:'Webasto',file:'webasto.png',dark:1},{name:'Hermes Capital Advisors',file:'hermes.png',dark:1},
 {name:'Tiger Analytics',file:''},{name:'10Decoders',file:'10decoders.svg'},{name:'Be Square Technologies',file:'besquare.jpg'},{name:'Business Integra',file:'businessintegra.png'},{name:'Droisys',file:'droisys.png'},{name:'Dhali',file:'dhali.png'},{name:'Infologia',file:'infologia.png'},{name:'Indrones',file:'indrones.webp'},{name:'MetaYB',file:'metayb.svg'},{name:'Ladera Technology',file:'ladera.png'},{name:'LeadYaan',file:'leadyaan.svg'},{name:'Outforce',file:'outforce.svg'},{name:'ViAct',file:'viact.webp'},{name:'Superscript',file:'superscript.svg'},{name:'UltraFly Solutions',file:'ultrafly.png'},{name:'Wildnet Edge',file:'wildnetedge.png'},{name:'Zcodia Technologies',file:'zcodia.svg'},{name:'Ajax Engineering',file:'ajaxengineering.svg'},{name:'SEWA',file:'sewa.png'},{name:'GeM',file:'gem.png'}
].filter(c=>c.file&&!c.skip);
function clientsStrip(){if(!CLIENTS.length)return '';return `<div class="block" style="padding:12px 14px"><div class="cap" style="margin-bottom:10px">TRUSTED BY</div><div style="display:flex;gap:20px 24px;align-items:center;flex-wrap:wrap">${CLIENTS.map(c=>c.dark?`<span style="background:var(--ink);padding:7px 12px;display:inline-flex;align-items:center"><img src="logos/${esc(c.file)}" alt="${esc(c.name)}" style="height:22px;display:block" loading="lazy"></span>`:`<img src="logos/${esc(c.file)}" alt="${esc(c.name)}" title="${esc(c.name)}" style="height:26px;display:block" loading="lazy">`).join('')}</div></div>`;}
const LOG=[];
/* Live detection stats from the camera overlays (aiov.js): tiles that describe what the cameras see read these, so they always match the video. */
const LIVE={big:null,smalls:[]};
/* live tile captions: {Z:ZONE|noun} = live count in that zone, {P|noun} = people in view; counts come from the same detections drawn on the tile */
function plural(n,w){return n+' '+(n===1?w:(w==='person'?'people':w+'s'));}
function liveCap(tpl,st){return tpl.replace(/\{Z:([^|}]+)\|([^}]+)\}/g,(m,z,w)=>plural(st.zones[z]||0,w)).replace(/\{P\|([^}]+)\}/g,(m,w)=>plural(st.people||0,w));}
function liveZone(name){let n=0;[LIVE.big,...LIVE.smalls].forEach(s=>{if(s&&s.zones&&s.zones[name]!=null)n+=s.zones[name];});return n;}
function livePeople(){return [LIVE.big,...LIVE.smalls].reduce((a,s)=>a+(s?s.people:0),0);}
let cur='proinspect',painSel=null,filterFn=null,regFilter='all',chipSel='all',sub='live',activeLabel=null;
let rafId=null;

function val(x){return typeof x==='function'?x():x;}

/* top bar + sub nav */
$('tabs').innerHTML=ORDER.map(id=>`<button data-m="${id}">${MODULES[id].name}</button>`).join('');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{openModule(b.dataset.m);setHash(indSel||b.dataset.m);});
$('livedemo').onclick=()=>openLiveDemo();
/* Start here: one tap per industry opens the lead module and marks the rest of that pack. #warehouse or #prowms in the link opens it directly. */
const INDUSTRIES=[
 {k:'manufacturing',l:'Manufacturing',m:['proinspect','protrace','prospc','proyield'],line:'Assembly checks on camera, then traceability, SPC and yield.'},
 {k:'warehouse',l:'Warehouse & logistics',m:['prowms','prodock'],line:'Picks, staging and dispatch, plus loading dock activity.'},
 {k:'retail',l:'Retail & stores',m:['proshield','proflow'],line:'Checkout loss, queues and counter service time.'},
 {k:'fitness',l:'Gyms & fitness',m:['promember'],line:'Fees due, renewals, floor count and card misuse.'},
 {k:'safety',l:'Fire & safety',m:['prosafe'],line:'Smoke and flame seen on camera, alarm to evacuation.'}
];
let indSel=null;
$('starthere').innerHTML='<span class="shl">START HERE</span><span class="shq">Pick your industry:</span>'+INDUSTRIES.map(x=>`<button class="ind" data-k="${x.k}">${x.l}</button>`).join('')+'<button class="ucall" id="ucall">All use cases</button><div class="shpack" id="shpack" hidden></div>';
document.querySelectorAll('#starthere .ind').forEach(b=>b.onclick=()=>openIndustry(b.dataset.k));
$('ucall').onclick=()=>{if(!cur||!MODULES[cur])openModule('proinspect');showSub('usecases');window.scrollTo(0,0);};
function setHash(h){try{history.replaceState(null,'','#'+h);}catch(e){}}
function paintPack(){
 const I=INDUSTRIES.find(x=>x.k===indSel);
 document.querySelectorAll('#starthere .ind').forEach(b=>b.classList.toggle('on',!!I&&b.dataset.k===I.k));
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('inpack',!!I&&I.m.includes(b.dataset.m)));
 const el=$('shpack');if(!I){el.hidden=true;el.innerHTML='';return;}
 el.hidden=false;
 el.innerHTML=`<b>${I.l}:</b> ${I.line}`+(I.m.length>1?' <span>Modules in this pack:</span>'+I.m.map(id=>`<button data-m="${id}" class="${id===cur?'on':''}">${MODULES[id].name}</button>`).join(''):'');
 el.querySelectorAll('button').forEach(b=>b.onclick=()=>{openModule(b.dataset.m);setHash(indSel);});
}
function openIndustry(k){indSel=k;const I=INDUSTRIES.find(x=>x.k===k);openModule(I.m[0]);setHash(k);}
const SUB=[['live','Live'],['usecases','Use cases'],['records','Records'],['reports','Reports'],['actions','Actions']];
$('subnav').innerHTML=SUB.map(s=>`<button data-s="${s[0]}">${s[1]}</button>`).join('');
document.querySelectorAll('#subnav button').forEach(b=>b.onclick=()=>showSub(b.dataset.s));

function openModule(id){
 cur=id;painSel=null;filterFn=null;regFilter='all';chipSel='all';activeLabel=null;
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===id));
 $('livedemo').classList.remove('on');
 {const I=INDUSTRIES.find(x=>x.k===indSel);if(I&&!I.m.includes(id))indSel=null;}paintPack();
 const C=MODULES[id];
 $('subnav').style.display='flex';
 document.querySelectorAll('#subnav button').forEach(b=>{b.style.display=(C.kind==='camera'||b.dataset.s==='live'||b.dataset.s==='usecases')?'':'none';if(b.dataset.s==='live')b.textContent=C.kind==='camera'?'Live':'Open app';});
 showSub('live');
}
function ucIndustryFor(id){const U=window.USECASES||[];const f=U.find(x=>x.m.includes(id));return f?f.k:(U[0]&&U[0].k);}
let ucSel=null,ucTag='all';
function renderUseCases(k){
 const U=window.USECASES||[],TG=window.UC_TAGS||{};ucSel=k||ucSel||ucIndustryFor(cur);
 const I=U.find(x=>x.k===ucSel)||U[0];const total=U.reduce((n,x)=>n+x.items.length,0);
 const items=I.items.filter(it=>ucTag==='all'||it.tags.includes(ucTag));
 const nav=U.map(x=>`<button class="ucind${x.k===I.k?' on':''}" data-k="${x.k}"><span>${esc(x.l)}</span><b class="num">${x.items.length}</b></button>`).join('');
 const chips=[['all','All']].concat(Object.keys(TG).map(t=>[t,TG[t]])).map(c=>`<button class="${c[0]===ucTag?'on':''}" data-t="${c[0]}">${esc(c[1])}</button>`).join('');
 const cards=items.map(it=>{const M=MODULES[it.m];return `<div class="uccard"><div class="uctags">${it.tags.map(t=>`<span class="uctag t-${t}">${esc(TG[t]||t)}</span>`).join('')}</div>
  <h3>${esc(it.t)}</h3><div class="ucrow"><div class="uclab">WHAT IT DOES</div><p>${esc(it.d)}</p></div><div class="ucrow ucget"><div class="uclab">WHAT THE CLIENT GETS</div><p>${esc(it.g)}</p></div>
  <div class="ucfoot"><span>Delivered by <b>${esc(M?M.name:it.m)}</b></span>${M?`<button class="ucgo" data-m="${it.m}">See it in the demo &rarr;</button>`:''}</div></div>`;}).join('');
 $('s-usecases').innerHTML=`<div class="ucwrap"><aside class="ucnav"><div class="cap">USE CASES BY INDUSTRY</div>${nav}<div class="ucnote">${total} use cases across ${U.length} industries. Tags: <b>Hot seller</b> is most asked for now, <b>Need of the hour</b> is an urgent loss or safety problem, <b>Quick payback</b> is easy to prove in a pilot.</div></aside>
  <section class="ucmain"><div class="uchead"><h1>${esc(I.l)}</h1><p>${esc(I.pitch)}</p><div class="ucchips">${chips}</div></div>
  <div class="ucgrid">${cards||'<div class="ucnone">No use cases with this tag here. Pick All.</div>'}</div></section></div>`;
 document.querySelectorAll('#s-usecases .ucind').forEach(b=>b.onclick=()=>{ucSel=b.dataset.k;renderUseCases(ucSel);});
 document.querySelectorAll('#s-usecases .ucchips button').forEach(b=>b.onclick=()=>{ucTag=b.dataset.t;renderUseCases(ucSel);});
 document.querySelectorAll('#s-usecases .ucgo').forEach(b=>b.onclick=()=>{openModule(b.dataset.m);setHash(indSel||b.dataset.m);window.scrollTo(0,0);});
}
function showSub(s){sub=s;document.querySelectorAll('#subnav button').forEach(b=>b.classList.toggle('on',b.dataset.s===s));
 const C=MODULES[cur]||{};
 if(s==='usecases'){if(window.LiveViz)LiveViz.stop();renderUseCases(ucIndustryFor(cur));showScreen('usecases');return;}
 if(s==='live'&&C.kind==='tool'){if(rafId)cancelAnimationFrame(rafId);if(window.renderProScan)renderProScan();showScreen('proscan');return;}
 if(s==='live'&&C.kind!=='camera'){renderEmbed(C);showScreen('embed');return;}
 if(s==='live'){renderLive();showScreen('live');}
 else if(s==='records'){renderRecords();showScreen('records');}
 else if(s==='reports'){renderReports();showScreen('reports');}
 else if(s==='actions'){renderActions();showScreen('actions');}
}
function showScreen(s){if(s!=='live'&&window.LiveViz)LiveViz.stop();document.querySelectorAll('.screen').forEach(e=>e.classList.remove('on'));$('s-'+s).classList.add('on');}

/* ---- Live screen ---- */
function capFor(f,key,fbKey){const a=f[key]||'',b=f[fbKey]||a;return f.yt?`<span class="yt-only">${a}</span><span class="fb-only">${b}</span>`:a;}
function renderLive(){
 const C=MODULES[cur];
 const bare=!!C.bare; /* bare: one feed, label under the picture, nothing is laid over the clip (ProFlow AI, ProDock AI) */
 const smalls=(C.feeds.smalls||[]).map((f,i)=>`<div class="feedsm"><video src="${f.src}?v=${ASSET_V}" muted loop autoplay playsinline></video>${window.YTF?YTF.html('ytsm'+i,f):''}<canvas class="ovsm" data-i="${i}" aria-hidden="true"></canvas><div class="scan" aria-hidden="true"></div>${f.flag?`<div class="evflag" data-flag="1">${f.flag}</div>`:(f.det?`<div class="det"><span class="dd"></span>${f.det.indexOf('{')>=0?liveCap(f.det,{zones:{},people:0}):capFor(f,'det','fbDet')}</div>`:'')}<div class="camlbl">${capFor(f,'label','fbLabel')}</div></div>`).join('');
 /* Task 5 layout: cameras first (top), stat tiles beside them, then timeline, live analytics, ask + register below */
 const big=bare?`<div class="feedcol"><div class="feedbig bare"><video id="vid" src="${C.feeds.big.src}?v=${ASSET_V}" muted loop autoplay playsinline></video><canvas id="ov" width="960" height="540"></canvas></div><div class="feedcap"><span>${C.feeds.big.label}</span><span class="live"><span class="pd"></span>SAMPLE FOOTAGE</span></div></div>`:`<div class="feedbig"><video id="vid" src="${C.feeds.big.src}?v=${ASSET_V}" muted loop autoplay playsinline></video>${window.YTF?YTF.html('ytbig',C.feeds.big):''}<canvas id="ov" width="960" height="540"></canvas><div class="live" style="position:absolute;right:8px;top:8px;z-index:3;background:rgba(0,0,0,.55);padding:3px 9px;border-radius:999px;color:#fff"><span class="pd"></span>LIVE</div><div class="camlbl">${capFor(C.feeds.big,'label','fbLabel')}</div></div>`;
 $('s-live').innerHTML=`
 <div class="top">
 <div class="topl">
 <div class="cams">
  ${big}
  ${bare?'':`<div class="smallcol">${smalls}</div>`}
 </div>
 <div class="tl"><div class="cap">TODAY ON ONE LINE · DRAG TO REPLAY ANY MOMENT ON THE CAMERAS ABOVE</div>
  <svg id="tl" viewBox="0 0 1290 50" role="img" aria-label="Timeline of the day">${C.timeline}<rect id="tlhead" x="478" y="0" width="3" height="32" style="fill:var(--a1)"></rect><text x="6" y="46" font-size="12" style="fill:var(--ink2)">05:00</text><text x="320" y="46" font-size="12" style="fill:var(--ink2)">09:00</text><text x="636" y="46" font-size="12" style="fill:var(--ink2)">13:00</text><text x="952" y="46" font-size="12" style="fill:var(--ink2)">17:00</text><text x="1240" y="46" font-size="12" style="fill:var(--ink2)">21:00</text></svg></div>
 ${C.credit?`<div class="foot credit yt-credit">${C.credit}</div>`:''}
 ${C.sidePanel?'<div class="pains pains4" id="pains"></div>':''}
 </div>
 <div class="side"><h1 id="greet" class="greet2">${C.greet(new Date().getHours())}</h1>${C.sidePanel?C.sidePanel():'<div class="pains" id="pains"></div>'}</div>
 </div>
 ${window.LiveViz?LiveViz.panel(cur):''}
 <div class="askbar"><div class="cap">ASK · PICK A QUESTION</div><div class="askq" id="askq"></div></div>
 <div id="askresult" class="askresult" hidden></div>
 <div class="lower">
  <div class="reg"><div class="reghead"><div class="cap">${C.user.toUpperCase()}'S REGISTER · TAP A ROW FOR THE RECORD</div><div class="filters" id="filters"></div></div><div class="tablewrap"><table id="regtable"></table></div></div>
  <div class="insight"><div class="rail"><div class="rh"><div class="cap">${C.railTitle}</div></div><div id="rail"></div></div><div class="cap">${C.insightTitle}</div><div class="heat" id="heat">${C.insight()}</div><div class="legend"><span>Low</span><span style="display:flex;gap:2px">${[0.08,0.3,0.5,0.72,0.95].map(v=>`<span class="cell" style="background:${heatColor(v)}"></span>`).join('')}</span><span>High</span></div><div class="concl">${C.conclusion}</div></div>
 </div>
 ${clientsStrip()}
 <div class="foot">${C.foot||'Sample data and illustrative figures. No message is actually sent; action buttons open a ready draft.'}</div>`;
 renderAsk();renderPains();renderReg();renderRail();
 const ev=$('s-live').querySelector('.evflag[data-flag]');if(ev){const sm=C.feeds.smalls.find(f=>f.flag);ev.style.cursor='pointer';ev.onclick=()=>openDraft(sm.flagAct);}
 if(window.YTF)YTF.init($('s-live'));
 startOverlay();initTimeline();
 if(window.LiveViz)LiveViz.start(cur);
}
function renderAsk(){const C=MODULES[cur];$('askq').innerHTML=C.asks.map((a,i)=>`<button data-i="${i}">${a[0]}</button>`).join('');
 $('askq').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('askq').querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');painSel=null;document.querySelectorAll('.pain').forEach(p=>p.classList.remove('sel'));applyFilter(C.asks[+b.dataset.i][1],C.asks[+b.dataset.i][0]);});}
function renderPains(){const C=MODULES[cur];$('pains').innerHTML=C.pains.map((p,i)=>{const n=val(p.n);return `<button class="pain stile ${p.cls}" data-i="${i}"><div class="pc">${p.cap}</div><div class="pr"><span class="pn num">${n}</span><span style="display:flex;flex-direction:column;gap:2px"><span class="pt">${p.t}</span><span class="pd">${val(p.d)}</span></span></div></button>`;}).join('');
 document.querySelectorAll('.pain').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if($('askq'))$('askq').querySelectorAll('button').forEach(x=>x.classList.remove('on'));if(painSel===i){clearFilter();}else{painSel=i;document.querySelectorAll('.pain').forEach((p,j)=>p.classList.toggle('sel',j===i));if(C.pains[i].info){showInfo(C.pains[i].cap,val(C.pains[i].info));}else applyFilter(C.pains[i].f,C.pains[i].cap);}});}
function curRows(){const C=MODULES[cur];let list=C.rows.slice();if(regFilter==='flt'&&filterFn)list=list.filter(filterFn);else if(chipSel!=='all'){const ch=C.chips.find(c=>c[0]===chipSel);if(ch)list=list.filter(ch[2]);}return list;}
/* every Ask/pain click lands a visible answer: inline strip under ASK, chip-row state, scroll + pulse */
function applyFilter(fn,label){filterFn=fn;regFilter='flt';activeLabel=label;renderReg();scrollReg();}
function clearFilter(){filterFn=null;regFilter='all';activeLabel=null;chipSel='all';painSel=null;document.querySelectorAll('.pain').forEach(p=>p.classList.remove('sel'));if($('askq'))$('askq').querySelectorAll('button').forEach(x=>x.classList.remove('on'));renderReg();}
/* live camera tiles: answer from the cameras, the register is left unfiltered */
function showInfo(label,text){filterFn=null;regFilter='all';activeLabel='';renderReg();const el=$('askresult');if(!el)return;el.hidden=false;el.innerHTML=`<span class="ansdot"></span><span><b>${esc(label)}</b> &rarr; ${esc(text)}</span><button class="ansx" onclick="clearFilter()">Clear</button>`;}
function showAnswer(){const el=$('askresult');if(!el)return;const C=MODULES[cur];if(regFilter!=='flt'||!activeLabel){el.hidden=true;el.innerHTML='';return;}const list=curRows();const names=list.slice(0,6).map(r=>esc(C.key(r))).join(', ');const extra=list.length>6?', +'+(list.length-6)+' more':'';el.hidden=false;el.innerHTML=`<span class="ansdot"></span><span><b>${esc(activeLabel)}</b> &rarr; <b>${list.length}</b> ${list.length===1?'result':'results'}${list.length?': '+names+extra:''}</span><button class="ansx" onclick="clearFilter()">Clear</button>`;}
function scrollReg(){const t=$('regtable');if(!t)return;const tw=t.closest('.tablewrap');(tw||t).scrollIntoView({behavior:'smooth',block:'center'});if(tw){tw.classList.remove('pulse');void tw.offsetWidth;tw.classList.add('pulse');setTimeout(()=>tw.classList.remove('pulse'),1500);}}
function renderReg(){const C=MODULES[cur];const list=curRows();const t=$('regtable');if(!t)return;
 t.innerHTML=`<thead><tr>${C.cols.map(c=>`<th>${c.h}</th>`).join('')}</tr></thead><tbody>${list.map(r=>`<tr class="mrow" data-k="${esc(C.key(r))}">${C.cols.map(c=>`<td class="${c.n?'n':''}">${c.g(r)}</td>`).join('')}</tr>`).join('')}</tbody>`;
 t.querySelectorAll('.mrow').forEach(tr=>tr.onclick=()=>openRecord(tr.dataset.k));
 const f=$('filters');if(f){
  if(regFilter==='flt'&&activeLabel){f.innerHTML=`<button class="ansclear" onclick="clearFilter()">Answering: ${esc(activeLabel)} &nbsp;·&nbsp; show all</button>`;}
  else{f.innerHTML=C.chips.map(c=>`<button data-c="${c[0]}" class="${chipSel===c[0]?'on':''}">${c[1]}</button>`).join('');f.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>{chipSel=b.dataset.c;regFilter='all';filterFn=null;activeLabel=null;painSel=null;document.querySelectorAll('.pain').forEach(p=>p.classList.remove('sel'));if($('askq'))$('askq').querySelectorAll('button').forEach(x=>x.classList.remove('on'));renderReg();});}
 }
 showAnswer();
}
function renderRail(){const C=MODULES[cur];const items=C.rail();$('rail').innerHTML=items.map(it=>{
 const acts=it.alert?`<div class="ra">${actBtns(it.row)}</div>`:'';
 return `<div class="railrow ${it.alert?'alert':''}" data-k="${esc(C.key(it.row))}"><div class="r1"><span class="rn">${it.name}</span><span style="display:flex;gap:8px;align-items:center"><span style="font-size:13px;color:var(--sub)">${it.time||''}</span>${it.badge||''}</span></div><div class="rm">${it.line}</div><div class="r3"><span>${it.right}</span><span style="font-weight:800">${it.rightb}</span></div>${acts}</div>`;
}).join('');
 $('rail').querySelectorAll('.railrow').forEach(r=>r.onclick=e=>{if(e.target.closest('[data-act]'))return;openRecord(r.dataset.k);});
 $('rail').querySelectorAll('[data-act]').forEach(b=>b.onclick=e=>{e.stopPropagation();const C=MODULES[cur];const row=C.rows.find(x=>String(C.key(x))===b.getAttribute('data-k'));const a=C.actions(row)[+b.dataset.act];openDraft(a,row);});
}

/* action buttons for a row */
function actIcon(k){const s='<svg viewBox="0 0 24 24" aria-hidden="true">';
 if(k==='mail')return s+'<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M3 6l9 6.5L21 6"/></svg>';
 if(k==='call')return s+'<path d="M5 4h3.5l1.8 4.5-2.3 1.6a12 12 0 005.9 5.9l1.6-2.3L20 16.5V20a1.5 1.5 0 01-1.6 1.5A15.5 15.5 0 013.5 6.6 1.5 1.5 0 015 4z"/></svg>';
 if(k==='wa')return s+'<path d="M12 3.5a8.5 8.5 0 00-7.3 12.8L3.5 20.5l4.4-1.1A8.5 8.5 0 1012 3.5z"/><path d="M8.8 9c.4 2.5 3 5 5.4 5.4"/></svg>';
 return s+'<path d="M7 9a5 5 0 0110 0c0 5.5 2.2 6 2.2 7.5H4.8C4.8 15 7 14.5 7 9z"/><path d="M10 19.5a2 2 0 004 0"/></svg>';}
function actBtns(row){const C=MODULES[cur];const acts=C.actions(row);return acts.map((a,i)=>`<button class="actbtn" data-act="${i}" data-k="${esc(C.key(row))}">${actIcon(a.k)}<span class="albl">${esc(a.label)}</span></button>`).join('');}

/* records screen */
function renderRecords(){const C=MODULES[cur];
 $('s-records').innerHTML=`<div class="greet"><h1>${C.name} · records</h1></div><div class="reghead"><div class="cap">${C.user.toUpperCase()}'S REGISTER · TAP A ROW FOR THE RECORD</div><div class="filters" id="filters2"></div></div><div class="tablewrap"><table id="regtable2"></table></div>`;
 const t=$('regtable2');t.innerHTML=`<thead><tr>${C.cols.map(c=>`<th>${c.h}</th>`).join('')}</tr></thead><tbody>${C.rows.map(r=>`<tr class="mrow" data-k="${esc(C.key(r))}">${C.cols.map(c=>`<td class="${c.n?'n':''}">${c.g(r)}</td>`).join('')}</tr>`).join('')}</tbody>`;
 t.querySelectorAll('.mrow').forEach(tr=>tr.onclick=()=>openRecord(tr.dataset.k));
 const f=$('filters2');f.innerHTML=C.chips.map(c=>`<button data-c="${c[0]}">${c[1]}</button>`).join('');
 f.querySelectorAll('button').forEach(b=>b.onclick=()=>{const ch=C.chips.find(c=>c[0]===b.dataset.c);const list=C.rows.filter(ch[2]);t.querySelector('tbody').innerHTML=list.map(r=>`<tr class="mrow" data-k="${esc(C.key(r))}">${C.cols.map(c=>`<td class="${c.n?'n':''}">${c.g(r)}</td>`).join('')}</tr>`).join('');t.querySelectorAll('.mrow').forEach(tr=>tr.onclick=()=>openRecord(tr.dataset.k));});
}

/* reports */
/* ===== REV8 dashboard widgets ===== */
/* Dashboard widgets: computed from the module registers so they always agree with tiles, reports and video chips. */
function byKey(rows,key,filter){const m={};rows.filter(filter||(()=>true)).forEach(r=>{m[r[key]]=(m[r[key]]||0)+1;});const labels=Object.keys(m).sort();return {labels,vals:labels.map(k=>m[k])};}
const ANALYTICS={
 proinspect:{ring:(()=>{const held=INUN.filter(u=>u.held).length,p=Math.round((412-held)/412*100);return {pct:p,val:p+'%',label:'First-pass OK'};})(),bars:Object.assign({title:'Holds by station, today'},byKey(INUN,'st',u=>u.held))},
 prowms:{ring:(()=>{const ex=WTASK.filter(w=>w.status!=='OK'),cl=ex.filter(w=>w.status==='CORRECTED').length,p=Math.round(cl/Math.max(1,ex.length)*100);return {pct:p,val:p+'%',label:'Exceptions closed'};})(),bars:Object.assign({title:'Exceptions by bay'},byKey(WTASK,'bay',w=>w.status!=='OK'))},
 promember:{ring:(()=>{const p=Math.round(GMEM.filter(m=>m.fees==='PAID').length/GMEM.length*100);return {pct:p,val:p+'%',label:'Fees current'};})(),bars:{title:'Visits by day',labels:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],vals:[24,22,26,20,31,14,9]},crew:true},
 proshield:{ring:(()=>{const p=Math.round(SCASE.filter(c=>c.status!=='REVIEW').length/SCASE.length*100);return {pct:p,val:p+'%',label:'Cases cleared'};})(),bars:Object.assign({title:'Cases by lane'},byKey(SCASE,'till'))},
 prosafe:{ring:{pct:100,val:'100%',label:'D4 evacuated'},bars:Object.assign({title:'Events by zone'},byKey(SEV,'zone'))},
 proflow:{ring:(()=>{const p=Math.round(PFC.filter(r=>r.svc<=90).length/PFC.length*100);return {pct:p,val:p+'%',label:'Served within 90 s'};})(),bars:Object.assign({title:'Moments to check by status'},byKey(PFC,'st',pfFlag))},
 prodock:{ring:(()=>{const p=Math.round(PDK.filter(r=>r.st==='Normal').length/PDK.length*100);return {pct:p,val:p+'%',label:'Dock moments normal'};})(),bars:Object.assign({title:'Moments to check by bay'},byKey(PDK,'area',pfFlag))}
};
/* Live analytics breakdowns (liveviz.js) read the same registers. */
window.LIVEVIZ_MIX={proinspect:()=>{const b=ANALYTICS.proinspect.bars;return b.labels.map((l,i)=>[l,b.vals[i]]);},prowms:()=>{const b=ANALYTICS.prowms.bars;return b.labels.map((l,i)=>[l,b.vals[i]]);},proshield:()=>{const b=ANALYTICS.proshield.bars;return b.labels.map((l,i)=>[l,b.vals[i]]);},prosafe:()=>{const b=ANALYTICS.prosafe.bars;return b.labels.map((l,i)=>[l,b.vals[i]]);}};
window.LIVEVIZ_ANCHOR={promember:()=>GMEM.filter(m=>m.in).length};
function wRing(pct,val,label){const r=62,c=2*Math.PI*r,off=c*(1-Math.max(0,Math.min(100,pct))/100);return `<div class="ring"><svg width="150" height="150" viewBox="0 0 150 150"><circle cx="75" cy="75" r="${r}" fill="none" style="stroke:var(--track)" stroke-width="12"></circle><circle cx="75" cy="75" r="${r}" fill="none" style="stroke:var(--a1)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"></circle></svg><div class="rc"><div class="rv">${esc(val)}</div><div class="rl">${esc(label)}</div></div></div>`;}
/* key figure: big value + optional detail. '5 (Sanjay P, ...)' or '14, peak 31' -> value '5' / '14', detail below in small text */
function splitKpi(v){v=String(v);const m=v.match(/^([^,(]{1,14}?)\s*(?:\((.+)\)|,\s*(.+))$/);return m?[m[1],m[2]||m[3]]:[v,''];}
function wKpi(pairs){return `<div class="kpi">${pairs.map(p=>{const [v,d]=splitKpi(p[1]);return `<div class="ki stile"><div class="kv${v.length>7?' kvs':''}">${esc(v)}</div><div class="kl">${esc(p[0])}</div>${d?`<div class="kd">${esc(d)}</div>`:''}</div>`;}).join('')}</div>`;}
function wBars(b){const mx=Math.max(1,...b.vals);return `<div class="bars">${b.vals.map((v,i)=>`<div class="bar" style="height:${Math.max(5,Math.round(v/mx*100))}%"><span>${esc(b.labels[i])}</span></div>`).join('')}</div>`;}
function crewPeople(){return (typeof GMEM!=='undefined'?GMEM:[]).slice(0,8).map(m=>({name:m.n,sub:m.fees==='DUE'?'Fees due':(m.in?'On the floor':'Member'),active:Math.max(1,Math.min(7,Math.round(m.week||0)))}));}
function wCrew(people){return `<div class="crew">${people.map(p=>`<div class="crewBox"><div class="cn">${esc(p.name)}</div><div class="cs">${esc(p.sub)}</div><div class="crewDots">${Array.from({length:7},(_,i)=>`<i class="${i<p.active?'':'off'}"></i>`).join('')}</div></div>`).join('')}</div>`;}
function renderReports(){const C=MODULES[cur];const A=ANALYTICS[cur];const kpis=C.report().slice(0,6);
 const over=`<div class="grid" id="repOver">`+
  (A&&A.ring?`<div class="card c4"><div class="ct">Headline</div>${wRing(A.ring.pct,A.ring.val,A.ring.label)}<div class="legend2"><span class="lg"><span class="dot" style="background:var(--a1)"></span>Done</span><span class="lg"><span class="dot" style="background:var(--track)"></span>Remaining</span></div></div>`:'')+
  `<div class="card ${A&&A.ring?'c8':'c12'}"><div class="ct">Key figures</div>${wKpi(kpis)}</div>`+
  (A&&A.bars?`<div class="card ${A&&A.crew?'c6':'c12'}"><div class="ct">${esc(A.bars.title)}</div>${wBars(A.bars)}</div>`:'')+
  (A&&A.crew?`<div class="card c6"><div class="ct">Who is active now</div>${wCrew(crewPeople())}</div>`:'')+
  `</div>`;
 const detail=`<div class="card" id="repDetail" style="display:none"><div class="ct">${esc(C.reportTitle||(C.name+' report'))}</div><div class="mailv">${C.report().map(r=>`<div class="mrow"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div><div class="foot">Illustrative figures. Recipients and timing are set with the customer.</div></div>`;
 $('s-reports').innerHTML=`<div class="greet"><h1>${C.name} · reports</h1><span class="live"><span class="pd"></span>LIVE DATA · SAMPLE</span></div><div class="reghead"><div class="cap">TO: ${C.user.toUpperCase()} · SAMPLE</div><div class="seg" id="repseg"><button aria-pressed="true" data-v="over">Overview</button><button aria-pressed="false" data-v="detail">Detail</button></div></div>${over}${detail}`;
 const seg=$('repseg');if(seg)seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{seg.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');const d=b.dataset.v==='detail';const ov=$('repOver'),dt=$('repDetail');if(ov)ov.style.display=d?'none':'';if(dt)dt.style.display=d?'':'none';});}

/* actions log */
function renderActions(){
 $('s-actions').innerHTML=`<div class="greet"><h1>Actions log</h1></div><div class="block"><h3>Every action taken, with time and channel</h3><div class="tablewrap"><table id="acttable"></table></div><div class="foot">In this demo the recipients are sample people, so each button opens a ready draft. Nothing is sent.</div></div>`;
 const t=$('acttable');
 if(!LOG.length){t.innerHTML=`<thead><tr><th>TIME</th><th>MODULE</th><th>SUBJECT</th><th>ACTION</th><th>CHANNEL</th></tr></thead><tbody><tr><td colspan="5" style="color:var(--sub);padding:16px 7px">No actions yet. Use the buttons on a flagged row.</td></tr></tbody>`;return;}
 t.innerHTML=`<thead><tr><th>TIME</th><th>MODULE</th><th>SUBJECT</th><th>ACTION</th><th>CHANNEL</th></tr></thead><tbody>${LOG.map(l=>`<tr><td class="num">${l.time}</td><td>${l.mod}</td><td><span class="nm">${l.name}</span></td><td>${l.what}</td><td>${l.channel}</td></tr>`).join('')}</tbody>`;
}

/* record modal */
function openRecord(k){const C=MODULES[cur];const r=C.rows.find(x=>String(C.key(x))===String(k));if(!r)return;window._rec=r;$('mName').textContent=C.key(r);$('mBody').innerHTML=C.record(r);
 $('mBody').querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=C.actions(r)[+b.dataset.act];openDraft(a,r);});
 openModal('recModal');}

/* draft modal + actions */
function openDraft(a,row){
 const C=MODULES[cur];let url='';
 if(a.k==='wa')url='https://wa.me/'+String(a.to).replace(/[^0-9]/g,'')+'?text='+encodeURIComponent(a.msg);
 else if(a.k==='mail')url='mailto:?subject='+encodeURIComponent(a.subject||'')+'&body='+encodeURIComponent(a.msg);
 else if(a.k==='call')url='tel:'+a.to;
 const who=a.name||(row?C.key(row):'·');
 LOG.unshift({time:nowHM(),mod:C.name,name:who,what:a.what||a.label,channel:a.ch});
 $('dTitle').textContent=a.label+(row?' · '+C.key(row):'');
 $('dBody').innerHTML=`<div class="cap">DRAFT · NOTHING IS SENT</div><textarea readonly>${esc(a.msg)}</textarea><div class="row">${url?`<a class="actbtn" href="${url}" target="_blank" rel="noopener">${actIcon(a.k)}<span class="albl">Open ${esc(a.ch)} draft</span></a>`:''}<button class="btn" onclick="closeModal('draftModal')">Close</button></div><div class="foot">Opening a draft does not send it. A named manager sends or calls.</div>`;
 openModal('draftModal');
}
function openModal(id){$(id).classList.add('on');}
function closeModal(id){$(id).classList.remove('on');}

/* embed + external */
function renderEmbed(C){
 // Every embed (ProSPC AI, ProYield AI, ProTrace AI) runs fully inside the portal - no external
 // host, no links out, no new tabs. ProTrace was ported from its server into apps/protrace/.
 $('s-embed').innerHTML=`<div class="greet"><h1>${C.name}</h1><span class="cap">${C.user.toUpperCase()} · OPENS INSIDE THE PORTAL</span></div><iframe class="embframe" src="${C.src}" title="${C.name}"></iframe>`;
}

/* live demo placeholder (built in a later step) */
function openLiveDemo(){cur='';indSel=null;paintPack();setHash('livedemo');if(rafId)cancelAnimationFrame(rafId);document.querySelectorAll('#tabs button').forEach(b=>b.classList.remove('on'));$('livedemo').classList.add('on');$('subnav').style.display='none';
 if(window.renderLiveDemo)window.renderLiveDemo($('s-embed'));else $('s-embed').innerHTML=`<div class="block"><div class="ph">Live demo is loading.</div></div>`;
 showScreen('embed');
}

/* overlay animation keyed to video time */
function startOverlay(){
 if(rafId)cancelAnimationFrame(rafId);
 const vid=$('vid'),ov=$('ov');if(!vid||!ov)return;const ox=ov.getContext('2d');const C=MODULES[cur];
 vid.play&&vid.play().catch(()=>{});
 function loop(){ox.clearRect(0,0,960,540);const B=C.feeds.big,yt=!!(window.YTF&&YTF.active('ytbig'));const t=yt?(YTF.time('ytbig')||0):(vid.currentTime||0);
  // real detections + zones (aiov.js), then the module's finding chips
  if(window.AIOV&&!C.bare){try{LIVE.big=(yt&&B.aiYt)?AIOV.draw(ox,B.aiYt,t,{mode:'contain',zoom:B.zoom,focus:B.focus,yt:true}):(!yt&&B.ai)?AIOV.draw(ox,B.ai,t,{mode:'contain'}):null;}catch(e){}}
  if(C.overlay){try{C.overlay(ox,t,{yt});}catch(e){}}
  drawSmalls();rafId=requestAnimationFrame(loop);}
 function drawSmalls(){if(!window.AIOV)return;document.querySelectorAll('#s-live .feedsm').forEach((tile,i)=>{const cv=tile.querySelector('canvas.ovsm'),f=C.feeds.smalls[i];if(!cv||!f)return;
  const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(tile.clientWidth*dpr),h=Math.round(tile.clientHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  const c2=cv.getContext('2d');c2.clearRect(0,0,w,h);const id='ytsm'+i,yt=!!(window.YTF&&YTF.active(id));const v=tile.querySelector('video');const t=yt?(YTF.time(id)||0):(v?v.currentTime:0);
  try{LIVE.smalls[i]=(yt&&f.aiYt)?AIOV.draw(c2,f.aiYt,t,{mode:'contain',zoom:f.zoom,focus:f.focus,yt:true,small:true}):(!yt&&f.ai)?AIOV.draw(c2,f.ai,t,{mode:'cover',small:true}):null;}catch(e){}
  const st=LIVE.smalls[i],dt=tile.querySelector('.det');if(st&&dt&&f.det&&f.det.indexOf('{')>=0){const txt=liveCap(f.det,st);const sp=dt.lastChild;if(sp&&sp.textContent!==txt)sp.textContent=txt;}});}
 rafId=requestAnimationFrame(loop);
}

/* timeline drag */
function initTimeline(){const svg=$('tl'),head=$('tlhead'),vid=$('vid');if(!svg||!head)return;let drag=false;
 function set(cx){const r=svg.getBoundingClientRect();let px=(cx-r.left)/r.width*1290;px=Math.max(0,Math.min(1290,px));head.setAttribute('x',px-1.5);if(window.YTF&&YTF.seekFrac('ytbig',px/1290))return;if(vid&&vid.duration)vid.currentTime=(px/1290)*vid.duration;}
 svg.onpointerdown=e=>{drag=true;set(e.clientX);svg.setPointerCapture(e.pointerId);};
 svg.onpointermove=e=>{if(drag)set(e.clientX);};
 svg.onpointerup=()=>{drag=false;};
}

/* live tiles: numbers that come from the cameras refresh every second */
setInterval(()=>{const C=MODULES[cur];if(!C||!C.pains||sub!=='live')return;document.querySelectorAll('#pains .pain').forEach(b=>{const p=C.pains[+b.dataset.i];if(!p||!p.live)return;const n=b.querySelector('.pn'),d=b.querySelector('.pd');if(n)n.textContent=val(p.n);if(d)d.textContent=val(p.d);});},1000);

/* init */
function openFromHash(){const h=(location.hash||'').slice(1).toLowerCase();if(INDUSTRIES.some(x=>x.k===h))openIndustry(h);else if(MODULES[h]&&ORDER.includes(h))openModule(h);else if(h==='livedemo')openLiveDemo();else openModule('proinspect');}
openFromHash();window.addEventListener('hashchange',openFromHash);
