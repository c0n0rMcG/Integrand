/* Topic Practice: selection → configuration → session (authentic past questions + AI-generated questions) */
const MISTAKES=["algebra slip","method error","misread question","did not know method","notation","accuracy/rounding","incomplete working","wrong formula","ran out of time"];
const P={sel:new Set(),cfg:{source:"pastmadas",diff:"exam",count:10,custom:"",format:"mixed",timed:false,years:null},mode:"chapter",filter:"",chat:[],found:null,session:null,pathway:null,note:""};
const Practice={
 startFor(secIds,o={}){P.sel=new Set(secIds);Object.assign(P.cfg,{source:o.source||P.cfg.source,diff:o.diff||P.cfg.diff,count:o.count||P.cfg.count,format:o.format||P.cfg.format});P.pathway=o.pathway||null;P.note=o.focus||"";P.found=null;P.session=null;
  if(o.autostart){go("practice");setTimeout(()=>Practice.begin(),50);return}
  go("practice")}
};
function pastPool(secIds,cfg){
  const set=new Set(secIds);const yrs=cfg.years;
  let pool=D.questions.filter(q=>q.secIds.some(s=>set.has(s))&&(!yrs||yrs.has(D.paperById[q.paperId].year)));
  const maxM={};D.papers.forEach(p=>maxM[p.id]=Math.max(...p.qs.map(q=>q.marks)));
  pool.forEach(q=>{const p=D.paperById[q.paperId];q._d=0.5*q.marks/maxM[p.id]+0.5*(q.n/p.qs.length)});
  const fmt=cfg.format;if(fmt==="short")pool=pool.filter(q=>q.marks<=6);else if(fmt==="multi")pool=pool.filter(q=>q.marks>=7&&q.marks<=11);else if(fmt==="extended")pool=pool.filter(q=>q.marks>=12);
  return pool}
const MTIER={easy:[2],intermediate:[3],difficult:[4],very:[5],exam:[3,4]};
function madasPool(secIds,cfg,ds){const set=new Set(secIds);const d=ds||D;let pool=(d.madas||[]).filter(q=>madasUsable(q)&&q.secIds.some(s=>set.has(s)));
  pool=cfg.diff==="exam"?pool.filter(q=>!q.tier||MTIER.exam.includes(q.tier)):pool.filter(q=>q.tier&&MTIER[cfg.diff].includes(q.tier));return pool}
