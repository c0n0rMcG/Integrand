/* Accounts + cross-device progress sync (static build only; the claude.ai artifact has its own database).
   Progress stays in localStorage as an offline cache; when signed in it is merged per record with the
   user's row in Supabase table public.progress (newest edit of each record wins, deletes are remembered). */
const SB_URL="https://jdnmvvcsyauhoxsbupru.supabase.co";
const SB_KEY="sb_publishable_iGj1Z2sA7XAjNwX3i1cFtw_HBL8ZU2v"; // publishable key: public by design, row-level security protects the data
document.head.appendChild(Object.assign(document.createElement("style"),{textContent:"input[type=email],input[type=password]{border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--surface);color:inherit;font:inherit;outline:none;max-width:100%}input[type=email]:focus,input[type=password]:focus{border-color:var(--green)}#acct{display:inline-flex;margin-left:8px}"}));
const Sync=(()=>{
 const RK="integrand-remember",AK="integrand-asked";
 const remember=()=>{try{return localStorage.getItem(RK)!=="0"}catch(e){return true}};
 const store={getItem:k=>{try{return sessionStorage.getItem(k)??localStorage.getItem(k)}catch(e){return null}},
  setItem:(k,v)=>{try{const a=remember()?localStorage:sessionStorage,b=remember()?sessionStorage:localStorage;a.setItem(k,v);b.removeItem(k)}catch(e){}},
  removeItem:k=>{try{localStorage.removeItem(k);sessionStorage.removeItem(k)}catch(e){}}};
 let sb=null,running=false,again=false,timer=null;
 const S={user:null,status:"off",ready:false}; // status: off | syncing | ok | offline
 const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
 const emptySnap=()=>({v:1,d:{fm:{},maths:{}},s:{},sk:{},del:{}});
 const snapshot=()=>{const d={fm:{},maths:{}};["fm","maths"].forEach(sub=>Store.kinds.forEach(k=>{d[sub][k]=JSON.parse(JSON.stringify(Store.dd[sub][k]||{}))}));
  return {v:1,d,s:JSON.parse(JSON.stringify(Store.settings||{})),sk:{...Store.meta.sk},del:{...Store.meta.del}}};
 const norm=r=>{const x=emptySnap();if(r&&r.v===1){["fm","maths"].forEach(sub=>{x.d[sub]=(r.d&&r.d[sub])||{}});x.s=r.s||{};x.sk=r.sk||{};x.del=r.del||{}}return x};
 // Pure merge of two snapshots. Per record: higher _u (edit time) wins, tie keeps local; a delete wins over an edit older than it.
 function merge(L,R){
  const now=Date.now(),del={};
  [R.del,L.del].forEach(m=>Object.entries(m).forEach(([k,t])=>{if(now-t<60*864e5)del[k]=Math.max(del[k]||0,t)}));
  const d={fm:{},maths:{}};
  ["fm","maths"].forEach(sub=>{const kinds=new Set([...Object.keys(L.d[sub]),...Object.keys(R.d[sub])]);
   kinds.forEach(k=>{const A=L.d[sub][k]||{},B=R.d[sub][k]||{},o={};
    new Set([...Object.keys(A),...Object.keys(B)]).forEach(id=>{const a=A[id],b=B[id];let w=a&&b?((a._u||0)>=(b._u||0)?a:b):(a||b);
     const t=del[`${sub}/${k}/${id}`];if(t&&t>=(w._u||0))return;o[id]=w});
    d[sub][k]=o})});
  const wipe=Math.max(L.sk._wipe||0,R.sk._wipe||0),s={},sk={};if(wipe)sk._wipe=wipe;
  new Set([...Object.keys(L.s),...Object.keys(R.s)]).forEach(k=>{if(k==="_imported")return;const hl=k in L.s,hr=k in R.s,tl=L.sk[k]||0,tr=R.sk[k]||0;
   const useL=hl&&(!hr||tl>=tr),t=useL?tl:tr;if(t<wipe)return;s[k]=useL?L.s[k]:R.s[k];if(t)sk[k]=t});
  return {v:1,d,s,sk,del};
 }
 function apply(m){
  ["fm","maths"].forEach(sub=>Store.kinds.forEach(k=>{const t=Store.dd[sub][k];Object.keys(t).forEach(i=>delete t[i]);Object.assign(t,m.d[sub][k]||{})}));
  Store.settings=m.s;Store.meta={del:m.del,sk:m.sk};Store._flush();
 }
 function setStatus(s){S.status=s;paint()}
 async function run(){
  if(!S.user||!sb)return;if(running){again=true;return}
  running=true;setStatus("syncing");let changedLocal=false;
  try{
   for(let i=0;i<5;i++){
    const {data:row,error}=await sb.from("progress").select("data,updated_at").eq("user_id",S.user.id).maybeSingle();if(error)throw error;
    const L=snapshot(),R=norm(row&&row.data),out=merge(L,R);
    if(canon(out)!==canon(L)){apply(out);changedLocal=true}
    if(canon(out)===canon(R)&&row)break;
    if(!row&&canon(out)===canon(emptySnap())){break}
    const res=row?await sb.from("progress").update({data:out,updated_at:new Date().toISOString()}).eq("user_id",S.user.id).eq("updated_at",row.updated_at).select("user_id")
                 :await sb.from("progress").insert({user_id:S.user.id,data:out}).select("user_id");
    if(res.error){if(res.error.code==="23505")continue;throw res.error}
    if(res.data&&res.data.length)break; // else someone else wrote first: loop and merge again
   }
   setStatus("ok");
  }catch(e){console.warn("sync failed",e);setStatus("offline")}
  running=false;
  if(changedLocal&&typeof route==="function"){try{route()}catch(e){}}
  if(again){again=false;schedule(500)}
 }
 function schedule(ms){clearTimeout(timer);timer=setTimeout(run,ms==null?1500:ms)}
 // ---------- UI ----------
 const nice=m=>/invalid login/i.test(m)?"Wrong email or password.":/already registered|already been registered/i.test(m)?"That email already has an account. Use Sign in.":/email not confirmed/i.test(m)?"Check your email and click the confirmation link first.":/rate limit|too many/i.test(m)?"Too many tries. Wait a minute and try again.":/failed to fetch|network/i.test(m)?"Can't reach the server. Check your internet connection.":m;
 function paint(){
  ["acct","hacct"].forEach(id=>{const a=document.getElementById(id);if(!a)return;
   a.innerHTML=S.user?`<button class="btn sec sm" data-a="acct" title="${esc(S.user.email)}">Account</button>`:`<button class="btn sm" data-a="in">Sign in</button>`;
   a.firstChild.onclick=S.user?accountModal:()=>authModal("in")});
  try{window.dispatchEvent(new Event("sync-paint"))}catch(e){}
  const p=document.getElementById("syncpill");if(!p)return;
  if(!S.user){p.className="pill w";p.textContent="Saved in this browser";p.title="Not signed in: progress is saved only in this browser. Sign in to keep it across devices.";return}
  const m={syncing:["o","Syncing…"],ok:["g","Synced to account"],offline:["w","Offline, will sync later"],off:["o","Signed in"]}[S.status];
  p.className="pill "+m[0];p.textContent=m[1];p.title="Signed in as "+S.user.email;
 }
 function authModal(tab,note,first){
  modal(`<h3 style="margin-top:0">${tab==="up"?"Create account":tab==="reset"?"Reset password":"Sign in"}</h3>
   <p class="small mute">${tab==="reset"?"Enter your email and we'll send you a link to choose a new password.":"An account saves your progress online so it follows you to any device. Progress already saved in this browser is kept and uploaded."}</p>
   ${note?`<div class="note ok small" style="margin-bottom:10px">${esc(note)}</div>`:""}
   <form id="authf" class="stack" style="display:flex;flex-direction:column;gap:10px">
    ${tab==="up"?`<input type="text" id="anm" placeholder="Your name (optional)" autocomplete="name">`:""}
    <input type="email" id="aem" placeholder="Email" autocomplete="email" required>
    ${tab==="reset"?"":`<input type="password" id="apw" placeholder="Password${tab==="up"?" (at least 6 characters)":""}" autocomplete="${tab==="up"?"new-password":"current-password"}" minlength="6" required>`}
    ${tab==="reset"?"":`<label class="small" style="display:flex;gap:7px;align-items:center"><input type="checkbox" id="arem" ${remember()?"checked":""}> Remember me on this device</label>`}
    <div class="small" id="aerr" style="color:var(--bad);min-height:1em"></div>
    <button class="btn" type="submit" id="asub">${tab==="up"?"Create account":tab==="reset"?"Send reset link":"Sign in"}</button>
   </form>
   <div class="small" style="margin-top:12px;display:flex;gap:14px;flex-wrap:wrap">
    ${tab==="in"?`<a href="#" data-t="up">Create account</a><a href="#" data-t="reset">Forgot password?</a>`:tab==="up"?`<a href="#" data-t="in">I already have an account</a>`:`<a href="#" data-t="in">Back to sign in</a>`}
    ${first?`<a href="#" id="askip" style="margin-left:auto">Continue without an account</a>`:""}
   </div>`,(box,close)=>{
   const sk=box.querySelector("#askip");if(sk)sk.onclick=e=>{e.preventDefault();close()};
   box.querySelectorAll("[data-t]").forEach(a=>a.onclick=e=>{e.preventDefault();close();authModal(a.dataset.t)});
   const err=m=>{box.querySelector("#aerr").textContent=m};
   box.querySelector("#authf").onsubmit=async e=>{e.preventDefault();err("");const btn=box.querySelector("#asub");btn.disabled=true;
    try{localStorage.setItem(RK,box.querySelector("#arem")&&!box.querySelector("#arem").checked?"0":"1")}catch(x){}
    const email=box.querySelector("#aem").value.trim(),nm=(box.querySelector("#anm")||{}).value;const _e=0,pw=(box.querySelector("#apw")||{}).value;
    try{
     if(!sb)throw new Error("Sign-in isn't available (the account library didn't load).");
     if(tab==="reset"){const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;close();authModal("in","If that email has an account, a reset link is on its way. Open it on this same device and browser.");return}
     if(tab==="up"){const {data,error}=await sb.auth.signUp({email,password:pw,options:{data:nm&&nm.trim()?{full_name:nm.trim()}:{},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;
      if(!data.session){close();authModal("in","Account created. Check your email and click the confirmation link, then sign in here.");return}}
     else{const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error}
     close();toast("Signed in");
    }catch(x){err(nice(x.message||String(x)));btn.disabled=false}};
   setTimeout(()=>{const f=box.querySelector("#aem");f&&f.focus()},50)});
 }
 function accountModal(){
  modal(`<h3 style="margin-top:0">Your account</h3><p class="small">Signed in as <b>${esc((S.user.user_metadata&&S.user.user_metadata.full_name)||S.user.email)}</b>${S.user.user_metadata&&S.user.user_metadata.full_name?` (${esc(S.user.email)})`:""}</p>
   <p class="small mute" id="astat">${{syncing:"Syncing…",ok:"Everything is saved to your account.",offline:"Can't reach the server right now. Changes are kept on this device and will upload automatically.",off:""}[S.status]}</p>
   <div class="row wrap gap6"><button class="btn sec" id="asyncnow">Sync now</button><button class="btn ghost" id="aout">Sign out</button></div>`,(box,close)=>{
   box.querySelector("#asyncnow").onclick=async()=>{await run();toast(S.status==="ok"?"Synced":"Could not sync")};
   box.querySelector("#aout").onclick=()=>{close();signOutFlow()}});
 }
 async function signOutFlow(){
  await run();
  if(S.status!=="ok"&&!(await new Promise(res=>{modal(`<h3 style="margin-top:0">Not fully synced</h3><p class="small">Your latest changes haven't reached your account yet. Signing out will remove them from this device. Sign out anyway?</p><div class="row wrap gap6"><button class="btn" id="ky">Sign out anyway</button><button class="btn ghost" id="kn">Cancel</button></div>`,(b2,c2)=>{b2.querySelector("#ky").onclick=()=>{c2();res(true)};b2.querySelector("#kn").onclick=()=>{c2();res(false)}})})))return;
  await signOut();
 }
 async function signOut(){
  clearTimeout(timer);
  try{await sb.auth.signOut()}catch(e){}
  S.user=null;setStatus("off");
  // progress lives in the account now; clear this browser so the next person doesn't inherit or upload it
  Store.kinds.forEach(k=>["fm","maths"].forEach(sub=>{Store.dd[sub][k]={}}));Store.settings={};Store.meta={del:{},sk:{}};Store._flush();
  try{localStorage.removeItem(LSK)}catch(e){}
  toast("Signed out");route();
 }
 function newPasswordModal(){
  modal(`<h3 style="margin-top:0">Choose a new password</h3><form id="npf" style="display:flex;flex-direction:column;gap:10px"><input type="password" id="np" placeholder="New password (at least 6 characters)" autocomplete="new-password" minlength="6" required><div class="small" id="nerr" style="color:var(--bad)"></div><button class="btn" type="submit">Save password</button></form>`,(box,close)=>{
   box.querySelector("#npf").onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.updateUser({password:box.querySelector("#np").value});if(error){box.querySelector("#nerr").textContent=nice(error.message);return}close();toast("Password changed")}});
 }
 async function init(){
  if(!window.supabase||S.ready)return;S.ready=true;
  try{sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:"pkce",persistSession:true,storage:store,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){console.warn(e);return}
  sb.auth.onAuthStateChange((ev,session)=>{ // don't await supabase calls in here
   const u=session&&session.user||null;
   if(ev==="PASSWORD_RECOVERY")setTimeout(newPasswordModal,0);
   if(u&&(!S.user||S.user.id!==u.id)){S.user=u;paint();setTimeout(()=>run(),0)}else if(u)S.user=u;
   else if(ev==="SIGNED_OUT"&&S.user){S.user=null;paint()}
  });
  try{const {data}=await sb.auth.getSession();if(data.session&&!S.user){S.user=data.session.user;run()}}catch(e){}
  if(/[?&]code=/.test(location.search)||/[?&]error=/.test(location.search))setTimeout(()=>history.replaceState(null,"",location.pathname+location.hash),1500);
  Store.onChange=()=>{if(S.user)schedule()};
  window.addEventListener("online",()=>S.user&&schedule(300));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&S.user)schedule(300)});
  setInterval(()=>{if(S.user&&!document.hidden)schedule(0)},120000);
  paint();
  try{if(!S.user&&!localStorage.getItem(AK)&&!/[?&]code=/.test(location.search)){localStorage.setItem(AK,"1");authModal("up",null,true)}}catch(e){}
 }
 async function setName(name){if(!sb||!S.user)throw new Error("Not signed in");const {data,error}=await sb.auth.updateUser({data:{full_name:name}});if(error)throw error;if(data&&data.user)S.user=data.user;paint()}
 async function setPassword(pw){if(!sb||!S.user)throw new Error("Not signed in");const {error}=await sb.auth.updateUser({password:pw});if(error)throw error}
 S.init=init;S.ui=paint;S.run=run;S.merge=merge;S.authModal=authModal;S.signOutFlow=signOutFlow;S.setName=setName;S.setPassword=setPassword;S.nice=nice;
 return S;
})();
window.Sync=Sync;
