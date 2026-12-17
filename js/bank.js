/* Question Bank (MadasMaths import status, review queue, processing log) and mixed-subject Random Practice */
const MM_NOTE_ACC="Every question was assigned to a subject and topic by reading its own text (never from its file name, folder or star rating). Three random samples of the questions were then checked by hand against the Edexcel 9MA0 and 9FM0 content: the Maths-versus-Further call was right for about 98% and the topic for about 92%, so some questions will sit in a neighbouring topic. Use “Wrong topic or problem?” on any question; it is removed from your own practice.";
function mmAll(){return [...MMX.m.map(q=>({...q,_g:"maths"})),...MMX.f.map(q=>({...q,_g:"fm"})),...MMX.x.map(q=>({...q,_g:"x"}))]}
function mmCounts(list){const c={found:list.length,maths:0,further:0,review:0,beyond:0,noans:0,nosol:0,unrated:0,tiers:{2:0,3:0,4:0,5:0}};
  list.forEach(q=>{if(q.st==="beyond")c.beyond++;else if(q.st==="review")c.review++;else if(q._g==="maths")c.maths++;else if(q._g==="fm")c.further++;
    if(!q.a.length)c.noans++;if(!q.so.length)c.nosol++;if(!q.t)c.unrated++;else if(q.st==="ok")c.tiers[q.t]=(c.tiers[q.t]||0)+1});return c}
function mmFlagText(q){const m={"no-answer-box":"no printed final answer","no-solution-frame":"no handwritten solution found","no-boundary":"question boundary not found (drill sheet)","unclassified":"could not be classified from its text","drill-or-unbounded":"drill sheet","boundary-risk":"may be Further content","no-section":"no textbook section matched"};return q.fl.map(f=>m[f]||f).join("; ")}
async function mmPreview(q){
  modal(`<h3>${esc(q.file.title)} · Question ${q.n} ${q.stars?`<span class="pill o">(${esc(q.stars)})</span>`:""}</h3><div class="xs mute" style="margin-bottom:8px">${esc(mmFlagText(q)||"No flags")}</div><div id="pv"><span class="spin"></span></div>`,async m=>{
    m.style.maxWidth="900px";const h=$("#pv",m);
    try{h.innerHTML="";const w=Math.min(780,m.clientWidth-40);
      h.appendChild(await renderMadasQuestion(q,w));
      if(q.a.length){h.insertAdjacentHTML("beforeend","<h4>Final answer</h4>");h.appendChild(await renderMadasAnswer(q,360))}
      if(q.so.length){h.insertAdjacentHTML("beforeend","<h4>Handwritten solution</h4>");h.appendChild(await renderMadasSolution(q,Math.min(640,w)))}
    }catch(e){h.innerHTML=PDFX.notice(e)}})}
