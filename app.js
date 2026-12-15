"use strict";
/* StudyTrail player. Content lives in courses.json + course-<id>.json; no build step needed. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const COLORS=["#4B3FE4","#B5357E","#0B7F72","#B4481A","#2566B8","#7A3BB8"];
const MAXH=5, REGEN=20*60e3, DAY=864e5;

/* ---------- text: **bold**, `code`, ```blocks```, $math$, $$display$$ ---------- */
function tex(s,d){try{if(window.katex)return katex.renderToString(s,{displayMode:d,throwOnError:false})}catch(e){}return `<code>${esc(s)}</code>`}
function fmt(t){
  const keep=[],put=h=>"\u0001"+(keep.push(h)-1)+"\u0002";
  t=String(t==null?"":t)
   .replace(/\n?```\w*\n?([\s\S]*?)```\n?/g,(_,c)=>put(`<pre>${esc(c.replace(/\n$/,""))}</pre>`))
   .replace(/`([^`]+)`/g,(_,c)=>put(`<code>${esc(c)}</code>`))
   .replace(/\\\$/g,()=>put("$"))
   .replace(/\n?\$\$([\s\S]+?)\$\$\n?/g,(_,c)=>put(tex(c,true)))
   .replace(/\$([^$\n]+?)\$/g,(_,c)=>put(tex(c,false)));
  t=esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");
  return t.replace(/\u0001(\d+)\u0002/g,(_,i)=>keep[i]);
}

/* ---------- icons ---------- */
const I={
 map:'<path d="M3 6l6-2.5 6 2.5 6-2.5v14.500L15 20.500 9 18l-6 2.500zM9 3.500V18M15 6v14.500"/>',
 redo:'<path d="M4 12a8 8 0 1 1 2.500 5.800M4 12V6M4 12h6"/>',
 bars:'<path d="M5 20v-7M12 20V4M19 20v-11"/>',
 gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',flag:'<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const ember='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 20l12-4M18 20L6 16" stroke="#9A6A45" stroke-width="2.400" stroke-linecap="round"/><path d="M12 2c4 4 5 6.500 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1 2 2 2 .8-2 1-4 1-7z" fill="#FF7A3D"/></svg>';
const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 16 2.500 12.500 2.500 8.800 2.500 5.800 4.800 4 7.200 4c2 0 3.700 1 4.800 3 1.100-2 2.800-3 4.800-3 2.400 0 4.700 1.800 4.700 4.800 0 3.700-2.500 7.200-9.500 11.700z" fill="#D63A73"/></svg>';
function mark(m){ // result mark: tick, cross or finish flag
  const [c,d]={ok:["var(--ok)","M30 52l14 14 27-31"],no:["var(--bad)","M35 35l30 30M65 35L35 65"],end:["var(--tan-d)","M38 76V26M38 29h30l-8 11 8 11H38"]}[m];
  return `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46" fill="${c}"/><path d="${d}" stroke="var(--markink)"/></svg>`}

/* ---------- saved progress (one browser, one device) ---------- */
const KEY="studytrail:"+location.pathname.replace(/[^/]*$/,"");
const fresh=()=>({v:1,xp:0,streak:0,best:0,last:"",days:{},lessons:{},perfect:{},hearts:MAXH,hAt:0,course:"",done:{},miss:{},set:{hearts:true,sound:true,theme:"auto",goal:30}});
let S=fresh();
try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.v===1)S=merge(r)}catch(e){}
function merge(r){const f=fresh();return{...f,...r,set:{...f.set,...(r.set||{})}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const dkey=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const ago=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-n);return dkey(d)};
// "hearts": false in courses.json means unlimited hearts for everyone
const limited=()=>SITE.hearts!==false&&S.set.hearts;
const streak=()=>S.last===dkey()||S.last===ago(1)?S.streak:0;
function regen(){if(S.hearts>=MAXH)return;const n=Math.floor((Date.now()-S.hAt)/REGEN);if(n>0){S.hearts=Math.min(MAXH,S.hearts+n);S.hAt+=n*REGEN;save()}}
function theme(){const t=S.set.theme;document.documentElement.dataset.theme=t=="auto"?(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):t}
let ac;function beep(...fs){if(!S.set.sound)return;try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.09;o.type="triangle";o.frequency.value=f;g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.24)})}catch(e){}}