const stars=q=>q.stars?("★".repeat(q.tier||q.stars.replace("+","").length)+(q.h?"+":"")):"unrated";
const DPROXY={easy:q=>q._d<0.4,intermediate:q=>q._d>=0.3&&q._d<0.55,difficult:q=>q._d>=0.45&&q._d<0.75,very:q=>q._d>=0.6,exam:q=>true};
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------------- setup view ---------------- */
Views.practice=async (c,arg)=>{
  if(P.session&&P.session.running){return runSession(c)}
  if(P.cfg.source==="pastmadas"&&!(D.madasReady&&D.madasReady.length))P.cfg.source="past";
  const years=[...new Set(D.papers.map(p=>p.year))].sort();if(!P.cfg.years)P.cfg.years=new Set(years);
  const render=()=>{
    const secs=[...P.sel];const pool=pastPool(secs,P.cfg);const pd=pool.filter(DPROXY[P.cfg.diff]);
    const mp=madasPool(secs,P.cfg);const aiN=D.bank.filter(q=>q.secIds.some(s=>P.sel.has(s))).length;
    const applied=secs.some(s=>{const m=(D.secById[s]||{}).module;return m==="S"||m==="M"});
    $("#psum",c).innerHTML=secs.length?`<b>${secs.length}</b> subtopics selected (from ${new Set(secs.map(s=>(D.secById[s]||{}).book+(D.secById[s]||{}).chapter)).size} chapter${new Set(secs.map(s=>(D.secById[s]||{}).book+(D.secById[s]||{}).chapter)).size===1?"":"s"}) · <b>${pool.length}</b> past-paper question${pool.length===1?"":"s"}${P.cfg.diff!=="exam"&&pd.length!==pool.length?` (${pd.length} after the difficulty proxy)`:""} · <b>${mp.length}</b> MadasMaths question${mp.length===1?"":"s"}${applied&&Subject.get()==="maths"?" (Statistics and Mechanics MadasMaths: coming soon)":""} · AI-generated: ${aiN?aiN+" premade plus ":""}unlimited live`:`<span class="mute">Nothing selected yet.</span>`;
    const cnt=(k,n)=>{const e=$(`[data-cnt="${k}"]`,c);if(e)e.textContent=secs.length?"("+n+")":""};cnt("past",pool.length);cnt("madas",mp.length);cnt("ai",aiN?aiN+"+":"live");cnt("mixed",pool.length+mp.length+(aiN||0));cnt("pastmadas",pool.length+mp.length);
    const sn=$("#srcnote",c);if(sn)sn.innerHTML=(applied&&Subject.get()==="maths"?`<b>MadasMaths Statistics and Mechanics: coming soon.</b> Past papers, mark schemes and AI-generated practice are available for these topics now. `:"")+(P.cfg.source==="madas"&&secs.length&&!mp.length?`<span style="color:var(--bad,#b00)">No MadasMaths questions match this selection and difficulty.</span>`:"");
    $("#pchips",c).innerHTML=secs.slice(0,40).map(s=>`<span class="chip on" data-rm="${s}">${esc(secName(s))} ✕</span>`).join(" ");
    $$("[data-sec-cb]",c).forEach(cb=>cb.checked=P.sel.has(cb.dataset.secCb));
    $$("[data-topic-cb]",c).forEach(cb=>{const t=D.topicById[cb.dataset.topicCb];const n=t.sectionIds.filter(s=>P.sel.has(s)).length;cb.checked=n===t.sectionIds.length&&n>0;cb.indeterminate=n>0&&n<t.sectionIds.length});
    $$("[data-ch-cb]",c).forEach(cb=>{const ids=chMap[cb.dataset.chCb];const n=ids.filter(s=>P.sel.has(s)).length;cb.checked=n===ids.length&&n>0;cb.indeterminate=n>0&&n<ids.length});
    $$("[data-bk-cb]",c).forEach(cb=>{const ids=bkSecs(cb.dataset.bkCb);const n=ids.filter(s=>P.sel.has(s)).length;cb.checked=n===ids.length&&n>0;cb.indeterminate=n>0&&n<ids.length});
    $$("[data-mod-cb]",c).forEach(cb=>{const ids=modSecs(cb.dataset.modCb);const n=ids.filter(s=>P.sel.has(s)).length;cb.checked=n===ids.length;cb.indeterminate=n>0&&n<ids.length});
    $$("[data-pt-cb]",c).forEach(cb=>{const p=D.pointById[cb.dataset.ptCb];cb.checked=p.sections.every(s=>P.sel.has(s));});
    $("#go",c).disabled=!secs.length;
  };
  const modSecs=code=>D.spec.modules.find(m=>m.code===code).topics.flatMap(t=>t.sectionIds);
  const chMap={};const bkSecs=code=>D.sections.filter(s=>s.book===code).map(s=>s.id);
  const chapTree=()=>D.books.map(b=>{const g=[];D.sections.filter(s=>s.book===b.code).forEach(s=>{let x=g.find(y=>y.name===s.chapter);if(!x){x={name:s.chapter,ids:[]};g.push(x)}x.ids.push(s.id)});
   return `<details class="tree" open><summary><input type="checkbox" data-bk-cb="${b.code}"><b>${b.code} · ${esc(b.title.replace(/^Edexcel (AS and )?A level (Further )?Mathematics: /,""))}</b><span class="xs" style="margin-left:auto"><a href="#" data-bk-all="${b.code}">Select all</a> · <a href="#" data-bk-none="${b.code}">Clear</a></span></summary><div class="kids">${g.map(x=>{const key=b.code+"|"+x.name;chMap[key]=x.ids;const past=x.ids.reduce((a,i)=>a+(D.secFreq[i]||0),0),mad=x.ids.reduce((a,i)=>a+(D.madasFreq[i]||0),0);
    return `<label class="leaf opt" data-f="${esc((b.code+" "+x.name+" "+x.ids.map(i=>D.secById[i].title).join(" ")).toLowerCase())}"><input type="checkbox" data-ch-cb="${esc(key)}"><span class="small"><b>Chapter ${esc(x.name).replace(" ","</b> ")}</span><span class="xs mute">${past} past${D.madasReady&&D.madasReady.length?" · "+mad+" Madas":""}</span></label>`}).join("")}</div></details>`}).join("");
  const tree=()=>D.spec.modules.map(m=>`<details class="tree" open><summary><input type="checkbox" data-mod-cb="${m.code}"><b>${esc(m.name)}</b></summary><div class="kids">${m.topics.map(t=>`<details data-f="${esc((t.name+" "+t.sectionIds.map(i=>D.secById[i].title).join(" ")).toLowerCase())}"><summary><input type="checkbox" data-topic-cb="${t.id}"><span class="b">${esc(t.name)}</span><span class="xs mute">${D.topicFreq[t.id]||0} past${D.madasReady&&D.madasReady.length?` · ${t.sectionIds.reduce((a,i)=>a+(D.madasFreq[i]||0),0)} Madas`:""}${Subject.get()==="maths"&&(t.module==="S"||t.module==="M")?" · Madas soon":""}</span></summary><div class="kids">${t.sectionIds.map(id=>{const s=D.secById[id];return `<label class="leaf opt"><input type="checkbox" data-sec-cb="${id}"><span class="small">${s.book} ${s.num} ${esc(s.title)}</span><span class="xs mute">${D.secFreq[id]||0}${D.madasFreq[id]?" · "+D.madasFreq[id]:""}</span></label>`}).join("")}</div></details>`).join("")}</div></details>`).join("");
  const pointsTree=()=>D.spec.modules.map(m=>`<details class="tree" open><summary><b>${esc(m.name)}</b></summary><div class="kids">${m.topics.flatMap(t=>t.points).map(p=>`<label class="leaf opt" data-f="${esc((p.ref+" "+p.content).toLowerCase())}"><input type="checkbox" data-pt-cb="${p.id}"><span class="small"><b>${esc(p.ref)}</b> ${esc(p.content.length>110?p.content.slice(0,110)+"…":p.content)}</span></label>`).join("")}</div></details>`).join("");
  c.innerHTML=`<div class="page-h"><div><h1>Topic Practice</h1><p>Pick any number of chapters from the Edexcel textbooks (or topics from the specification). Mix genuine past-paper questions, MadasMaths questions and new AI-generated ones.</p></div></div>
  ${P.pathway?`<div class="note" style="margin-bottom:14px"><b>Revision pathway session.</b> Step ${P.pathway.step} of a pathway for your weakness. Settings are pre-filled; adjust if you like.</div>`:""}
  <div class="grid g2" style="align-items:start">
   <div class="card"><div class="row"><h3>1 · Choose chapters</h3><span class="sp"></span><div class="seg"><button data-m="chapter" class="${P.mode==="chapter"?"on":""}">By chapter</button><button data-m="topic" class="${P.mode==="topic"?"on":""}">By topic</button><button data-m="point" class="${P.mode==="point"?"on":""}">By spec point</button></div></div>
    <div class="xs mute" style="margin-top:6px">Tick as many chapters as you like; questions are drawn from all of them.</div><div class="row gap6" style="margin:6px 0 0"><button class="btn ghost sm" id="selAll">Select every chapter</button><button class="btn ghost sm" id="selNone">Clear all</button></div><input type="search" id="tf" placeholder="Filter chapters…" style="width:100%;margin:10px 0" value="${esc(P.filter)}"><div id="tree" style="max-height:58vh;overflow:auto">${P.mode==="chapter"?chapTree():P.mode==="topic"?tree():pointsTree()}</div></div>
   <div class="col">
    <div class="card"><h3>…or describe what you struggle with</h3><p class="small mute">e.g. ${Subject.get()==="maths"?"“I struggle with integration by parts, especially choosing which part to differentiate.”":"“I struggle with finding the roots of complex polynomial equations, particularly when using De Moivre's theorem.”"} The AI picks matching specification subtopics (only from your specification).</p><textarea id="wk" placeholder="Describe the difficulty…">${esc(P.note)}</textarea>
     <div class="row" style="margin-top:8px"><button class="btn sec" id="find" ${AI.ok?"":"disabled"}>Find relevant topics</button>${AI.ok?"":`<span class="xs mute">AI isn't available in this view; pick topics from the list instead.</span>`}</div><div id="found" style="margin-top:10px"></div></div>
    <div class="card"><h3>2 · Session settings</h3><div class="col" style="gap:14px">
     <div><div class="small b">Question source</div><div class="seg" id="sSrc">${[["past","Past papers"],...(D.madasReady&&D.madasReady.length?[["madas","MadasMaths"],["pastmadas","Past papers + MadasMaths"]]:[]),["ai","AI-generated"],["mixed","Mixed"]].map(([k,l])=>`<button data-v="${k}" class="${P.cfg.source===k?"on":""}">${l} <span class="xs mute" data-cnt="${k}"></span></button>`).join("")}</div><div class="xs mute" id="srcnote" style="margin-top:4px"></div></div>
     <div><div class="small b">Difficulty</div><div class="seg" id="sDiff">${DIFFS.map(([k,l])=>`<button data-v="${k}" class="${P.cfg.diff===k?"on":""}">${l}</button>`).join("")}</div><div class="xs mute" style="margin-top:4px">Past papers aren't labelled by difficulty, so they use a proxy: later questions with more marks count as harder. MadasMaths questions use their own star rating: Easy = ★★ warm-up, Intermediate = ★★★ exam-level, Difficult = ★★★★ high-level exam, Very difficult = ★★★★★ above exam-level, Examination-level = ★★★ and ★★★★. A half star (★★★+) is filed under the lower tier.</div></div>
     <div class="row wrap"><div><div class="small b">Questions</div><div class="seg" id="sCnt">${[5,10,15,20].map(n=>`<button data-v="${n}" class="${P.cfg.count===n&&!P.cfg.custom?"on":""}">${n}</button>`).join("")}<button data-v="custom" class="${P.cfg.custom?"on":""}">Custom</button></div> <input type="number" id="cust" min="1" max="40" value="${P.cfg.custom||""}" placeholder="n" style="width:70px;${P.cfg.custom?"":"display:none"}"></div></div>
     <div><div class="small b">Question format</div><div class="seg" id="sFmt">${[["short","Short-answer"],["multi","Multi-part"],["extended","Extended"],["mixed","Mixed"]].map(([k,l])=>`<button data-v="${k}" class="${P.cfg.format===k?"on":""}">${l}</button>`).join("")}</div></div>
     <div class="row wrap"><label class="opt"><input type="checkbox" id="timed" ${P.cfg.timed?"checked":""}> Timed (about 1.2 min per mark, as in the exam)</label></div>
     <div><div class="small b">Exam years (past-paper questions only)</div><div class="row wrap gap6" id="sYears">${years.map(y=>`<span class="chip ${P.cfg.years.has(y)?"on":""}" data-y="${y}">${y}</span>`).join("")}</div></div>
     <div class="row small mute" style="gap:14px"><span>Board: <b>Edexcel</b> only (no other board's files exist here)</span></div></div></div>
    <div class="card hl"><div class="small" id="psum"></div><div id="pchips" style="margin:8px 0"></div><button class="btn" id="go" style="width:100%">Start practice session</button></div>
   </div></div>`;
  const tf=$("#tf",c);tf.addEventListener("input",()=>{P.filter=tf.value;const q=tf.value.toLowerCase();$$("[data-f]",c).forEach(el=>el.style.display=!q||el.dataset.f.includes(q)?"":"none");if(q)$$("#tree details",c).forEach(d=>d.open=true)});tf.dispatchEvent(new Event("input"));
  on(c,"click","[data-bk-all],[data-bk-none]",(e,t)=>{e.preventDefault();e.stopPropagation();const all=t.hasAttribute("data-bk-all");bkSecs(t.dataset.bkAll||t.dataset.bkNone).forEach(s=>all?P.sel.add(s):P.sel.delete(s));render()});
  $("#selAll",c).onclick=()=>{D.sections.forEach(s=>P.sel.add(s.id));render()};$("#selNone",c).onclick=()=>{P.sel.clear();render()};
  on(c,"click","[data-m]",(e,t)=>{P.mode=t.dataset.m;Views.practice(c)});
  c.addEventListener("change",e=>{const t=e.target;
    if(t.dataset.secCb)t.checked?P.sel.add(t.dataset.secCb):P.sel.delete(t.dataset.secCb);
    else if(t.dataset.chCb)chMap[t.dataset.chCb].forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.dataset.bkCb)bkSecs(t.dataset.bkCb).forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.dataset.topicCb)D.topicById[t.dataset.topicCb].sectionIds.forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.dataset.modCb)modSecs(t.dataset.modCb).forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.dataset.ptCb)D.pointById[t.dataset.ptCb].sections.forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.id==="timed")P.cfg.timed=t.checked;else if(t.id==="cust"){P.cfg.custom=Math.max(1,Math.min(40,+t.value||0))||"";P.cfg.count=P.cfg.custom||10}
    render()});
  const seg=(id,key,num)=>on(c,"click",`#${id} button`,(e,t)=>{let v=t.dataset.v;if(key==="count"){if(v==="custom"){P.cfg.custom=P.cfg.custom||10;$("#cust",c).style.display="";P.cfg.count=P.cfg.custom}else{P.cfg.custom="";P.cfg.count=+v;$("#cust",c).style.display="none"}}else P.cfg[key]=v;$$(`#${id} button`,c).forEach(b=>b.classList.toggle("on",b===t));render()});
  seg("sSrc","source");seg("sDiff","diff");seg("sCnt","count");seg("sFmt","format");
  on(c,"click","#sYears [data-y]",(e,t)=>{const y=+t.dataset.y;P.cfg.years.has(y)?P.cfg.years.delete(y):P.cfg.years.add(y);t.classList.toggle("on");render()});
  on(c,"click","[data-rm]",(e,t)=>{P.sel.delete(t.dataset.rm);render()});
  $("#wk",c).addEventListener("input",e=>P.note=e.target.value);
  $("#find",c).onclick=()=>findTopics(c,render);
  $("#go",c).onclick=()=>Practice.begin();
  renderFound(c,render);render();
};
function renderFound(c,render){
  const f=$("#found",c);if(!f||!P.found)return;const r=P.found;
  f.innerHTML=r.clarify?`<div class="note warn"><b>One quick question:</b> ${esc(r.clarify)}<div class="row" style="margin-top:8px"><input type="text" id="ans" style="flex:1" placeholder="Your answer"><button class="btn sm" id="ansb">Send</button></div></div>`
   :r.matches&&r.matches.length?`<div class="note"><b>Relevant subtopics</b>${r.specific?` for: <i>${esc(r.specific)}</i>`:""}<div style="margin-top:6px">${r.matches.map(m=>`<label class="opt small" style="margin:4px 0"><input type="checkbox" data-fm="${m.id}" ${P.sel.has(m.id)?"checked":""}><span><b>${esc(secName(m.id))}</b> <span class="mute">(spec ${esc(D.secById[m.id].specRefs.join(", "))})</span><br><span class="xs mute">${esc(m.why||"")}</span></span></label>`).join("")}</div></div>`:`<div class="note warn">No matching subtopics found. Try describing it differently.</div>`;
  const a=$("#ansb",c);if(a)a.onclick=()=>{const v=$("#ans",c).value.trim();if(v)findTopics(c,render,v)};
  $$("[data-fm]",f).forEach(cb=>cb.onchange=()=>{cb.checked?P.sel.add(cb.dataset.fm):P.sel.delete(cb.dataset.fm);render()});
}
async function findTopics(c,render,answer){
  const text=P.note.trim();if(!text){toast("Describe the difficulty first");return}
  const f=$("#found",c);f.innerHTML='<span class="spin"></span> Matching to the specification…';
  try{
    let r;
    if(answer&&P.found&&P.found.clarify){r=await AI.mapWeakness(answer,[{role:"user",content:text},{role:"assistant",content:P.found.clarify}])}
    else r=await AI.mapWeakness(text,[]);
    P.found=r;(r.matches||[]).forEach(m=>P.sel.add(m.id));
  }catch(e){f.innerHTML=`<div class="note bad">${esc(e.message||e)}</div>`;return}
  renderFound(c,render);render();
}

/* ---------------- building a session ---------------- */
Practice.begin=async function(){
  const secs=[...P.sel];if(!secs.length){toast("Choose at least one topic");return}
  const cfg={...P.cfg,years:new Set(P.cfg.years)};const n=cfg.custom||cfg.count;
  const c=$("#content");
  const prog=t=>{c.innerHTML=`<div class="card" style="max-width:560px;margin:60px auto;text-align:center"><div class="spin" style="width:30px;height:30px"></div><h3 style="margin-top:14px">Preparing your session</h3><p class="mute small" id="pmsg">${esc(t)}</p></div>`};
  prog("Selecting authentic past-paper questions…");
  let pool=pastPool(secs,cfg),notes=[];
  const fit=pool.filter(DPROXY[cfg.diff]);if(cfg.source!=="ai"){if(fit.length>=Math.min(2,pool.length))pool=fit;else if(pool.length)notes.push("Few past questions fit the difficulty proxy, so the difficulty filter was relaxed for them.")}
  const done=new Set(Perf.attempts().filter(a=>a.qid).map(a=>a.qid));
  pool=shuffle(pool).sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0));
  const mpool=(cfg.source==="past"||cfg.source==="ai")?[]:shuffle(madasPool(secs,cfg)).sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0));
  if(cfg.source==="ai")pool=[];if(cfg.source==="madas")pool=[];
  let nPast=0,nAI=0,nMad=0;
  if(cfg.source==="past"){nPast=Math.min(n,pool.length);if(nPast<n)notes.push(`Only ${pool.length} authentic questions exist for this selection and filters, so the session has ${nPast}.`)}
  else if(cfg.source==="madas"){nMad=Math.min(n,mpool.length);if(nMad<n)notes.push(`Only ${mpool.length} MadasMaths question${mpool.length===1?"":"s"} match this selection and difficulty, so the session has ${nMad}.`)}
  else if(cfg.source==="pastmadas"){nPast=Math.min(Math.ceil(n/2),pool.length);nMad=Math.min(n-nPast,mpool.length);nPast=Math.min(n-nMad,pool.length);if(nPast+nMad<n)notes.push(`Only ${pool.length} past-paper and ${mpool.length} MadasMaths question${mpool.length===1?"":"s"} match this selection, so the session has ${nPast+nMad}.`)}
  else if(cfg.source==="ai"){nAI=n}
  else{nPast=Math.min(Math.round(n*0.4),pool.length);nMad=Math.min(Math.round(n*0.3),mpool.length);nAI=Math.max(0,n-nPast-nMad)}
  const items=pool.slice(0,nPast).map(q=>({kind:"past",q,st:newItemState()}));
  mpool.slice(0,nMad).forEach(q=>items.push({kind:"madas",q,st:newItemState()}));
  const live=[];
  if(nAI){
    // 1) instant: premade bank + previously generated questions, nearest difficulty first
    const doneIds=new Set(Perf.attempts().filter(a=>a.qid).map(a=>a.qid));
    const ord=DIFFS.map(d=>d[0]),di=ord.indexOf(cfg.diff),sset=new Set(secs);
    const dist=q=>Math.abs(ord.indexOf(q.difficulty)-di);
    const cand=[...D.bank,...Store.list("aiq").filter(q=>q&&q.id&&!q.bank&&q.parts)].filter(q=>!doneIds.has(q.id)&&q.secIds.some(s=>sset.has(s)));
    const picked=shuffle(cand).sort((x,y)=>dist(x)-dist(y)).slice(0,nAI);
    if(picked.some(q=>dist(q)>0))notes.push(`${picked.filter(q=>dist(q)>0).length} premade question(s) are below "${dlabel(cfg.diff)}" (the bank holds Easy to Difficult; the rest of the session is generated live where possible).`);
    picked.forEach(q=>{q._s=q._s||Subject.get();items.push({kind:"ai",q,st:newItemState()})});
    let need=nAI-picked.length;
    // 2) top up with live generation, all in parallel; checking happens in the background
    if(need>0&&AI.ok){
      prog(`Writing ${need} extra question${need>1?"s":""}…`);
      try{const qs=await AI.generate({secIds:secs,difficulty:cfg.diff,count:need,format:cfg.format,focus:P.note,exclude:picked.map(q=>q.theme||"")});
        qs.forEach(q=>{q._s=Subject.get();q.verify={ok:null,pending:true};live.push(q);items.push({kind:"ai",q,st:newItemState()})})}
      catch(e){notes.push("AI generation failed: "+(e.message||e))}
    }
    const have=items.filter(x=>x.kind==="ai").length;
    if(have<nAI&&cfg.source==="mixed"){ // top up from the other sources so the session is still the requested length
      const extra=[...pool.slice(nPast).map(q=>({kind:"past",q,st:newItemState()})),...mpool.slice(nMad).map(q=>({kind:"madas",q,st:newItemState()}))];
      extra.slice(0,nAI-have).forEach(x=>items.push(x))}
    if(have<nAI)notes.push(AI.ok?`Only ${have} of ${nAI} AI questions could be prepared.`:`Only ${have} premade AI questions match this selection; live generation isn't available in this view.`);
  }
  if(!items.length){c.innerHTML=`<div class="note warn"><b>No questions could be prepared.</b> ${notes.map(esc).join(" ")}<br><a href="#practice" onclick="Practice.reset()">Back to settings</a></div>`;return}
  const order=shuffle(items);
  P.session={id:uid("s_"),running:true,items:order,i:0,t0:Date.now(),cfg,notes,secs,pathway:P.pathway,
    totalMarks:order.reduce((a,x)=>a+(x.kind==="past"?x.q.marks:x.kind==="madas"?2:x.q.totalMarks),0)};
  live.forEach(q=>AI.verify(q).then(v=>{q.verify=v;if(v.ok)Store.put("aiq",q.id,q);const el=document.getElementById("vp-"+q.id);if(el)el.innerHTML=vpill(q)}));
  location.hash==="#practice"?route():go("practice");
};
Practice.reset=()=>{P.session=null};
function vpill(q){const v=q.verify||{};
  if(v.bank)return `<span class="pill g" title="Pre-written for this specification; answers were checked when the bank was written">Premade · answers checked ✓</span>`;
  if(v.pending)return `<span class="pill o">Checking solution…</span>`;
  if(v.ok)return `<span class="pill g" title="A second, independent solution agreed with the model answer">Solution cross-checked ✓</span>`;
  if(v.ok===false)return `<span class="pill r" title="${esc(v.details||"")}">Independent check disagreed: treat the answer with caution</span>`;
  return `<span class="pill w" title="${esc(v.details||"")}">Not cross-checked</span>`}
