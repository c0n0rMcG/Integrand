/* views: weaknesses (+ revision pathway), progress, settings */
function adaptiveDiff(secIds){const bs=Perf.bySection();let g=0,m=0;secIds.forEach(i=>{if(bs[i]){g+=bs[i].got;m+=bs[i].max}});if(!m)return {d:"intermediate",why:"no recorded results on this yet, so starting at Intermediate"};const p=g/m;
  return p<0.4?{d:"easy",why:`you scored ${Math.round(p*100)}% so far, so the pathway starts with foundations`}:p<0.65?{d:"intermediate",why:`you scored ${Math.round(p*100)}% so far`}:p<0.8?{d:"difficult",why:`you scored ${Math.round(p*100)}% so far, so it steps up`}:{d:"very",why:`you scored ${Math.round(p*100)}% so far, so it moves to harder applications`}}
function weakModal(w){
  w=w||{};const sel=new Set(w.secIds||[]);let conf=w.conf||3;
  modal(`<h3>${w.id?"Edit":"Add"} a weakness</h3><div class="col" style="margin-top:10px">
   <div><div class="small b">1 · Search for a topic or subtopic</div><input type="search" id="wq" placeholder="e.g. De Moivre, matrices, Poisson…" style="width:100%"><div id="wl" style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:10px;margin-top:6px;padding:4px 8px"></div></div>
   <div><div class="small b">2 · What exactly do you struggle with?</div><textarea id="wd" placeholder="e.g. Finding the roots of complex numbers using De Moivre's theorem">${esc(w.desc||"")}</textarea></div>
   <div><div class="small b">3 · Confidence</div><div class="row gap6" id="wc">${[1,2,3,4,5].map(n=>`<button class="chip ${n===conf?"on":""}" data-c="${n}" style="min-width:34px;text-align:center">${n}</button>`).join("")}<span class="xs mute">1 = lost, 5 = exam-ready</span></div></div>
   <div><div class="small b">4 · Revision notes</div><textarea id="wn" placeholder="Personal notes…">${esc(w.notes||"")}</textarea></div>
   <div class="row">${w.id?`<button class="btn ghost" id="wdel" style="color:var(--bad)">Remove</button>`:""}<span class="sp"></span><button class="btn" id="wsv">Save</button></div></div>`,(m,close)=>{
    const list=()=>{const q=$("#wq",m).value.toLowerCase();const rows=D.sections.filter(s=>!q||(s.book+" "+s.num+" "+s.title+" "+s.chapter+" "+(D.topicById[s.topic]||{}).name).toLowerCase().includes(q)).slice(0,60);
      $("#wl",m).innerHTML=rows.map(s=>`<label class="opt small" style="padding:3px 0"><input type="checkbox" data-s="${s.id}" ${sel.has(s.id)?"checked":""}>${s.book} ${s.num} ${esc(s.title)}</label>`).join("")||`<div class="mute small">No matches</div>`;
      $$("[data-s]",m).forEach(cb=>cb.onchange=()=>{cb.checked?sel.add(cb.dataset.s):sel.delete(cb.dataset.s)})};
    $("#wq",m).oninput=list;list();
    on(m,"click","[data-c]",(e,t)=>{conf=+t.dataset.c;$$("[data-c]",m).forEach(b=>b.classList.toggle("on",b===t))});
    $("#wsv",m).onclick=()=>{if(!sel.size){toast("Pick at least one subtopic");return}const id=w.id||uid("w_");const first=D.secById[[...sel][0]];
      Store.put("weak",id,{title:$("#wd",m).value.trim().slice(0,90)||secName(first.id),desc:$("#wd",m).value.trim(),secIds:[...sel],conf,notes:$("#wn",m).value,created:w.created||Date.now()});close();route()};
    const d=$("#wdel",m);if(d)d.onclick=()=>{Store.del("weak",w.id);Store.del("pathway",w.id);close();go("weaknesses")}
  })}
