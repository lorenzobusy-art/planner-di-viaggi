(()=>{if(window.__ld)return;window.__ld=1;
const st=document.createElement("style");st.textContent="#ldb{position:fixed;left:0;top:0;height:3px;width:0;background:var(--accent,#2f6fed);z-index:99999;transition:width .25s,opacity .3s;opacity:0}#ldp{position:fixed;right:14px;bottom:14px;z-index:99999;background:var(--panel,#fff);color:var(--ink,#222);border:1px solid var(--line,#ddd);border-radius:999px;padding:7px 14px;font:600 13px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.18);display:none;align-items:center;gap:8px}#ldp i{width:14px;height:14px;border:2px solid var(--line,#ccc);border-top-color:var(--accent,#2f6fed);border-radius:50%;animation:ldr .8s linear infinite}@keyframes ldr{to{transform:rotate(360deg)}}";
document.head.appendChild(st);
let bar,pill,tot=0,done=0,hide=0;
const mk=()=>{if(bar||!document.body)return;bar=document.createElement("div");bar.id="ldb";pill=document.createElement("div");pill.id="ldp";pill.innerHTML="<i></i><span>0%</span>";document.body.append(bar,pill)};
const upd=()=>{mk();if(!bar)return;clearTimeout(hide);const p=tot?Math.min(100,Math.round(done/tot*100)):0;
  bar.style.opacity=1;bar.style.width=p+"%";pill.style.display="flex";pill.lastChild.textContent="Caricamento "+p+"%";
  if(done>=tot){hide=setTimeout(()=>{if(done>=tot){bar.style.opacity=0;bar.style.width="0";pill.style.display="none";tot=done=0}},500)}};
const f0=window.fetch.bind(window);
window.fetch=function(){tot++;upd();const fin=()=>{done++;upd()};let p;try{p=f0.apply(null,arguments)}catch(e){fin();throw e}
  return p.then(r=>{fin();return r},e=>{fin();throw e})};
})();