Views.bank=async c=>{
  const all=mmAll();const sj=Subject.get()==="maths"?"maths":"fm";const mine=all.filter(q=>q._g===sj);
  const dsM=DS.maths,dsF=DS.fm;const byId={};[dsM,dsF].forEach(d=>d&&d.madas.forEach(q=>byId[q.qid]=q));
  all.forEach(q=>{q.file=MMX.files[q.f]});
  const tot=mmCounts(all);const zero=MMX.files.map((f,i)=>({f,i})).filter(z=>!all.some(q=>q.f===z.i));
  const myc=mmCounts(mine);
  const label=sj==="maths"?"A-Level Maths":"A-Level Further Maths";
  const rows=MMX.files.map((f,i)=>{const l=all.filter(q=>q.f===i);const k=mmCounts(l);return {f,i,k,zero:!l.length}}).sort((a,b)=>a.f.title.localeCompare(b.f.title));
  const topicRows=D.spec.modules.flatMap(m=>m.topics.map(t=>{const qs=(D.madas||[]).filter(q=>q.st==="ok"&&D.topicOfSec[q.secIds[0]]===t.id);const tc={2:0,3:0,4:0,5:0,0:0};qs.forEach(q=>tc[q.tier||0]++);return {t,m,n:qs.length,tc}})).filter(r=>r.n||r.m.code==="S"||r.m.code==="M");
  const hold=(D.madas||[]).filter(q=>q.st==="review");
  MMX.x.forEach(q=>{q.file=MMX.files[q.f]});const beyond=MMX.x.filter(q=>q.st==="beyond"),unc=MMX.x.filter(q=>q.st!=="beyond");
  c.innerHTML=`<div class="page-h"><div><h1>Question Bank</h1><p>Everything supplied, what was imported into ${label}, and what is held back and why.</p></div></div>
  <div class="grid g3" style="margin-bottom:14px">
   <div class="card stat"><span class="l">MadasMaths questions found</span><span class="v">${tot.found.toLocaleString()}</span><span class="xs mute">in ${MMX.files.length-zero.length} PDFs · every one accounted for below</span></div>
   <div class="card stat"><span class="l">Ready for practice</span><span class="v">${(tot.maths+tot.further).toLocaleString()}</span><span class="xs mute">Maths ${tot.maths.toLocaleString()} · Further ${tot.further.toLocaleString()}</span></div>
   <div class="card stat"><span class="l">Held back</span><span class="v">${tot.review+tot.beyond}</span><span class="xs mute">${tot.review} need review · ${tot.beyond} beyond both specifications</span></div></div>
  <div class="card" style="margin-bottom:14px"><h3>${label}: questions by original MadasMaths rating</h3>
   <div class="row wrap gap16" style="margin:8px 0">${[2,3,4,5].map(t=>`<div class="stat"><span class="v">${myc.tiers[t]}</span><span class="l">${"★".repeat(t)} ${madasTierName(t)}</span></div>`).join("")}</div>
   <div class="xs mute">Statistics and Mechanics MadasMaths questions: coming soon.</div></div>
  <div class="card" style="margin-bottom:14px"><h3>${label}: ready questions by topic</h3><div style="overflow:auto"><table class="t"><thead><tr><th>Topic</th><th>★★</th><th>★★★</th><th>★★★★</th><th>★★★★★</th><th>Unrated</th><th>Total</th></tr></thead><tbody>${topicRows.map(r=>`<tr><td>${esc(topicName(r.t.id))}</td>${r.n||!(r.m.code==="S"||r.m.code==="M")?[2,3,4,5,0].map(k=>`<td>${r.tc[k]||"–"}</td>`).join("")+`<td><b>${r.n}</b></td>`:`<td colspan="6" class="mute">MadasMaths: coming soon</td>`}</tr>`).join("")}</tbody></table></div></div>
  <div class="card" style="margin-bottom:14px"><div class="row"><h3>Processing log</h3><span class="sp"></span><button class="btn ghost sm" id="dl">${ic("dl")}Download log (JSON)</button></div>
   <div style="overflow:auto"><table class="t"><thead><tr><th>PDF</th><th>Found</th><th>Maths</th><th>Further</th><th>Review</th><th>Beyond specs</th><th>No printed answer</th><th>No solution image</th></tr></thead><tbody>
   ${rows.map(r=>`<tr><td>${esc(r.f.title)} <span class="xs mute">${r.f.pages} pp</span></td>${r.zero?`<td colspan="7" class="mute">Reference sheet: the answers are printed beside each question, so it cannot be used as hidden-answer practice. <a href="#" data-open="${r.i}">Open the PDF</a></td>`:`<td>${r.k.found}</td><td>${r.k.maths}</td><td>${r.k.further}</td><td>${r.k.review}</td><td>${r.k.beyond}</td><td>${r.k.noans}</td><td>${r.k.nosol}</td>`}</tr>`).join("")}
   <tr><td><b>Total</b></td><td><b>${tot.found}</b></td><td><b>${tot.maths}</b></td><td><b>${tot.further}</b></td><td><b>${tot.review}</b></td><td><b>${tot.beyond}</b></td><td><b>${tot.noans}</b></td><td><b>${tot.nosol}</b></td></tr></tbody></table></div>
  <div class="card" style="margin-bottom:14px"><h3>Review queue (${label})</h3>
   ${hold.length?`<table class="t"><thead><tr><th>Question</th><th>Proposed topic</th><th>Why held</th><th></th></tr></thead><tbody>${hold.map(q=>{const r=madasRev(q);return `<tr data-q="${q.qid}"><td>${esc(q.file.title)} · Q${q.n} ${q.stars?`<span class="xs mute">(${esc(q.stars)})</span>`:""}</td><td class="small">${esc(q.secIds.slice(0,1).map(secName).join(""))||"–"}</td><td class="xs">${esc(mmFlagText(q))}</td><td class="row gap6">${q.q.length?`<button class="btn ghost sm" data-pv="${q.qid}">Preview</button>`:""}${r.action==="accept"?`<span class="pill g">Accepted</span><button class="btn ghost sm" data-un="${q.qid}">Undo</button>`:q.q.length&&q.secIds.length?`<button class="btn sm" data-acc="${q.qid}">Accept into practice</button>`:`<span class="xs mute">cannot be accepted</span>`}</td></tr>`}).join("")}</tbody></table>`:`<div class="mute small">Nothing is waiting for review in ${label}.</div>`}</div>
  <div class="card" style="margin-bottom:14px"><h3>Outside both specifications, or unclassified</h3>
   <details><summary class="small b">Show the ${beyond.length+unc.length} questions</summary><table class="t" style="margin-top:8px"><tbody>${[...beyond,...unc].map(q=>`<tr><td>${esc(q.file.title)} · Q${q.n}</td><td class="xs">${esc(q.st==="beyond"?"Beyond both specifications":"Unclassified")}</td><td>${q.q.length?`<button class="btn ghost sm" data-pvx="${q.i}">Preview</button>`:""}</td></tr>`).join("")}</tbody></table></details></div>`;
  const xById={};MMX.x.forEach(q=>{q.file=MMX.files[q.f];xById[q.i]=q});
  on(c,"click","[data-pv]",(e,t)=>mmPreview(byId[t.dataset.pv]));
  on(c,"click","[data-pvx]",(e,t)=>mmPreview(xById[t.dataset.pvx]));
  on(c,"click","[data-acc]",(e,t)=>{const q=byId[t.dataset.acc];Store.force=q._s;try{Store.put("madasrev",q.qid,{action:"accept",ts:Date.now()})}finally{Store.force=null}toast("Accepted into your practice");Views.bank(c)});
  on(c,"click","[data-un]",(e,t)=>{const q=byId[t.dataset.un];Store.force=q._s;try{Store.del("madasrev",q.qid)}finally{Store.force=null}Views.bank(c)});
  on(c,"click","[data-open]",(e,t)=>{e.preventDefault();const f=MMX.files[+t.dataset.open];modal(`<h3>${esc(f.title)}</h3><div id="vh4"></div>`,m=>{m.style.maxWidth="900px";mountViewer($("#vh4",m),{file:f.pdf,page:1,searchable:false})})});
  $("#dl",c).onclick=()=>{const out={generated:new Date().toISOString(),totals:tot,files:rows.map(r=>({pdf:r.f.pdf,pages:r.f.pages,...r.k,referenceSheet:r.zero})),held:[...hold,...beyond,...unc].map(q=>({pdf:q.file.pdf,question:q.n,status:q.st,flags:q.fl}))};
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:"application/json"}));a.download="integrand-madasmaths-processing-log.json";a.click()};
};