function newItemState(){return {latex:"",notes:"",images:[],revealed:false,assessed:null,got:null,mistakes:[],saved:false,t0:null,timeSec:0,flag:false,msExtra:0}}

/* ---------------- running a session ---------------- */
async function runSession(c){
  const S=P.session;let tick=null;
  const it=()=>S.items[S.i];
  const maxOf=x=>x.kind==="past"?x.q.marks:x.kind==="madas"?2:x.q.totalMarks;
  const qidOf=x=>x.kind==="ai"?x.q.id:x.q.qid;
  const labelOf=x=>x.kind==="past"?qLabel(x.q):x.kind==="madas"?`MadasMaths · ${x.q.file.title} · Q${x.q.n}`:(x.q.theme||"AI-generated question");
  const subjBadge=x=>S.mixed?`<span class="pill ${x.q._s==="maths"?"o":"g"}">${SUBJ[x.q._s==="maths"?"maths":"fm"].short}</span>`:"";
  function timerText(){const el=$("#tm",c);if(!el)return;const el1=Math.floor((Date.now()-S.t0)/1000);if(S.cfg.timed){const tot=Math.ceil(S.totalMarks*1.2*60);const left=tot-el1;el.textContent=(left<0?"+":"")+fmtT(Math.abs(left))+(left<0?" over":" left")}else el.textContent=fmtT(el1)}
  const fmtT=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
  function curTime(x){return x.st.timeSec+(x.st.t0?Math.round((Date.now()-x.st.t0)/1000):0)}
  function pause(x){if(x.st.t0){x.st.timeSec+=Math.round((Date.now()-x.st.t0)/1000);x.st.t0=null}}
  function draw(){
    const x=it();if(!x.st.t0&&!x.st.saved)x.st.t0=Date.now();
    const fl=Store.get("flag",qidOf(x))||{};
    c.innerHTML=`<div class="row wrap" style="margin-bottom:14px"><h2>Practice session</h2><span class="pill o">${S.items.length} questions · ${S.totalMarks} marks</span><span class="sp"></span><span class="pill" id="tm">0:00</span><button class="btn ghost sm" id="quit">End session</button></div>
    ${S.notes.length&&S.i===0?`<div class="note warn" style="margin-bottom:12px">${S.notes.map(esc).join("<br>")}</div>`:""}
    <div class="qdots" style="margin-bottom:14px">${S.items.map((z,i)=>`<div class="qdot ${i===S.i?"cur":""} ${z.st.saved?"done":""} ${z.st.flag?"flag":""}" data-i="${i}">${i+1}</div>`).join("")}</div>
    <div class="split" style="align-items:flex-start"><div id="qpane" style="flex:6"></div><div id="apane" style="flex:5"></div></div>`;
    const q=x.q,qp=$("#qpane",c);
    const head=x.kind==="madas"?`<div class="row wrap gap6" style="margin-bottom:8px">${subjBadge(x)}<span class="pill g">MadasMaths question</span><span class="small b">${esc(q.file.title)} · Question ${q.n}</span><span class="pill o" title="Original MadasMaths rating">${esc(q.stars?"("+q.stars+") "+madasTierName(q.tier):"unrated")}</span><span class="pill">${esc(q.secIds.slice(0,2).map(secName).join(" · "))}</span></div>`:x.kind==="past"?`<div class="row wrap gap6" style="margin-bottom:8px">${subjBadge(x)}<span class="pill g">Authentic Edexcel past-paper question</span><span class="small b">${esc(DSof(q).paperById[q.paperId].series)} · ${DSof(q).paperById[q.paperId].code} · Question ${q.n}</span><span class="pill o">${q.marks} marks</span></div>`:`<div class="row wrap gap6" style="margin-bottom:8px">${subjBadge(x)}<span class="pill ai">${q.bank?"Premade AI bank":"AI-generated"} · not an exam question</span><span class="pill o">${dlabel(q.difficulty)}</span><span class="pill o">${q.totalMarks} marks</span><span id="vp-${q.id}">${vpill(q)}</span></div>`;
    qp.innerHTML=`<div class="row" style="margin-bottom:8px"><span class="small mute">Question ${S.i+1} of ${S.items.length}</span><span class="sp"></span><button class="ibtn ${x.st.flag?"on":""}" id="flg" title="Flag as difficult">${ic("flag")}</button><button class="ibtn ${fl.bookmark?"on":""}" id="bkm" title="Bookmark for later">${ic("mark")}</button></div>${head}<div id="qbody"></div>`;
    if(x.kind==="madas"){$("#qbody",c).innerHTML=`<div class="mute small"><span class="spin"></span> Loading the original question…</div>`;
      renderMadasQuestion(q,Math.min(760,Math.max(300,(qp.clientWidth||700)-4))).then(w=>{if(it()===x&&$("#qbody",c)){$("#qbody",c).innerHTML="";$("#qbody",c).appendChild(w);$("#qbody",c).insertAdjacentHTML("beforeend",`<div class="row gap6 wrap"><button class="btn ghost sm" id="opq">Open the PDF page</button><button class="btn ghost sm" id="wrong">Wrong topic or problem?</button></div>`);$("#opq",c).onclick=()=>viewMadas(q);$("#wrong",c).onclick=()=>reportMadas(q)}}).catch(e=>{$("#qbody",c).innerHTML=PDFX.notice(e)+`<p class="small">${esc(q.file.title)} · Question ${q.n}. Open the PDF to see this question.</p>`})}
    else if(x.kind==="past"){$("#qbody",c).innerHTML=`<div class="mute small"><span class="spin"></span> Loading the original question…</div>`;
      renderQuestion(q,Math.min(760,Math.max(300,(qp.clientWidth||700)-4))).then(w=>{if(it()===x&&$("#qbody",c)){$("#qbody",c).innerHTML="";$("#qbody",c).appendChild(w);$("#qbody",c).insertAdjacentHTML("beforeend",`<div class="row gap6 wrap"><button class="btn ghost sm" id="opq">Open original paper page</button></div>`);$("#opq",c).onclick=()=>viewPaper(q,"qp")}}).catch(e=>{$("#qbody",c).innerHTML=PDFX.notice(e)+`<p class="small">${esc(qLabel(q))} · ${q.marks} marks. You can still self-mark using the paper's mark scheme once PDF access is available.</p>`})}
    else{$("#qbody",c).innerHTML=`<div class="paper"><div class="qn"><b>${S.i+1}.</b><div style="flex:1">${q.parts.map(p=>`<div class="part"><div class="pl">${p.label?"("+esc(p.label)+")":""}</div><div class="pt">${mathHtml(p.text)}</div><div class="mk">(${p.marks})</div></div>`).join("")}</div></div><div class="tot">(Total for Question ${S.i+1} is ${q.totalMarks} marks)</div></div>`;typeset($("#qbody",c))}
    drawAnswer();
    qp.querySelector("#flg").onclick=()=>{x.st.flag=!x.st.flag;Store.put("flag",qidOf(x),{...(Store.get("flag",qidOf(x))||{}),flag:x.st.flag,ts:Date.now(),label:labelOf(x),kind:x.kind,qid:qidOf(x)});draw()};
    qp.querySelector("#bkm").onclick=()=>{const o=Store.get("flag",qidOf(x))||{};Store.put("flag",qidOf(x),{...o,bookmark:!o.bookmark,ts:Date.now(),label:labelOf(x),kind:x.kind,qid:qidOf(x)});draw()};
    timerText();
  }
  function drawAnswer(){
    const x=it(),st=x.st,ap=$("#apane",c);const max=maxOf(x);
    const hasML=!!window.customElements.get("math-field");
    ap.innerHTML=`<div class="card"><h3>Your answer</h3><div class="small mute" style="margin:4px 0 8px">Type your working or final answer using the maths editor (fractions, powers, roots, integrals, matrices and Greek letters are in the keyboard). ${x.kind==="past"?"You can also work on paper and self-mark.":""}</div>
     ${hasML?`<div id="mfh"></div><div class="row wrap gap6" style="margin-top:6px"><button class="btn ghost sm" id="kbd" type="button">Maths keyboard</button></div>`:`<textarea id="mfa" placeholder="Type your answer (maths editor unavailable offline)">${esc(st.latex)}</textarea>`}
     <textarea id="nt" placeholder="Working / explanation (optional)" style="margin-top:8px">${esc(st.notes)}</textarea>
     <div class="row wrap gap6" style="margin-top:8px"><label class="btn ghost sm" style="cursor:pointer">${ic("plus")}Photo of working<input type="file" accept="image/*" capture="environment" multiple id="ph" hidden></label><span class="xs mute" id="phn">${st.images.length?st.images.length+" image(s) attached":""}</span>${AI.imgs?"":`<span class="xs mute">Photos can only be marked by AI where image input is available.</span>`}</div>
     <div class="row wrap" style="margin-top:12px">${x.kind==="madas"?`<button class="btn sec" id="revA" ${x.q.a.length?"":"disabled"}>Show final answer</button><button class="btn sec" id="rev" ${x.q.so.length?"":"disabled"}>Show handwritten solution</button>`:`<button class="btn" id="chk" ${AI.ok?"":"disabled"}>Check with AI (indicative)</button><button class="btn sec" id="rev">${x.kind==="past"?"Show mark scheme":"Reveal worked solution"}</button>`}</div>
     <div class="xs mute" style="margin-top:6px">${x.kind==="madas"?"MadasMaths questions are self-marked: the final answer and the handwritten solution stay hidden until you choose to show them. AI checking is not offered here because there is no printed mark scheme.":"AI marking is indicative only and is not official examiner marking. Solutions stay hidden until you reveal them or check your answer."}</div></div>
     <div id="res"></div>`;
    if(hasML){const mf=document.createElement("math-field");mf.value=st.latex||"";mf.setAttribute("aria-label","Maths answer");mf.mathVirtualKeyboardPolicy="manual";mf.setAttribute("inputmode","text");mf.setAttribute("enterkeyhint","done");mf.addEventListener("input",()=>st.latex=mf.value);$("#mfh",ap).appendChild(mf);const vk0=window.mathVirtualKeyboard;if(vk0&&vk0.visible)setTimeout(()=>mf.focus(),0);const kb=$("#kbd",ap);if(kb){kb.addEventListener("pointerdown",e=>e.preventDefault());kb.onclick=()=>{let pad=$("#kpad",ap);if(pad){pad.remove();kb.textContent="Maths keyboard";return}kb.textContent="Hide maths keyboard";const K=[["7","7"],["8","8"],["9","9"],["÷","\\div "],["x","x"],["y","y"],["4","4"],["5","5"],["6","6"],["×","\\times "],["n","n"],["π","\\pi "],["1","1"],["2","2"],["3","3"],["−","-"],["θ","\\theta "],["e","e"],["0","0"],[".","."],["=","="],["+","+"],["(","("],[")",")"],["a/b","\\frac{#?}{#?}"],["xⁿ","^{#?}"],["x²","^{2}"],["√","\\sqrt{#?}"],["sin","\\sin(#?)"],["cos","\\cos(#?)"],["tan","\\tan(#?)"],["ln","\\ln(#?)"],["∫","\\int_{#?}^{#?}#?\\,dx"],["|x|","\\left|#?\\right|"],["<","<"],[">",">"],["≤","\\le "],["≥","\\ge "],["±","\\pm "],["∞","\\infty "],["i","i"],[",",","],["←","@left"],["→","@right"],["⌫","@del"]];pad=document.createElement("div");pad.id="kpad";pad.style.cssText="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:8px;touch-action:manipulation";pad.innerHTML=K.map(([l,v],i)=>`<button type="button" class="btn sec sm" data-k="${i}" style="padding:10px 0">${l}</button>`).join("");kb.closest(".row").after(pad);pad.addEventListener("pointerdown",e=>{if(e.target.closest("button"))e.preventDefault()});pad.addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;const v=K[+b.dataset.k][1];try{if(v==="@left")mf.executeCommand("moveToPreviousChar");else if(v==="@right")mf.executeCommand("moveToNextChar");else if(v==="@del")mf.executeCommand("deleteBackward");else mf.insert(v,{format:"latex"});st.latex=mf.value;mf.focus({preventScroll:true})}catch(err){toast("Couldn't insert that: "+(err.message||err))}})}}$("#mfh",ap).addEventListener("pointerup",e=>{if(!mf.contains(e.target)&&e.target!==mf)mf.focus()})}else $("#mfa",ap).addEventListener("input",e=>st.latex=e.target.value);
    $("#nt",ap).addEventListener("input",e=>st.notes=e.target.value);
    $("#ph",ap).onchange=e=>{st.images.push(...e.target.files);$("#phn",ap).textContent=st.images.length+" image(s) attached"};
    if($("#chk",ap))$("#chk",ap).onclick=()=>check(x);
    if($("#revA",ap))$("#revA",ap).onclick=()=>{const mfe=$("math-field",c);if(mfe)st.latex=mfe.value;st.revealA=true;st.revealed=true;drawResult()};
    $("#rev",ap).onclick=()=>{const mfe=$("math-field",c);if(mfe)st.latex=mfe.value;st.revealed=true;if(x.kind==="madas")st.revealS=true;drawResult()};
    if(st.revealed||st.assessed)drawResult()}
  async function check(x){
    const st=x.st;const mfe=$("math-field",c);if(mfe)st.latex=mfe.value;const mfv=st.latex;if(!mfv&&!st.notes&&!st.images.length){toast("Enter an answer, working or a photo first");return}
    const btn=$("#chk",c);btn.disabled=true;btn.innerHTML='<span class="spin"></span> Marking…';
    try{let msImgs=[];if(x.kind==="past"){try{const w=await renderMarkScheme(x.q,900,1);msImgs=await canvasesToBlobs(w);const qw=await renderQuestion(x.q,900);msImgs=[...(await canvasesToBlobs(qw)),...msImgs]}catch(e){}}
      const r=await AI.assess({q:x.q,answerLatex:mfv,answerText:st.notes,images:st.images,msImages:msImgs,isPast:x.kind==="past"});
      r.total=Math.max(0,Math.min(maxOf(x),Math.round(+r.total||0)));st.assessed=r;st.revealed=true;if(st.got==null)st.got=r.total;(r.mistakeTags||[]).forEach(t=>{if(MISTAKES.includes(t)&&!st.mistakes.includes(t))st.mistakes.push(t)});drawResult()}
    catch(e){toast("Could not mark: "+(e.message||e));btn.disabled=false;btn.textContent="Check with AI (indicative)"}
  }
  function drawResult(){
    const x=it(),st=x.st,max=maxOf(x),box=$("#res",c);if(!box)return;const a=st.assessed;
    let body="";
    if(x.kind==="madas"){
      if(st.revealA)body+=`<div class="card" style="margin-top:12px"><h3>Final answer</h3><div id="mma"><span class="spin"></span></div></div>`;
      if(st.revealS)body+=`<div class="card" style="margin-top:12px"><h3>Handwritten solution</h3><div id="mms"><span class="spin"></span></div><div class="xs mute">Supplied by MadasMaths. Some are hard to read: use zoom, or report it below.</div></div>`;
      if(!st.revealA&&!st.revealS)body+=`<div class="note">Nothing is shown until you ask for it.</div>`}
    if(a)body+=`<div class="card" style="margin-top:12px"><div class="row"><h3>Indicative marking</h3><span class="pill w">Not official examiner marking</span></div><div class="grade" style="margin:6px 0">${a.total}<span class="mute" style="font-size:18px"> / ${max}</span></div><p class="small">${mathHtml(a.feedback||"")}</p>${(a.codes||[]).length?`<table class="ms" style="width:100%"><tbody>${a.codes.map(k=>`<tr><td style="width:60px"><span class="mk-b">${esc(k.code)}</span></td><td>${k.awarded?"✓":"✗"} ${mathHtml(k.why||"")}</td></tr>`).join("")}</tbody></table>`:""}${(a.errors||[]).length?`<h4 style="margin-top:10px">Errors spotted</h4><ul class="small">${a.errors.map(e=>`<li>${mathHtml(e)}</li>`).join("")}</ul>`:""}${(a.misunderstandings||[]).length?`<h4>Possible misunderstandings</h4><ul class="small">${a.misunderstandings.map(e=>`<li>${mathHtml(e)}</li>`).join("")}</ul>`:""}${(a.revise||[]).length?`<h4>Suggested revision</h4><ul class="small">${a.revise.map(e=>`<li>${mathHtml(e)}</li>`).join("")}</ul>`:""}</div>`;
    if(x.kind==="ai"){const q=x.q;body+=`<div class="card" style="margin-top:12px"><h3>Worked solution</h3>${q.solution.map(s=>`<div class="sol"><div class="b small">${s.label?"Part ("+esc(s.label)+")":"Solution"}</div><ol class="small" style="padding-left:20px">${s.steps.map(t=>`<li>${mathHtml(t)}</li>`).join("")}</ol><div class="b">Answer: ${mathHtml(s.answer)}</div></div>`).join("")}<h3 style="margin-top:14px">Mark scheme</h3>${q.markScheme.map(m=>`<table class="ms" style="width:100%"><tbody><tr><th colspan="2" class="small">${m.label?"Part ("+esc(m.label)+")":""}</th></tr>${m.rows.map(r=>`<tr><td style="width:60px"><span class="mk-b">${esc(r.code)}</span></td><td>${mathHtml(r.desc)}</td></tr>`).join("")}</tbody></table>`).join("")}${q.commonMistakes.length?`<h3 style="margin-top:14px">Common mistakes</h3><ul class="small">${q.commonMistakes.map(m=>`<li>${mathHtml(m)}</li>`).join("")}</ul>`:""}<div class="xs mute">AI-generated mark scheme (suggested allocation). ${q.msWarn?"Some part-marks don't line up exactly with the scheme rows; treat the split as approximate.":""} ${q.verify&&q.verify.ok?"The final answers were cross-checked by an independent solve.":""}</div></div>`}
    else if(x.kind==="madas"){body+=``}
    else{body+=`<div class="card" style="margin-top:12px"><h3>Official mark scheme</h3><div id="msh"><span class="spin"></span></div><div class="row wrap gap6"><button class="btn ghost sm" id="msmore">Show next mark-scheme page</button><button class="btn ghost sm" id="msopen">Open mark scheme in viewer</button></div><div class="xs mute">Shows the mark-scheme pages for this question (they can include the end of the previous question and the start of the next).</div></div>`}
    body+=`<div class="card hl" style="margin-top:12px"><h3>Record your result</h3>${x.kind==="madas"?`<div class="row wrap gap6" style="margin:8px 0"><span class="small">How did you do?</span>${[[2,"Correct"],[1,"Nearly: right method, a slip"],[0,"Not yet"]].map(([v,l])=>`<span class="chip ${st.got===v?"on":""}" data-got="${v}">${l}</span>`).join("")}</div>`:`<div class="row wrap" style="margin:8px 0"><span class="small">Marks you scored</span><input type="number" id="got" min="0" max="${max}" value="${st.got==null?"":st.got}" style="width:80px"><span>/ ${max}</span>`}${a?`<span class="xs mute">(pre-filled from indicative marking; change if you disagree)</span>`:""}${x.kind==="madas"?"":"</div>"}<div class="small">Mistakes (optional)</div><div class="row wrap gap6" style="margin:6px 0 12px">${MISTAKES.map(m=>`<span class="chip ${st.mistakes.includes(m)?"on":""}" data-mk="${esc(m)}">${esc(m)}</span>`).join("")}</div><div class="row"><button class="btn" id="sv">${S.i<S.items.length-1?"Save & next":"Save & finish"}</button><button class="btn ghost" id="sk">Skip without recording</button></div></div>`;
    box.innerHTML=body;typeset(box);
    if(x.kind==="past"){const load=()=>renderMarkScheme(x.q,Math.min(700,Math.max(300,box.clientWidth-40)),st.msExtra).then(w=>{const h=$("#msh",c);if(h){h.innerHTML="";h.appendChild(w)}}).catch(e=>{const h=$("#msh",c);if(h)h.innerHTML=PDFX.notice(e)});load();
      $("#msmore",c).onclick=()=>{st.msExtra++;load()};$("#msopen",c).onclick=()=>viewPaper(x.q,"ms")}
    if(x.kind==="madas"){
      if(st.revealA)renderMadasAnswer(x.q,Math.min(420,Math.max(200,box.clientWidth-40))).then(w=>{const h=$("#mma",c);if(h){h.innerHTML="";h.appendChild(w)}}).catch(e=>{const h=$("#mma",c);if(h)h.innerHTML=PDFX.notice(e)});
      if(st.revealS)renderMadasSolution(x.q,Math.min(720,Math.max(300,box.clientWidth-40))).then(w=>{const h=$("#mms",c);if(h){h.innerHTML="";h.appendChild(w)}}).catch(e=>{const h=$("#mms",c);if(h)h.innerHTML=PDFX.notice(e)});
      on(box,"click","[data-got]",(e,t)=>{st.got=+t.dataset.got;$$("[data-got]",box).forEach(z=>z.classList.toggle("on",z===t))})}
    else $("#got",c).addEventListener("input",e=>{const v=e.target.value;st.got=v===""?null:Math.max(0,Math.min(max,+v))});
    on(box,"click","[data-mk]",(e,t)=>{const m=t.dataset.mk;st.mistakes.includes(m)?st.mistakes.splice(st.mistakes.indexOf(m),1):st.mistakes.push(m);t.classList.toggle("on")});
    $("#sv",c).onclick=()=>{if(st.got==null){toast(x.kind==="madas"?"Choose how you did":"Enter the marks you scored");return}save(x);next()};
    $("#sk",c).onclick=()=>{pause(x);next()};
  }
  function save(x){const st=x.st;pause(x);if(st.saved)return;st.saved=true;
    const q=x.q,by=st.assessed?(st.got===st.assessed.total?"ai-indicative":"self-after-ai"):"self";const dq=DSof(q);
    Store.force=q._s||null;
    try{Store.put("attempt",uid("a_"),{ts:Date.now(),qid:qidOf(x),src:x.kind,label:labelOf(x),secIds:q.secIds,specRefs:x.kind==="ai"?q.specRefs:[...new Set(q.secIds.flatMap(s=>(dq.secById[s]||{specRefs:[]}).specRefs))],difficulty:x.kind==="ai"?q.difficulty:x.kind==="madas"?"madas-"+(q.tier||0):"past",max:maxOf(x),got:Math.min(maxOf(x),st.got),timeSec:st.timeSec,mistakes:st.mistakes,sessionId:S.id,markedBy:by,paperId:x.kind==="past"?q.paperId:null,qn:x.kind==="past"?q.n:null,answer:(st.latex||"").slice(0,2000),verified:x.kind==="ai"?(q.verify&&q.verify.ok):null})}finally{Store.force=null}}
  function next(){const x=it();pause(x);const rest=S.items.findIndex((z,i)=>!z.st.saved&&!z.skipped&&i>S.i);if(S.i<S.items.length-1){x.skipped=!x.st.saved;S.i++;draw()}else{x.skipped=!x.st.saved;finish()}}
  function finish(){
    clearInterval(tick);S.running=false;const saved=S.items.filter(z=>z.st.saved);const got=saved.reduce((a,z)=>a+z.st.got,0),max=saved.reduce((a,z)=>a+maxOf(z),0);
    Store.put("session",S.id,{ts:Date.now(),secs:S.secs,n:saved.length,got,max,timeSec:Math.round((Date.now()-S.t0)/1000),source:S.cfg.source,difficulty:S.cfg.diff,pathway:S.pathway||null});
    if(S.pathway){const pw=Store.get("pathway",S.pathway.id)||{steps:{}};Store.put("pathway",S.pathway.id,{...pw,steps:{...pw.steps,[S.pathway.step]:{done:true,got,max,ts:Date.now()}}})}
    const byT={};saved.forEach(z=>{[...new Set(z.q.secIds.map(s=>DSof(z.q).topicOfSec[s]))].forEach(t=>{const o=byT[t]=byT[t]||{g:0,m:0};o.g+=z.st.got;o.m+=maxOf(z)})});
    const w=Engine.autoWeaknesses();
    c.innerHTML=`<div class="page-h"><div><h1>Session complete</h1><p>${saved.length} of ${S.items.length} questions recorded</p></div></div>
     <div class="grid g3" style="margin-bottom:16px"><div class="card stat"><span class="l">Score</span><span class="v">${got}/${max}</span><span class="xs mute">${pct(got,max)==null?"":pct(got,max)+"%"}</span></div><div class="card stat"><span class="l">Time</span><span class="v">${fmtT(Math.round((Date.now()-S.t0)/1000))}</span></div><div class="card stat"><span class="l">Questions skipped</span><span class="v">${S.items.length-saved.length}</span></div></div>
     <div class="card"><h3>By topic</h3>${Object.entries(byT).map(([t,o])=>`<div class="row" style="margin:8px 0"><span style="flex:1">${esc(topicName(t))}</span><span style="width:200px">${UI.bar(pct(o.g,o.m),UI.perfCls(pct(o.g,o.m)))}</span><b style="width:64px;text-align:right">${o.g}/${o.m}</b></div>`).join("")||`<div class="mute small">Nothing recorded.</div>`}</div>
     <div class="card" style="margin-top:16px"><h3>What next</h3><p class="small">${w.length?`Based on all your recorded results, the topics needing most work are: ${w.slice(0,3).map(x=>esc(x.title)).join("; ")}.`:`Weaknesses are only flagged after repeated evidence (at least ${Engine.MIN_ATTEMPTS} attempts on a topic), so keep practising to build a reliable picture.`}</p><div class="row wrap"><button class="btn" id="again">Practise again</button><a class="btn sec" href="#weaknesses">My Weaknesses</a><a class="btn ghost" href="#progress">Revision Progress</a></div></div>`;
    $("#again",c).onclick=()=>{P.session=null;go("practice");route()}}
  on(c,"click","[data-i]",(e,t)=>{const x=it();pause(x);S.i=+t.dataset.i;draw()});
  c.addEventListener("click",e=>{if(e.target.closest("#quit")){if(confirm_end())finish()}});
  function confirm_end(){return true}
  draw();tick=setInterval(()=>{if(!document.body.contains(c)||!S.running){clearInterval(tick);return}timerText()},1000);
  onLeave(()=>{clearInterval(tick);try{window.mathVirtualKeyboard&&window.mathVirtualKeyboard.hide()}catch(e){}if(S.running){const x=it();x&&pause(x)}});
}
function viewPaper(q,which){const p=DSof(q).paperById[q.paperId];modal(`<h3>${esc(p.series)} · ${esc(modName(p.module))} — ${which==="qp"?"question paper":"mark scheme"}</h3><div id="vh2"></div>`,m=>{m.style.maxWidth="900px";mountViewer($("#vh2",m),{file:which==="qp"?p.qp:p.ms,page:which==="qp"?q.qpStart:(q.msStart||1),searchable:true})})}

