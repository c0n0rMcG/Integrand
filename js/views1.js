/* views: dashboard, textbook library, past papers, specification & topic pages */
const UI={
 bar(p,cls=""){return `<div class="bar ${cls}"><i style="width:${Math.max(0,Math.min(100,p||0))}%"></i></div>`},
 perfCls(p){return p>=70?"":p>=50?"w":"r"},
 vbars(items,fmt=v=>Math.round(v)){const max=Math.max(1,...items.map(i=>i.v));return `<div style="display:flex;gap:8px;align-items:flex-end;height:120px">${items.map(i=>`<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0"><div class="xs mute">${i.v?fmt(i.v):""}</div><div style="width:100%;max-width:38px;height:${Math.max(2,i.v/max*86)}px;background:${i.v?"var(--green)":"var(--line)"};border-radius:6px 6px 2px 2px"></div><div class="xs mute" style="white-space:nowrap">${esc(i.label)}</div></div>`).join("")}</div>`},
 line(pts,{h=150,w=520,yMax=100}={}){ // pts [{x:label,y:0-100}]
  if(pts.length<2)return `<div class="empty small">Need at least two data points.</div>`;const pad=26,W=w,H=h;const xs=i=>pad+i*(W-pad-8)/(pts.length-1),ys=v=>H-18-(v/yMax)*(H-30);
  const path=pts.map((p,i)=>`${i?"L":"M"}${xs(i).toFixed(1)},${ys(p.y).toFixed(1)}`).join(" ");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">${[0,50,100].map(g=>`<line x1="${pad}" x2="${W-4}" y1="${ys(g)}" y2="${ys(g)}" style="stroke:var(--line)"/><text x="2" y="${ys(g)+4}">${g}%</text>`).join("")}<path d="${path}" fill="none" style="stroke:var(--green)" stroke-width="2.2" stroke-linejoin="round"/>${pts.map((p,i)=>`<circle cx="${xs(i)}" cy="${ys(p.y)}" r="3.2" style="fill:var(--surface);stroke:var(--green)" stroke-width="2"/>`).join("")}<text x="${pad}" y="${H-2}">${esc(pts[0].x)}</text><text x="${W-4}" y="${H-2}" text-anchor="end">${esc(pts[pts.length-1].x)}</text></svg>`},
 statusSelect(secId,cls=""){const s=Perf.secStatus(secId);return `<select data-status="${secId}" class="${cls}">${STATUS.map(([k,l])=>`<option value="${k}" ${k===s?"selected":""}>${l}</option>`).join("")}</select>`},
 dot(secId){return `<span class="stat-dot s${Math.max(0,STATUS.findIndex(x=>x[0]===Perf.secStatus(secId)))}" title="${esc(STATUS.find(x=>x[0]===Perf.secStatus(secId))[1])}"></span>`}
};
function setStatus(secId,status){const o=Store.get("topic",secId)||{};Store.put("topic",secId,{...o,status,updated:Date.now()})}
function setConf(secId,conf){const o=Store.get("topic",secId)||{};Store.put("topic",secId,{...o,conf:+conf||null,updated:Date.now()})}
function bindStatus(root,after){on(root,"change","[data-status]",(e,t)=>{setStatus(t.dataset.status,t.value);after&&after()})}


/* ===================== DASHBOARD ===================== */
Views.dashboard=async c=>{
  const st=Store.settings,gr=gradesOf();const ov=Perf.overall();const est=Engine.estimate();
  const secs=D.sections;const covered=secs.filter(s=>Perf.secStatus(s.id)!=="none").length;const mastered=secs.filter(s=>Perf.secStatus(s.id)==="mastered").length;
  const logs=Store.list("paperlog").filter(x=>x.max);const avgPaper=logs.length?Math.round(logs.reduce((a,x)=>a+x.got/x.max,0)/logs.length*100):null;
  const mocks=Store.list("mock").sort((a,b)=>(b.date||"").localeCompare(a.date||""));const m=mocks[0];
  const mins=Perf.revisionMinutes();const wk=Perf.weekly(8);
  const gsel=k=>`<select data-grade="${k}" style="font-size:22px;font-weight:700;color:var(--green);border:0;padding:0 4px;background:transparent;cursor:pointer"><option value="">–</option>${GRADES.map(g=>`<option ${gr[k]===g?"selected":""}>${g}</option>`).join("")}</select>`;
  const rec=Engine.recommend();
  c.innerHTML=`<div class="dash"><div class="hero page-h"><img src="img/logo.png" alt="Integrand"><p>${SC().board}. Everything here is calculated from what you record. Nothing is pre-filled.</p></div>
  <div class="grid g4 keep2" style="margin-bottom:16px">
   <div class="card stat"><span class="l">Current working grade</span>${gsel("working")}<span class="xs mute">Your own assessment</span></div>
   <div class="card stat"><span class="l">Target grade</span>${gsel("target")}<span class="xs mute">What you're aiming for</span></div>
   <div class="card stat"><span class="l">Predicted grade</span>${gsel("predicted")}<span class="xs mute">Enter your teacher's/own prediction. ${est?`Indicative estimate from your records: <b>${est.grade}</b> (${est.p}%) — not an official prediction.`:"No indicative estimate yet (log a past paper or practise first)."}</span></div>
   <div class="card stat"><span class="l">Latest mock result</span>${m?`<span class="v">${m.max?Math.round(100*m.got/m.max)+"%":"–"}${m.grade?` <span class="pill g">${esc(m.grade)}</span>`:""}</span><span class="xs mute">${esc(m.name||"Mock")} · ${esc(m.date||"")} · ${m.got}/${m.max}</span>`:`<span class="mute small">None recorded</span>`}<button class="btn sec sm" data-act="mock" style="align-self:flex-start;margin-top:6px">${m?"Add another":"Add mock result"}</button></div>
  </div>
  <div class="grid g3" style="margin-bottom:16px">
   <div class="card"><h3>Specification covered</h3><div class="stat"><span class="v">${pct(covered,secs.length)}%</span><span class="l">${covered} of ${secs.length} textbook subtopics started</span></div><div style="margin-top:8px">${UI.bar(pct(covered,secs.length))}</div><div class="xs mute" style="margin-top:6px">“Covered” = marked anything other than Not started.</div></div>
   <div class="card"><h3>Topics mastered</h3><div class="stat"><span class="v">${mastered}</span><span class="l">of ${secs.length} subtopics marked Mastered</span></div><div style="margin-top:8px">${UI.bar(pct(mastered,secs.length))}</div></div>
   <div class="card"><h3>Past papers</h3><div class="row gap16"><div class="stat"><span class="v">${logs.length}</span><span class="l">completed (logged)</span></div><div class="stat"><span class="v">${avgPaper==null?"–":avgPaper+"%"}</span><span class="l">average score</span></div></div><div class="xs mute" style="margin-top:6px">Log scores on the Past Papers page.</div></div>
  </div>
  <div class="grid g2" style="margin-bottom:16px">
   <div class="card"><div class="row"><h3>Weekly revision activity</h3><span class="sp"></span><span class="small mute">Total revision time: <b>${Math.floor(mins/60)}h ${mins%60}m</b></span></div><div style="margin-top:14px">${UI.vbars(wk.map(w=>({v:w.min,label:w.label})),v=>Math.round(v)+"m")}</div><div class="xs mute" style="margin-top:8px">Minutes per week: practice time on questions you complete, plus reading time in the textbook reader and anything you log manually. <a href="#" data-act="logtime">Log revision time</a></div></div>
   <div class="card"><h3>Overall practice accuracy</h3>${ov.max?`<div class="stat"><span class="v">${ov.p}%</span><span class="l">${ov.got}/${ov.max} marks across ${Perf.attempts().length} questions</span></div>${UI.bar(ov.p,UI.perfCls(ov.p))}`:`<div class="empty small" style="margin-top:8px">No practice recorded yet. <a href="#practice">Start a practice session</a>.</div>`}</div>
  </div>
  <h2 style="margin:22px 0 12px">Recommended next steps</h2>
  <div id="recs" class="grid gauto">${rec.length?rec.map((r,i)=>`<div class="card"><span class="pill ${r.type==="Weak topic"?"r":r.type==="Past paper"?"g":"w"}">${r.type}</span><h3 style="margin:8px 0 4px">${esc(r.title)}</h3><p class="small mute">${esc(r.why)}</p><button class="btn sec sm" data-rec="${i}">${esc(r.action[0])}</button></div>`).join(""):`<div class="empty" style="grid-column:1/-1">Recommendations appear once you have something recorded. To begin: mark how confident you are on each topic in the <a href="#spec">Specification</a>, or run a first <a href="#practice">practice session</a>.</div>`}</div></div>`;
  on(c,"change","[data-grade]",(e,t)=>{Store.saveSettings({[gradesKey()]:{...gradesOf(),[t.dataset.grade]:t.value}});toast("Saved")});
  on(c,"click","[data-rec]",(e,t)=>rec[+t.dataset.rec].action[1]());
  on(c,"click","[data-act]",(e,t)=>{e.preventDefault();if(t.dataset.act==="mock")mockModal();else if(t.dataset.act==="logtime")timeModal()});
  function mockModal(){modal(`<h3>Add mock result</h3><div class="col" style="margin-top:12px"><input type="text" id="mn" placeholder="Name (e.g. Paper 1 mock)"><input type="text" id="md" value="${today()}"><div class="row"><input type="number" id="mg" placeholder="Marks" style="width:100px"><span>/</span><input type="number" id="mx" value="75" style="width:100px"></div><select id="mgr"><option value="">Grade awarded (optional)</option>${GRADES.map(g=>`<option>${g}</option>`).join("")}</select><div class="row"><span class="sp"></span><button class="btn" id="ms">Save</button></div></div>`,(m,close)=>{$("#ms",m).onclick=()=>{const got=+$("#mg",m).value,max=+$("#mx",m).value;if(!(max>0)||got<0||got>max){toast("Check the marks");return}Store.put("mock",uid("m_"),{name:$("#mn",m).value,date:$("#md",m).value,got,max,grade:$("#mgr",m).value});close();route()}})}
  function timeModal(){modal(`<h3>Log revision time</h3><p class="small mute">For revision away from this site (e.g. paper-and-pen work).</p><div class="col"><input type="number" id="lm" placeholder="Minutes"><input type="text" id="ln" placeholder="What did you revise? (optional)"><div class="row"><span class="sp"></span><button class="btn" id="ls">Save</button></div></div>`,(m,close)=>{$("#ls",m).onclick=()=>{const v=+$("#lm",m).value;if(!(v>0))return;Store.put("rlog",uid("r_"),{ts:Date.now(),minutes:v,kind:"manual",note:$("#ln",m).value});close();route()}})}
};

/* ===================== TEXTBOOK LIBRARY ===================== */
const COVER={CP1:"var(--green)",CP2:"var(--green-d)",FM1:"var(--green)",FS1:"var(--green-d)",PY1:"var(--green)",PY2:"var(--green-d)",AY1:"var(--green)",AY2:"var(--green-d)"};
function bookCover(b){return `<img class="coverimg" src="img/covers/${b.code}.jpg" alt="Cover of ${esc(b.title)}" loading="lazy">`}
Views.library=async c=>{
  const cnt=b=>D.sections.filter(s=>s.book===b.code).length;
  c.innerHTML=`<div class="page-h"><div><h1>Textbook Library</h1><p>Pearson Edexcel textbooks.</p></div></div>
  <div class="shelf">${D.books.map(b=>`<div class="bk" tabindex="0">${bookCover(b)}<div class="bk-info"><span class="pill g">${esc(b.module)}</span><h3>${esc(b.title.replace(/^Edexcel (AS and )?A level (Further )?Mathematics: /,""))}</h3><p class="small">${esc(b.description)}</p><div class="xs">${b.pages} pages · ${cnt(b)} indexed sections · ${b.searchable?"Searchable text":"Scanned images (no text search)"}</div><div class="row wrap gap6" style="margin-top:8px"><a class="btn sm" href="#book-${b.code}">Open PDF</a><button class="btn sec sm" data-dl="${b.code}">${ic("dl")}Download</button></div></div></div>`).join("")}</div>`;
  on(c,"click","[data-dl]",(e,t)=>{const b=D.bookByCode[t.dataset.dl];PDFX.download(b.file).catch(err=>toast("Download isn't available here: "+(err.message||err)))});
};
Views.book=async (c,arg)=>{
  const [code,pgS]=(arg||"CP1").split("-");const b=D.bookByCode[code]||D.books[0];
  const reading=(Store.settings.reading||{});let start=+pgS||reading[b.code]||(b.offset?b.offset+1:1);
  const secOf=Object.fromEntries(D.sections.filter(s=>s.book===b.code).map(s=>[s.num,s]));
  c.innerHTML=`<div class="page-h"><div><a href="#library" class="small">← Library</a><h1>${esc(b.module)}</h1><p>${esc(b.title)}</p></div><span class="sp"></span></div>
  <div class="split" style="align-items:flex-start"><div style="flex:3;min-width:0" id="vh"></div>
  <div class="card" style="flex:1;max-height:78vh;overflow:auto;min-width:240px"><h4 style="margin-bottom:8px">Contents</h4><div class="xs mute" style="margin-bottom:8px">Click to jump. ${b.offset?`Printed page numbers are shown; the PDF has about ${b.offset} extra front-matter pages.`:""}</div>${b.items.map(i=>i.kind==="chapter"?`<div class="b small" style="margin-top:10px"><a href="#" data-p="${i.pdf}" style="color:var(--ink)">Ch ${i.num} ${esc(i.title)}</a></div>`:i.kind==="section"?`<div class="row small" style="padding:2px 0 2px 10px;gap:6px">${UI.dot(i.id)}<a href="#" data-p="${i.pdf}" style="flex:1">${i.num} ${esc(i.title)}</a>${secOf[i.num]&&secOf[i.num].refs.length?`<a href="#topic-${secOf[i.num].topic}" class="xs mute" title="${secOf[i.num].refs.length} past-paper questions">${secOf[i.num].refs.length}Q</a>`:""}</div>`:`<div class="small mute" style="padding:2px 0 2px 10px"><a href="#" data-p="${i.pdf}" class="mute">${esc(i.title)}</a></div>`).join("")}</div></div>`;
  let t0=Date.now(),ticks=0;const iv=setInterval(()=>{if(!document.hidden)ticks+=5},5000);
  const v=mountViewer($("#vh",c),{file:b.file,page:start,searchable:b.searchable,onPage:p=>{Store.saveSettings({reading:{...(Store.settings.reading||{}),[b.code]:p}})}});
  onLeave(()=>{clearInterval(iv);v.destroy();const min=Math.round(ticks/60*10)/10;if(min>=0.5)Store.put("rlog",uid("r_"),{ts:Date.now(),minutes:min,kind:"reading",book:b.code})});
  on(c,"click","[data-p]",(e,t)=>{e.preventDefault();v.goto(+t.dataset.p);window.scrollTo({top:0,behavior:"smooth"})});
};

/* ===================== PAST PAPERS ===================== */
const PF={mod:"",year:"",type:"",topic:"",q:""};
function pairPill(p){return p.status==="verified"?`<span class="pill g" title="Every question's mark total in the mark scheme equals the question paper's, in the same order">Linked · verified</span>`:p.status==="needs-review"?`<span class="pill w" title="${esc(p.note)}">Linked · some pages need review</span>`:p.status==="verified-order"?`<span class="pill w" title="${esc(p.note)}">Linked · 1 printed total differs</span>`:`<span class="pill r">Unverified</span>`}
Views.papers=async c=>{
  const years=[...new Set(D.papers.map(p=>p.year))].sort();
  const topics=Object.values(D.topicById);
  const render=()=>{
    let rows=D.papers.filter(p=>(!PF.mod||p.module===PF.mod)&&(!PF.year||p.year==PF.year)&&(!PF.type||p.code===PF.type));
    if(PF.topic)rows=rows.filter(p=>p.qs.some(q=>q.secIds.some(s=>D.topicOfSec[s]===PF.topic)));
    if(PF.q){const t=PF.q.toLowerCase();rows=rows.filter(p=>(p.series+" "+p.code+" "+modName(p.module)+" "+p.qp+" "+p.ms).toLowerCase().includes(t))}
    rows.sort((a,b)=>b.year-a.year||a.module.localeCompare(b.module));
    const done=Object.fromEntries(Store.list("paperlog").map(x=>[x.paperId,x]));
    let tq="";
    if(PF.topic){const qs=D.questions.filter(q=>q.secIds.some(s=>D.topicOfSec[s]===PF.topic)&&rows.includes(D.paperById[q.paperId]));
      tq=`<h3 style="margin:22px 0 8px">${qs.length} questions on “${esc(D.topicById[PF.topic].name)}”</h3><div class="card" style="padding:6px 14px"><table class="t"><thead><tr><th>Question</th><th>Marks</th><th>Subtopics tagged</th><th></th></tr></thead><tbody>${qs.sort((a,b)=>D.paperById[b.paperId].year-D.paperById[a.paperId].year).map(q=>`<tr><td><b>${esc(qLabel(q))}</b></td><td>${q.marks}</td><td class="small">${q.tags.filter(t=>D.topicOfSec[t.sec]===PF.topic).map(t=>`${esc(secName(t.sec))}${t.part?` <span class="mute">(${esc(t.part)})</span>`:""}`).join("<br>")}</td><td class="right"><a class="btn sec sm" href="#paper-${q.paperId}-q${q.n}">Question + mark scheme</a></td></tr>`).join("")}</tbody></table></div><p class="xs mute">Topic tags come from your topic tracker (textbook section ↔ past-paper question); “Best guess” mappings are in your tracker, not hidden here. Tags are at question level; the bracketed part shows which part(s) matched.</p>`}
    $("#plist",c).innerHTML=`<div class="card" style="padding:6px 14px"><table class="t"><thead><tr><th>Paper</th><th>Series</th><th>Code</th><th>Marks</th><th>Mark scheme</th><th>My result</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr><td><b>${esc(modName(p.module))}</b></td><td>${esc(p.series)}${Subject.get()==="fm"&&(p.year===2020||p.year===2021)?`<div class="xs mute">${p.year===2020?"Mark scheme titled October 2020; paper cover shows "+esc(p.printedDate||"its original date"):"Mark scheme titled November 2021"}</div>`:""}</td><td class="small">${p.code}</td><td>${p.totalMarks}</td><td>${pairPill(p)}</td><td>${done[p.id]?`<b>${done[p.id].got}/${done[p.id].max}</b>`:`<span class="mute small">–</span>`}</td><td class="right" style="white-space:nowrap"><a class="btn sm" href="#paper-${p.id}">Open</a> <button class="btn ghost sm" data-log="${p.id}">Log score</button></td></tr>`).join("")||`<tr><td colspan="7" class="mute">No papers match.</td></tr>`}</tbody></table></div>${tq}`;
  };
  c.innerHTML=`<div class="page-h"><div><h1>Past Papers</h1><p>${D.papers.length} papers, ${years[0]} – ${years[years.length-1]} (Edexcel ${SC().code}), each linked to its own mark scheme.</p></div></div>
  <div class="card flat" style="margin-bottom:16px"><div class="row wrap">
   <select disabled title="Only Edexcel files are in the project"><option>Edexcel</option></select><select disabled><option>GCE A Level ${SC().qual} (${SC().code})</option></select>
   <select id="fm"><option value="">All modules</option>${SC().paperMods.map(m=>`<option value="${m}" ${PF.mod===m?"selected":""}>${modName(m)}</option>`).join("")}</select>
   <select id="fy"><option value="">All years</option>${years.map(y=>`<option ${PF.year==y?"selected":""}>${y}</option>`).join("")}</select>
   <select id="ft"><option value="">All papers</option>${SC().paperTypes.map(([v,l])=>`<option value="${v}" ${PF.type===v?"selected":""}>${l}</option>`).join("")}</select>
   <select id="fp"><option value="">Any topic</option>${topics.map(t=>`<option value="${t.id}" ${PF.topic===t.id?"selected":""}>${esc(topicName(t.id))}</option>`).join("")}</select>
   <input type="search" id="fq" placeholder="Filter…" value="${esc(PF.q)}" style="width:140px"></div>
   <div class="xs mute" style="margin-top:8px">${Subject.get()==="fm"?"Series: only the summer sitting is in your files for each year, except 2020 (October) and 2021 (November), the sittings the Edexcel papers were taken in. Board: only Edexcel papers are available.":"Series available: June 2018, June 2019, October 2020, October 2021 and June 2022–2025. Nothing is listed for other sittings. Board: only Edexcel papers are available."}</div></div>
  <div id="plist"></div>`;
  const bind=(id,k)=>$(id,c).addEventListener("input",e=>{PF[k]=e.target.value;render()});bind("#fm","mod");bind("#fy","year");bind("#ft","type");bind("#fp","topic");bind("#fq","q");
  on(c,"click","[data-log]",(e,t)=>logModal(t.dataset.log));
  render();
};
function logModal(pid){const p=D.paperById[pid];const old=Store.list("paperlog").filter(x=>x.paperId===pid).sort((a,b)=>b.ts-a.ts)[0];
  modal(`<h3>Log your result</h3><p class="small mute">${esc(p.series)} · ${esc(modName(p.module))} (${p.totalMarks} marks)</p><div class="col"><div class="row"><input type="number" id="lg" placeholder="Your marks" value="${old?old.got:""}" style="width:130px"><span>/ ${p.totalMarks}</span></div><input type="number" id="lt" placeholder="Minutes taken (optional)" value="${old?old.mins||"":""}"><div class="row"><button class="btn ghost" id="ld" ${old?"":"hidden"}>Remove result</button><span class="sp"></span><button class="btn" id="ls">Save</button></div></div>`,(m,close)=>{
    $("#ls",m).onclick=()=>{const got=+$("#lg",m).value;if(!(got>=0&&got<=p.totalMarks)){toast("Marks must be 0–"+p.totalMarks);return}const mins=+$("#lt",m).value||0;const n=old?old.n:Date.now();Store.put("paperlog",pid+"_"+n,{paperId:pid,got,max:p.totalMarks,mins,ts:Date.now(),n,date:today()});if(mins)Store.put("rlog",uid("r_"),{ts:Date.now(),minutes:mins,kind:"paper",paper:pid});close();route()};
    $("#ld",m).onclick=()=>{Store.list("paperlog").filter(x=>x.paperId===pid).forEach(x=>Store.del("paperlog",x.id));close();route()}})}
Views.paper=async (c,arg)=>{
  const m=(arg||"").match(/^(\d{4}-[A-Za-z]+-[A-Z0-9]+|\d{4}-[A-Z0-9]+)(?:-q(\d+)|-(ms))?$/);const p=m&&D.paperById[m[1]];if(!p){c.innerHTML=`<div class="empty">Paper not found. <a href="#papers">Back to Past Papers</a></div>`;return}
  const q=m[2]?p.qs.find(x=>x.n==m[2]):null;let tab=m[3]?"ms":"qp";
  c.innerHTML=`<div class="page-h"><div><a href="#papers" class="small">← Past Papers</a><h1>${esc(p.series)} · ${esc(modName(p.module))}</h1><p>Edexcel ${p.code} · ${p.totalMarks} marks · ${pairPill(p)} ${p.note?`<span class="xs mute">${esc(p.note)}</span>`:""}</p></div><span class="sp"></span><div class="row wrap gap6"><button class="btn ghost sm" data-dl="qp">${ic("dl")}Question paper</button><button class="btn ghost sm" data-dl="ms">${ic("dl")}Mark scheme</button><button class="btn sec sm" id="lg">Log my score</button></div></div>
  <div class="split" style="align-items:flex-start"><div class="card" style="flex:none;width:250px;max-height:78vh;overflow:auto;padding:12px"><h4>Questions</h4>${p.qs.map(x=>`<div style="padding:8px 4px;border-bottom:1px solid var(--line2)"><div class="row"><a href="#" data-q="${x.n}" class="b">Q${x.n}</a><span class="pill o">${x.marks} marks</span></div><div class="xs mute">${[...new Set(x.tags.map(t=>D.secById[t.sec].title))].slice(0,3).map(esc).join("; ")}</div></div>`).join("")}</div>
  <div style="flex:1;min-width:0"><div class="tabs" id="ptabs" style="display:none"><button data-t="qp" class="on">Question paper</button><button data-t="ms">Mark scheme</button></div><div class="split" id="pv" style="align-items:flex-start"><div id="vqp" style="flex:1;min-width:0"><h4 class="small mute" style="margin-bottom:6px">QUESTION PAPER</h4><div id="hqp"></div></div><div id="vms" style="flex:1;min-width:0"><h4 class="small mute" style="margin-bottom:6px">MARK SCHEME</h4><div id="hms"></div></div></div></div></div>`;
  const small=()=>matchMedia("(max-width:1000px)").matches;
  const vq=mountViewer($("#hqp",c),{file:p.qp,page:q?q.qpStart:1,searchable:true});
  const vm=mountViewer($("#hms",c),{file:p.ms,page:q?(q.msStart||1):1,searchable:true});
  const setTab=t=>{tab=t;if(small()){$("#ptabs",c).style.display="flex";$("#vqp",c).classList.toggle("hide",t!=="qp");$("#vms",c).classList.toggle("hide",t!=="ms");$$("#ptabs button",c).forEach(b=>b.classList.toggle("on",b.dataset.t===t))}else{$("#ptabs",c).style.display="none";$("#vqp",c).classList.remove("hide");$("#vms",c).classList.remove("hide")}};
  setTab(tab);window.addEventListener("resize",()=>document.body.contains(c)&&setTab(tab));
  on(c,"click","#ptabs button",(e,t)=>setTab(t.dataset.t));
  on(c,"click","[data-q]",(e,t)=>{e.preventDefault();const x=p.qs.find(z=>z.n==t.dataset.q);vq.goto(x.qpStart);vm.goto(x.msStart||1)});
  on(c,"click","[data-dl]",(e,t)=>PDFX.download(p[t.dataset.dl]).catch(err=>toast("Download isn't available here: "+(err.message||err))));
  $("#lg",c).onclick=()=>logModal(p.id);
  onLeave(()=>{vq.destroy();vm.destroy()});
};

/* ===================== SPECIFICATION ===================== */
Views.spec=async c=>{
  const sp=D.spec;
  c.innerHTML=`<div class="page-h"><div><h1>Specification</h1><p>${esc(sp.board)} → ${esc(sp.qualification)} → Module → Topic → Subtopic → Specification point</p></div></div>
  ${sp.modules.map(m=>`<div class="card" style="margin-bottom:16px"><div class="row wrap"><h2>${esc(m.name)}</h2><span class="pill o">${esc(m.papers)}</span><span class="sp"></span><span class="xs mute">${m.topics.reduce((a,t)=>a+t.points.length,0)} specification points</span></div><div class="grid gauto" style="margin-top:14px">${m.topics.map(t=>{const s=Perf.topicStatus(t.id);const done=s.c.confident+s.c.mastered;return `<a class="card flat" href="#topic-${t.id}" style="color:inherit;text-decoration:none"><div class="xs mute">${modLabel(m.code)} · Topic ${t.num}</div><div class="b">${esc(t.name)}</div><div class="xs mute" style="margin:4px 0 8px">${t.points.length} spec points · ${t.sectionIds.length} subtopics</div>${UI.bar(pct(done,s.n))}<div class="xs mute" style="margin-top:4px">${done}/${s.n} Confident or Mastered</div></a>`}).join("")}</div></div>`).join("")}`;
};
Views.topic=async (c,arg)=>{
  const t=D.topicById[arg];if(!t){c.innerHTML=`<div class="empty">Topic not found. <a href="#spec">Back to Specification</a></div>`;return}
  const m=D.spec.modules.find(x=>x.code===t.module);const secs=t.sectionIds.map(id=>D.secById[id]);
  const bt=Perf.byTopic()[t.id];const bs=Perf.bySection();
  const qs=D.questions.filter(q=>q.secIds.some(s=>D.topicOfSec[s]===t.id));
  const atts=Perf.attempts().filter(a=>(a.secIds||[]).some(s=>D.topicOfSec[s]===t.id));
  const w=Engine.autoWeaknesses().find(x=>x.topicId===t.id);
  const stt=Perf.topicStatus(t.id);
  c.innerHTML=`<div class="page-h"><div><a href="#spec" class="small">← Specification</a><h1>${esc(t.name)}</h1><p>${esc(D.spec.board)} · ${SC().code} · ${esc(m.name)} · Topic ${t.num} · spec points ${esc(t.points[0].ref)}${t.points.length>1?"–"+esc(t.points[t.points.length-1].num):""}</p></div><span class="sp"></span><button class="btn" id="pr">${ic("practice")}Practise this topic</button></div>
  ${w?`<div class="note bad" style="margin-bottom:14px"><b>Flagged as a weakness.</b> ${esc(w.reasons.slice(0,2).join(". "))}.</div>`:""}
  <div class="grid g4 keep2" style="margin-bottom:16px">
   <div class="card stat"><span class="l">Practice accuracy</span><span class="v">${bt?Math.round(100*bt.got/bt.max)+"%":"–"}</span><span class="xs mute">${bt?`${bt.got}/${bt.max} marks`:"No attempts yet"}</span></div>
   <div class="card stat"><span class="l">Questions attempted</span><span class="v">${atts.length}</span><span class="xs mute">${bt&&bt.last?"Last "+ago(bt.last):"–"}</span></div>
   <div class="card stat"><span class="l">Past-paper questions</span><span class="v">${qs.length}</span><span class="xs mute">with mark schemes</span></div>
   <div class="card stat"><span class="l">Subtopic status</span><span class="v">${stt.c.mastered+stt.c.confident}/${stt.n}</span><span class="xs mute">Confident or Mastered</span></div></div>
  <div class="grid g2" style="align-items:start"><div class="col">
   <div class="card"><h3>What the specification says</h3><p class="xs mute">Learning objectives — students need to learn (specification page numbers are in the PDF “${SC().specFile}”).</p>${t.points.map(p=>`<div style="padding:10px 0;border-top:1px solid var(--line2)"><div class="row"><span class="pill g">${esc(p.ref)}</span><span class="sp"></span><a class="xs" href="#" data-spec="${p.specPdf}">Spec page ↗</a></div><div style="margin-top:4px">${esc(p.content)}</div>${p.guidance?`<div class="xs mute" style="margin-top:4px">Guidance: ${esc(p.guidance)}</div>`:""}<div class="xs" style="margin-top:4px">${p.sections.map(s=>`<a href="#" data-sec="${s}">${esc(secName(s))}</a>`).join(" · ")}</div></div>`).join("")}</div>
   <div class="card"><h3>Past paper questions</h3><div class="xs mute">${qs.length} genuine questions tagged to this topic.</div><div style="max-height:360px;overflow:auto;margin-top:8px"><table class="t"><tbody>${qs.sort((a,b)=>D.paperById[b.paperId].year-D.paperById[a.paperId].year).map(q=>`<tr><td><b>${esc(qLabel(q))}</b> <span class="mute small">${q.marks} marks</span></td><td class="right" style="white-space:nowrap"><a class="small" href="#paper-${q.paperId}-q${q.n}">Question</a> · <a class="small" href="#paper-${q.paperId}-q${q.n}">Mark scheme</a></td></tr>`).join("")||`<tr><td class="mute">None tagged.</td></tr>`}</tbody></table></div></div></div>
  <div class="col"><div class="card"><div class="row"><h3>Subtopics (textbook sections)</h3><span class="sp"></span><select id="all"><option value="">Set all…</option>${STATUS.map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div><div id="subs">${secs.map(s=>{const o=bs[s.id];const st=Store.get("topic",s.id)||{};return `<div style="padding:10px 0;border-top:1px solid var(--line2)"><div class="row wrap gap6"><b class="small">${s.book} ${s.num}</b><span style="flex:1;min-width:140px">${esc(s.title)}</span>${UI.statusSelect(s.id)}</div><div class="row wrap gap6 xs" style="margin-top:6px"><span class="mute">Confidence</span>${[1,2,3,4,5].map(n=>`<button class="chip ${st.conf===n?"on":""}" data-conf="${s.id}|${n}">${n}</button>`).join("")}<span class="sp"></span><a href="#book-${s.book}-${s.pdf}">Textbook p.${s.printed!=null?s.printed:D.bookByCode[s.book].offset?s.pdf-D.bookByCode[s.book].offset:s.pdf} ↗</a><span class="mute">${s.refs.length} past Qs</span>${o?`<span class="pill ${o.got/o.max>=.7?"g":o.got/o.max>=.5?"w":"r"}">${Math.round(100*o.got/o.max)}% (${o.n})</span>`:""}</div>${s.flag==="Best guess"?`<div class="xs mute" style="margin-top:2px">Question mapping for this subtopic is partly a best guess.</div>`:""}<textarea data-note="${s.id}" placeholder="Notes…" style="margin-top:6px;min-height:40px">${esc(st.notes||"")}</textarea></div>`}).join("")}</div></div>
   <div class="card"><h3>Practice history</h3>${atts.length?`<table class="t"><thead><tr><th>Date</th><th>Question</th><th>Score</th></tr></thead><tbody>${atts.slice(-12).reverse().map(a=>`<tr><td class="small">${new Date(a.ts).toLocaleDateString("en-GB")}</td><td class="small">${a.src==="past"?esc(a.label):`<span class="pill ai">AI</span> ${esc(a.label||"AI-generated question")}`}</td><td>${a.got}/${a.max}</td></tr>`).join("")}</tbody></table>`:`<div class="empty small">No recorded attempts on this topic yet.</div>`}</div></div></div>`;
  $("#pr",c).onclick=()=>Practice.startFor(t.sectionIds,{});
  bindStatus(c,()=>{});
  on(c,"click","[data-conf]",(e,x)=>{const [id,n]=x.dataset.conf.split("|");const cur=(Store.get("topic",id)||{}).conf;setConf(id,cur==+n?null:n);route()});
  on(c,"change","[data-note]",(e,x)=>{const o=Store.get("topic",x.dataset.note)||{};Store.put("topic",x.dataset.note,{...o,notes:x.value,updated:Date.now()})});
  $("#all",c).onchange=e=>{if(!e.target.value)return;t.sectionIds.forEach(id=>setStatus(id,e.target.value));route()};
  on(c,"click","[data-spec]",(e,x)=>{e.preventDefault();specModal(+x.dataset.spec)});
  on(c,"click","[data-sec]",(e,x)=>{e.preventDefault();const s=D.secById[x.dataset.sec];go("book",`${s.book}-${s.pdf}`)});
};
function specModal(page){modal(`<h3>Specification, PDF page ${page}</h3><div id="sph"></div>`,(m)=>{m.style.maxWidth="900px";m.parentNode.style.alignItems="start";mountViewer($("#sph",m),{file:SC().specFile,page,searchable:false})})}
