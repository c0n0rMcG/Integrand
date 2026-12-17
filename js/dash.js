/* Dashboard (grades, exam dates + live countdowns, topics to work on, overview) and the Account tab */

/* ---------- exam dates: stored per subject in Store settings (so they sync with the account) ----------
   Further Maths: settings.exams   Maths: settings.exams_m   value: {next:"YYYY-MM-DDTHH:mm", final:"YYYY-MM-DDTHH:mm"}
   The string is the exam's wall-clock time in the browser's own time zone; the countdown is the real time
   elapsed between now and that moment, so it stays correct across daylight-saving changes. */
const examKey=()=>Subject.get()==="maths"?"exams_m":"exams";
const examsOf=()=>Store.settings[examKey()]||{};
function examDate(str){
  const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(str||"");if(!m)return null;
  const d=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);
  return d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[3]?d:null}
const cdParts=ms=>{const s=Math.floor(ms/1000);return {d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60}};
const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const EXAM={next:{title:"Next exam",none:"No date set",hint:"Pick the date of your next exam below.",past:"This exam date has passed. Update it to count down to your next exam."},
  final:{title:"Final A-Level exams",none:"No date set",hint:"Pick the day your final A-Level exams begin below.",past:"Your final exams have started. Good luck! Update the date if it changed."}};
function cdState(kind,str){const d=examDate(str);if(!d)return {st:"none"};const ms=+d-Date.now();return ms>0?{st:"live",ms,d}:{st:"past",d}}
function cdHtml(kind,str){
  const o=cdState(kind,str),big=kind==="final";
  if(o.st==="none")return `<div class="cd-msg"><b>${EXAM[kind].none}</b><span>${EXAM[kind].hint}</span></div>`;
  if(o.st==="past")return `<div class="cd-msg"><b>Date passed</b><span>${EXAM[kind].past}</span></div>`;
  const p=cdParts(o.ms),u=(k,v,l)=>`<span class="cd-u"><b class="cd-n" data-u="${k}">${k==="d"?v:String(v).padStart(2,"0")}</b><i data-l="${k}">${l}</i></span>`;
  return `<div class="cd-units" role="timer" aria-label="${plural(p.d,"day")}, ${plural(p.h,"hour")}, ${plural(p.m,"minute")} remaining">${u("d",p.d,p.d===1?"day":"days")}${u("h",p.h,p.h===1?"hour":"hours")}${u("m",p.m,p.m===1?"minute":"minutes")}${big?u("s",p.s,"seconds"):""}</div>
   <div class="cd-when">${o.d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}, ${o.d.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</div>`}
function cdTick(root){
  $$("[data-cd]",root).forEach(el=>{
    const kind=el.dataset.cd,str=el.dataset.t,o=cdState(kind,str);
    if(o.st!==el.dataset.st){el.dataset.st=o.st;el.innerHTML=cdHtml(kind,str);return}
    if(o.st!=="live")return;
    const p=cdParts(o.ms);
    [["d",p.d],["h",p.h],["m",p.m],["s",p.s]].forEach(([k,v])=>{const n=$(`[data-u="${k}"]`,el);if(!n)return;const t=k==="d"?String(v):String(v).padStart(2,"0");if(n.textContent!==t){n.textContent=t;const l=$(`[data-l="${k}"]`,el);if(l&&k!=="s")l.textContent=({d:["day","days"],h:["hour","hours"],m:["minute","minutes"]})[k][v===1?0:1]}});
    const tm=$("[role=timer]",el);if(tm&&p.s===0)tm.setAttribute("aria-label",`${plural(p.d,"day")}, ${plural(p.h,"hour")}, ${plural(p.m,"minute")} remaining`)});
}

