/* Subject state, homepage, and the A-Level Maths holding page */
const SUBJ={fm:{name:"A-Level Further Mathematics",short:"Further Maths"},maths:{name:"A-Level Mathematics",short:"A-Level Maths"}};
const Subject={ov:null,get(){if(this.ov)return this.ov;try{return localStorage.getItem("integrand-subject")==="maths"?"maths":"fm"}catch(e){return "fm"}},
 set(s){try{localStorage.setItem("integrand-subject",s==="maths"?"maths":"fm")}catch(e){}document.body.dataset.subject=s==="maths"?"maths":"fm"}};
const HOME_POINTS={
 fm:["Further Pure Mathematics","Further Mechanics and Statistics","Textbook library","Past examination papers and mark schemes","Topic-specific MadasMaths practice","AI-generated questions","Weakness tracking and revision analytics"],
 maths:["Pure Mathematics","Statistics","Mechanics","Textbook library","Past examination papers and mark schemes","Topic-specific MadasMaths practice","AI-generated questions","Weakness tracking and revision analytics"]};
const Theme={get(){try{return localStorage.getItem("integrand-theme")||"light"}catch(e){return "light"}},
 eff(){const t=this.get();return t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t},
 apply(){document.body.dataset.theme=this.eff()},
 set(t){try{localStorage.setItem("integrand-theme",t)}catch(e){}Store.saveSettings({theme:t});this.apply()}};
if(window.matchMedia)matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>Theme.apply());
const noMotion=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function enterSubject(s){
  Subject.set(s);
  if(noMotion()){go("dashboard");return}
  const v=document.createElement("div");v.className="veil";document.body.appendChild(v);
  requestAnimationFrame(()=>v.classList.add("in"));
  setTimeout(()=>{go("dashboard");v.classList.remove("in");setTimeout(()=>v.remove(),260)},230);
}
Views.home=async c=>{
  const touch=window.matchMedia&&matchMedia("(hover: none), (max-width: 900px)").matches;
  const card=s=>`<section class="scard ${s}" data-s="${s}" tabindex="0" aria-label="${SUBJ[s].name}">
    <div class="sc-top"><span class="sc-dot"></span><h2>${SUBJ[s].name}</h2></div>
    <p class="sc-sub">${s==="fm"?"Core Pure, Further Mechanics, Further Statistics":"Pure, Statistics and Mechanics"} · Edexcel ${s==="fm"?"9FM0":"9MA0"}</p>
    <div class="sc-info"><div><ul>${HOME_POINTS[s].map(x=>`<li>${x}</li>`).join("")}</ul></div></div>
    <div class="sc-act"><button class="sc-go" data-enter="${s}">Enter ${SUBJ[s].name} →</button><button class="sc-more" data-more="${s}" aria-expanded="false">What's included</button></div></section>`;
  c.innerHTML=`<div class="home"><span id="hacct" style="position:absolute;top:4px;right:52px;z-index:2;display:flex;gap:8px;align-items:center"></span><button class="h-theme" id="hth" title="Light or dark mode" aria-label="Switch between light and dark mode"></button><div class="h-glyphs" aria-hidden="true"><span>∫</span><span>π</span><span>∑</span><span>√</span><span>θ</span><span>∞</span><span>dx</span><span>Δ</span></div>
   <div class="h-stage">${card("maths")}<div class="h-logo"><img src="img/logo.png" alt="Integrand"><p class="h-tag">Your number <span class="eul" aria-label="negative e to the i pi">&minus;e<sup><i>i</i>&pi;</sup></span> for A-Level Mathematics and Further Mathematics revision.</p></div>${card("fm")}</div>
   <div class="h-tools"><div class="ht-h">Tools for both qualifications</div>
    <div class="ht-row">
     <button class="ht-card" data-random><b>Random Practice</b><span>Questions from Maths, Further Maths or both, by difficulty and source.</span><i class="on">Open</i></button>
     <button class="ht-card" data-formulae><b>Formulae booklet</b><span>Pearson Edexcel formulae and statistical tables.</span><i class="on">Open</i></button>
     <div class="ht-card off" aria-disabled="true"><b>More tools</b><span>Calculators and study utilities.</span><i>Coming soon</i></div>
    </div></div></div>`;
  const eul=$(".eul",c);window.__katexReady.then(()=>{try{if(window.katex)katex.render("-e^{i\\pi}",eul,{throwOnError:false})}catch(e){}});
  if(window.Sync)Sync.ui();const hth=$("#hth",c);const paint=()=>{hth.textContent=Theme.eff()==="dark"?"☀":"☾"};paint();hth.onclick=()=>{Theme.set(Theme.eff()==="dark"?"light":"dark");paint()};
  on(c,"click","[data-enter]",(e,t)=>{e.stopPropagation();enterSubject(t.dataset.enter)});
  on(c,"click","[data-more]",(e,t)=>{e.stopPropagation();const sc=t.closest(".scard");const o=sc.classList.toggle("open");t.setAttribute("aria-expanded",o);$$(".scard",c).forEach(x=>{if(x!==sc){x.classList.remove("open");$("[data-more]",x).setAttribute("aria-expanded","false")}})});
  on(c,"click",".scard",(e,t)=>{if(!touch)enterSubject(t.dataset.s)});
  on(c,"keydown",".scard",(e,t)=>{if(e.key==="Enter"&&e.target===t)enterSubject(t.dataset.s)});
  on(c,"click","[data-random]",()=>{Subject.get();go("random")});
  on(c,"click","[data-formulae]",()=>modal(`<h3>Formulae booklet</h3><div id="fbh"></div>`,m=>{m.style.maxWidth="900px";m.parentNode.style.alignItems="start";mountViewer($("#fbh",m),{file:"pearson-edexcel-a-level-gce-in-mathematics-formulae-book.pdf",page:1,searchable:true})}));
};
Views.mathsPending=async c=>{
  c.innerHTML=`<div class="page-h"><div><h1>A-Level Mathematics</h1><p>Edexcel 9MA0 · Pure, Statistics and Mechanics</p></div></div>
  <div class="card hl"><h3>This environment is being built</h3>
  <p class="small" style="margin-top:6px">The Maths textbooks, past papers, mark schemes and specification are being added, so nothing is shown here yet and no content has been faked. It will have the same pages as Further Maths: Dashboard, Textbook Library, Past Papers, Specification, Topic Practice, My Weaknesses and Revision Progress.</p>
  <p class="small mute" style="margin-bottom:0">Your Further Maths progress is untouched. Use the switcher in the sidebar to return to it.</p></div>`;
};
