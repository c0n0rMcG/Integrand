/* Grouped sidebar tabs: Practice, Official Exam Materials, Weaknesses & Progress */
const HUBS={
 practicehub:{tabs:[["practice","Topic Practice"],["random","Random Practice"],["bank","Question Bank"]],views:{practice:"practice",random:"random",bank:"bank"}},
 materials:{tabs:[["papers","Past Papers"],["spec","Specification"]],views:{papers:"papers",paper:"papers",spec:"spec",topic:"spec"}},
 weaknesses:{tabs:[["weaknesses","My Weaknesses"],["progress","Revision Progress"]],views:{weaknesses:"weaknesses",progress:"progress"}}
};
/* which sidebar item a view belongs to */
function hubOf(v){for(const [h,g] of Object.entries(HUBS))if(v===h||g.views[v])return h;return null}
function subtabs(v){
  const el=document.getElementById("gtabs");if(!el)return;
  const h=hubOf(v);const g=h&&HUBS[h];
  if(!g||v==="practicehub"||v==="materials"||(v==="practice"&&P.session&&P.session.running&&P.session.open)){el.innerHTML="";return}
  const act=g.views[v];
  el.innerHTML=`<div class="gtabs">${g.tabs.map(([k,l])=>`<a href="#${k}" class="${k===act?"on":""}">${l}</a>`).join("")}</div>`}
Views.practicehub=async c=>{
  const card=(href,t,d)=>`<a class="hubcard" href="#${href}"><h3>${t}</h3><p>${d}</p><span class="hubgo">Open →</span></a>`;
  c.innerHTML=`<div class="page-h"><div><h1>Practice</h1><p>Choose how you want to practise.</p></div></div>
  <div class="hubgrid">${card("practice","Topic Practice","Pick topics from the specification and practise past-paper, MadasMaths and AI-generated questions.")}${card("random","Random Practice","A random mix of questions from Maths, Further Maths or both.")}${card("bank","Question Bank","Browse the imported MadasMaths questions, the review queue and what each PDF contributed.")}</div>`};
Views.materials=async c=>{
  const card=(href,t,d)=>`<a class="hubcard" href="#${href}"><h3>${t}</h3><p>${d}</p><span class="hubgo">Open →</span></a>`;
  c.innerHTML=`<div class="page-h"><div><h1>Exam Materials</h1><p>Past papers with their mark schemes, and the Edexcel specification.</p></div></div>
  <div class="hubgrid">${card("papers","Past Papers","Question papers and mark schemes side by side, with your results.")}${card("spec","Specification","The specification broken into topics, with questions and textbook sections for each point.")}</div>`};
(function(){const s=document.createElement("style");s.textContent=`
.hubgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;max-width:900px}
.hubcard{display:flex;flex-direction:column;gap:8px;padding:20px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--ink);box-shadow:var(--sh);transition:transform .15s,border-color .15s}
.hubcard:hover{transform:translateY(-3px);border-color:var(--green);text-decoration:none}
.hubcard h3{color:var(--green-d)}.hubcard p{font-size:13.5px;color:var(--mute);flex:1}.hubgo{font-weight:600;color:var(--green-d);font-size:13px}
#gtabs:empty{display:none}
#gtabs{padding:14px 28px 0}
.gtabs{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);flex-wrap:wrap}
.gtabs a{padding:7px 14px;border-radius:9px;color:var(--ink);font-weight:500;font-size:14px}
.gtabs a:hover{background:var(--line2);text-decoration:none}
.gtabs a.on{background:var(--green);color:#fff;font-weight:600}
@media(max-width:700px){#gtabs{padding:10px 14px 0}}
`;document.head.appendChild(s)})();
