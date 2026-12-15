/* PDF access (project files capability + pdf.js) and viewer */
/* GitHub / static-hosting build: PDFs are plain files under pdfs/, read with HTTP Range requests */
const HttpFiles={
 url(p){p=p.replace(/^\/+/,"").replace(/^A Level Further Maths \//,"A Level Further Maths/");return "pdfs/"+p.split("/").map(encodeURIComponent).join("/")},
 async read(path,o){const offset=o.offset||0,length=o.length;
  const r=await fetch(this.url(path),{headers:{Range:`bytes=${offset}-${offset+length-1}`}});
  if(r.status===404||r.status===403)throw new Error("not found: "+path);
  if(!r.ok&&r.status!==206)throw new Error("HTTP "+r.status+" for "+path);
  const b=new Uint8Array(await r.arrayBuffer());const cr=r.headers.get("content-range");
  if(r.status===206&&cr)return {bytes:b,size:+cr.split("/")[1]};
  return {bytes:b.subarray(offset,offset+length),size:b.length}}, // server ignored Range: whole file came back
 download(path){const a=document.createElement("a");a.href=this.url(path);a.download=path.split("/").pop();document.body.appendChild(a);a.click();a.remove();return Promise.resolve()}
};
const PDFX={files:null,filesTried:false,roots:["A Level Further Maths /","A Level Further Maths/","/A Level Further Maths /"],root:null,docs:{},sizes:{},workerReady:null,
 async init(){
  if(this.filesTried)return this.files;this.filesTried=true;
  try{this.files=await Promise.race([claude.use("files"),sleep(8000).then(()=>null)])}catch(e){this.files=null}
  if(!this.files)this.files=HttpFiles;
  return this.files},
 async worker(){
  if(!window.pdfjsLib)throw new Error("PDF engine did not load");
  if(this.workerReady)return this.workerReady;
  this.workerReady=(async()=>{try{const t=await (await fetch("vendor/pdf.worker.min.js")).text();pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([t],{type:"text/javascript"}))}catch(e){pdfjsLib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.js"}})();
  return this.workerReady},
 toU8(b){return b instanceof Uint8Array?b:(b instanceof ArrayBuffer?new Uint8Array(b):new Uint8Array(b.buffer?b.buffer:b))},
 async read(path,off,len){const r=await this.files.read(path,{offset:off,length:len});return {bytes:this.toU8(r.bytes),size:r.size}},
 async resolve(name){
  if(name.includes("/")){ // explicit folder, e.g. "A Level Maths/June 2019 QP.pdf"
   for(const p of [name,"/"+name]){try{const r=await this.read(p,0,16);this.sizes[name]=r.size;return p}catch(e){}}
   throw new Error("not found: "+name)}
  if(this.root!==null)return this.root+name;
  let last;for(const root of this.roots){try{const r=await this.read(root+name,0,16);this.root=root;this.sizes[name]=r.size;return root+name}catch(e){last=e}}
  throw last||new Error("not found")},
 async doc(name){
  if(this.docs[name])return this.docs[name];
  const p=(async()=>{
   const files=await this.init();if(!files)throw Object.assign(new Error("no-files"),{code:"no-files"});
   await this.worker();const path=await this.resolve(name);
   const first=await this.read(path,0,Math.min(1<<20,this.sizes[name]||1<<20));const size=first.size;
   if(size<=first.bytes.length){return pdfjsLib.getDocument({data:first.bytes}).promise}
   if(size<6*1048576){const parts=[first.bytes];let off=first.bytes.length;while(off<size){const r=await this.read(path,off,Math.min(4<<20,size-off));parts.push(r.bytes);off+=r.bytes.length}
     const all=new Uint8Array(size);let o=0;parts.forEach(x=>{all.set(x,o);o+=x.length});return pdfjsLib.getDocument({data:all}).promise}
   const self=this;
   class T extends pdfjsLib.PDFDataRangeTransport{requestDataRange(b,e){self.read(path,b,e-b).then(r=>this.onDataRange(b,r.bytes)).catch(err=>console.warn("range",err))}}
   const tr=new T(size,first.bytes);
   return pdfjsLib.getDocument({range:tr,length:size,disableAutoFetch:true,disableStream:true}).promise;
  })();
  this.docs[name]=p;p.catch(()=>{delete this.docs[name]});return p},
 async download(name){const files=await this.init();if(!files)throw new Error("no-files");const path=await this.resolve(name);return files.download(path)},
 notice(err){
  if(err&&err.code==="no-files"||(err&&err.message==="no-files"))return `<div class="note warn"><b>PDF files aren't reachable from this view.</b> The viewer reads PDFs from the project's own files, which needs you to be signed in and open this page as a member of the project. Nothing has been faked: no PDF content is shown here without that access.</div>`;
  return `<div class="note bad"><b>Could not open the PDF.</b> ${esc(err&&err.message||err)}</div>`}
};
async function renderPageToCanvas(doc,num,cssWidth,crop){
  const page=await doc.getPage(num);const v1=page.getViewport({scale:1});const dpr=Math.min(window.devicePixelRatio||1,2);
  const scale=cssWidth/v1.width;const vp=page.getViewport({scale:scale*dpr});
  const cv=document.createElement("canvas");cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);
  await page.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
  let top=0,bot=v1.height;
  if(crop&&(crop.after!=null||crop.until!=null)){
    const tc=await page.getTextContent();
    const find=n=>{const re=new RegExp("Total for Question\\s+"+n+"\\b");for(const it of tc.items){if(re.test(it.str))return v1.height-it.transform[5]}return null};
    if(crop.after!=null){const y=find(crop.after);if(y!=null)top=Math.max(0,y+7)}
    if(crop.until!=null){const y=find(crop.until);if(y!=null)bot=Math.min(v1.height,y+8)}
  }
  if(top===0&&bot===v1.height)return {cv,h:v1.height*scale};
  const t=Math.floor(top*scale*dpr),b=Math.ceil(bot*scale*dpr),out=document.createElement("canvas");out.width=cv.width;out.height=Math.max(10,b-t);
  out.getContext("2d").drawImage(cv,0,t,cv.width,out.height,0,0,cv.width,out.height);return {cv:out,h:out.height/dpr}
}
/* authentic past-paper question: question paper pages cropped to the question */
async function renderQuestion(q,width=760){
  const p=DSof(q).paperById[q.paperId];const doc=await PDFX.doc(p.qp);const wrap=document.createElement("div");
  for(let pg=q.qpStart;pg<=q.qpEnd;pg++){
    const {cv}=await renderPageToCanvas(doc,pg,width,{after:pg===q.qpStart&&q.n>1?q.n-1:null,until:pg===q.qpEnd?q.n:null});
    const d=document.createElement("div");d.className="qimg";d.appendChild(cv);wrap.appendChild(d)}
  return wrap}
async function renderMarkScheme(q,width=760,extra=0){
  const p=DSof(q).paperById[q.paperId];const doc=await PDFX.doc(p.ms);const wrap=document.createElement("div");
  if(q.msStart==null||q.msEnd==null){wrap.innerHTML='<div class="note warn">The exact mark-scheme pages for this question could not be verified automatically. Open the whole mark scheme instead.</div>';return wrap}
  const last=Math.min(doc.numPages,q.msEnd+extra);
  for(let pg=q.msStart;pg<=last;pg++){const {cv}=await renderPageToCanvas(doc,pg,width);const d=document.createElement("div");d.className="qimg";d.appendChild(cv);wrap.appendChild(d)}
  return wrap}
function canvasesToBlobs(wrap,maxW=1100){return Promise.all($$("canvas",wrap).map(cv=>new Promise(res=>{const s=Math.min(1,maxW/cv.width);const o=document.createElement("canvas");o.width=Math.round(cv.width*s);o.height=Math.round(cv.height*s);o.getContext("2d").drawImage(cv,0,0,o.width,o.height);o.toBlob(b=>res(b),"image/jpeg",0.72)})))}

/* ---------- full viewer ---------- */
function mountViewer(host,opt){
  // opt: {file,title,page,searchable,onPage,onTime,small}
  let doc=null,page=opt.page||1,zoom=0,fit=true,busy=false,pending=null,texts={},full=false,startT=Date.now(),lastTick=Date.now();
  host.innerHTML=`<div class="pdfwrap"><div class="pdftb">
    <button class="ibtn" data-a="prev" title="Previous page">${ic("left")}</button>
    <input type="number" min="1" value="${page}" style="width:68px" data-a="pg" aria-label="Page"><span class="mute small" data-a="of">/ …</span>
    <button class="ibtn" data-a="next" title="Next page">${ic("right")}</button>
    <span class="sp"></span>
    <button class="ibtn" data-a="zout" title="Zoom out">${ic("minus")}</button><button class="btn ghost sm" data-a="fit">Fit</button><button class="ibtn" data-a="zin" title="Zoom in">${ic("plus")}</button>
    ${opt.searchable!==false&&opt.searchable?`<input type="search" placeholder="Search in book…" data-a="q" style="width:170px">`:""}
    <button class="ibtn" data-a="dl" title="Download PDF">${ic("dl")}</button>
    <button class="ibtn" data-a="full" title="Full screen">${ic("full")}</button></div>
    <div class="pdfres hide" style="max-height:40%;overflow:auto;background:var(--surface);border-bottom:1px solid var(--line);padding:6px 12px" data-a="res"></div>
    <div class="pdfpage" data-a="view"><div class="mute"><span class="spin"></span> Opening PDF…</div></div></div>`;
  const wrap=$(".pdfwrap",host),view=$('[data-a="view"]',host),inp=$('[data-a="pg"]',host);
  const q=a=>$(`[data-a="${a}"]`,host);
  /* continuous scroll: one placeholder per page, canvases rendered lazily near the viewport */
  let pgs=[],io=null,sc=1,r1=1.414,building=0,curT=0;
  const gap=12;
  function cancelAll(){if(io)io.disconnect();pgs.forEach(p=>{if(p.task){try{p.task.cancel()}catch(e){}}})}
  async function renderOne(p){
    if(p.cv||p.busy)return;p.busy=true;
    try{const pg=await doc.getPage(p.n);const dpr=Math.min(window.devicePixelRatio||1,2);const vp=pg.getViewport({scale:sc*dpr});
      const cv=document.createElement("canvas");cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);cv.style.width=Math.floor(vp.width/dpr)+"px";cv.style.height=Math.floor(vp.height/dpr)+"px";
      p.task=pg.render({canvasContext:cv.getContext("2d"),viewport:vp});await p.task.promise;p.task=null;
      if(!p.want){p.busy=false;return}
      const oh=p.el.offsetHeight,nh=Math.floor(vp.height/dpr);p.el.style.height=nh+"px";p.el.style.width=Math.floor(vp.width/dpr)+"px";p.el.innerHTML="";p.el.appendChild(cv);p.cv=cv;
      if(p.el.offsetTop+oh<=view.scrollTop+1&&nh!==oh)view.scrollTop+=nh-oh; // keep reading position steady
    }catch(e){p.task=null;if(!(e&&e.name==="RenderingCancelledException"))p.el.textContent="Page "+p.n+" could not be drawn."}
    p.busy=false;if(p.want&&!p.cv)renderOne(p)}
  function unload(p){p.want=false;if(p.task){try{p.task.cancel()}catch(e){}}if(p.cv){p.cv.width=p.cv.height=0;p.cv=null;p.el.innerHTML=""}}
  async function build(at){
    if(!doc)return;const my=++building;
    try{const pg1=await doc.getPage(1);const v1=pg1.getViewport({scale:1});
      if(my!==building)return;
      const avail=Math.max(280,view.clientWidth-28);sc=fit?avail/v1.width:zoom;if(fit)zoom=sc;r1=v1.height/v1.width;
      cancelAll();view.innerHTML="";pgs=[];const fr=document.createDocumentFragment();
      for(let n=1;n<=doc.numPages;n++){const el=document.createElement("div");el.className="pgph";el.dataset.n=n;el.style.width=Math.floor(v1.width*sc)+"px";el.style.height=Math.floor(v1.height*sc)+"px";fr.appendChild(el);pgs.push({n,el,cv:null,busy:false,want:false,task:null})}
      view.appendChild(fr);
      io=new IntersectionObserver(es=>es.forEach(e=>{const p=pgs[+e.target.dataset.n-1];if(e.isIntersecting){p.want=true;renderOne(p)}else unload(p)}),{root:view,rootMargin:"1500px 0px"});
      pgs.forEach(p=>io.observe(p.el));
      jump(at||page,false);
    }catch(e){view.innerHTML=PDFX.notice(e)}}
  function jump(n,smooth){const p=pgs[n-1];if(!p)return;view.scrollTo({top:p.el.offsetTop-gap,behavior:smooth?"smooth":"auto"})}
  function curPage(){const y=view.scrollTop+view.clientHeight*0.3;let lo=0,hi=pgs.length-1;
    while(lo<hi){const m=(lo+hi+1)>>1;if(pgs[m].el.offsetTop<=y)lo=m;else hi=m-1}return lo+1}
  let raf=0;view.addEventListener("scroll",()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!pgs.length)return;const n=curPage();if(n!==page){page=n;inp.value=n;clearTimeout(curT);curT=setTimeout(()=>opt.onPage&&opt.onPage(page),500)}})});
  const draw=()=>build(page);
  const goto=n=>{if(!doc)return;n=Math.max(1,Math.min(doc.numPages,Math.round(n)||1));page=n;inp.value=n;jump(n,false);opt.onPage&&opt.onPage(n)};
  host.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
    if(a==="prev")goto(page-1);else if(a==="next")goto(page+1);
    else if(a==="zin"){fit=false;zoom=Math.min(4,zoom*1.2);draw()}else if(a==="zout"){fit=false;zoom=Math.max(.3,zoom/1.2);draw()}else if(a==="fit"){fit=true;draw()}
    else if(a==="full"){full=!full;wrap.classList.toggle("full",full);fit=true;draw()}
    else if(a==="dl"){PDFX.download(opt.file).catch(err=>toast("Download not available here: "+(err.message||err)))}
    else if(a==="hit"){goto(+b.dataset.p);q("res").classList.add("hide")}});
  inp.addEventListener("change",()=>goto(+inp.value));
  document.addEventListener("keydown",kd);function kd(e){if(!document.body.contains(host)){document.removeEventListener("keydown",kd);return}if(e.target.matches("input,textarea"))return;if(e.key==="ArrowRight")goto(page+1);else if(e.key==="ArrowLeft")goto(page-1);else if(e.key==="Escape"&&full){full=false;wrap.classList.remove("full");draw()}}
    let rt;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(()=>{if(fit&&document.body.contains(host))draw()},200)});
  const sq=q("q");
  if(sq){let t;sq.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(()=>search(sq.value.trim()),400)})}
  async function search(term){
    const res=q("res");if(term.length<2){res.classList.add("hide");return}
    res.classList.remove("hide");res.innerHTML='<span class="spin"></span> Searching…';const lt=term.toLowerCase();const hits=[];
    for(let i=1;i<=doc.numPages&&hits.length<120;i++){
      if(texts[i]==null){try{const tc=await (await doc.getPage(i)).getTextContent();texts[i]=tc.items.map(x=>x.str).join(" ")}catch(e){texts[i]=""}}
      const t=texts[i],tl=t.toLowerCase();let at=tl.indexOf(lt);let c=0;while(at>=0&&c<3){hits.push({p:i,s:t.slice(Math.max(0,at-40),at+term.length+60)});at=tl.indexOf(lt,at+lt.length);c++}
    }
    const tot=Object.values(texts).join("").length;
    res.innerHTML=!tot?`<div class="small mute">This textbook is a scanned image PDF with no text layer, so full-text search inside it isn't possible. Use the chapter and section index instead.</div>`:hits.length?hits.map(h=>`<div><a href="#" data-a="hit" data-p="${h.p}" class="small" onclick="return false">p.${h.p}</a> <span class="small mute">…${esc(h.s)}…</span></div>`).join(""):`<div class="small mute">No matches for “${esc(term)}”.</div>`;
  }
  (async()=>{
    try{doc=await PDFX.doc(opt.file);q("of").textContent="/ "+doc.numPages;page=Math.min(page,doc.numPages);
      if(opt.searchable){const t=await (await doc.getPage(Math.min(10,doc.numPages))).getTextContent();if(!t.items.length){const s=q("q");if(s){s.placeholder="Search unavailable (scanned)";s.disabled=true}}}
      draw()}catch(e){view.innerHTML=PDFX.notice(e)}
  })();
  return {goto,get page(){return page},destroy(){document.removeEventListener("keydown",kd);cancelAll();building++}};
}