/* ---------- MadasMaths helpers: open the original PDF page, report a problem ---------- */
function viewMadas(q){modal(`<h3>${esc(q.file.title)} — Question ${q.n}</h3><div id="vh3"></div>`,m=>{m.style.maxWidth="900px";mountViewer($("#vh3",m),{file:q.file.pdf,page:(q.q[0]||[1])[0],searchable:false})})}
function reportMadas(q){
  const r=madasRev(q);
  modal(`<h3>Report a problem with this question</h3><p class="small mute">This only affects your own practice: the question is taken out of your sessions and added to your review list on the Question Bank page.</p>
   <div class="col" style="gap:8px;margin:10px 0">${[["topic","It is in the wrong topic"],["subject","It belongs in the other subject (Maths vs Further)"],["crop","The question is cut off or the crop is wrong"],["answer","The answer or solution is missing or unreadable"]].map(([k,l])=>`<label class="opt small"><input type="radio" name="rp" value="${k}" ${k===(r.reason||"topic")?"checked":""}> ${l}</label>`).join("")}</div>
   <div class="row"><button class="btn" id="rpok">Report and remove from my practice</button><button class="btn ghost" id="rpno">Cancel</button></div>`,(m,close)=>{
    $("#rpno",m).onclick=close;
    $("#rpok",m).onclick=()=>{const v=(m.querySelector("input[name=rp]:checked")||{}).value||"topic";Store.force=q._s;try{Store.put("madasrev",q.qid,{action:"report",reason:v,ts:Date.now()})}finally{Store.force=null}close();toast("Reported. It won't appear in your practice again.")}})}