/* ---------- move progress between devices: a link that carries it, no server ---------- */
const b64=u=>btoa(u.reduce((a,c)=>a+String.fromCharCode(c),"")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const pipe=async(d,s)=>new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
async function moveLink(){
  const {set,...r}=S,raw=new TextEncoder().encode(JSON.stringify(r));
  const z=window.CompressionStream?"z"+b64(await pipe(raw,new CompressionStream("deflate-raw"))):"j"+b64(raw);
  return location.href.split("#")[0]+"#progress="+z}
async function readLink(h){
  const m=h.match(/^#progress=([zj])([\w-]+)$/);if(!m)return null;
  let u=Uint8Array.from(atob(m[2].replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  if(m[1]=="z")u=await pipe(u,new DecompressionStream("deflate-raw"));
  const r=JSON.parse(new TextDecoder().decode(u));if(!valid(r))throw Error("bad progress");return r}
const obj=x=>x&&typeof x=="object"&&!Array.isArray(x),nat=x=>Number.isFinite(x)&&x>=0;
const valid=r=>obj(r)&&r.v===1&&["xp","streak","best","hearts","hAt"].every(k=>nat(r[k]))&&typeof r.last=="string"&&["days","lessons","perfect","done","miss"].every(k=>obj(r[k]))&&Object.values(r.days).every(nat)&&Object.values(r.done).every(d=>obj(d)&&Object.values(d).every(x=>obj(x)&&nat(x.best)))&&Object.values(r.miss).every(d=>obj(d)&&Object.values(d).every(x=>obj(x)&&nat(x.box)&&nat(x.due)));
const stops=r=>Object.values(r.done).reduce((a,d)=>a+Object.keys(d).length,0);
async function offerLink(){
  if(!location.hash.startsWith("#progress="))return;
  let r;try{r=await readLink(location.hash)}catch(e){}
  history.replaceState(null,"",location.pathname+location.search);
  if(!r)return msg("That progress link is incomplete","Copy it again from Settings on your other device.");
  if(!stops(S)&&!S.xp)return take(r);
  sheet(`<h2>Use the progress from your link?</h2><p class="mute" style="margin:8px 0 18px">The link has ${stops(r)} finished stops and ${r.xp} XP. This device has ${stops(S)} stops and ${S.xp} XP, which would be replaced.</p><div class="stack"><button class="btn" id="tk">Use the link’s progress</button><button class="btn alt" data-x>Keep this device’s</button></div>`);
  $("#tk").onclick=()=>take(r)}
async function take(r){const set=S.set;S=merge(r);S.set=set;save();const c=SITE.courses.find(c=>c.id==S.course)||C;try{await open(c.id)}catch(e){}
  shut();view="trail";draw();msg("You’re all set",`Continuing with ${stops(S)} finished stops and ${S.xp} XP.`)}
window.addEventListener("hashchange",offerLink);

/* ---------- course model ---------- */
let SITE={title:"StudyTrail",author:"",courses:[]},C=null,view="trail";
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const quiz=l=>l.exercises.filter(e=>e.type!="info");
function prep(c){c.units.forEach((u,i)=>{u.c=COLORS[i%COLORS.length];
  u.lessons.forEach(l=>l.exercises.forEach(e=>e.key=l.id+"#"+hash(e.type+(e.q||e.title||""))));
  u.stops=[...u.lessons,{id:u.id+":check",title:"Checkpoint",check:true,unit:u}]});
  c.flat=c.units.flatMap(u=>u.stops);c.byKey={};c.flat.forEach(l=>l.exercises&&quiz(l).forEach(e=>c.byKey[e.key]=e));return c}
const done=()=>S.done[C.id]=S.done[C.id]||{}, miss=()=>S.miss[C.id]=S.miss[C.id]||{};
const cur=()=>C.flat.findIndex(l=>!done()[l.id]);
async function getJSON(p){if(window.__DATA__)return window.__DATA__[p];const r=await fetch(p,{cache:"no-cache"});if(!r.ok)throw Error(p+" "+r.status);return r.json()}
async function open(id){C=prep(await getJSON(`course-${id}.json`));S.course=id;save()}

/* ---------- screens ---------- */
function shell(inner){
  regen();const t=[["trail","map","Trail"],["practice","redo","Practice"],["progress","bars","Progress"],["settings","gear","Settings"]];
  $("#app").innerHTML=`<header class="top"><div class="wrap">
   <button class="course" id="pick" aria-label="Switch course"><span>${esc(C.icon||"📘")}</span><b>${esc(C.title)}</b><span aria-hidden="true">▾</span></button>
   <span class="stat" aria-label="${streak()} day streak">${ember}${streak()}</span>${limited()?`<span class="stat" aria-label="${S.hearts} hearts">${heart}${S.hearts}</span>`:`<span class="stat" aria-label="Unlimited hearts">${heart}∞</span>`}
  </div></header><main class="wrap">${inner}</main>
  <nav class="nav"><div class="wrap">${t.map(([k,i,n])=>`<button data-v="${k}" ${view==k?'aria-current="page"':""}>${ico(i)}${n}</button>`).join("")}</div></nav>`;
  $$("[data-v]").forEach(b=>b.onclick=()=>{view=b.dataset.v;draw();scrollTo(0,0)});
  $("#pick").onclick=pickCourse;
}
function draw(){theme();({trail,practice,progress,settings})[view]()}
function trail(){
  const now=cur(),d=done();let n=0;
  shell(C.units.map((u,ui)=>{
    const start=n,got=u.stops.filter(l=>d[l.id]).length,locked=now>=0&&start>now,H=112,xs=[28,44,60,44];
    const pts=u.stops.map((_,i)=>[xs[i%4],i*H+44]);
    const path=pts.map((p,i)=>i?`C${pts[i-1][0]} ${pts[i-1][1]+H/2} ${p[0]} ${p[1]-H/2} ${p[0]} ${p[1]}`:`M${p[0]} ${p[1]}`).join("");
    return `<section class="unit" style="--c:${u.c}"><div class="uhead"><div><h2>${fmt(u.title)}</h2><p>${fmt(u.summary||"")}</p><p class="got">Unit ${ui+1} · ${got}/${u.stops.length} done</p></div>${u.notes&&u.notes.length?`<button data-n="${ui}">Notes</button>`:""}</div>
    <div class="trail" style="height:${u.stops.length*H}px"><svg viewBox="0 0 100 ${u.stops.length*H}" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="var(--off-d)" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    ${u.stops.map((l,i)=>{const k=n++,st=d[l.id]?"":k==now?"now":"lock",x=pts[i][0],left=x<=44;
      return `<button class="stop ${st}" style="left:${x}%;top:${i*H+12}px" data-k="${k}" aria-label="${esc(l.title)}${st=="lock"?", locked":d[l.id]?", done":""}">${l.check?ico("flag"):st=="lock"?ico("lock"):d[l.id]?ico("check"):esc(l.icon||"▶")}</button>
      <div class="lab ${left?"":"r"}" style="top:${i*H+12}px;${left?`left:calc(${x}% + 56px);right:0`:`right:calc(${100-x}% + 56px);left:0`}"><span>${fmt(l.title)}</span>${st=="now"?"<small>Next stop</small>":d[l.id]?`<small>Best ${d[l.id].best}%</small>`:""}</div>`}).join("")}
    </div>${locked&&ui?`<button class="btn alt" data-j="${ui}">Already know this? Jump here</button>`:""}</section>`}).join("")+(now<0?`<div class="card" style="text-align:center">${mark("end").replace("<svg","<svg width=90 height=90")}<h2>Trail complete</h2><p class="mute">Keep it fresh in Practice.</p></div>`:"")+credit());
  $$("[data-n]").forEach(b=>b.onclick=()=>notes(C.units[b.dataset.n]));
  $$("[data-j]").forEach(b=>b.onclick=()=>jump(+b.dataset.j));
  $$("[data-k]").forEach(b=>b.onclick=()=>{const k=+b.dataset.k,l=C.flat[k];
    if(now>=0&&k>now)return sheet(`<h2>${fmt(l.title)}</h2><p class="mute" style="margin:8px 0 18px">Finish “${esc(C.flat[now].title)}” first to open this stop.</p><button class="btn" data-x>Got it</button>`);
    startLesson(l)});
}
const credit=()=>SITE.author?`<footer>made by ${esc(SITE.author)}</footer>`:"";
function notes(u){sheet(`<h1>${fmt(u.title)}</h1>${u.notes.map(n=>`<div class="note card"><h3>${fmt(n.title)}</h3><div>${fmt(n.body)}</div>${n.src?`<p class="src">${esc(n.src)}</p>`:""}</div>`).join("")}<button class="btn" data-x>Close</button>`)}
function pickCourse(){
  sheet(`<h1 style="margin-bottom:14px">Your courses</h1>${SITE.courses.map(c=>`<button class="opt ${c.id==C.id?"on":""}" data-c="${esc(c.id)}"><span style="font-size:26px">${esc(c.icon||"📘")}</span><span><b>${esc(c.title)}</b><br><span class="mute">${esc(c.subtitle||"")}</span></span></button>`).join("")}<button class="btn alt" data-x>Close</button>`);
  $$("[data-c]").forEach(b=>b.onclick=async()=>{try{await open(b.dataset.c);shut();view="trail";draw();scrollTo(0,0)}catch(e){fail(e)}});
}
const due=()=>Object.entries(miss()).filter(([k,m])=>C.byKey[k]&&m.due<=Date.now()).sort((a,b)=>a[1].due-b[1].due).map(([k])=>C.byKey[k]);
const seen=()=>C.flat.filter(l=>l.exercises&&done()[l.id]).flatMap(quiz);
function practice(){
  const q=due(),s=seen(),later=Object.keys(miss()).filter(k=>C.byKey[k]).length-q.length;
  shell(`<div class="stack"><h1>Practice</h1>
  <div class="card stack"><h2>Fix mistakes</h2><p class="mute">${q.length?`${q.length} question${q.length>1?"s":""} ready to review.`:later?`Nothing due now. ${later} will come back later.`:"Questions you miss show up here, then return after 1, 3, 7 and 14 days."}</p><button class="btn" id="fix" ${q.length?"":"disabled"}>Review ${Math.min(q.length,12)||""}</button></div>
  <div class="card stack"><h2>Mixed review</h2><p class="mute">${s.length?"Ten random questions from stops you’ve finished.":"Finish your first stop to open this."}</p><button class="btn" id="mix" ${s.length?"":"disabled"}>Start</button></div>
  ${limited()?`<p class="mute">Practice never costs hearts, and each session gives one back. Hearts also refill every 20 minutes.</p>`:""}</div>`);
  $("#fix").onclick=()=>play(q.slice(0,12),{mode:"practice",title:"Fix mistakes"});
  $("#mix").onclick=()=>play(shuffle(s).slice(0,10),{mode:"practice",title:"Mixed review"});
}
function progress(){
  const days=[...Array(7)].map((_,i)=>ago(6-i)),v=days.map(d=>S.days[d]||0),m=Math.max(S.set.goal,...v),t=dkey(),nd=Object.values(S.done).reduce((a,d)=>a+Object.keys(d).length,0);
  const goals=[["Earn "+S.set.goal+" XP",S.days[t]||0,S.set.goal],["Finish 2 stops or reviews",S.lessons[t]||0,2],["Get one perfect run",S.perfect[t]||0,1]];
  const B=[["🥾","First steps","Finish one stop",nd>=1],["🔥","Campfire","Reach a 3-day streak",S.best>=3],["🏕️","Base camp","Reach a 7-day streak",S.best>=7],["🎯","Sharp eye","Finish a perfect run",Object.keys(S.perfect).length>0],["🧭","Pathfinder","Finish 10 stops",nd>=10],["🏔️","Summit","Finish a whole course",cur()<0]];
  shell(`<div class="stack"><h1>Progress</h1><div class="nums" style="margin:12px 0"><div><b>${S.xp}</b>total XP</div><div><b>${streak()}</b>day streak</div><div><b>${C.flat.filter(l=>done()[l.id]).length}/${C.flat.length}</b>stops here</div></div>
  <div class="card"><h2>Today</h2>${goals.map(([n,a,b])=>`<div style="margin-top:12px"><div class="row" style="min-height:28px"><span>${n}</span><b>${Math.min(a,b)}/${b}</b></div><div class="bar"><i style="width:${Math.min(100,a/b*100)}%"></i></div></div>`).join("")}</div>
  <div class="card"><h2>XP this week</h2><div class="week">${days.map((d,i)=>`<div>${v[i]||""}<i style="height:${v[i]/m*80}px"></i>${new Date(d+"T12:00").toLocaleDateString("en",{weekday:"narrow"})}</div>`).join("")}</div></div>
  <div class="card"><h2>Badges</h2>${B.map(([e,n,h,ok])=>`<div class="badge ${ok?"":"no"}"><span aria-hidden="true">${e}</span><div><b>${n}</b><p class="mute">${h}${ok?" · earned":""}</p></div></div>`).join("")}</div></div>`);
}
function settings(){
  const sw=(k,n,h)=>`<div class="row"><div><b>${n}</b><p class="mute">${h}</p></div><button class="sw" role="switch" aria-label="${n}" aria-checked="${!!S.set[k]}" data-s="${k}"></button></div>`;
  shell(`<div class="stack"><h1>Settings</h1><div class="card">${SITE.hearts===false?"":sw("hearts","Hearts","Limit mistakes in new stops")}${sw("sound","Sound","Short tones for answers")}</div>
  <div class="card stack"><h2>Theme</h2><div style="display:flex;gap:8px">${["auto","light","dark"].map(t=>`<button class="tile ${S.set.theme==t?"on":""}" style="flex:1;text-align:center" data-t="${t}" aria-pressed="${S.set.theme==t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join("")}</div>
  <h2>Daily goal</h2><div style="display:flex;gap:8px">${[15,30,60,100].map(t=>`<button class="tile ${S.set.goal==t?"on":""}" style="flex:1;text-align:center;padding:10px 4px" data-g="${t}" aria-pressed="${S.set.goal==t}">${t} XP</button>`).join("")}</div></div>
  <div class="card stack"><h2>Your data</h2><p class="mute">Progress saves by itself in this browser, so you can close the page and come back. To continue on another device, send yourself a link.</p><button class="btn" id="mv">Continue on another device</button><button class="btn alt" id="exp">Export progress</button><label class="btn alt" tabindex="0">Import progress<input type="file" id="imp" accept=".json,application/json" hidden></label><button class="btn alt danger" id="rst">Reset progress</button></div>${credit()}</div>`);
  $$("[data-s]").forEach(b=>b.onclick=()=>{S.set[b.dataset.s]=!S.set[b.dataset.s];save();draw()});
  $$("[data-t]").forEach(b=>b.onclick=()=>{S.set.theme=b.dataset.t;save();draw()});
  $$("[data-g]").forEach(b=>b.onclick=()=>{S.set.goal=+b.dataset.g;save();draw()});
  $("#mv").onclick=async()=>{const l=await moveLink();
    sheet(`<h2>Continue on another device</h2><p class="mute" style="margin:8px 0 14px">Send this link to yourself and open it on the other device. It holds your progress as of now, so make a new one next time you switch.</p><input class="ans" id="lk" readonly aria-label="Progress link" style="font-size:16px;margin-bottom:14px"><div class="stack"><button class="btn" id="cp">Copy link</button>${navigator.share?`<button class="btn alt" id="sh">Share</button>`:""}<button class="btn alt" data-x>Close</button></div>`);
    $("#lk").value=l;
    $("#cp").onclick=async()=>{try{await navigator.clipboard.writeText(l);$("#cp").textContent="Copied"}catch(e){$("#lk").select();$("#cp").textContent="Press and hold the link to copy"}};
    if($("#sh"))$("#sh").onclick=()=>navigator.share({title:"StudyTrail",url:l}).catch(()=>{})};
  $("#exp").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:"application/json"}));a.download="studytrail-progress.json";a.click()};
  $("#imp").onchange=async e=>{try{const r=JSON.parse(await e.target.files[0].text());if(!valid(r))throw 0;S=merge(r);S.course=C.id;save();draw();msg("Progress imported")}catch(x){msg("That file isn’t a StudyTrail export","Choose the .json file you saved with Export progress.")}};
  $("#rst").onclick=()=>{sheet(`<h2>Reset all progress?</h2><p class="mute" style="margin:8px 0 18px">XP, streak and finished stops in every course will be erased from this browser.</p><div class="stack"><button class="btn" data-x>Keep my progress</button><button class="btn alt danger" id="yes">Reset progress</button></div>`);$("#yes").onclick=()=>{const set=S.set;S=fresh();S.set=set;S.course=C.id;save();shut();draw()}};
}
function sheet(h){$("#over").innerHTML=`<div class="veil"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${h}</div></div>`;const v=$(".veil");v.onclick=e=>{if(e.target==v)shut()};$$("[data-x]",v).forEach(b=>b.onclick=shut);$(".sheet").focus()}
function shut(){$("#over").innerHTML=""}
const msg=(t,b="")=>sheet(`<h2>${esc(t)}</h2><p class="mute" style="margin:8px 0 18px">${esc(b)}</p><button class="btn" data-x>OK</button>`);

/* ---------- player ---------- */
function startLesson(l){
  regen();if(limited()&&S.hearts<1)return noHearts();
  if(l.check)return play(shuffle(l.unit.lessons.flatMap(quiz)).slice(0,12),{mode:"lesson",title:l.unit.title+" checkpoint",id:l.id});
  play(l.exercises,{mode:"lesson",title:l.title,id:l.id});
}
function jump(ui){
  const units=C.units.slice(0,ui),all=units.flatMap(u=>u.lessons.flatMap(quiz)),todo=all.filter(e=>!done()[e.key.split("#")[0]]),pool=shuffle(todo.length?todo:all).slice(0,15);
  sheet(`<h2>Jump to ${fmt(C.units[ui].title)}</h2><p class="mute" style="margin:8px 0 18px">Answer ${pool.length} questions from the stops you’d skip. You can miss up to 3.</p><div class="stack"><button class="btn" id="go">Take the test</button><button class="btn alt" data-x>Not now</button></div>`);
  $("#go").onclick=()=>{shut();play(pool,{mode:"exam",title:"Jump test",skip:units.flatMap(u=>u.stops.map(s=>s.id))})};
}
function noHearts(quit){
  sheet(`<h2>You’re out of hearts</h2><p class="mute" style="margin:8px 0 18px">Review earlier questions to earn one back, or turn hearts off and keep going.</p><div class="stack">${due().length||seen().length?`<button class="btn" id="pr">Practice for a heart</button>`:""}<button class="btn alt" id="off">Turn hearts off</button><button class="btn alt" id="qt">Back to trail</button></div>`);
  const bye=()=>{shut();endPlay()};
  if($("#pr"))$("#pr").onclick=()=>{bye();const d=due();play(d.length?d.slice(0,10):shuffle(seen()).slice(0,8),{mode:"practice",title:"Practice"})};
  $("#off").onclick=()=>{S.set.hearts=false;save();shut();if(quit)quit();else draw()};$("#qt").onclick=bye;$(".veil").onclick=null;
}
let P=null;
function endPlay(){P=null;const p=$(".play");if(p)p.remove();draw()}
function play(list,o){
  P={...o,queue:[...list],total:list.length,ok:0,tries:0,good:0,bad:0,run:0,top:0,again:new Set(),t0:Date.now()};
  const el=document.createElement("div");el.className="play";
  el.innerHTML=`<div class="phead"><button class="x" aria-label="Leave">${ico("x").replace("<svg","<svg width=26 height=26")}</button><div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i style="width:0"></i></div><span class="stat" id="ph"></span></div><div class="pbody"><div class="wrap" id="ex"></div></div><div class="foot" id="ft"><div class="wrap"></div></div>`;
  document.body.append(el);
  $(".x",el).onclick=()=>{sheet(`<h2>Leave this stop?</h2><p class="mute" style="margin:8px 0 18px">You’ll lose your progress in this session.</p><div class="stack"><button class="btn" data-x>Keep going</button><button class="btn alt danger" id="lv">Leave</button></div>`);$("#lv").onclick=()=>{shut();endPlay()}};
  step();
}
function head(){const p=Math.round(P.ok/P.total*100),b=$(".play .bar");$("i",b).style.width=p+"%";b.setAttribute("aria-valuenow",p);
  $("#ph").innerHTML=P.mode=="exam"?`${Math.max(0,3-P.bad)} misses left`:P.mode=="lesson"?heart+(limited()?S.hearts:"∞"):""}
const NAME={choice:"Choose the answer",multi:"Choose all that apply",tf:"True or false?",type:"Type the answer",bank:"Fill in the blanks",order:"Put these in order",match:"Match the pairs"};
function step(){
  if(!P.queue.length)return finish();
  head();const e=P.queue[0],ex=$("#ex"),ft=$("#ft");ft.className="foot";ex.inert=false;$(".pbody").scrollTop=0;
  const img=e.img?`<img class="fig" src="${esc((window.__DATA__&&window.__DATA__[e.img])||e.img)}" alt="${esc(e.alt||"")}">`:"";
  if(e.type=="info"){ex.innerHTML=`<p class="kick">New idea</p><h1 style="margin-bottom:14px">${fmt(e.title)}</h1>${img}<div class="card body">${fmt(e.body)}</div>${e.src?`<p class="src">${esc(e.src)}</p>`:""}`;
    foot(`<button class="btn" id="go">Continue</button>`);$("#go").onclick=()=>{P.queue.shift();P.ok++;step()};return}
  const again=P.again.has(e.key);
  ex.innerHTML=`<p class="kick">${again?"Try again: ":""}${NAME[e.type]}</p><div class="q">${e.type=="bank"?"":fmt(e.q)}</div>${img}<div id="w"></div>`;
  foot(`<button class="btn" id="go" disabled>Check</button>`);
  const ready=v=>{$("#go").disabled=!v};
  const grade=KIND[e.type](e,$("#w"),ready,res=>answer(e,res));
  $("#go").onclick=()=>answer(e,grade());
}
function foot(h){$("#ft .wrap").innerHTML=h}
function answer(e,r){
  P.tries++;const prac=P.mode=="practice",m=miss();
  $$("#ex button,#ex input").forEach(b=>b.setAttribute("aria-disabled","true"));$("#ex").inert=true;
  if(r.ok){P.good++;P.run++;P.top=Math.max(P.top,P.run);P.ok++;P.queue.shift();beep(523,784);
    if(prac&&m[e.key]&&!P.again.has(e.key)){const x=m[e.key];x.box++;const d=[1,3,7,14][x.box-1];if(d)x.due=Date.now()+d*DAY;else delete m[e.key]}
  }else{P.bad++;P.run=0;beep(220,165);m[e.key]={box:0,due:Date.now()};P.queue.shift();
    if(P.mode!="exam"){P.queue.push(e);P.again.add(e.key)}else P.ok++;
    if(P.mode=="lesson"&&limited()){if(S.hearts>=MAXH)S.hAt=Date.now();S.hearts=Math.max(0,S.hearts-1)}}
  save();head();
  const good=["Correct","Nice work","That’s it","Spot on"],t=r.ok?(P.run>0&&P.run%5==0?P.run+" in a row":good[P.tries%4]):"Not quite";
  $("#ft").className="foot "+(r.ok?"ok":"no");
  foot(`<div class="fb pop">${mark(r.ok?"ok":"no")}<div><h2>${t}</h2>${!r.ok&&r.sol?`<p><b>Answer:</b> ${r.sol}</p>`:""}${e.why?`<p>${fmt(e.why)}</p>`:""}${e.src?`<p class="src">${esc(e.src)}</p>`:""}</div></div><button class="btn" id="go">Continue</button>`);
  $("#live").textContent=t;
  $("#go").onclick=()=>{
    if(P.mode=="exam"&&P.bad>3)return examFail();
    if(P.mode=="lesson"&&limited()&&S.hearts<1&&P.queue.length)return noHearts(step);
    step()};
  $("#go").focus({preventScroll:true});
}
function endScreen(mood,title,sub,nums){
  $(".phead").style.visibility="hidden";$("#ex").inert=false;$("#ft").className="foot";
  $("#ex").innerHTML=`<div class="end"><div class="pop">${mark(mood)}</div><h1>${title}</h1><p class="mute">${sub}</p>${nums?`<div class="nums">${nums.map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join("")}</div>`:""}</div>`;
  foot(`<button class="btn" id="go">Continue</button>`);$("#go").onclick=endPlay;
}
function examFail(){endScreen("no","Not this time","Walk the trail to this unit, or try the jump test again.")}
function finish(){
  const acc=P.tries?Math.round(P.good/P.tries*100):100,perf=!P.bad&&P.tries>0,xp=(P.mode=="exam"?20:10)+(perf?5:0)+(P.top>=5?3:0),t=dkey(),s=Math.round((Date.now()-P.t0)/1000);
  const was=streak();if(S.last!=t){S.streak=was+1;S.last=t;S.best=Math.max(S.best,S.streak)}
  S.xp+=xp;S.days[t]=(S.days[t]||0)+xp;S.lessons[t]=(S.lessons[t]||0)+1;if(perf)S.perfect[t]=(S.perfect[t]||0)+1;
  if(P.id){const d=done();d[P.id]={best:Math.max(acc,(d[P.id]||{}).best||0)}}
  if(P.skip)P.skip.forEach(i=>done()[i]=done()[i]||{best:acc});
  if(P.mode=="practice"&&S.hearts<MAXH)S.hearts++;
  save();beep(523,659,784,1047);
  endScreen("end",perf?"Perfect run!":P.mode=="exam"?"You jumped ahead!":P.mode=="practice"?"Review done!":"Stop reached!",S.streak>was?`Your streak is now ${S.streak} day${S.streak>1?"s":""}.`:esc(P.title),[["+"+xp,"XP"],[acc+"%","accuracy"],[Math.floor(s/60)+":"+String(s%60).padStart(2,"0"),"time"]]);
}

/* ---------- exercise kinds: (exercise, root, ready, submit) => grade() ---------- */
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[−–]/g,"-").replace(/[’‘]/g,"'").replace(/\s+/g," ").trim().replace(/[.!?]$/,"");
const tight=s=>norm(s).replace(/\s/g,"");
function num(s){s=tight(s).replace(",",".");const f=s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/);if(f)return +f[1]/+f[2];return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(s)?+s:NaN}
function options(e,root,ready,many){
  const ord=shuffle(e.options.map((_,i)=>i)),pick=new Set();
  root.innerHTML=ord.map((o,i)=>`<button class="opt" data-o="${o}" aria-pressed="false"><span class="key">${i+1}</span><span>${fmt(e.options[o])}</span></button>`).join("");
  $$(".opt",root).forEach(b=>b.onclick=()=>{const o=+b.dataset.o;if(many)pick.has(o)?pick.delete(o):pick.add(o);else{pick.clear();pick.add(o)}
    $$(".opt",root).forEach(x=>{const on=pick.has(+x.dataset.o);x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});ready(pick.size)});
  return want=>{const ok=pick.size==want.length&&want.every(w=>pick.has(w));
    $$(".opt",root).forEach(x=>{const o=+x.dataset.o;x.classList.remove("on");if(want.includes(o))x.classList.add("good");else if(pick.has(o))x.classList.add("wrong")});
    return{ok,sol:want.map(w=>fmt(e.options[w])).join(", ")}};
}
function tiles(root,words,slots,ready,paint,cls=""){ // tap to place, tap again to take back
  const ids=shuffle(words.map((_,i)=>i)),put=[];
  root.innerHTML=`<div class="${cls}"><div class="slots tiles" aria-label="Your answer"></div><div class="tiles pool"></div></div>`;
  const pool=$(".pool",root),sl=$(".slots",root);
  const go=()=>{sl.innerHTML=put.map((i,n)=>`<button class="tile" data-n="${n}" aria-label="Remove">${fmt(words[i])}</button>`).join("");
    pool.innerHTML=ids.map(i=>`<button class="tile" data-i="${i}" ${put.includes(i)?"disabled":""}>${fmt(words[i])}</button>`).join("");
    $$("[data-n]",sl).forEach(b=>{b.setAttribute("aria-label","Remove "+b.textContent);b.onclick=()=>{put.splice(+b.dataset.n,1);go()}});
    $$("[data-i]",pool).forEach(b=>b.onclick=()=>{if(put.length<slots){put.push(+b.dataset.i);go()}});
    if(paint)paint(put);ready(put.length==slots)};
  go();return put;
}
const KIND={
  choice(e,r,ready){const g=options(e,r,ready);return()=>g([e.answer])},
  multi(e,r,ready){const g=options(e,r,ready,true);return()=>g(e.answers)},
  tf(e,r,ready){let v=null;r.innerHTML=`<div class="two"><button class="opt" data-b="1">True</button><button class="opt" data-b="0">False</button></div>`;
    $$(".opt",r).forEach(b=>b.onclick=()=>{v=b.dataset.b=="1";$$(".opt",r).forEach(x=>x.classList.toggle("on",x==b));ready(true)});
    return()=>{$$(".opt",r).forEach(x=>{const b=x.dataset.b=="1";x.classList.remove("on");if(b==e.answer)x.classList.add("good");else if(b==v)x.classList.add("wrong")});return{ok:v===e.answer,sol:e.answer?"True":"False"}}},
  type(e,r,ready){r.innerHTML=`<input class="ans" aria-label="Your answer" placeholder="${e.numeric?"Number or fraction":"Your answer"}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">`;const i=$("input",r);i.oninput=()=>ready(i.value.trim());
    return()=>{const v=i.value,ok=e.accept.some(a=>{if(e.numeric){const d=Math.abs(num(v)-num(a));return d<=(e.tolerance||1e-9)}return norm(a)==norm(v)||tight(a)==tight(v)});i.classList.add(ok?"good":"wrong");return{ok,sol:fmt(e.show||e.accept[0])}}},
  bank(e,r,ready){const words=[...e.answers,...(e.extra||[])],q=$("#ex .q");
    const paint=p=>{let n=0;q.innerHTML=fmt(e.q.replace(/___/g,"\u0003")).replace(/\u0003/g,()=>{const i=p[n++];return `<span class="gap">${i==null?"&nbsp;":fmt(words[i])}</span>`})};
    const put=tiles(r,words,e.answers.length,ready,paint);$(".slots",r).hidden=false;
    return()=>({ok:put.every((i,n)=>norm(words[i])==norm(e.answers[n])),sol:e.answers.map(fmt).join(", ")})},
  order(e,r,ready){const put=tiles(r,e.items,e.items.length,ready,null,"seq");return()=>({ok:put.every((i,n)=>e.items[i]==e.items[n]),sol:"<br>"+e.items.map((x,i)=>i+1+". "+fmt(x)).join("<br>")})},
  match(e,r,ready,submit){const L=shuffle(e.pairs.map((_,i)=>i)),R=shuffle(L);let a=null,left=e.pairs.length,err=0;
    r.innerHTML=`<div class="two">${L.map((l,i)=>`<button class="opt" data-l="${l}">${fmt(e.pairs[l][0])}</button><button class="opt" data-r="${R[i]}">${fmt(e.pairs[R[i]][1])}</button>`).join("")}</div>`;
    const b=$$(".opt",r),side=x=>"l"in x.dataset?"l":"r";
    b.forEach(x=>x.onclick=()=>{if(x.dataset.ok)return;if(!a||side(a)==side(x)){b.forEach(y=>y.classList.remove("on"));a=x;x.classList.add("on");return}
      const y=a;a=null;y.classList.remove("on");
      if(x.dataset[side(x)]==y.dataset[side(y)]){[x,y].forEach(z=>{z.classList.add("good","gone");z.dataset.ok=1});beep(660);if(!--left)submit({ok:err<2,sol:e.pairs.map(p=>fmt(p[0])+" → "+fmt(p[1])).join("<br>")})}
      else{err++;beep(220);[x,y].forEach(z=>{z.classList.add("wrong");setTimeout(()=>z.classList.remove("wrong"),450)})}});
    $("#go").hidden=true;return()=>({ok:false})}
};
document.addEventListener("keydown",ev=>{
  if(ev.key=="Escape"&&$(".veil")&&$("[data-x]"))return shut();
  if(!P||$(".veil"))return;const g=$("#go");
  if(ev.key=="Enter"&&g&&!g.disabled&&!g.hidden&&(document.activeElement==document.body||document.activeElement.matches(".ans"))){ev.preventDefault();g.click()}
  else if(/^[1-9]$/.test(ev.key)&&!document.activeElement.matches("input")&&!$("#ex").inert){const b=$$("#ex .opt .key")[ev.key-1];if(b)b.parentNode.click()}
});
function fail(e){$("#app").innerHTML=`<main class="wrap"><div class="card stack"><h1>Couldn’t load the course</h1><p>Open this page from its web address rather than as a local file. If you just published it, wait a minute and reload.</p><p class="mute">${esc(e&&e.message||e)}</p><button class="btn" onclick="location.reload()">Reload</button></div></main>`;console.error(e)}
async function boot(){
  theme();try{SITE=await getJSON("courses.json");document.title=SITE.title;
    const want=SITE.courses.find(c=>c.id==S.course)||SITE.courses[0];if(!want)throw Error("No courses yet");
    await open(want.id);draw();offerLink()}catch(e){fail(e)}
  if("serviceWorker"in navigator&&!window.__DATA__&&location.protocol=="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
}
window.addEventListener("load",boot);