/* ---------- MadasMaths: crop a rectangle (PDF points, origin top-left) of a page ---------- */
async function renderRegion(doc,pageNum,x0,y0,x1,y1,cssWidth,maxDpr=2){
  const page=await doc.getPage(pageNum);const v1=page.getViewport({scale:1});
  x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(v1.width,x1);y1=Math.min(v1.height,y1);
  const w=Math.max(4,x1-x0),h=Math.max(4,y1-y0);const dpr=Math.min(window.devicePixelRatio||1,maxDpr);
  const scale=(cssWidth/w)*dpr;const cv=document.createElement("canvas");cv.width=Math.ceil(w*scale);cv.height=Math.ceil(h*scale);
  const vp=page.getViewport({scale,offsetX:-x0*scale,offsetY:-y0*scale});
  await page.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
  cv.style.width=Math.round(cv.width/dpr)+"px";cv.style.height=Math.round(cv.height/dpr)+"px";return cv}
const MM_X0=62,MM_X1=535; // text column of the MadasMaths question pages
async function mmDoc(q){return PDFX.doc(q.file.pdf)}
async function renderMadasQuestion(q,width=760){
  const doc=await mmDoc(q);const wrap=document.createElement("div");
  if(!q.q||!q.q.length){wrap.innerHTML='<div class="note warn">The boundary of this question could not be found automatically. Open the PDF page instead.</div>';return wrap}
  for(const [p,y0,y1] of q.q){const cv=await renderRegion(doc,p,MM_X0,y0-1,MM_X1,y1+2,width);const d=document.createElement("div");d.className="qimg mmimg";d.appendChild(cv);wrap.appendChild(d)}
  return wrap}
