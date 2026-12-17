/* Topic Practice: selection → configuration → session (authentic past questions + AI-generated questions) */
const MISTAKES=["algebra slip","method error","misread question","did not know method","notation","accuracy/rounding","incomplete working","wrong formula","ran out of time"];
const P={sel:new Set(),selBy:{},mod:{},open:new Set(),_s:null,countFixed:false,cfg:{source:"pastmadas",diff:"exam",count:10,custom:"",format:"mixed",timed:false,years:null},mode:"chapter",filter:"",chat:[],found:null,session:null,pathway:null,note:""};
const Practice={
 startFor(secIds,o={}){ensureSel();P.sel.clear();secIds.forEach(i=>P.sel.add(i));P.countFixed=!!o.count;savePsel();Object.assign(P.cfg,{source:o.source||P.cfg.source,diff:o.diff||P.cfg.diff,count:o.count||P.cfg.count,format:o.format||P.cfg.format});P.pathway=o.pathway||null;P.note=o.focus||"";P.found=null;P.session=null;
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

/* ---------------- selection state (one set per subject, saved in settings so it survives reloads and syncs) ---------------- */
const MODLBL={PY1:"Pure 1",PY2:"Pure 2",AY1:"Applied 1",AY2:"Applied 2"};
const bookLabel=b=>MODLBL[b.code]||b.code;
const bookSub=b=>b.title.replace(/^Edexcel (AS and )?A level (Further )?Mathematics: /,"");
function ensureSel(){
  const s=Subject.get();if(P._s===s)return;
  if(P._s)P.selBy[P._s]=P.sel;
  P.sel=P.selBy[s]||new Set(((Store.settings["psel_"+s])||[]).filter(id=>D.secById[id]));
  P.selBy[s]=P.sel;P._s=s;
  if(!P._cfgLoaded){P._cfgLoaded=true;const c=Store.settings.pcfg||{};
    if(["past","madas","pastmadas","ai","mixed"].includes(c.source))P.cfg.source=c.source;
    if(DIFFS.some(d=>d[0]===c.diff))P.cfg.diff=c.diff;if(typeof c.timed==="boolean")P.cfg.timed=c.timed}
}
function savePsel(){const s=Subject.get();Store.saveSettings({["psel_"+s]:[...P.sel],pcfg:{source:P.cfg.source,diff:P.cfg.diff,timed:P.cfg.timed}})}
const autoCount=secs=>{const mods=new Set(secs.map(s=>(D.secById[s]||{}).book));return Math.max(10,Math.min(20,mods.size*5))};
/* round-robin across modules so a mixed selection really contains every chosen module */
function spread(arr,secs){const set=new Set(secs),g={};arr.forEach(q=>{const s=q.secIds.find(x=>set.has(x));const k=s?(D.secById[s]||{}).book:"?";(g[k]=g[k]||[]).push(q)});
  const ls=Object.values(g),out=[];for(let i=0;ls.some(l=>i<l.length);i++)ls.forEach(l=>{if(i<l.length)out.push(l[i])});return out}

/* ---------------- setup view ---------------- */
Views.practice=async (c,arg)=>{
  if(P.session&&P.session.running&&P.session.subj&&P.session.subj!==Subject.get())P.session=null; // never carry a session across subjects
  if(P.session&&P.session.running&&P.session.open){return runSession(c)}
  ensureSel();
  {const host=c;c=document.createElement("div");host.innerHTML="";host.appendChild(c)} // fresh node: listeners from earlier renders of #content must not see this view
  const sub=Subject.get(),hasMad=!!(D.madasReady&&D.madasReady.length);
  if(P.cfg.source==="pastmadas"&&!hasMad)P.cfg.source="past";
  if(P.cfg.source==="madas"&&!hasMad)P.cfg.source="past";
  const years=[...new Set(D.papers.map(p=>p.year))].sort();if(!P.cfg.years)P.cfg.years=new Set(years);
  P.cfg.format="mixed";
  const books=D.books;
  if(!P.mod[sub]||!books.some(b=>b.code===P.mod[sub]))P.mod[sub]=(books.find(b=>D.sections.some(s=>s.book===b.code&&P.sel.has(s.id)))||books[0]).code;
  const chMap={};
  const chapsOf=code=>{const g=[];D.sections.filter(s=>s.book===code).forEach(s=>{let x=g.find(y=>y.name===s.chapter);if(!x){x={name:s.chapter,ids:[]};g.push(x)}x.ids.push(s.id)});return g};
  const bkSecs=code=>D.sections.filter(s=>s.book===code).map(s=>s.id);
  const srcs=[["past","Past papers","Real Edexcel exam questions"],...(hasMad?[["madas","MadasMaths","Graded practice questions"],["pastmadas","Past papers + MadasMaths","Both sources together"]]:[]),["ai","AI-generated","Premade and live-written questions"],["mixed","Mixed","Past papers, MadasMaths and AI"]];
  const srcLabel=k=>(srcs.find(s=>s[0]===k)||[0,k])[1];
  const secName2=i=>{const s=D.secById[i];return s?s.title:i};
  const listHtml=()=>{
    const b=books.find(x=>x.code===P.mod[sub]),q=P.filter.trim().toLowerCase();
    const html=chapsOf(b.code).map(x=>{
      const key=b.code+"|"+x.name;chMap[key]=x.ids;
      const m=x.name.match(/^(\d+)\s+(.*)$/)||[0,"",x.name];
      const ids=q?x.ids.filter(i=>(x.name+" "+secName2(i)).toLowerCase().includes(q)):x.ids;
      if(!ids.length)return "";
      const open=P.open.has(key)||!!q;
      return `<details class="pk-ch" data-key="${esc(key)}" ${open?"open":""}><summary><input type="checkbox" data-ch-cb="${esc(key)}" aria-label="Select every topic in chapter ${esc(x.name)}"><span class="pk-cn"><b>Chapter ${esc(m[1])}</b> ${esc(m[2])}</span><span class="pk-cc" data-cc="${esc(key)}"></span><i class="pk-chev" aria-hidden="true"></i></summary>
       <div class="pk-kids">${ids.map(i=>{const p=D.secFreq[i]||0,md=D.madasFreq[i]||0;return `<label class="pk-leaf"><input type="checkbox" data-sec-cb="${i}"><span>${esc(secName2(i))}</span><span class="xs mute pk-n">${p} past${hasMad?" · "+md+" Madas":""}</span></label>`}).join("")}</div></details>`}).join("");
    return html||`<div class="small mute" style="padding:14px 4px">No topics match “${esc(P.filter)}” in ${esc(bookLabel(b))}.</div>`};
  const modsHtml=()=>books.map(b=>`<button type="button" role="tab" class="pk-mod ${b.code===P.mod[sub]?"on":""}" data-mod="${b.code}" aria-selected="${b.code===P.mod[sub]}" title="${esc(bookSub(b))}"><span>${esc(bookLabel(b))}</span><em class="pk-badge" data-mb="${b.code}"></em></button>`).join("");
  const drawList=()=>{
    const b=books.find(x=>x.code===P.mod[sub]);
    $("#pkmods",c).innerHTML=modsHtml();
    $("#pkhead",c).innerHTML=`<div><b>${esc(bookLabel(b))}</b><span class="mute small"> · ${esc(bookSub(b))}</span></div><div class="xs pk-links"><a href="#" data-bk-all="${b.code}">Select all</a><a href="#" data-bk-none="${b.code}">Clear module</a><a href="#" data-exp="1">Expand all</a><a href="#" data-exp="0">Collapse all</a></div>`;
    $("#pklist",c).innerHTML=listHtml();sync()};
  const avail=(ids)=>{const pool=pastPool(ids,P.cfg),mp=madasPool(ids,P.cfg),ai=D.bank.filter(q=>q.secIds.some(s=>ids.includes(s))).length;return {pool,mp,ai}};
  function sync(){
    const secs=[...P.sel];
    $$("[data-sec-cb]",c).forEach(cb=>cb.checked=P.sel.has(cb.dataset.secCb));
    $$("[data-ch-cb]",c).forEach(cb=>{const ids=chMap[cb.dataset.chCb],n=ids.filter(s=>P.sel.has(s)).length;cb.checked=n===ids.length&&n>0;cb.indeterminate=n>0&&n<ids.length;
      const d=cb.closest("details");if(d)d.classList.toggle("has",n>0);const cc=$(`[data-cc="${CSS.escape(cb.dataset.chCb)}"]`,c);if(cc)cc.textContent=n?`${n}/${ids.length}`:`${ids.length} topics`;if(cc)cc.classList.toggle("on",n>0)});
    books.forEach(b=>{const n=bkSecs(b.code).filter(s=>P.sel.has(s)).length;const e=$(`[data-mb="${b.code}"]`,c);if(e){e.textContent=n||"";e.style.display=n?"":"none"}});
    const total=secs.length,mods=books.filter(b=>bkSecs(b.code).some(s=>P.sel.has(s)));
    $("#pkcount",c).innerHTML=total?`<b>${total}</b> topic${total===1?"":"s"} · <b>${mods.length}</b> module${mods.length===1?"":"s"}`:`<span class="mute">No topics selected</span>`;
    $("#pkclear",c).style.visibility=total?"visible":"hidden";
    const all=avail(secs);const cnt=(k,n)=>{const e=$(`[data-cnt="${k}"]`,c);if(e)e.textContent=total?String(n):""};
    cnt("past",all.pool.length);cnt("madas",all.mp.length);cnt("ai",all.ai?all.ai+"+":"live");cnt("mixed",all.pool.length+all.mp.length+all.ai);cnt("pastmadas",all.pool.length+all.mp.length);
    const src=P.cfg.source,usesMad=src==="madas"||src==="pastmadas"||src==="mixed";
    const lines=mods.map(b=>{const ids=bkSecs(b.code).filter(s=>P.sel.has(s)),a=avail(ids);
      const n=src==="past"?a.pool.length:src==="madas"?a.mp.length:src==="pastmadas"?a.pool.length+a.mp.length:src==="ai"?a.ai:a.pool.length+a.mp.length+a.ai;
      const live=(src==="ai"||src==="mixed")&&AI.ok;
      const stat=sub==="maths"&&(b.code==="AY1"||b.code==="AY2");
      let note="";if(usesMad&&stat&&src==="madas")note=" MadasMaths Statistics and Mechanics is coming soon.";
      else if(usesMad&&stat)note=" (MadasMaths Statistics and Mechanics: coming soon.)";
      const bad=n===0&&!live;
      return `<li class="${bad?"warn":""}"><b>${esc(bookLabel(b))}</b> · ${ids.length} topic${ids.length===1?"":"s"} · ${bad?(src==="ai"?"no premade AI questions (live AI isn't available in this view)":"no questions from this source"):n+" question"+(n===1?"":"s")+" available"+(live?" + live AI":"")}${esc(note)}</li>`}).join("");
    $("#pkav",c).innerHTML=total?`<ul>${lines}</ul>`:"";
    const go=$("#go",c);go.disabled=!total;$("#gonote",c).textContent=total?`${autoCount(secs)} questions · ${srcLabel(src)} · ${dlabel(P.cfg.diff)}${P.cfg.timed?" · timed":""}`:"Choose at least one topic to continue";
  }
  c.innerHTML=`<div class="page-h"><div><h1>Topic Practice</h1><p>Pick a module, tick the topics you want, then generate one combined practice set. Your choices stay saved while you switch modules.</p></div></div>
  ${P.session&&P.session.running?`<div class="note" style="margin-bottom:14px"><b>You have a session in progress</b> (${P.session.items.length} questions, from an earlier selection). The questions below come only from what you select now. <button class="btn sm" id="resume" type="button">Resume it</button> <button class="btn ghost sm" id="discard" type="button">Discard it</button></div>`:""}
  ${P.pathway?`<div class="note" style="margin-bottom:14px"><b>Revision pathway session.</b> Step ${P.pathway.step} of a pathway for your weakness. Settings are pre-filled; adjust if you like.</div>`:""}
  <div class="pk">
   <section class="card pk-left" aria-label="Topic selection">
    <div class="row wrap gap6" style="margin-bottom:12px"><h3 style="margin:0">Choose topics</h3><span class="sp"></span><span class="small" id="pkcount"></span><button class="btn ghost sm" id="pkclear" type="button">Clear all</button></div>
    <div class="pk-mods" id="pkmods" role="tablist" aria-label="Module"></div>
    <div class="pk-bar"><div id="pkhead" class="pk-head"></div></div>
    <input type="search" id="tf" class="pk-filter" placeholder="Filter topics…" aria-label="Filter topics" value="${esc(P.filter)}">
    <div id="pklist" class="pk-list"></div>
   </section>
   <aside class="card pk-right" aria-label="Practice setup">
    <h3 style="margin:0 0 12px">Practice setup</h3>
    <div class="pk-sec"><div class="pk-lab">Question sources</div><div class="pk-src" id="sSrc" role="radiogroup">${srcs.map(([k,l,d])=>`<button type="button" role="radio" aria-checked="${P.cfg.source===k}" data-v="${k}" class="${P.cfg.source===k?"on":""}"><span class="pk-radio"></span><span class="pk-st"><b>${l}</b><span class="xs">${d}</span></span><span class="xs pk-ct" data-cnt="${k}"></span></button>`).join("")}</div></div>
    <div class="pk-sec"><div class="pk-lab">Difficulty</div><div class="seg" id="sDiff">${DIFFS.map(([k,l])=>`<button type="button" data-v="${k}" class="${P.cfg.diff===k?"on":""}">${l}</button>`).join("")}</div>
     <details class="xs mute pk-why"><summary>How difficulty works</summary>Past papers aren't labelled by difficulty, so they use a proxy: later questions with more marks count as harder. MadasMaths questions use their own star rating: Easy = ★★ warm-up, Intermediate = ★★★ exam-level, Difficult = ★★★★ high-level exam, Very difficult = ★★★★★ above exam-level, Examination-level = ★★★ and ★★★★. A half star (★★★+) is filed under the lower tier.</details></div>
    <div class="pk-sec"><div class="pk-lab">Timed practice</div><label class="pk-switch"><input type="checkbox" id="timed" ${P.cfg.timed?"checked":""}><span class="pk-track"></span><span class="small">Time me (about 1.2 min per mark, as in the exam)</span></label></div>
    <div id="pkav" class="pk-av" aria-live="polite"></div>
    <button class="btn pk-go" id="go" type="button">Generate practice set</button><div class="xs mute pk-gn" id="gonote"></div>
   </aside></div>`;
  drawList();
  {const rs=$("#resume",c),ds=$("#discard",c);if(rs)rs.onclick=()=>{P.session.open=true;route()};if(ds)ds.onclick=()=>{P.session=null;route()}}
  const tf=$("#tf",c);tf.addEventListener("input",()=>{P.filter=tf.value;$("#pklist",c).innerHTML=listHtml();sync()});
  on(c,"click","[data-mod]",(e,t)=>{P.mod[sub]=t.dataset.mod;drawList()});
  c.addEventListener("toggle",e=>{const d=e.target;if(d.classList&&d.classList.contains("pk-ch")&&!P.filter){d.open?P.open.add(d.dataset.key):P.open.delete(d.dataset.key)}},true);
  on(c,"click","[data-bk-all],[data-bk-none]",(e,t)=>{e.preventDefault();const all=t.hasAttribute("data-bk-all");bkSecs(t.dataset.bkAll||t.dataset.bkNone).forEach(s=>all?P.sel.add(s):P.sel.delete(s));P.countFixed=false;P.note="";P.pathway=null;savePsel();sync()});
  on(c,"click","[data-exp]",(e,t)=>{e.preventDefault();const o=t.dataset.exp==="1";$$("details.pk-ch",c).forEach(d=>{d.open=o;o?P.open.add(d.dataset.key):P.open.delete(d.dataset.key)})});
  $("#pkclear",c).onclick=()=>{P.sel.clear();P.countFixed=false;P.note="";P.pathway=null;savePsel();sync()};
  c.addEventListener("change",e=>{const t=e.target;
    if(t.dataset.secCb)t.checked?P.sel.add(t.dataset.secCb):P.sel.delete(t.dataset.secCb);
    else if(t.dataset.chCb)chMap[t.dataset.chCb].forEach(s=>t.checked?P.sel.add(s):P.sel.delete(s));
    else if(t.id==="timed")P.cfg.timed=t.checked;else return;
    if(t.dataset.secCb||t.dataset.chCb){P.note="";P.pathway=null}
    P.countFixed=false;savePsel();sync()});
  const seg=(id,key)=>on(c,"click",`#${id} button`,(e,t)=>{P.cfg[key]=t.dataset.v;$$(`#${id} button`,c).forEach(b=>{b.classList.toggle("on",b===t);b.setAttribute("aria-checked",b===t)});P.countFixed=false;savePsel();sync()});
  seg("sSrc","source");seg("sDiff","diff");
  $("#go",c).onclick=()=>Practice.begin();
};

/* ---------------- building a session ---------------- */
Practice.begin=async function(){
  ensureSel();const secs=[...P.sel].filter(id=>D.secById[id]); // only the active subject's current selection
  if(!secs.length){toast("Choose at least one topic");return}
  P.session=null;P.found=null;
  const cfg={...P.cfg,years:new Set(P.cfg.years)};const n=P.countFixed?cfg.count:autoCount(secs);
  const c=$("#content");
  const prog=t=>{c.innerHTML=`<div class="card" style="max-width:560px;margin:60px auto;text-align:center"><div class="spin" style="width:30px;height:30px"></div><h3 style="margin-top:14px">Preparing your session</h3><p class="mute small" id="pmsg">${esc(t)}</p></div>`};
  prog("Selecting authentic past-paper questions…");
  let pool=pastPool(secs,cfg),notes=[];
  const fit=pool.filter(DPROXY[cfg.diff]);if(cfg.source!=="ai"){if(fit.length>=Math.min(2,pool.length))pool=fit;else if(pool.length)notes.push("Few past questions fit the difficulty proxy, so the difficulty filter was relaxed for them.")}
  const done=new Set(Perf.attempts().filter(a=>a.qid).map(a=>a.qid));
  pool=spread(shuffle(pool).sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0)),secs);
  const mpool=(cfg.source==="past"||cfg.source==="ai")?[]:spread(shuffle(madasPool(secs,cfg)).sort((a,b)=>(done.has(a.qid)?1:0)-(done.has(b.qid)?1:0)),secs);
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
    const picked=spread(shuffle(cand).sort((x,y)=>dist(x)-dist(y)),secs).slice(0,nAI);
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
  P.session={id:uid("s_"),running:true,open:true,subj:Subject.get(),items:order,i:0,t0:Date.now(),cfg,notes,secs,pathway:P.pathway,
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
  onLeave(()=>{S.open=false;clearInterval(tick);try{window.mathVirtualKeyboard&&window.mathVirtualKeyboard.hide()}catch(e){}if(S.running){const x=it();x&&pause(x)}});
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
