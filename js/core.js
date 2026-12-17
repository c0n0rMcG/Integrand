/* core: helpers, data, storage, router, shell */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=(p="x")=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fmt1=n=>Number.isFinite(n)?(Math.round(n*10)/10).toString():"–";
const pct=(a,b)=>b>0?Math.round(100*a/b):null;
const today=()=>new Date().toISOString().slice(0,10);
const dayKey=ts=>new Date(ts).toISOString().slice(0,10);
const ago=ts=>{const d=Math.floor((Date.now()-ts)/864e5);return d<=0?"today":d===1?"yesterday":d+" days ago"};
const GRADES=["A*","A","B","C","D","E","U"];
const STATUS=[["none","Not started"],["learning","Learning"],["improve","Needs improvement"],["confident","Confident"],["mastered","Mastered"]];
const DIFFS=[["easy","Easy"],["intermediate","Intermediate"],["difficult","Difficult"],["very","Very difficult"],["exam","Examination-level"]];
const dlabel=k=>(DIFFS.find(d=>d[0]===k)||[0,k])[1];
const ICONS={
 dash:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/></svg>',
 paper:'<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
 spec:'<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
 practice:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
 weak:'<svg viewBox="0 0 24 24"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>',
 prog:'<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/></svg>',
 set:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
 user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
 menu:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
 more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>',
 flag:'<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
 mark:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
 dl:'<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg>',
 full:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
 left:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',right:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
 plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',minus:'<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 collapse:'<svg viewBox="0 0 24 24"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/></svg>'
};
const ic=n=>ICONS[n]||"";

/* ---------- toast / modal ---------- */
function toast(msg,ms=2600){const t=document.createElement("div");t.className="toast";t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),ms)}
function modal(html,onMount){const bg=document.createElement("div");bg.className="modal-bg";bg.innerHTML=`<div class="modal"><button class="modal-x" aria-label="Close" title="Close">&times;</button>${html}</div>`;
  bg.addEventListener("click",e=>{if(e.target===bg)close()});document.body.appendChild(bg);const close=()=>bg.remove();bg.querySelector(".modal-x").onclick=close;const esc_=e=>{if(e.key==="Escape"){close();document.removeEventListener("keydown",esc_)}};document.addEventListener("keydown",esc_);onMount&&onMount(bg.firstChild,close);return close}
function on(root,ev,sel,fn){root.addEventListener(ev,e=>{const t=e.target.closest(sel);if(t&&root.contains(t))fn(e,t)})}

/* ---------- maths typesetting ---------- */
function mathHtml(s){ // escape then light markup; keep $...$ for KaTeX
  s=esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");return s}
async function typeset(el){
  try{await window.__katexReady;}catch(e){}
  if(window.renderMathInElement&&el){try{renderMathInElement(el,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false},{left:"$",right:"$",display:false}],throwOnError:false})}catch(e){}}
}