Views.weaknesses=async (c,arg)=>{
  if(arg)return pathwayView(c,arg);
  const auto=Engine.autoWeaknesses(),man=Engine.manual();const bt=Perf.byTopic();const ov=Perf.overall();
  const imp=Engine.improving(),mas=Engine.mastered();
  const all=[...auto.map(a=>({...a,src:"auto"})),...man.map(m=>({...m,src:"manual"}))].sort((a,b)=>b.score-a.score);
  const wk=Object.entries(bt).filter(([,o])=>o.max>=5).map(([t,o])=>({t,p:Math.round(100*o.got/o.max),n:o.n})).sort((a,b)=>a.p-b.p);
  const row=w=>`<div class="card" style="margin-bottom:10px"><div class="row wrap"><span class="pill ${w.src==="manual"?"w":"r"}">${w.src==="manual"?"You flagged":"Detected"}</span><b>${esc(w.title)}</b><span class="sp"></span>${w.trend==="up"?`<span class="pill g">improving ↗</span>`:w.trend==="down"?`<span class="pill r">declining ↘</span>`:""}<span class="small mute">Priority</span><div style="width:90px">${UI.bar(Math.round(w.score*100),"r")}</div></div>
    <ul class="small" style="margin:8px 0 8px;padding-left:18px">${(w.src==="auto"?w.reasons:[w.w.desc?w.w.desc:"No description",`Your confidence: ${w.w.conf}/5`,w.p!=null?`${Math.round(w.p*100)}% on ${w.n} recorded attempts`:"No practice recorded on this yet"]).map(r=>`<li>${esc(r)}</li>`).join("")}</ul>
    <div class="row wrap gap6"><button class="btn sm" data-prac="${w.src}|${w.src==="auto"?w.topicId:w.id}">Start targeted practice</button>${w.src==="manual"?`<a class="btn sec sm" href="#weaknesses-${w.id}">Revision pathway</a><button class="btn ghost sm" data-edit="${w.id}">Edit</button>`:`<button class="btn sec sm" data-track="${w.topicId}">Track this weakness</button><a class="btn ghost sm" href="#topic-${w.topicId}">Open topic</a>`}</div></div>`;
  c.innerHTML=`<div class="page-h"><div><h1>My Weaknesses</h1><p>Topics to improve: ones you flag yourself, plus ones detected from repeated evidence in your results.</p></div><span class="sp"></span><button class="btn" id="add">${ic("plus")}Add a weakness</button></div>
  <div class="note" style="margin-bottom:16px"><b>How detection works.</b> A topic is flagged only after at least ${Engine.MIN_ATTEMPTS} recorded attempts (${Engine.MIN_MARKS}+ marks) with at least two attempts under 50%, and when it is below 60% or 15 points below your own average. One bad answer never makes a weakness. Priority combines low performance, low confidence, repeated mistakes, error frequency and how often the topic is examined.</div>
  ${all.length?"":`<div class="empty" style="margin-bottom:16px">${ov.max?"No topic meets the evidence threshold yet. Keep practising; weaknesses appear once there's a repeated pattern.":"Nothing to analyse yet. Add a weakness yourself, or complete practice questions so the system can find patterns."}</div>`}
  <div class="grid g2" style="align-items:start"><div><h2 style="margin-bottom:12px">Needs attention</h2>${all.map(row).join("")||`<div class="mute small">None yet.</div>`}</div>
  <div class="col"><div class="card"><h3>Weakest areas (by recorded marks)</h3>${wk.length?wk.slice(0,8).map(x=>`<div class="row" style="margin:7px 0"><a href="#topic-${x.t}" style="flex:1;color:var(--ink)" class="small">${esc(topicName(x.t))}</a><div style="width:110px">${UI.bar(x.p,UI.perfCls(x.p))}</div><b class="small" style="width:56px;text-align:right">${x.p}% <span class="mute xs">(${x.n})</span></b></div>`).join(""):`<div class="mute small">No scored practice yet.</div>`}${ov.p!=null?`<div class="xs mute">Your overall average: ${ov.p}%. Numbers in brackets are attempts.</div>`:""}</div>
   <div class="card"><h3>Improving</h3>${imp.length?imp.map(i=>`<div class="small" style="margin:6px 0">↗ <a href="#topic-${i.topicId}">${esc(topicName(i.topicId))}</a> <span class="mute">(${Math.round(i.p*100)}% overall; recent attempts are better than earlier ones)</span></div>`).join(""):`<div class="mute small">Shown when recent attempts on a topic beat earlier ones by 10+ points (needs 5+ attempts).</div>`}</div>
   <div class="card"><h3>Mastered</h3>${mas.length?mas.map(i=>`<div class="small" style="margin:6px 0">✓ <a href="#topic-${i.topicId}">${esc(topicName(i.topicId))}</a> <span class="mute">(${esc(i.reason)})</span></div>`).join(""):`<div class="mute small">A topic counts as mastered when all its subtopics are marked Mastered, or you've scored 85%+ over 5+ attempts.</div>`}</div></div></div>`;
  $("#add",c).onclick=()=>weakModal();
  on(c,"click","[data-prac]",(e,t)=>{const [src,id]=t.dataset.prac.split("|");if(src==="auto")Practice.startFor(D.topicById[id].sectionIds,{from:"weakness"});else{const w=Store.get("weak",id);Practice.startFor(w.secIds,{focus:w.desc})}});
  on(c,"click","[data-edit]",(e,t)=>weakModal(Store.get("weak",t.dataset.edit)));
  on(c,"click","[data-track]",(e,t)=>{const tp=D.topicById[t.dataset.track];const w=auto.find(a=>a.topicId===tp.id);Store.put("weak",uid("w_"),{title:topicName(tp.id),desc:"Detected from my practice results",secIds:tp.sectionIds,conf:Math.round(Engine.conf(tp.sectionIds)||2),notes:"",created:Date.now()});toast("Added to your tracked weaknesses");route()});
};
async function pathwayView(c,id){
  const w=Store.get("weak",id);if(!w){c.innerHTML=`<div class="empty">Weakness not found. <a href="#weaknesses">Back</a></div>`;return}
  const pw=Store.get("pathway",id)||{steps:{}};const ad=adaptiveDiff(w.secIds);const secs=w.secIds.map(i=>D.secById[i]);
  const pts=[...new Set(secs.flatMap(s=>D.pointsOfSec[s.id]||[]))].map(i=>D.pointById[i]);
  const wrongs=Perf.attempts().filter(a=>a.max&&a.got/a.max<0.7&&(a.secIds||[]).some(s=>w.secIds.includes(s))).slice(-6).reverse();
  const steps=[
   {n:1,t:"Review the relevant textbook section",body:secs.map(s=>`<a class="btn sec sm" href="#book-${s.book}-${s.pdf}" style="margin:2px">${s.book} ${s.num} ${esc(s.title)} (p.${D.bookByCode[s.book].offset?s.pdf-D.bookByCode[s.book].offset:s.pdf})</a>`).join(""),manual:true},
   {n:2,t:"Read the associated specification points",body:pts.map(p=>`<div class="small" style="margin:4px 0"><b>${esc(p.ref)}</b> ${esc(p.content)}</div>`).join(""),manual:true},
   {n:3,t:"Five foundational AI-generated questions",body:`<div class="small mute">Difficulty: ${dlabel(ad.d==="very"?"intermediate":ad.d==="difficult"?"intermediate":ad.d)}-level to build the basics (${esc(ad.why)}).</div>`,run:{source:"ai",count:5,diff:ad.d==="easy"?"easy":"intermediate",format:"short"}},
   {n:4,t:"Five authentic past-paper questions",body:`<div class="small mute">Genuine Edexcel questions on these subtopics, with the real mark schemes.</div>`,run:{source:"past",count:5,diff:"exam",format:"mixed"}},
   {n:5,t:"Review mistakes and worked solutions",body:wrongs.length?`<div class="small">${wrongs.map(a=>`<div>${esc(a.label)}: ${a.got}/${a.max}${(a.mistakes||[]).length?` <span class="mute">— ${esc(a.mistakes.join(", "))}</span>`:""}</div>`).join("")}</div>`:`<div class="small mute">No weak attempts recorded yet; this step fills in as you practise.</div>`,manual:true},
   {n:6,t:"A more difficult assessment",body:`<div class="small mute">Mixed questions, one level harder than your recent results suggest.</div>`,run:{source:"mixed",count:8,diff:({easy:"intermediate",intermediate:"difficult",difficult:"very",very:"exam"})[ad.d],format:"mixed"}},
   {n:7,t:"Reassess your confidence",body:`<div class="row gap6">${[1,2,3,4,5].map(n=>`<button class="chip ${n===w.conf?"on":""}" data-rc="${n}">${n}</button>`).join("")}<span class="xs mute">Was ${w.conf}/5 when you set this weakness.</span></div>`,manual:true}];
  c.innerHTML=`<div class="page-h"><div><a href="#weaknesses" class="small">← My Weaknesses</a><h1>Revision pathway</h1><p>${esc(w.title)}</p></div><span class="sp"></span><button class="btn ghost sm" id="ed">Edit weakness</button></div>
  <div class="note" style="margin-bottom:16px">Difficulty adapts to your results: ${esc(ad.why)}. Complete the steps in order; each practice step starts a pre-configured session.</div>
  ${steps.map(s=>{const done=pw.steps[s.n]&&pw.steps[s.n].done;return `<div class="card" style="margin-bottom:10px;${done?"background:var(--green-l);border-color:#cfe8d8":""}"><div class="row wrap"><span class="pill ${done?"g":"o"}">${done?"✓ Done":"Step "+s.n}</span><h3>${s.t}</h3><span class="sp"></span>${done&&pw.steps[s.n].max?`<span class="small b">${pw.steps[s.n].got}/${pw.steps[s.n].max}</span>`:""}${s.run?`<button class="btn sm" data-run="${s.n}">${done?"Do again":"Start"}</button>`:`<button class="btn sec sm" data-done="${s.n}">${done?"Undo":"Mark done"}</button>`}</div><div style="margin-top:8px">${s.body}</div></div>`}).join("")}`;
  $("#ed",c).onclick=()=>weakModal(w);
  const setStep=(n,v)=>{const p=Store.get("pathway",id)||{steps:{}};Store.put("pathway",id,{...p,steps:{...p.steps,[n]:v?{done:true,ts:Date.now()}:{done:false}}});route()};
  on(c,"click","[data-done]",(e,t)=>{const n=+t.dataset.done;setStep(n,!(pw.steps[n]&&pw.steps[n].done))});
  on(c,"click","[data-run]",(e,t)=>{const s=steps.find(x=>x.n===+t.dataset.run);Practice.startFor(w.secIds,{...s.run,focus:w.desc,pathway:{id,step:s.n},autostart:true})});
  on(c,"click","[data-rc]",(e,t)=>{Store.put("weak",id,{...w,conf:+t.dataset.rc,confHistory:[...(w.confHistory||[]),{ts:Date.now(),conf:+t.dataset.rc}]});w.secIds.forEach(s=>setConf(s,+t.dataset.rc));setStep(7,true)});
}

