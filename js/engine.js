/* weakness identification, recommendations, grade estimate – all computed from the student's recorded data */
const Engine={
 MIN_ATTEMPTS:3,MIN_MARKS:10,
 trend(recent){ // recent: [{ts,p}] ascending
  if(recent.length<5)return null;const r=[...recent].sort((a,b)=>a.ts-b.ts);const k=Math.max(2,Math.floor(r.length/2));
  const a=r.slice(0,r.length-k),b=r.slice(-k);const m=x=>x.reduce((s,y)=>s+y.p,0)/x.length;const d=m(b)-m(a);return d>=0.1?"up":d<=-0.1?"down":"flat"},
 conf(secIds){const v=secIds.map(i=>Perf.secConf(i)).filter(Boolean);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null},
 repeatShare(o){const v=Object.values(o.mistakes||{});if(!v.length||!o.n)return 0;return Math.min(1,Math.max(...v)/o.n)},
 /** relative weaknesses from recorded results (needs repeated evidence) */
 autoWeaknesses(){
  const bt=Perf.byTopic(),ov=Perf.overall(),res=[];const maxF=Math.max(1,...Object.values(D.topicFreq));
  Object.entries(bt).forEach(([tid,o])=>{
    if(o.n<this.MIN_ATTEMPTS||o.max<this.MIN_MARKS)return;const p=o.got/o.max;
    const rel=ov.p!=null&&p*100<=ov.p-15&&o.wrong>=2,abs=p<0.6&&o.wrong>=2;if(!rel&&!abs)return;
    const t=D.topicById[tid];const c=this.conf(t.sectionIds);
    const score=.35*(1-p)+.2*(c==null?.4:(5-c)/4)+.15*this.repeatShare(o)+.15*(o.wrong/o.n)+.15*((D.topicFreq[tid]||0)/maxF);
    const reasons=[`${Math.round(p*100)}% across ${o.n} recorded attempts (${o.got}/${o.max} marks)`,`${o.wrong} attempts scored under 50%`];
    if(rel)reasons.push(`${Math.round(ov.p-p*100)} points below your overall average of ${ov.p}%`);
    const top=Object.entries(o.mistakes).sort((a,b)=>b[1]-a[1])[0];if(top&&top[1]>=2)reasons.push(`Repeated mistake: ${top[0]} (${top[1]}×)`);
    if(c!=null&&c<=2.5)reasons.push(`Your own confidence is low (${fmt1(c)}/5)`);
    reasons.push(`Examined in ${D.topicFreq[tid]||0} of the ${D.questions.length} past-paper questions (importance)`);
    res.push({kind:"topic",topicId:tid,secIds:t.sectionIds,score,p,n:o.n,trend:this.trend(o.recent),reasons,title:topicName(tid)})
  });
  return res.sort((a,b)=>b.score-a.score)},
 manual(){return Store.list("weak").map(w=>{const sec=w.secIds||[];const bs=Perf.bySection();let g=0,m=0,n=0;sec.forEach(i=>{const o=bs[i];if(o){g+=o.got;m+=o.max;n+=o.n}});
   const score=.5*((5-(w.conf||3))/4)+.3*(m?(1-g/m):.4)+.2*(sec.length?Math.max(...sec.map(i=>(D.secFreq[i]||0)))/Math.max(1,...Object.values(D.secFreq)):.2);
   return {kind:"manual",id:w.id,w,secIds:sec,score,p:m?g/m:null,n,title:w.title||secName(sec[0])}}).sort((a,b)=>b.score-a.score)},
 improving(){const bt=Perf.byTopic();return Object.entries(bt).filter(([,o])=>o.n>=5&&this.trend(o.recent)==="up").map(([t,o])=>({topicId:t,p:o.got/o.max}))},
 mastered(){const bt=Perf.byTopic();const out=[];Object.entries(D.topicById).forEach(([tid,t])=>{const st=Perf.topicStatus(tid);const o=bt[tid];const byStatus=st.n&&st.c.mastered===st.n;const byPerf=o&&o.n>=5&&o.max>=20&&o.got/o.max>=0.85;if(byStatus||byPerf)out.push({topicId:tid,reason:byStatus?"all subtopics marked Mastered":`${Math.round(100*o.got/o.max)}% over ${o.n} attempts`})});return out},
 /** indicative grade estimate (never an official prediction) */
 estimate(){
  const logs=Store.list("paperlog").filter(x=>x.max);const ov=Perf.overall();const parts=[];
  if(logs.length){const p=logs.reduce((a,x)=>a+x.got/x.max,0)/logs.length*100;parts.push({p,w:3,src:`${logs.length} logged past paper${logs.length>1?"s":""}`})}
  if(ov.max>=30)parts.push({p:ov.p,w:1,src:`${ov.max} practice marks`});
  if(!parts.length)return null;const p=parts.reduce((a,x)=>a+x.p*x.w,0)/parts.reduce((a,x)=>a+x.w,0);
  const th=Cfg().thresholds;const g=GRADES.slice(0,6).find(g=>p>=th[g])||"U";return {p:Math.round(p),grade:g,basis:parts.map(x=>x.src).join(" + ")}},
 /** next-step recommendations built only from stored evidence */
 recommend(){
  const rec=[];const auto=this.autoWeaknesses(),man=this.manual();const bt=Perf.byTopic();
  auto.slice(0,3).forEach(w=>rec.push({type:"Weak topic",title:w.title,why:w.reasons.slice(0,2).join(". "),action:["Practise this topic",()=>Practice.startFor(w.secIds,{from:"weakness"})],go:null}));
  man.slice(0,2).forEach(w=>rec.push({type:"You flagged this",title:w.title,why:`Your confidence: ${w.w.conf||"–"}/5${w.w.desc?". "+w.w.desc:""}`,action:["Start pathway",()=>go("weaknesses",w.id)]}));
  // not revised recently
  const lastTouch={};D.sections.forEach(s=>{const t=Store.get("topic",s.id);const tid=s.topic;const l=Math.max((t&&t.updated)||0,(bt[tid]&&bt[tid].last)||0);if(l)lastTouch[tid]=Math.max(lastTouch[tid]||0,l)});
  Object.entries(lastTouch).filter(([t,l])=>Date.now()-l>14*864e5).sort((a,b)=>a[1]-b[1]).slice(0,2).forEach(([t,l])=>rec.push({type:"Not revised recently",title:topicName(t),why:`Last touched ${ago(l)}.`,action:["Quick practice",()=>Practice.startFor(D.topicById[t].sectionIds,{count:5})]}));
  // unstarted but frequently examined
  const unstarted=Object.values(D.topicById).filter(t=>Perf.topicStatus(t.id).c.none===t.sectionIds.length&&!(bt[t.id]));
  const started=Object.keys(lastTouch).length;
  if(unstarted.length)unstarted.sort((a,b)=>(D.topicFreq[b.id]||0)-(D.topicFreq[a.id]||0)).slice(0,started?1:3).forEach(t=>rec.push({type:"Not started",title:topicName(t.id),why:`Examined in ${D.topicFreq[t.id]||0} past-paper questions, and you haven't recorded anything on it yet.`,action:["Open topic",()=>go("topic",t.id)]}));
  // past papers
  const done=new Set(Store.list("paperlog").map(x=>x.paperId));const weakT=new Set([...auto.map(w=>w.topicId),...man.flatMap(w=>w.secIds.map(i=>D.topicOfSec[i]))]);
  const cand=D.papers.filter(p=>!done.has(p.id)).map(p=>({p,hit:p.qs.filter(q=>q.secIds.some(s=>weakT.has(D.topicOfSec[s]))).length})).sort((a,b)=>b.hit-a.hit||b.p.year-a.p.year);
  if(cand.length){const c=cand[0];rec.push({type:"Past paper",title:`${c.p.series} · ${modName(c.p.module)}`,why:c.hit?`${c.hit} of its ${c.p.qs.length} questions cover topics you need to work on. You haven't logged this paper yet.`:`You haven't logged this paper yet.`,action:["Open paper",()=>go("paper",c.p.id)]})}
  return rec}
};