/* ---------- data (one dataset per subject; D always points at the active one) ---------- */
const D={};const DS={};
function buildData(b,p,s,sp,bank){
  const d={books:b,papers:p,sections:s,spec:sp,bank:bank||[],secById:{},bookByCode:{},paperById:{},pointById:{},topicById:{},topicOfSec:{},pointsOfSec:{}};
  b.forEach(x=>d.bookByCode[x.code]=x);p.forEach(x=>d.paperById[x.id]=x);s.forEach(x=>d.secById[x.id]=x);
  sp.modules.forEach(m=>m.topics.forEach(t=>{t.module=m.code;d.topicById[t.id]=t;t.points.forEach(pt=>{pt.topic=t.id;pt.module=m.code;d.pointById[pt.id]=pt;pt.sections.forEach(sid=>{(d.pointsOfSec[sid]=d.pointsOfSec[sid]||[]).push(pt.id)})})}));
  // topic of section = topic of its first spec ref
  s.forEach(x=>{const pr=x.specRefs[0];const pt=pr?d.pointById[pr.replace(" ","-")]:null;x.topic=pt?pt.topic:null;x.module=pt?pt.module:null;d.topicOfSec[x.id]=x.topic});
  Object.values(d.topicById).forEach(t=>t.sectionIds=[]);
  s.forEach(x=>{if(x.topic)d.topicById[x.topic].sectionIds.push(x.id)});
  d.questions=[];
  p.forEach(pp=>pp.qs.forEach(q=>{q.paperId=pp.id;q.qid=`${pp.id}-Q${q.n}`;q.secIds=[...new Set(q.tags.map(t=>t.sec))];d.questions.push(q)}));
  d.qById={};d.questions.forEach(q=>d.qById[q.qid]=q);
  d.bank.forEach(q=>{q.ai=true;q.bank=true;q.created=0;q.totalMarks=q.parts.reduce((a,p)=>a+p.marks,0);q.specRefs=[...new Set(q.secIds.flatMap(s=>(d.secById[s]||{specRefs:[]}).specRefs))];q.verify={ok:true,bank:true,details:"Pre-written; answers checked when written"}});
  d.secFreq={};d.questions.forEach(q=>q.secIds.forEach(id=>d.secFreq[id]=(d.secFreq[id]||0)+1));
  d.topicFreq={};d.questions.forEach(q=>{[...new Set(q.secIds.map(i=>d.topicOfSec[i]))].forEach(t=>{if(t)d.topicFreq[t]=(d.topicFreq[t]||0)+1})});
  return d;
}
const getJ=(f,opt)=>fetch(`data/${f}.json`).then(r=>{if(!r.ok)throw new Error(f);return r.json()}).catch(e=>{if(opt)return null;throw e});
async function loadData(){
  const [b,p,s,sp]=await Promise.all(["books","papers","sections","spec"].map(n=>getJ(n)));
  const bank=await getJ("bank",1)||[];
  DS.fm=buildData(b,p,s,sp,bank);
  const mmF=await getJ("madas_f",1),mmM=await getJ("madas_m",1),mmX=await getJ("madas_x",1);
  attachMadas(DS.fm,mmF,"fm");
  // Maths dataset is separate; if its files are missing the Maths environment shows the holding page
  const m=await Promise.all(["m_books","m_papers","m_sections","m_spec"].map(n=>getJ(n,1)));
  if(m.every(Boolean)){const mb=await getJ("m_bank",1)||[];DS.maths=buildData(m[0],m[1],m[2],m[3],mb);attachMadas(DS.maths,mmM,"maths")}
  MMX.files=(mmF||mmM||mmX||{files:[]}).files;MMX.f=mmF?mmF.qs:[];MMX.m=mmM?mmM.qs:[];MMX.x=mmX?mmX.qs:[];
  useSubject();
}
/* MadasMaths bank: one list per subject (Maths-only questions never enter the Further list and vice versa) */
const MMX={files:[],f:[],m:[],x:[]};
function madasTierName(t){return ({2:"Warm-up",3:"Exam-level",4:"High-level exam",5:"Above exam-level"})[t]||"Unrated drill"}
function attachMadas(d,mm,sub){
  d.questions.forEach(q=>q._s=sub);d.bank.forEach(q=>q._s=sub);
  d.madasFiles=mm?mm.files:[];d.madas=[];d.madasById={};d.madasFreq={};d.madasTopicFreq={};
  if(!mm)return;
  mm.qs.forEach(r=>{const q={...r,qid:"mm:"+r.i,secIds:r.sec,_s:sub,tier:r.t||null,stars:r.s||"",file:d.madasFiles[r.f],n:r.n};d.madas.push(q);d.madasById[q.qid]=q});
  d.madasReady=d.madas.filter(q=>q.st==="ok");
  d.madasReady.forEach(q=>q.secIds.slice(0,1).forEach(id=>{d.madasFreq[id]=(d.madasFreq[id]||0)+1}));
}
const madasRev=q=>Store.get("madasrev",q.qid)||{};
/* usable in practice: classified and imported, or a held question the reviewer accepted; never anything the student rejected/reported */
const madasUsable=q=>{const r=Store.dd[q._s]&&Store.dd[q._s].madasrev?(Store.dd[q._s].madasrev[q.qid]||{}):{};return r.action==="reject"||r.action==="report"?false:(q.st==="ok"||r.action==="accept")};
let _lastSubj=null;
function useSubject(){const s=Subject.get();const d=DS[s]||DS.fm;
  if(_lastSubj&&_lastSubj!==s){ // switching subject: drop selections that belong to the other subject's data
   try{P.cfg.years=null;P.session=null;P.found=null;P.pathway=null;P.note="";Object.assign(PF,{mod:"",year:"",type:"",topic:"",q:""})}catch(e){}
  }
  _lastSubj=s;Object.keys(D).forEach(k=>delete D[k]);Object.assign(D,d);SIDX=null}