/* ---------- Topics to Work On: ranked from the student's recorded practice attempts (this subject only) ---------- */
function topicsToWorkOn(){
  const att=Perf.attempts(),bt=Perf.byTopic(),ov=Perf.overall();
  const rows=Object.entries(bt).filter(([t])=>D.topicById[t]).map(([t,o])=>({t,n:o.n,got:o.got,max:o.max,acc:o.max?o.got/o.max:null,wrong:o.wrong,last:o.last,trend:Engine.trend(o.recent)})).filter(r=>r.max>0);
  const ready=rows.filter(r=>r.n>=Engine.MIN_ATTEMPTS);
  // blend each topic's accuracy with the overall average so a few marks cannot dominate (shrinkage), then add how often answers were poor
  const prior=ov.max?ov.got/ov.max:0.65,K=6;
  ready.forEach(r=>{const sh=(r.got+prior*K)/(r.max+K);r.need=0.7*(1-sh)+0.3*(r.wrong/r.n)});
  const weak=ready.filter(r=>r.acc<0.7||r.wrong/r.n>=0.4).sort((a,b)=>b.need-a.need);
  return {att:att.length,topics:rows.length,ready:ready.length,weak};
}

/* ===================== DASHBOARD ===================== */
Views.dashboard=async c=>{
  const gr=gradesOf();const ov=Perf.overall();const est=Engine.estimate();
  const secs=D.sections;const covered=secs.filter(s=>Perf.secStatus(s.id)!=="none").length;const mastered=secs.filter(s=>Perf.secStatus(s.id)==="mastered").length;
  const logs=Store.list("paperlog").filter(x=>x.max);const avgPaper=logs.length?Math.round(logs.reduce((a,x)=>a+x.got/x.max,0)/logs.length*100):null;
  const mocks=Store.list("mock").sort((a,b)=>(b.date||"").localeCompare(a.date||""));const m=mocks[0];
  const mins=Perf.revisionMinutes();const wk=Perf.weekly(8);
  const ex=examsOf(),tw=topicsToWorkOn();
  const gsel=k=>`<select class="gr-sel" data-grade="${k}" aria-label="${k==="working"?"Working at grade":k==="predicted"?"Predicted grade":"Target grade"}"><option value="">–</option>${GRADES.map(g=>`<option ${gr[k]===g?"selected":""}>${g}</option>`).join("")}</select>`;
  const rec=Engine.recommend();
  const exCard=(kind)=>{const v=ex[kind]||"",dt=v.slice(0,10),tm=v.slice(11,16)||"09:00";
    return `<div class="card ex ex-${kind}"><div class="ex-h"><h3>${EXAM[kind].title}</h3>${kind==="final"?`<span class="ex-tag">A-Level</span>`:""}</div>
     <div class="cd cd-${kind}" data-cd="${kind}" data-t="${esc(v)}" data-st="${cdState(kind,v).st}">${cdHtml(kind,v)}</div>
     <div class="ex-edit"><label>Date<input type="date" data-ex="${kind}" data-part="date" value="${esc(dt)}" aria-label="${EXAM[kind].title} date"></label><label>Start time<input type="time" data-ex="${kind}" data-part="time" value="${esc(tm)}" aria-label="${EXAM[kind].title} start time"></label><button class="btn ghost sm" data-exclear="${kind}" ${v?"":"disabled"}>Clear</button></div></div>`};
  const twRow=r=>{const p=Math.round(100*r.acc),t=D.topicById[r.t];return `<button class="tw-row" data-tw="${r.t}" title="Practise ${esc(t.name)}"><span class="tw-main"><b>${esc(topicName(r.t))}</b><span class="tw-meta">${p}% correct · ${plural(r.n,"question")} answered · last practised ${ago(r.last)}${r.wrong/r.n>=0.5?" · often below 50%":r.trend==="down"?" · getting worse":""}</span></span><span class="tw-bar">${UI.bar(p,UI.perfCls(p))}</span><span class="tw-go">Practise →</span></button>`};
  const twBody=!tw.att?`<div class="empty small">No practice recorded yet. Answer some questions in <a href="#practicehub">Practice</a> and the topics you find hardest will appear here.</div>`
    :!tw.ready?`<div class="empty small">Not enough practice yet to judge your topics. You have answered ${plural(tw.att,"question")} across ${plural(tw.topics,"topic")}; a topic is assessed once you have answered at least ${Engine.MIN_ATTEMPTS} questions in it. <a href="#practicehub">Keep practising</a>.</div>`
    :tw.weak.length?`<div class="tw-list">${tw.weak.slice(0,5).map(twRow).join("")}</div><div class="xs mute tw-foot">Ranked from your own practice answers: lowest accuracy and most below-50% answers first (topics with at least ${Engine.MIN_ATTEMPTS} answers). <a href="#weaknesses">Full weakness analysis</a></div>`
    :`<div class="empty small">Nothing stands out as weak right now: every topic you have practised (${plural(tw.ready,"topic")}) is at 70% or better. Keep going, and new topics will be assessed as you practise them.</div>`;
  c.innerHTML=`<div class="dash2"><div class="page-h dh"><div><h1>Dashboard</h1><p>${SC().board}. Everything here is calculated from what you record.</p></div></div>
  <section class="dsec"><div class="dsec-h"><h2>Grades</h2></div>
   <div class="card gr-card">
    <div class="gr"><span class="gr-l"><i class="gr-k k1"></i>Working at</span>${gsel("working")}<span class="gr-h">Your own assessment of where you are now</span></div>
    <div class="gr"><span class="gr-l"><i class="gr-k k2"></i>Predicted</span>${gsel("predicted")}<span class="gr-h">Your teacher's or your own prediction.${est?` Estimate from your records: <b>${est.grade}</b> (${est.p}%), not official.`:" No estimate from your records yet."}</span></div>
    <div class="gr"><span class="gr-l"><i class="gr-k k3"></i>Target</span>${gsel("target")}<span class="gr-h">The grade you are aiming for</span></div>
   </div></section>
  <section class="dsec"><div class="dsec-h"><h2>Exams</h2><span class="dsec-s">Dates are saved to your ${Subject.get()==="maths"?"A-Level Maths":"Further Maths"} profile.</span></div>
   <div class="ex-grid">${exCard("final")}${exCard("next")}</div><div id="exwarn" class="xs mute"></div></section>
  <section class="dsec"><div class="dsec-h"><h2>Topics to Work On</h2><span class="dsec-s">Based on your practice answers</span></div><div class="card">${twBody}</div></section>
  <section class="dsec"><div class="dsec-h"><h2>Overview</h2></div>
   <div class="grid g4 ov">
    <div class="card stat"><span class="l">Specification covered</span><span class="v">${pct(covered,secs.length)}%</span><div>${UI.bar(pct(covered,secs.length))}</div><span class="xs mute">${covered} of ${secs.length} textbook subtopics started (anything other than Not started)</span></div>
    <div class="card stat"><span class="l">Topics mastered</span><span class="v">${mastered}</span><div>${UI.bar(pct(mastered,secs.length))}</div><span class="xs mute">of ${secs.length} subtopics marked Mastered</span></div>
    <div class="card stat"><span class="l">Past papers</span><span class="v">${logs.length}</span><span class="xs mute">logged · average ${avgPaper==null?"–":avgPaper+"%"}. Log scores on the Past Papers page.</span></div>
    <div class="card stat"><span class="l">Latest mock result</span>${m?`<span class="v">${m.max?Math.round(100*m.got/m.max)+"%":"–"}${m.grade?` <span class="pill g">${esc(m.grade)}</span>`:""}</span><span class="xs mute">${esc(m.name||"Mock")} · ${esc(m.date||"")} · ${m.got}/${m.max}</span>`:`<span class="mute small">None recorded</span>`}<button class="btn sec sm" data-act="mock" style="align-self:flex-start;margin-top:auto">${m?"Add another":"Add mock result"}</button></div>
   </div>
   <div class="grid g2" style="margin-top:16px">
    <div class="card"><div class="row"><h3>Weekly revision activity</h3><span class="sp"></span><span class="small mute">Total: <b>${Math.floor(mins/60)}h ${mins%60}m</b></span></div><div style="margin-top:14px">${UI.vbars(wk.map(w=>({v:w.min,label:w.label})),v=>Math.round(v)+"m")}</div><div class="xs mute" style="margin-top:8px">Minutes per week: practice time on questions you complete, reading time in the textbook reader and anything you log. <a href="#" data-act="logtime">Log revision time</a></div></div>
    <div class="card"><h3>Overall practice accuracy</h3>${ov.max?`<div class="stat" style="margin:8px 0"><span class="v">${ov.p}%</span><span class="l">${ov.got}/${ov.max} marks across ${Perf.attempts().length} questions</span></div>${UI.bar(ov.p,UI.perfCls(ov.p))}`:`<div class="empty small" style="margin-top:8px">No practice recorded yet. <a href="#practice">Start a practice session</a>.</div>`}</div>
   </div></section>
  <section class="dsec"><div class="dsec-h"><h2>Recommended next steps</h2></div>
   <div id="recs" class="grid gauto">${rec.length?rec.map((r,i)=>`<div class="card"><span class="pill ${r.type==="Weak topic"?"r":r.type==="Past paper"?"g":"w"}">${r.type}</span><h3 style="margin:8px 0 4px">${esc(r.title)}</h3><p class="small mute">${esc(r.why)}</p><button class="btn sec sm" data-rec="${i}">${esc(r.action[0])}</button></div>`).join(""):`<div class="empty" style="grid-column:1/-1">Recommendations appear once you have something recorded. To begin: mark how confident you are on each topic in the <a href="#spec">Specification</a>, or run a first <a href="#practice">practice session</a>.</div>`}</div></section></div>`;

  on(c,"change","[data-grade]",(e,t)=>{Store.saveSettings({[gradesKey()]:{...gradesOf(),[t.dataset.grade]:t.value}});toast("Saved")});
  on(c,"click","[data-rec]",(e,t)=>rec[+t.dataset.rec].action[1]());
  on(c,"click","[data-tw]",(e,t)=>Practice.startFor(D.topicById[t.dataset.tw].sectionIds,{from:"weakness"}));
  on(c,"click","[data-act]",(e,t)=>{e.preventDefault();if(t.dataset.act==="mock")mockModal();else if(t.dataset.act==="logtime")timeModal()});
  // exam dates
  const warn=()=>{const e=examsOf(),a=examDate(e.next),b=examDate(e.final);$("#exwarn",c).textContent=a&&b&&a>b?"Your next exam is dated after your final exams begin. Check both dates.":""};
  const saveEx=kind=>{const dEl=$(`[data-ex="${kind}"][data-part=date]`,c),tEl=$(`[data-ex="${kind}"][data-part=time]`,c);
    const v=dEl.value?`${dEl.value}T${tEl.value||"09:00"}`:"";
    if(v&&!examDate(v)){toast("That date isn't valid");return}
    Store.saveSettings({[examKey()]:{...examsOf(),[kind]:v}});
    const box=$(`[data-cd="${kind}"]`,c);box.dataset.t=v;box.dataset.st="";cdTick(c);$(`[data-exclear="${kind}"]`,c).disabled=!v;warn();toast("Saved")};
  on(c,"change","[data-ex]",(e,t)=>saveEx(t.dataset.ex));
  on(c,"click","[data-exclear]",(e,t)=>{const k=t.dataset.exclear;$(`[data-ex="${k}"][data-part=date]`,c).value="";saveEx(k)});
  warn();
  // live countdowns: tick every second while this page is open; recompute when the tab becomes visible again
  const iv=setInterval(()=>cdTick(c),1000),vis=()=>{if(!document.hidden)cdTick(c)};
  document.addEventListener("visibilitychange",vis);onLeave(()=>{clearInterval(iv);document.removeEventListener("visibilitychange",vis)});
  function mockModal(){modal(`<h3>Add mock result</h3><div class="col" style="margin-top:12px"><input type="text" id="mn" placeholder="Name (e.g. Paper 1 mock)"><input type="text" id="md" value="${today()}"><div class="row"><input type="number" id="mg" placeholder="Marks" style="width:100px"><span>/</span><input type="number" id="mx" value="75" style="width:100px"></div><select id="mgr"><option value="">Grade awarded (optional)</option>${GRADES.map(g=>`<option>${g}</option>`).join("")}</select><div class="row"><span class="sp"></span><button class="btn" id="ms">Save</button></div></div>`,(m,close)=>{$("#ms",m).onclick=()=>{const got=+$("#mg",m).value,max=+$("#mx",m).value;if(!(max>0)||got<0||got>max){toast("Check the marks");return}Store.put("mock",uid("m_"),{name:$("#mn",m).value,date:$("#md",m).value,got,max,grade:$("#mgr",m).value});close();route()}})}
  function timeModal(){modal(`<h3>Log revision time</h3><p class="small mute">For revision away from this site (e.g. paper-and-pen work).</p><div class="col"><input type="number" id="lm" placeholder="Minutes"><input type="text" id="ln" placeholder="What did you revise? (optional)"><div class="row"><span class="sp"></span><button class="btn" id="ls">Save</button></div></div>`,(m,close)=>{$("#ls",m).onclick=()=>{const v=+$("#lm",m).value;if(!(v>0))return;Store.put("rlog",uid("r_"),{ts:Date.now(),minutes:v,kind:"manual",note:$("#ln",m).value});close();route()}})}
};