function mmRows(list){ // answer boxes on one line belong together
  const rows=[];[...list].sort((a,b)=>a[0]-b[0]||a[2]-b[2]).forEach(b=>{const r=rows.find(r=>r.p===b[0]&&Math.abs(r.y0-b[2])<14);if(r){r.x0=Math.min(r.x0,b[1]);r.x1=Math.max(r.x1,b[3]);r.y0=Math.min(r.y0,b[2]);r.y1=Math.max(r.y1,b[4])}else rows.push({p:b[0],x0:b[1],y0:b[2],x1:b[3],y1:b[4]})});return rows}
async function renderMadasAnswer(q,width=360){
  const doc=await mmDoc(q);const wrap=document.createElement("div");
  for(const r of mmRows(q.a)){const cv=await renderRegion(doc,r.p,r.x0-3,r.y0-3,r.x1+3,r.y1+3,Math.min(width,Math.max(150,(r.x1-r.x0)*2.6)));const d=document.createElement("div");d.className="qimg mmimg mmans";d.appendChild(cv);wrap.appendChild(d)}
  return wrap}
async function renderMadasSolution(q,width=620){
  const doc=await mmDoc(q);const wrap=document.createElement("div");
  for(const [p,x0,y0,x1,y1] of q.so){const cv=await renderRegion(doc,p,x0-2,y0-2,x1+2,y1+2,width,3);const d=document.createElement("div");d.className="qimg mmimg mmsol";d.appendChild(cv);wrap.appendChild(d)}
  return wrap}