const hasData=()=>!!DS[Subject.get()];
const SC=()=>({fm:{code:"9FM0",board:"Edexcel A Level Further Mathematics (9FM0)",qual:"Further Mathematics",bookTitle:"A Level Further Mathematics",specFile:"Further Maths Spec.pdf",
  paperMods:["CP1","CP2","FS1","FM1"],paperTypes:[["9FM0/01","Paper 1 · Core Pure"],["9FM0/02","Paper 2 · Core Pure"],["9FM0/3B","Paper 3 · Further Statistics 1"],["9FM0/3C","Paper 3 · Further Mechanics 1"]]},
 maths:{code:"9MA0",board:"Edexcel A Level Mathematics (9MA0)",qual:"Mathematics",bookTitle:"A Level Mathematics",specFile:"a-level-l3-mathematics-specification-issue4.pdf",
  paperMods:["P1","P2","S1","M1","P3"],paperTypes:[["9MA0/01","Paper 1 · Pure Mathematics 1"],["9MA0/02","Paper 2 · Pure Mathematics 2"],["9MA0/31","Paper 3 · Statistics"],["9MA0/32","Paper 3 · Mechanics"],["9MA0/03","Paper 3 · Combined (2018)"]]}})[Subject.get()];
const paperLabel=p=>`${p.series} · ${modName(p.module)}`;
const modName=c=>({CP1:"Core Pure 1 (Paper 1)",CP2:"Core Pure 2 (Paper 2)",FS1:"Further Statistics 1",FM1:"Further Mechanics 1",P1:"Pure Mathematics 1 (Paper 1)",P2:"Pure Mathematics 2 (Paper 2)",S1:"Statistics (Paper 3)",M1:"Mechanics (Paper 3)",P3:"Statistics and Mechanics (Paper 3, 2018)"}[c]||c);
const anyD=(k,id)=>D[k]&&D[k][id]?D[k][id]:(DS.fm&&DS.fm[k][id])||(DS.maths&&DS.maths[k][id])||null;
const secName=id=>{const s=anyD("secById",id);return s?`${s.book} ${s.num} ${s.title}`:id};
const modLabel=c=>({CP:"Core Pure",P:"Pure",S:"Statistics",M:"Mechanics"}[c]||c);
const topicName=id=>{const t=anyD("topicById",id);return t?`${modLabel(t.module)} · ${t.name}`:id};
const DSof=q=>(q&&q._s&&DS[q._s])||D;
const qLabel=q=>{const p=DSof(q).paperById[q.paperId];return `${p.series} ${p.code} Q${q.n}`};