/* ===================== ACCOUNT ===================== */
let _accRendered=null;
Views.account=async c=>{
  const u=window.Sync&&Sync.user||null;_accRendered=!!u;
  const meta=(u&&u.user_metadata)||{},name=meta.full_name||"";
  const shown=name||(u?u.email.split("@")[0]:"Guest");
  const stat=()=>!u?"Not signed in. Your progress is saved only in this browser.":({syncing:"Syncing…",ok:"Everything is saved to your account.",offline:"Can't reach the server right now. Changes are kept on this device and will upload automatically.",off:"Signed in."})[Sync.status];
  const count=sub=>{const d=Store.dd[sub];return {q:Object.values(d.attempt||{}).filter(a=>!a.hidden).length,p:Object.keys(d.paperlog||{}).length,m:Object.keys(d.mock||{}).length}};
  const cf=count("fm"),cm=count("maths");
  const sets=Store.settings,hasEx=k=>["next","final"].filter(x=>sets[k]&&sets[k][x]).length;
  c.innerHTML=`<div class="dash2"><div class="page-h dh"><div><h1>Account</h1><p>Your profile, sign-in and preferences.</p></div></div>
  <div class="acc-grid">
   <div class="card acc-profile"><div class="acc-id"><span class="acc-av" aria-hidden="true">${esc(shown.charAt(0).toUpperCase())}</span><div><div class="acc-name">${esc(shown)}</div><div class="small mute">${u?esc(u.email):"Not signed in"}</div></div></div>
    <div class="acc-sync"><span class="pill ${u?(Sync.status==="ok"?"g":Sync.status==="offline"?"w":"o"):"w"}" id="accpill">${u?({syncing:"Syncing…",ok:"Synced to account",offline:"Offline, will sync later",off:"Signed in"})[Sync.status]:"Saved in this browser"}</span><span class="small mute" id="accstat">${stat()}</span></div>
    ${u?`<form id="namef" class="acc-form"><label class="small b" for="accn">Display name</label><div class="row wrap gap6"><input type="text" id="accn" value="${esc(name)}" placeholder="Your name" maxlength="60" autocomplete="name"><button class="btn sm" type="submit">Save name</button></div></form>
     <dl class="acc-dl"><dt>Email</dt><dd>${esc(u.email)}</dd>${u.created_at?`<dt>Member since</dt><dd>${new Date(u.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}</dd>`:""}</dl>
     <div class="row wrap gap6"><button class="btn sec" id="accsync">Sync now</button><button class="btn ghost" id="accout">Sign out</button></div>`
    :`<p class="small">Create a free account to keep your grades, exam dates and practice history on every device. What you have already saved in this browser is kept and uploaded when you sign in.</p><div class="row wrap gap6"><button class="btn" id="accin">Sign in</button><button class="btn sec" id="accup">Create account</button></div>`}
   </div>
   <div class="col">
    ${u?`<div class="card"><h3>Password</h3><form id="pwf" class="acc-form"><input type="password" id="pw1" placeholder="New password (at least 6 characters)" autocomplete="new-password" minlength="6" required><input type="password" id="pw2" placeholder="Repeat new password" autocomplete="new-password" minlength="6" required><div class="small" id="pwerr" role="alert" style="color:var(--bad);min-height:1em"></div><button class="btn sm" type="submit" style="align-self:flex-start">Change password</button></form><p class="xs mute" style="margin:8px 0 0">Forgotten it? Sign out and use “Forgot password?” in the sign-in box.</p></div>`:""}
    <div class="card"><h3>Preferences</h3><div class="small mute">Appearance</div><div class="seg" role="group" aria-label="Theme">${[["light","Light"],["dark","Dark"],["system","Match my device"]].map(([k,l])=>`<button data-theme="${k}" class="${Theme.get()===k?"on":""}" aria-pressed="${Theme.get()===k}">${l}</button>`).join("")}</div>
     <div class="small mute" style="margin-top:12px">Current subject</div><div class="small b">${SUBJ[Subject.get()].name} · ${SC().board.replace(/^Edexcel /,"Edexcel ")}</div>
     <p class="xs mute" style="margin:10px 0 0">Grade thresholds, flagged questions and data export are in <a href="#preferences">Settings</a>.</p></div>
    <div class="card"><h3>Your study data</h3><div class="acc-data"><div><b>A-Level Maths</b><span>${plural(cm.q,"practice answer")}</span><span>${plural(cm.p,"paper")} logged · ${plural(cm.m,"mock")}</span><span>${hasEx("exams_m")} of 2 exam dates set</span></div><div><b>Further Maths</b><span>${plural(cf.q,"practice answer")}</span><span>${plural(cf.p,"paper")} logged · ${plural(cf.m,"mock")}</span><span>${hasEx("exams")} of 2 exam dates set</span></div></div><p class="xs mute" style="margin:10px 0 0">The two subjects are stored separately and never mixed.</p></div>
   </div></div></div>`;
  const S=window.Sync;
  if($("#accin",c))$("#accin",c).onclick=()=>S&&S.authModal("in");
  if($("#accup",c))$("#accup",c).onclick=()=>S&&S.authModal("up");
  if($("#accsync",c))$("#accsync",c).onclick=async()=>{await S.run();toast(S.status==="ok"?"Synced":"Could not sync")};
  if($("#accout",c))$("#accout",c).onclick=()=>S.signOutFlow();
  if($("#namef",c))$("#namef",c).onsubmit=async e=>{e.preventDefault();try{await S.setName($("#accn",c).value.trim());toast("Name saved");route()}catch(x){toast(S.nice(x.message||String(x)))}};
  if($("#pwf",c))$("#pwf",c).onsubmit=async e=>{e.preventDefault();const a=$("#pw1",c).value,b=$("#pw2",c).value,er=$("#pwerr",c);er.textContent="";
    if(a.length<6){er.textContent="Use at least 6 characters.";return}if(a!==b){er.textContent="The two passwords don't match.";return}
    try{await S.setPassword(a);$("#pwf",c).reset();toast("Password changed")}catch(x){er.textContent=S.nice(x.message||String(x))}};
  on(c,"click","[data-theme]",(e,b)=>{Theme.set(b.dataset.theme);$$("[data-theme]",c).forEach(x=>{const o=x===b;x.classList.toggle("on",o);x.setAttribute("aria-pressed",o)})});
};
// keep the Account tab in step with sign-in / sync status
window.addEventListener("sync-paint",()=>{
  if(cur.view!=="account"||!window.Sync)return;
  if(_accRendered!==!!Sync.user){route();return}
  const p=$("#accpill"),s=$("#accstat");if(!p||!s||!Sync.user)return;
  p.textContent=({syncing:"Syncing…",ok:"Synced to account",offline:"Offline, will sync later",off:"Signed in"})[Sync.status];
  p.className="pill "+(Sync.status==="ok"?"g":Sync.status==="offline"?"w":"o");
  s.textContent=({syncing:"Syncing…",ok:"Everything is saved to your account.",offline:"Can't reach the server right now. Changes are kept on this device and will upload automatically.",off:"Signed in."})[Sync.status];
});
