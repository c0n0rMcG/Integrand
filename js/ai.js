/* AI layer: question generation, independent verification, assessment, weakness mapping (uses the page "sample" capability) */
const AI={cap:null,tried:false,imgs:false,
 async init(){if(this.tried)return this.cap;this.tried=true;
  try{this.cap=await Promise.race([claude.use("sample"),sleep(8000).then(()=>null)]);if(this.cap&&this.cap.limits){const l=await this.cap.limits();this.imgs=!!(l&&l.images)}}catch(e){this.cap=null}
  return this.cap},
 get ok(){return !!this.cap},
 async json(prompt,opts={}){
  if(!this.cap)throw new Error("AI features are unavailable in this view (the sample capability was not granted).");
  let lastErr;for(let i=0;i<2;i++){try{return await this.cap.json(prompt,{cache:false,...opts})}catch(e){lastErr=e;if(e&&e.code==="not_granted"||e.code==="rate_limited")break}}
  throw lastErr},
 STYLE_M:`EDEXCEL 9MA0 (A LEVEL MATHEMATICS) EXAM STYLE (follow closely):
- Questions are numbered, with parts (a), (b), (c) and sub-parts (i), (ii). Each part ends with its marks in brackets, e.g. (3). The question ends with "(Total for Question N is T marks)".
- Command words: "Show that", "Prove that", "Hence", "Find", "Determine", "Solve", "Sketch", "Explain", "Give your answer to 3 significant figures", "Give your answer in the form ...", "Use algebra to", "Use calculus to", "Use the Newton-Raphson method", "Test the hypothesis".
- Use proper notation: \\frac, \\sqrt, \\sin, \\ln, e^{x}, \\mathrm{d}x, \\int; for statistics X \\sim B(n,p), X \\sim N(\\mu,\\sigma^2), H_0, H_1, P(A\\mid B); for mechanics: forces in newtons, "ms^{-1}", "ms^{-2}", particles, smooth/rough surfaces, light inextensible strings, g = 9.8 unless stated.
- Statistics questions use real contexts and ask for interpretation in context. Mechanics questions use particles, pulleys, projectiles, moments and rods. Do NOT use anything from A Level Further Mathematics (no complex numbers, matrices, hyperbolic functions, Poisson, restitution, etc.).
- MARK SCHEME CONVENTIONS: M1 method mark (dM1 = dependent on the previous M), A1 accuracy, B1 independent accuracy, ft = follow through, cso = correct solution only, oe = or equivalent. Each mark states what the examiner is rewarding. Part-marks must sum to the part's marks.
- Mark allocation realism: short parts 1-3 marks, a typical question 5-10 marks, extended/problem-solving questions 10-15 marks. Later questions on a paper are harder and more multi-step.`,
 STYLE:`EDEXCEL 9FM0 EXAM STYLE (follow closely):
- Questions are numbered, with parts (a), (b), (c) and sub-parts (i), (ii). Each part ends with its marks in brackets, e.g. (3). The question ends with "(Total for Question N is T marks)".
- Command words: "Show that", "Prove by induction that", "Hence", "Hence, or otherwise", "Find the exact value of", "Determine", "Solve", "Sketch", "Verify", "Explain why", "Give your answer to 3 significant figures", "Give your answer in the form ...".
- Use proper notation: z, w for complex numbers, |z|, arg z, e^{i\\theta}; matrices with \\begin{pmatrix}; sums with \\sum_{r=1}^{n}; \\mathrm{d}x; for statistics X \\sim Po(\\lambda), H_0, H_1; for mechanics: smooth spheres, coefficient of restitution e, Newton's law of restitution, "ms^{-1}" units.
- "In this question you must show all stages of your working." may open a question that requires exact/algebraic working.
- Contexts: modelling parts end with a comment/interpretation ("Comment on the suitability of the model"), real-world setups (rates, populations, collisions, strings and springs).
- MARK SCHEME CONVENTIONS: M1 method mark (dM1 = dependent on the previous M), A1 accuracy, B1 independent accuracy, ft = follow through, cso = correct solution only, oe = or equivalent. Each mark states what the examiner is rewarding. Part-marks must sum to the part's marks.
- Mark allocation realism: short parts 1-3 marks, a typical question 6-12 marks, extended/problem-solving questions 12-15 marks. Later questions on a paper are harder and more multi-step.`,
 RUBRIC:{easy:"EASY: tests fundamental knowledge and straightforward applications; one or two steps; total about 4-6 marks.",
  intermediate:"INTERMEDIATE: requires multiple steps and a solid understanding of the topic; total about 6-9 marks.",
  difficult:"DIFFICULT: requires more involved reasoning and combining different techniques; total about 8-12 marks.",
  very:"VERY DIFFICULT: tests deeper understanding, unfamiliar applications and complex multi-step problem solving; total about 11-15 marks.",
  exam:"EXAMINATION-LEVEL: reflects the genuine difficulty and style of an Edexcel paper in this qualification for these topics: a realistic mix of routine and demanding parts, total about 6-14 marks."},
 FORMAT:{short:"SHORT-ANSWER: one or two short parts, total 3-6 marks.",multi:"MULTI-PART EXAMINATION QUESTION: 3-4 parts (a)-(d) building on each other, total 7-11 marks.",extended:"EXTENDED PROBLEM-SOLVING: a context or unfamiliar setup with 3-5 linked parts, total 12-15 marks.",mixed:"MIXED: vary the structure between questions, as a real paper does."},
 realProfile(secIds){ // marks distribution of genuine questions on these sections (from the real index)
  const m=[];D.questions.forEach(q=>{if(q.secIds.some(s=>secIds.includes(s)))m.push(q.marks)});m.sort((a,b)=>a-b);
  if(!m.length)return "No genuine past questions are indexed for these sections.";return `Genuine past-paper questions on these sections (${m.length}) carry ${m[0]}-${m[m.length-1]} marks, median ${m[Math.floor(m.length/2)]}.`},
 async generate({secIds,difficulty,count,format,focus,exclude=[],onProgress}){
  const secs=secIds.map(id=>D.secById[id]).filter(Boolean);
  const ptIds=[...new Set(secs.flatMap(s=>D.pointsOfSec[s.id]||[]))];const pts=ptIds.map(id=>D.pointById[id]);
  const spec=pts.map(p=>`${p.ref}: ${p.content}${p.guidance?" [Guidance: "+p.guidance+"]":""}`).join("\n");
  const secTxt=secs.map(s=>`${s.id} — ${s.book} textbook section ${s.num} "${s.title}" (spec ${s.specRefs.join(", ")})`).join("\n");
  const profile=this.realProfile(secIds);
  const out=[];const per=1;const batches=[];let left=count;while(left>0){const n=Math.min(per,left);batches.push(n);left-=n}
  let done=0;
  let firstErr=null;
  await Promise.all(batches.map(async(n,bi)=>{
    const prompt=`You write ORIGINAL exam questions for Pearson Edexcel ${SC().qual==="Mathematics"?"A Level Mathematics (9MA0)":"A Level Further Mathematics (9FM0)"}. You are generating ${n} question(s). This is independent variant ${bi+1} of ${batches.length}: pick a distinct angle on the specification points, so parallel variants differ.
HARD BOUNDARY: only use content in the specification points below. Do NOT use any technique, theorem or result outside them or outside the prerequisites of the qualification (${Subject.get()==="maths"?"GCSE and A Level Mathematics only; never Further Mathematics content":"A Level Maths and Further Maths"}). These are NOT real past-paper questions and must never be presented as such.

SPECIFICATION POINTS (verbatim from the Edexcel specification):
${spec}

TEXTBOOK SECTIONS (Pearson Edexcel textbook) that the question must test; set "secIds" to the ids it really tests:
${secTxt}

${Subject.get()==="maths"?this.STYLE_M:this.STYLE}

REAL-PAPER CALIBRATION: ${profile}
DIFFICULTY: ${this.RUBRIC[difficulty]}
FORMAT: ${this.FORMAT[format]}
${focus?`STUDENT'S STATED FOCUS: ${focus}\n`:""}${exclude.length?`Do not repeat these question themes already used: ${exclude.slice(-8).join(" | ")}\n`:""}Vary structure and context between questions. Test understanding and application, not recall. Each question must have a valid, fully correct solution with exact answers (use exact forms where the spec expects them). CHECK every calculation twice before answering.

Return ONLY JSON of this shape (no commentary):
{"questions":[{"theme":"short phrase","secIds":["CP2-2.3"],"specRefs":["CP 4.5"],"parts":[{"label":"a","text":"statement using $LaTeX$","marks":3}],"totalMarks":3,
"solution":[{"label":"a","steps":["step with $LaTeX$","..."],"answer":"final answer with $LaTeX$"}],
"markScheme":[{"label":"a","rows":[{"code":"M1","desc":"what the mark is for"},{"code":"A1","desc":"..."}]}],
"commonMistakes":["typical error and why it loses marks"]}]}
Rules: LaTeX goes between single dollar signs; because this is JSON, write every backslash doubled (e.g. "$\\\\frac{1}{2}$"). If a question has only one part use label "". The part marks must equal the number of mark-scheme rows for that part's marks and sum to totalMarks. Do not include the "(Total for Question…)" line; the page adds it.`;
    let got=null;
    try{got=await this.json(prompt,{modelTier:["difficult","very","exam"].includes(difficulty)?"complex":"default"})}catch(e){firstErr=firstErr||e;return}
    const qs=(got&&got.questions)||[];
    for(const raw of qs){const q=this.clean(raw,secIds,difficulty,format);if(q)out.push(q)}
    done+=n;onProgress&&onProgress({generated:out.length,of:count,stage:"generating"});
  }));
  if(!out.length&&firstErr)throw firstErr;
  return out.slice(0,count)},
 clean(q,allowed,difficulty,format){
  try{
   if(!q||!Array.isArray(q.parts)||!q.parts.length||!Array.isArray(q.solution)||!Array.isArray(q.markScheme))return null;
   q.parts=q.parts.map(p=>({label:String(p.label||""),text:String(p.text||""),marks:Math.max(1,Math.round(+p.marks||1))}));
   const sum=q.parts.reduce((a,p)=>a+p.marks,0);q.totalMarks=sum;
   q.secIds=(q.secIds||[]).filter(s=>D.secById[s]);if(!q.secIds.length)q.secIds=allowed.slice(0,2);
   q.secIds=q.secIds.filter(s=>allowed.includes(s));if(!q.secIds.length)q.secIds=[allowed[0]];
   q.specRefs=[...new Set(q.secIds.flatMap(s=>D.secById[s].specRefs))];
   q.difficulty=difficulty;q.format=format;q.ai=true;q.id=uid("aiq_");q.created=Date.now();
   q.commonMistakes=(q.commonMistakes||[]).map(String);
   q.markScheme=q.markScheme.map(m=>({label:String(m.label||""),rows:(m.rows||[]).map(r=>({code:String(r.code||""),desc:String(r.desc||"")}))}));
   q.solution=q.solution.map(s=>({label:String(s.label||""),steps:(s.steps||[]).map(String),answer:String(s.answer||"")}));
   // mark-scheme rows must cover the marks: count digits in codes (M1, A1, B2 ...)
   q.parts.forEach(p=>{const ms=q.markScheme.find(m=>m.label===p.label);const n=ms?ms.rows.reduce((a,r)=>a+(parseInt((r.code.match(/\d+/)||[1])[0])||1),0):0;p._msOk=(n===p.marks)});
   if(q.parts.some(p=>!p._msOk)){q.msWarn=true}
   return q}catch(e){return null}},
 /* independent re-solve then compare (mathematical consistency check) */
 async verify(q){
  const stmt=q.parts.map(p=>`${p.label?"("+p.label+") ":""}${p.text}`).join("\n");
  try{
   const solved=await this.json(`Solve this Edexcel A Level ${SC().qual} question completely and carefully, from scratch. Work step by step and double-check every calculation. Return ONLY JSON: {"answers":[{"label":"a","answer":"final answer in LaTeX with doubled backslashes"}],"problemsWithQuestion":"empty string if the question is well-posed and solvable within A Level Further Maths, otherwise describe the flaw"}.\n\nQUESTION:\n${stmt}`,{modelTier:"complex"});
   const cmp=await this.json(`Compare two sets of answers to the same maths question. Set P is the proposed answer set; set I is an independent solution. Decide whether, for every part, they are mathematically equivalent (allow different but equal forms; allow rounding differences only if both are correctly rounded). Return ONLY JSON: {"agree":true|false,"details":"one sentence naming any disagreement"}.\n\nQUESTION:\n${stmt}\n\nP (proposed): ${JSON.stringify(q.solution.map(s=>({label:s.label,answer:s.answer})))}\n\nI (independent): ${JSON.stringify(solved.answers||[])}`,{});
   const flaw=solved.problemsWithQuestion&&String(solved.problemsWithQuestion).trim();
   return {ok:!!cmp.agree&&!flaw,details:flaw||cmp.details||"",at:Date.now()}
  }catch(e){return {ok:null,details:"Verification could not run: "+(e.message||e)}}},
 async assess({q,answerLatex,answerText,images,msImages,isPast}){
  const stmt=isPast?"(The question is shown in the attached question images.)":q.parts.map(p=>`${p.label?"("+p.label+") ":""}${p.text} [${p.marks} marks]`).join("\n");
  const ms=isPast?"(The official mark scheme is in the attached mark-scheme images; mark strictly against it.)":JSON.stringify({solution:q.solution,markScheme:q.markScheme});
  const marks=isPast?q.marks:q.totalMarks;
  const prompt=`You are an experienced Edexcel A Level ${SC().qual} examiner giving INDICATIVE marks to a student's answer. This is not official marking.
QUESTION (${marks} marks total):
${stmt}

MARK SCHEME / MODEL SOLUTION:
${ms}

STUDENT ANSWER (typed maths): ${answerLatex?answerLatex:"(none)"}
STUDENT NOTES: ${answerText?answerText:"(none)"}
${images&&images.length?"The student also attached photo(s) of handwritten working: mark that working.":""}

Award marks strictly by the mark scheme (M, A, B). Recognise mathematically equivalent expressions, not only identical formatting. If the student's evidence is only a final answer, award only what the scheme allows for a correct final answer (some marks need method). Do not give credit for work that is not shown. Return ONLY JSON:
{"total":number,"max":${marks},"codes":[{"code":"M1","awarded":true|false,"why":"short reason"}],"feedback":"2-4 sentences: where marks were lost and why","errors":["specific error in the student's reasoning"],"misunderstandings":["underlying misconception, if any"],"revise":["what to revise, in plain words"],"mistakeTags":["choose from: algebra slip, method error, misread question, did not know method, notation, accuracy/rounding, incomplete working, wrong formula"],"equivalence":"matches"|"differs"|"unclear"}
Use $...$ for maths in strings and double every backslash.`;
   const all=[...(msImages||[]),...(images||[])];
   return this.json(prompt,{modelTier:"default",...(all.length&&this.imgs?{images:all}:{})})},
 /* free text -> specification sections */
 async mapWeakness(text,history=[]){
  const list=D.sections.map(s=>`${s.id}|${s.book} ${s.num} ${s.title}|spec ${s.specRefs.join(",")}`).join("\n");
  const prompt=`A student of Edexcel A Level ${SC().qual} ${Subject.get()==="maths"?"":"(options Further Mechanics 1 and Further Statistics 1) "} describes what they struggle with. Map it to the specification subtopics below. Only use ids from the list. If the description is too vague to choose between clearly different topics, return a single short clarifying question instead of guessing.
${history.length?"Earlier in this chat:\n"+history.map(h=>`${h.role==="user"?"Student":"You"}: ${h.content}`).join("\n")+"\n":""}STUDENT: ${text}

SUBTOPICS (id|title|spec):
${list}

Return ONLY JSON: {"clarify":null or "one short question","matches":[{"id":"CP2-1.3","why":"short reason"}],"specific":"one-line restatement of the weakness"}. Choose 1-5 matches, most relevant first.`;
  const r=await this.json(prompt,{modelTier:"default"});
  r.matches=(r.matches||[]).filter(m=>D.secById[m.id]);return r}
};