/* ---------- storage: artifact db (per signed-in person) with localStorage fallback ---------- */
const LSK="fmrev-v1";
const Store={mode:"local",uid:null,db:null,ready:false,kinds:["topic","attempt","session","weak","aiq","flag","paperlog","mock","rlog","pathway","madasrev"],force:null,meta:{del:{},sk:{}},dd:{fm:{},maths:{}},settings:{},
 // Records are kept per subject: Further Maths in the original collections, Maths in collections prefixed "m_".
 get d(){return this.dd[this.force||Subject.get()]||this.dd.fm},
 _col(sub,k){return sub==="maths"?`m_${k}`:k},
 async init(){
  ["fm","maths"].forEach(sub=>this.kinds.forEach(k=>this.dd[sub][k]={}));
  let local={};try{local=JSON.parse(localStorage.getItem(LSK)||"{}")}catch(e){}
  const lsub=sub=>sub==="maths"?(local.dm||{}):(local.d||{});
  this.meta={del:(local.t&&local.t.del)||{},sk:(local.t&&local.t.sk)||{}};
  try{
   const user=await Promise.race([claude.use("user"),sleep(6000).then(()=>null)]);
   const db=await Promise.race([claude.use("db"),sleep(6000).then(()=>null)]);
   if(user&&db){const id=await user.id();if(id){this.uid=id;this.db=db;this.mode="cloud"}}
  }catch(e){console.warn("db unavailable",e)}
  if(this.mode==="cloud"){
   try{
    const base=`data/users/${this.uid}`;
    const sdoc=await db_get(this.db.doc(`${base}/settings`));this.settings=sdoc||{};
    await Promise.all(["fm","maths"].flatMap(sub=>this.kinds.map(async k=>{const snap=await this.db.collection(`${base}/lists/${this._col(sub,k)}`).get();snap.docs.forEach(d=>{this.dd[sub][k][d.id]=d.data()})})));
    // one-time import of anything saved locally before sign-in worked
    const had=Object.keys(local).length&&!this.settings._imported;
    if(had&&local.d){["fm","maths"].forEach(sub=>this.kinds.forEach(k=>Object.entries(lsub(sub)[k]||{}).forEach(([i,o])=>{if(!this.dd[sub][k][i])this._put(sub,k,i,o)})));if(local.settings&&!Object.keys(this.settings).length)this.saveSettings(local.settings);}
   }catch(e){console.warn("cloud load failed, using local",e);this.mode="local"}
  }
  if(this.mode==="local"){["fm","maths"].forEach(sub=>this.kinds.forEach(k=>this.dd[sub][k]=lsub(sub)[k]||{}));this.settings=local.settings||{}}
  this.ready=true;
 },
 _flush(){if(this.mode!=="local")return;clearTimeout(this._t);this._t=setTimeout(()=>{try{localStorage.setItem(LSK,JSON.stringify({d:this.dd.fm,dm:this.dd.maths,settings:this.settings,t:this.meta}))}catch(e){}if(this.onChange)this.onChange()},200)},
 list(k){return Object.values(this.d[k])},get(k,id){return this.d[k][id]},
 _put(sub,k,id,o){o={...o,id};if(this.mode!=="cloud"){o._u=Date.now();delete this.meta.del[`${sub}/${k}/${id}`]}this.dd[sub][k][id]=o;if(this.mode==="cloud"){this.db.doc(`data/users/${this.uid}/lists/${this._col(sub,k)}/${id}`).set(JSON.parse(JSON.stringify(o))).catch(e=>toast("Could not save: "+(e.message||e)))}else this._flush();return o},
 put(k,id,o){return this._put(this.force||Subject.get(),k,id,o)},
 _del(sub,k,id){delete this.dd[sub][k][id];if(this.mode!=="cloud")this.meta.del[`${sub}/${k}/${id}`]=Date.now();if(this.mode==="cloud"){this.db.doc(`data/users/${this.uid}/lists/${this._col(sub,k)}/${id}`).delete().catch(()=>{})}else this._flush()},
 del(k,id){this._del(this.force||Subject.get(),k,id)},
 saveSettings(patch){this.settings={...this.settings,...patch};if(this.mode!=="cloud"){const n=Date.now();Object.keys(patch).forEach(k=>this.meta.sk[k]=n)}if(this.mode==="cloud"){clearTimeout(this._st);this._st=setTimeout(()=>this.db.doc(`data/users/${this.uid}/settings`).set(JSON.parse(JSON.stringify({...this.settings,_imported:true}))).catch(e=>toast("Could not save settings")),400)}else this._flush()},
 async wipe(){for(const sub of ["fm","maths"])for(const k of this.kinds){for(const id of Object.keys(this.dd[sub][k]))this._del(sub,k,id)}this.settings={};if(this.mode==="cloud"){await this.db.doc(`data/users/${this.uid}/settings`).delete().catch(()=>{})}else{this.meta.sk={_wipe:Date.now()};this._flush()}}
};
async function db_get(ref){const s=await ref.get();return s.exists?s.data():null}
const gradesOf=()=>Store.settings[Subject.get()==="maths"?"grades_m":"grades"]||{};
const gradesKey=()=>Subject.get()==="maths"?"grades_m":"grades";
const Cfg=()=>({thresholds:{ "A*":80,A:70,B:60,C:50,D:40,E:30},...Store.settings});