/* ---------------- Random Practice: the only place the two subjects' questions meet ---------------- */
const R={subj:"both",source:"pastmadas",diff:"exam",count:10,timed:false,applied:true};
async function inSubject(sub,fn){
  const saved={...D};Object.keys(D).forEach(k=>delete D[k]);Object.assign(D,DS[sub]);Subject.ov=sub;
  try{return await fn()}finally{Subject.ov=null;Object.keys(D).forEach(k=>delete D[k]);Object.assign(D,saved)}}
Views.random=async c=>{
  const have=DS.maths&&DS.fm;
  const seg=(id,opts,cur)=>`<div class="seg" id="${id}">${opts.map(([k,l])=>`<button data-v="${k}" class="${String(cur)===String(k)?"on":""}">${l}</button>`).join("")}</div>`;
  c.innerHTML=`<div class="page-h"><div><h1>Random Practice</h1><p>A random mix of questions from A-Level Maths, Further Maths or both. Each question keeps its subject label, and your results are saved to the right subject.</p></div></div>
  <div class="card" style="max-width:720px"><div class="col" style="gap:16px">
   <div><div class="small b">Subject</div>${seg("rSubj",[["maths","Maths only"],["fm","Further Maths only"],["both","Both"]],R.subj)}</div>
   <div><div class="small b">Question source</div>${seg("rSrc",[["past","Past papers"],["madas","MadasMaths"],["pastmadas","Past papers + MadasMaths"],["ai","AI-generated"],["mixed","Mixed"]],R.source)}<div class="xs mute" style="margin-top:4px">Statistics and Mechanics MadasMaths questions: coming soon.</div></div>
   <div><div class="small b">Difficulty</div>${seg("rDiff",DIFFS,R.diff)}</div>
   <div><div class="small b">Number of questions</div>${seg("rCnt",[5,10,15,20].map(n=>[n,n]),R.count)}</div>
   <label class="opt"><input type="checkbox" id="rTimed" ${R.timed?"checked":""}> Timed (about 1.2 minutes per mark; MadasMaths questions are timed like a 6-mark question)</label>
   <div class="row"><button class="btn" id="rGo" ${have?"":"disabled"}>Start random practice</button></div><div id="rmsg" class="small mute"></div></div></div>`;
  const hook=(id,key,num)=>on(c,"click",`#${id} button`,(e,t)=>{R[key]=num?+t.dataset.v:t.dataset.v;$$(`#${id} button`,c).forEach(b=>b.classList.toggle("on",b===t))});
  hook("rSubj","subj");hook("rSrc","source");hook("rDiff","diff");hook("rCnt","count",1);
  $("#rTimed",c).onchange=e=>R.timed=e.target.checked;
  $("#rGo",c).onclick=()=>buildRandom(c);
};
async function buildRandom(c){
  const msg=t=>{const m=$("#rmsg",c);if(m)m.innerHTML=t};const notes=[];
  const subs=R.subj==="both"?["maths","fm"]:[R.subj];const n=R.count;const cfg={source:R.source,diff:R.diff,count:n,timed:R.timed,format:"mixed",years:null};
  $("#rGo",c).disabled=true;msg('<span class="spin"></span> Choosing questions…');
  const done=new Set(Perf.attempts().filter(a=>a.qid).map(a=>a.qid));
  const items=[];const per=subs.map((s,i)=>Math.floor(n/subs.length)+(i<n%subs.length?1:0));
  const lacks=[];
  for(let k=0;k<subs.length;k++){
    const s=subs[k],want=per[k];const d=DS[s];const allSecs=d.sections.map(x=>x.id);
    let past=[],mad=[];
    await inSubject(s,async()=>{
      if(R.source!=="ai"&&R.source!=="madas"){past=shuffle(pastPool(allSecs,{years:null,format:"mixed"}));const fit=past.filter(DPROXY[R.diff]);if(fit.length>=want)past=fit}
      if(R.source!=="ai"&&R.source!=="past")mad=shuffle(madasPool(allSecs,cfg,d));
    });
    const split=R.source==="mixed"?{past:Math.round(want*0.4),mad:Math.round(want*0.3)}:R.source==="past"?{past:want,mad:0}:R.source==="madas"?{past:0,mad:want}:R.source==="pastmadas"?{past:Math.ceil(want/2),mad:want-Math.ceil(want/2)}:{past:0,mad:0};
    const nPast=Math.min(split.past,past.length),nMad=Math.min(split.mad,mad.length);let nAI=want-nPast-nMad;
    past.sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0));mad.sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0));
    past.slice(0,nPast).forEach(q=>items.push({kind:"past",q,st:newItemState()}));mad.slice(0,nMad).forEach(q=>items.push({kind:"madas",q,st:newItemState()}));
    if(nAI>0&&R.source!=="past"&&R.source!=="madas"&&R.source!=="pastmadas"){
      // AI: premade bank first (Further only has one), then live generation for random subtopics of this subject
      const ord=DIFFS.map(x=>x[0]),di=ord.indexOf(R.diff);
      const cand=shuffle([...d.bank,...Store.dd[s].aiq?Object.values(Store.dd[s].aiq).filter(q=>q&&q.id&&!q.bank&&q.parts):[]].filter(q=>!done.has(q.id))).sort((a,b)=>Math.abs(ord.indexOf(a.difficulty)-di)-Math.abs(ord.indexOf(b.difficulty)-di)).slice(0,nAI);
      cand.forEach(q=>{q._s=s;items.push({kind:"ai",q,st:newItemState()})});nAI-=cand.length;
      if(nAI>0&&AI.ok){
        msg(`<span class="spin"></span> Writing ${nAI} ${SUBJ[s].short} question${nAI>1?"s":""}…`);
        const pickSecs=shuffle(d.sections.filter(x=>x.topic)).slice(0,Math.max(2,Math.min(6,nAI))).map(x=>x.id);
        try{const qs=await inSubject(s,()=>AI.generate({secIds:pickSecs,difficulty:R.diff,count:nAI,format:"mixed",focus:"",exclude:[]}));
          qs.forEach(q=>{q._s=s;q.verify={ok:null,pending:true};items.push({kind:"ai",q,st:newItemState(),live:true})});nAI-=qs.length}
        catch(e){notes.push(`${SUBJ[s].short}: AI generation failed (${e.message||e}).`)}
      }
    }
    // top up any shortfall from the other sources of the same subject
    let short=want-items.filter(x=>x.q._s===s).length;
    if(short>0&&R.source!=="past"&&R.source!=="madas"||(short>0&&R.source==="mixed")){}
    if(short>0){const used=new Set(items.map(x=>x.q.qid||x.q.id));const extra=[...past.filter(q=>!used.has(q.qid)).map(q=>({kind:"past",q,st:newItemState()})),...mad.filter(q=>!used.has(q.qid)).map(q=>({kind:"madas",q,st:newItemState()}))];
      if(R.source==="ai")extra.length=0;extra.slice(0,short).forEach(x=>items.push(x));short=want-items.filter(x=>x.q._s===s).length}
    if(short>0)lacks.push(`${SUBJ[s].short}: only ${want-short} of ${want} available for these settings`);
  }
  if(!items.length){msg(`<span style="color:var(--bad)">No questions could be prepared for these settings. ${notes.concat(lacks).map(esc).join(" ")}</span>`);$("#rGo",c).disabled=false;return}
  notes.push(...lacks);
  const order=shuffle(items);
  P.session={id:uid("s_"),running:true,open:true,subj:Subject.get(),items:order,i:0,t0:Date.now(),cfg,notes,secs:[...new Set(order.flatMap(x=>x.q.secIds||[]))],pathway:null,mixed:subs.length>1,random:true,
    totalMarks:order.reduce((a,x)=>a+(x.kind==="past"?x.q.marks:x.kind==="madas"?2:x.q.totalMarks),0)};
  order.filter(x=>x.live).forEach(x=>{const q=x.q;const sub=q._s;const sv=Subject.ov;Subject.ov=sub;let p;try{p=AI.verify(q)}finally{Subject.ov=sv}p.then(v=>{q.verify=v;if(v.ok){Store.force=sub;try{Store.put("aiq",q.id,q)}finally{Store.force=null}}const el=document.getElementById("vp-"+q.id);if(el)el.innerHTML=vpill(q)})});
  go("practice");
}