/* ===================== PROGRESS ===================== */
Views.progress=async c=>{
  const at=Perf.attempts();const ov=Perf.overall();const est=Engine.estimate();const gr=gradesOf();
  if(!at.length&&!Store.list("paperlog").length){c.innerHTML=`<div class="page-h"><div><h1>Revision Progress</h1><p>Charts built from your recorded practice and past-paper results.</p></div></div><div class="empty">Nothing recorded yet. Complete a <a href="#practice">practice session</a> or log a score on the <a href="#papers">Past Papers</a> page and your charts will appear here.</div>`;return}
  const bt=Perf.byTopic();
  const topicRows=Object.entries(bt).map(([t,o])=>({t,p:Math.round(100*o.got/o.max),n:o.n,m:o.max})).sort((a,b)=>b.p-a.p);
  const mod={};Object.entries(bt).forEach(([t,o])=>{const m=D.topicById[t].module;const x=mod[m]=mod[m]||{g:0,m:0,n:0};x.g+=o.got;x.m+=o.max;x.n+=o.n});
  const sess=Store.list("session").sort((a,b)=>a.ts-b.ts);
  const hist=sess.filter(s=>s.max).map(s=>({x:new Date(s.ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"}),y:Math.round(100*s.got/s.max)}));
  const src={past:{g:0,m:0,n:0},ai:{g:0,m:0,n:0},madas:{g:0,m:0,n:0}};at.forEach(a=>{const s=src[a.src];if(s){s.g+=a.got;s.m+=a.max;s.n++}});
  const dif={};at.filter(a=>a.src==="ai").forEach(a=>{const d=dif[a.difficulty]=dif[a.difficulty]||{g:0,m:0,n:0};d.g+=a.got;d.m+=a.max;d.n++});
  const half=Math.floor(hist.length/2);const trendTxt=hist.length>=4?(()=>{const a=hist.slice(0,half),b=hist.slice(half);const m=x=>x.reduce((s,y)=>s+y.y,0)/x.length;const d=m(b)-m(a);return d>=5?`Improving: your recent sessions average ${Math.round(m(b))}% versus ${Math.round(m(a))}% earlier.`:d<=-5?`Slipping: recent sessions average ${Math.round(m(b))}% versus ${Math.round(m(a))}% earlier.`:`Steady: recent sessions average ${Math.round(m(b))}% versus ${Math.round(m(a))}% earlier.`})():"Complete at least 4 sessions to see a trend.";
  const mt=at.filter(a=>a.timeSec&&a.max);const tpm=mt.length?Math.round(mt.reduce((s,a)=>s+a.timeSec,0)/mt.reduce((s,a)=>s+a.max,0)):null;
  const bar=(l,p,sub)=>`<div class="row" style="margin:7px 0"><span class="small" style="flex:1;min-width:0">${esc(l)}</span><div style="width:34%">${UI.bar(p,UI.perfCls(p))}</div><b class="small" style="width:92px;text-align:right">${p==null?"–":p+"%"} <span class="mute xs">${sub||""}</span></b></div>`;
  c.innerHTML=`<div class="page-h"><div><h1>Revision Progress</h1><p>${at.length} questions recorded · ${ov.got}/${ov.max} marks overall</p></div></div>
  <div class="grid g3" style="margin-bottom:16px"><div class="card stat"><span class="l">Working / target / predicted</span><span class="v" style="font-size:22px">${esc(gr.working||"–")} / ${esc(gr.target||"–")} / ${esc(gr.predicted||"–")}</span><span class="xs mute">Set on the Dashboard</span></div>
   <div class="card stat"><span class="l">Indicative estimate from my records</span><span class="v">${est?est.grade:"–"}</span><span class="xs mute">${est?`${est.p}% based on ${est.basis}. `:"Not enough data yet. "}This is an indicative estimate from your own recorded marks using the editable boundaries in Settings, not an official or teacher prediction.</span></div>
   <div class="card stat"><span class="l">Time per mark</span><span class="v">${tpm?tpm+"s":"–"}</span><span class="xs mute">Exam pace is about 72 s per mark (90 min / 75 marks).</span></div></div>
  <div class="grid g2" style="align-items:start">
   <div class="card"><h3>Historical progress</h3><p class="xs mute">${esc(trendTxt)}</p>${UI.line(hist)}</div>
   <div class="card"><h3>Performance by module</h3>${Object.entries(mod).map(([m,o])=>bar(modLabel(m),pct(o.g,o.m),`(${o.n})`)).join("")}</div>
   <div class="card"><h3>Average performance by topic</h3>${topicRows.map(r=>bar(topicName(r.t),r.p,`(${r.n})`)).join("")}</div>
   <div class="col"><div class="card"><h3>AI questions vs past-paper questions</h3>${bar("Authentic past-paper questions",pct(src.past.g,src.past.m),`(${src.past.n})`)}${bar("AI-generated questions",pct(src.ai.g,src.ai.m),`(${src.ai.n})`)}<div class="xs mute">A big gap suggests the AI questions are easier or harder than the real thing for you.</div></div>
   <div class="card"><h3>Accuracy by difficulty (AI questions)</h3>${DIFFS.filter(d=>dif[d[0]]).map(([k,l])=>bar(l,pct(dif[k].g,dif[k].m),`(${dif[k].n})`)).join("")||`<div class="mute small">Complete AI-generated questions at different difficulty levels to see this.</div>`}<div class="xs mute">Authentic past questions aren't labelled by difficulty, so they're excluded here.</div></div></div></div>`;
};

/* ===================== SETTINGS ===================== */
Views.preferences=async c=>{
  const cfg=Cfg();const flags=Store.list("flag").filter(f=>f.bookmark||f.flag);
  const cap=[["Account storage",Store.mode==="cloud"||!!(window.Sync&&Sync.user),"Progress is saved to your account, so it follows you across devices.",`Not signed in: progress is saved only in this browser. Use Sign in at the top to keep it across devices.`],
   ["AI question generation, marking & topic matching",AI.ok,"Available (uses Claude via the page's sample capability; you may be asked to approve the first use).","Unavailable in this view. Practice uses authentic past-paper questions only."],
   ["PDF access (textbooks, papers, mark schemes)",!!PDFX.files,"The project's PDFs are readable.","Not reachable in this view: PDF viewing needs a signed-in project member."],
   ["Maths input editor (MathLive)",!!window.customElements.get("math-field"),"Loaded.","Not loaded (needs internet); a plain text box is used."],
   ["Maths typesetting (KaTeX)",!!window.renderMathInElement,"Loaded.","Not loaded; maths will show as raw LaTeX."],
   ["Photo / image marking by AI",AI.imgs,"Images can be sent to the marker.","Not available; photos are kept for your own reference only."]];
  c.innerHTML=`<div class="page-h"><div><h1>Settings</h1><p>Your account, marking thresholds and data.</p></div></div>
  <div class="grid g2" style="align-items:start"><div class="col">
   <div class="card"><h3>Appearance</h3><div class="seg" role="group" aria-label="Theme">${[["light","Light"],["dark","Dark"],["system","Match my device"]].map(([k,l])=>`<button data-theme="${k}" class="${Theme.get()===k?"on":""}" aria-pressed="${Theme.get()===k}">${l}</button>`).join("")}</div></div>
   <div class="card"><h3>Exam board</h3><select disabled><option>Pearson ${SC().board}</option></select></div></div>
  <div class="col"><div class="card"><h3>Indicative grade thresholds</h3><p class="xs mute">Used only for the indicative estimate. These are <b>placeholder percentages you can edit</b>, not Edexcel's grade boundaries, which change every series.</p><div class="row wrap">${["A*","A","B","C","D","E"].map(g=>`<label class="small">${g} ≥ <input type="number" data-th="${g}" value="${cfg.thresholds[g]}" style="width:62px">%</label>`).join("")}</div></div>
   <div class="card"><h3>Flagged & bookmarked questions</h3>${flags.length?flags.map(f=>`<div class="small" style="margin:4px 0">${f.bookmark?"🔖":""}${f.flag?"🚩":""} ${esc(f.label)} <span class="mute">(${f.kind==="ai"?"AI-generated":"past paper"})</span></div>`).join(""):`<div class="mute small">None yet. Flag or bookmark questions during practice.</div>`}</div>
   <div class="card"><h3>My data</h3><div class="row wrap"><button class="btn sec" id="exp">Copy my data (JSON)</button><button class="btn ghost" id="wipe" style="color:var(--bad)">Delete all my data</button></div><p class="xs mute" style="margin-top:8px">${Store.mode==="cloud"?"Data is stored in your account.":"Data is stored in this browser only; clearing site data deletes it."}</p></div></div></div>`;
  on(c,"click","[data-theme]",(e,b)=>{Theme.set(b.dataset.theme);$$("[data-theme]",c).forEach(x=>{const o=x===b;x.classList.toggle("on",o);x.setAttribute("aria-pressed",o)})});
  on(c,"change","[data-th]",(e,t)=>{Store.saveSettings({thresholds:{...cfg.thresholds,[t.dataset.th]:+t.value}});toast("Saved")});
  $("#exp",c).onclick=async()=>{const t=JSON.stringify({furtherMaths:Store.dd.fm,maths:Store.dd.maths,settings:Store.settings},null,1);try{await navigator.clipboard.writeText(t);toast("Copied to clipboard")}catch(e){modal(`<h3>Your data</h3><textarea style="height:240px">${esc(t)}</textarea>`)}};
  $("#wipe",c).onclick=()=>modal(`<h3>Delete all data?</h3><p class="small">This removes every grade, topic status, attempt, weakness and note. It can't be undone.</p><div class="row"><button class="btn ghost" id="no">Cancel</button><span class="sp"></span><button class="btn" id="yes" style="background:var(--bad);border-color:var(--bad)">Delete everything</button></div>`,(m,close)=>{$("#no",m).onclick=close;$("#yes",m).onclick=async()=>{await Store.wipe();close();toast("All data deleted");route()}});
};