/* ---------- derived performance ---------- */
const Perf={
 attempts(){return Store.list("attempt").filter(a=>!a.hidden).sort((a,b)=>a.ts-b.ts)},
 bySection(){const m={};this.attempts().forEach(a=>{(a.secIds||[]).forEach(id=>{const o=m[id]=m[id]||{got:0,max:0,n:0,last:0,wrong:0,times:[],mistakes:{},recent:[]};o.got+=a.got;o.max+=a.max;o.n++;o.last=Math.max(o.last,a.ts);if(a.max&&a.got/a.max<0.5)o.wrong++;if(a.timeSec)o.times.push(a.timeSec/Math.max(1,a.max));(a.mistakes||[]).forEach(x=>o.mistakes[x]=(o.mistakes[x]||0)+1);o.recent.push({ts:a.ts,p:a.max?a.got/a.max:0})})});return m},
 byTopic(){const sec=this.bySection();const m={};Object.entries(sec).forEach(([id,o])=>{const t=D.topicOfSec[id];if(!t)return;const x=m[t]=m[t]||{got:0,max:0,n:0,last:0,wrong:0,mistakes:{},recent:[]};/* attempt counted once per topic via attempts below */});
   this.attempts().forEach(a=>{const ts=[...new Set((a.secIds||[]).map(i=>D.topicOfSec[i]).filter(Boolean))];ts.forEach(t=>{const x=m[t]=m[t]||{got:0,max:0,n:0,last:0,wrong:0,mistakes:{},recent:[]};x.got+=a.got;x.max+=a.max;x.n++;x.last=Math.max(x.last,a.ts);if(a.max&&a.got/a.max<0.5)x.wrong++;(a.mistakes||[]).forEach(k=>x.mistakes[k]=(x.mistakes[k]||0)+1);x.recent.push({ts:a.ts,p:a.max?a.got/a.max:0})})});return m},
 overall(){let g=0,m=0;this.attempts().forEach(a=>{g+=a.got;m+=a.max});return {got:g,max:m,p:pct(g,m)}},
 topicStatus(topicId){const t=D.topicById[topicId];const ids=t.sectionIds;const c={none:0,learning:0,improve:0,confident:0,mastered:0};ids.forEach(i=>{const s=Store.get("topic",i);c[(s&&s.status)||"none"]++});return {c,n:ids.length}},
 secStatus(id){const s=Store.get("topic",id);return (s&&s.status)||"none"},
 secConf(id){const s=Store.get("topic",id);return s&&s.conf?s.conf:null},
 revisionMinutes(){let m=0;Store.list("attempt").forEach(a=>{m+=(a.timeSec||0)/60});Store.list("rlog").forEach(r=>m+=r.minutes||0);return Math.round(m)},
 weekly(weeks=8){const out=[];const now=new Date();const monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
   for(let w=weeks-1;w>=0;w--){const s=new Date(monday);s.setDate(s.getDate()-7*w);const e=new Date(s);e.setDate(e.getDate()+7);out.push({label:s.toLocaleDateString("en-GB",{day:"numeric",month:"short"}),s:+s,e:+e,min:0,q:0})}
   Store.list("attempt").forEach(a=>{const w=out.find(x=>a.ts>=x.s&&a.ts<x.e);if(w){w.min+=(a.timeSec||0)/60;w.q++}});Store.list("rlog").forEach(r=>{const w=out.find(x=>r.ts>=x.s&&r.ts<x.e);if(w)w.min+=r.minutes||0});return out}
};

/* ---------- router & shell ---------- */
const Views={};
const NAVC=new Proxy({},{get:()=>"var(--green)"});
const NAV=[["dashboard","Dashboard","dash"],["library","Textbook Library","book"],["practicehub","Practice","practice",1],["materials","Exam Materials","paper"],["weaknesses","Progress","weak",1],["preferences","Settings","set"],["account","Account","user"]];
let cur={view:null,arg:null};
const leave=[];function onLeave(fn){leave.push(fn)}
function parseHash(){const h=(location.hash||"").replace(/^#/,"");if(!h)return {view:"home",arg:null};const i=h.indexOf("-");return i<0?{view:h,arg:null}:{view:h.slice(0,i),arg:h.slice(i+1)}}
function go(view,arg){const h="#"+view+(arg?"-"+arg:"");if(location.hash===h)route();else location.hash=h}
function viewOf(v){const h=typeof hubOf==="function"&&hubOf(v);return h||({book:"library",search:"dashboard"})[v]||v}
const NAVVIEWS=["practicehub","materials","dashboard","library","papers","bank","random","spec","practice","weaknesses","progress","preferences","book","paper","topic","search"];
async function route(){
  while(leave.length)try{leave.pop()()}catch(e){console.warn(e)}
  const {view,arg}=parseHash();const v=Views[view]?view:"dashboard";cur={view:v,arg};
  document.body.dataset.subject=Subject.get();Theme.apply();document.body.classList.toggle("is-home",v==="home");
  $$("#subjsw button").forEach(b=>b.classList.toggle("on",b.dataset.s===Subject.get()));$$("#subjsw button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===Subject.get()));
  $$("#nav2 a").forEach(a=>{const o=a.dataset.v===viewOf(v);a.classList.toggle("on",o);if(o)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  $("#sres").classList.add("hide");
  const c=$("#content");c.style.animation="none";void c.offsetWidth;c.style.animation="";
  c.innerHTML='<div class="mute"><span class="spin"></span> Loading…</div>';
  window.scrollTo(0,0);
  try{useSubject();await ((!hasData()&&NAVVIEWS.includes(v))?Views.mathsPending:Views[v])(c,arg)}catch(e){console.error(e);c.innerHTML=`<div class="note bad"><b>Something went wrong showing this page.</b><br>${esc(e.message||e)}</div>`}
  if(typeof subtabs==="function")subtabs(v);typeset(c);
}
function shell(){
  const nav=NAV.map(([v,l])=>`<a href="#${v}" data-v="${v}">${l}</a>`).join("");
  $("#app").innerHTML=`<div id="main"><header id="hdr"><a class="hd-brand" href="#home" title="Integrand home"><img src="img/logo.png" alt="Integrand"></a>
   <div class="hd-center"><div id="subjsw" class="subjsw" role="group" aria-label="Subject"><button data-s="maths" aria-pressed="false">Mathematics</button><button data-s="fm" aria-pressed="false">Further Mathematics</button></div>
   <nav id="nav2" class="nav2" aria-label="Main">${nav}</nav></div>
   <div class="hd-right"><div id="gsearch">${ic("search")}<input id="gq" type="search" placeholder="Search…" aria-label="Search textbooks, topics, spec points, past questions and mark schemes" autocomplete="off"><div id="sres" class="hide"></div></div><span class="pill ${Store.mode==="cloud"?"g":"w"}" id="syncpill" role="link" tabindex="0" title="${Store.mode==="cloud"?"Your progress is saved to your account":"Not signed in: progress is saved only in this browser"}">${Store.mode==="cloud"?"Saved to account":"Saved in this browser"}</span><span id="acct"></span></div></header><div id="gtabs"></div><main id="content"></main></div>`;
  const sp=$("#syncpill");sp.onclick=()=>go("account");sp.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go("account")}};
  // switching subject keeps you on the same tab; pages that belong to one subject's content go to that tab's start page
  $("#subjsw").onclick=e=>{const b=e.target.closest("button");if(!b)return;const was=Subject.get();Subject.set(b.dataset.s);
   if(was===b.dataset.s)return;
   const to=({book:"library",paper:"papers",topic:"spec"})[cur.view]||cur.view;
   if(cur.view==="home"||!Views[to])go("dashboard");else if(to!==cur.view||cur.arg)go(to);else route()};
  initSearch();if(window.Sync)Sync.ui();
}
window.addEventListener("hashchange",()=>{$$(".moresheet").forEach(x=>x.remove());route()});

/* ---------- global search ---------- */
let SIDX=null;
function buildSearchIndex(){
  const rows=[];
  D.books.forEach(b=>{b.items.forEach(i=>{if(i.kind==="other"&&!/exercise|practice|appendix/i.test(i.title))return;rows.push({g:i.kind==="chapter"?"Textbook chapters":"Textbook sections",ti:i.title.toLowerCase(),t:`${b.code} ${i.num?i.num+" ":""}${i.title}`,s:`${b.module}${i.printed?" · p."+i.printed:""}`,go:["book",`${b.code}-${i.pdf}`]})})});
  // chapters of the other subject too (e.g. Vectors in Pure 1, Pure 2 and Core Pure 1), tagged so a click switches subject
  Object.keys(DS).filter(s=>s!==Subject.get()&&DS[s]&&DS[s].books).forEach(s=>DS[s].books.forEach(b=>b.items.forEach(i=>{if(i.kind!=="chapter")return;
    rows.push({g:"Textbook chapters",o:1,ti:i.title.toLowerCase(),t:`${b.code} ${i.num?i.num+" ":""}${i.title}`,s:`${(SUBJ[s]||{}).short||s} · ${b.module}${i.printed?" · p."+i.printed:""}`,go:["book",`${b.code}-${i.pdf}`],sub:s})})));
  D.spec.modules.forEach(m=>m.topics.forEach(t=>{rows.push({g:"Topics",t:`${m.name} · ${t.name}`,s:`${t.points.length} specification points`,go:["topic",t.id]});t.points.forEach(p=>rows.push({g:"Specification points",t:`${p.ref}  ${p.content}`,s:t.name,go:["topic",t.id],x:p.guidance}))}));
  D.sections.forEach(s=>rows.push({g:"Topics",t:`${s.book} ${s.num} ${s.title}`,s:`Subtopic · ${s.chapter}`,go:["topic",s.topic],x:s.specRefs.join(" ")}));
  D.papers.forEach(p=>{rows.push({g:"Mark schemes",t:`Mark scheme · ${p.series} ${p.code} ${modName(p.module)}`,s:p.ms,go:["paper",p.id+"-ms"]});
    p.qs.forEach(q=>{const secs=q.tags.map(t=>D.secById[t.sec].title).filter((v,i,a)=>a.indexOf(v)===i).join("; ");const r=`${p.series} ${p.code} Q${q.n} (${q.marks} marks)`;rows.push({g:"Past paper questions",t:r,s:secs,go:["paper",`${p.id}-q${q.n}`],x:p.module+" "+p.year+" question "+q.n});rows.push({g:"Mark schemes",t:`Mark scheme for ${r}`,s:secs,go:["paper",`${p.id}-q${q.n}`],x:""})})});
  SIDX=rows.map(r=>({...r,k:(r.t+" "+(r.s||"")+" "+(r.x||"")).toLowerCase()}));
}
function searchRows(q,limit=40){
  if(!SIDX)buildSearchIndex();const toks=q.toLowerCase().split(/\s+/).filter(Boolean);if(!toks.length)return [];
  const out=[];for(const r of SIDX){let sc=0;for(const t of toks){const i=r.k.indexOf(t);if(i<0){sc=-1;break}sc+=(r.t.toLowerCase().includes(t)?3:1)+(i===0?1:0)}
    if(sc>0){if(r.ti){const w=q.toLowerCase().trim();if(r.ti===w)sc+=8;else if(r.ti.startsWith(w))sc+=4}out.push([sc,r])}}
  out.sort((a,b)=>(b[0]-(b[1].o?.5:0))-(a[0]-(a[1].o?.5:0)));return out.slice(0,limit).map(x=>x[1]);
}
function initSearch(){
  const inp=$("#gq"),box=$("#sres");let t;
  inp.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(()=>{const q=inp.value.trim();if(q.length<2){box.classList.add("hide");return}
    const rows=searchRows(q,400);const groups={};rows.forEach(r=>{(groups[r.g]=groups[r.g]||[]).push(r)});
    const order=["Textbook chapters","Textbook sections","Topics","Specification points","Past paper questions","Mark schemes"],cap={"Textbook chapters":12};
    box.innerHTML=rows.length?order.filter(g=>groups[g]).map(g=>`<div class="grp">${g}</div>`+groups[g].slice(0,cap[g]||6).map(r=>`<a href="#${r.go[0]}-${esc(r.go[1])}"${r.sub?` data-sub="${r.sub}"`:""}><div class="small b">${esc(r.t.length>110?r.t.slice(0,110)+"…":r.t)}</div><div class="xs mute">${esc(r.s||"")}</div></a>`).join("")).join(""):`<div class="grp">No results for “${esc(q)}”</div>`;
    box.classList.remove("hide")},120)});
  document.addEventListener("click",e=>{if(!e.target.closest("#gsearch"))box.classList.add("hide")});
  inp.addEventListener("focus",()=>{if(inp.value.trim().length>=2)box.classList.remove("hide")});
  box.addEventListener("click",e=>{const a=e.target.closest("a[data-sub]");if(a){e.preventDefault();const bt=$(`#subjsw button[data-s="${a.dataset.sub}"]`);bt&&bt.click();location.hash=a.getAttribute("href")}box.classList.add("hide");inp.blur()});
}
