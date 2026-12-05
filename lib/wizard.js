"use strict";
/* ===== v2: giornata insieme ai luoghi, scelta del giorno, mezzi preferiti, wizard nuovo viaggio ===== */
(function(){
Object.assign(ICONS,{
 tree:'<path d="M12 22v-5M12 2 6 10h3l-4 6h14l-4-6h3z"/>',
 pin:'<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l2-4M15 21l-2-4"/>',
 ok:'<path d="M20 6 9 17l-5-5"/>'});
const CI={cultura:"eye",cibo:"fork",natura:"tree",alloggio:"bed",trasporti:"route",altro:"pin"};
const css=document.createElement("style");css.textContent=`
#daycard.inlist{padding:14px 18px;border-bottom:1px solid var(--line)}
#daycard.inlist .ph{margin-bottom:8px}
.dsel{border:1px solid var(--line);background:var(--soft);border-radius:8px;padding:2px 6px;font-size:12.5px;max-width:200px}
.dgh{display:flex;align-items:center;gap:8px;margin:12px 6px 2px;font:700 12px var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.dgh .btn{margin-left:auto;text-transform:none;letter-spacing:0}
.cic{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--c);color:#fff;margin-right:6px;vertical-align:middle}
.cic svg{width:13px;height:13px}
#daycard .tl .ti>div{justify-items:start}
#daycard .tl .ti .tact{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:2px}
.tact .ibtn{width:28px;height:28px}
.dtabs{display:flex;gap:10px;align-items:center;padding:10px 18px;border-bottom:1px solid var(--line)}
.dtabs[hidden]{display:none}
.dt-s{display:flex;gap:6px;overflow-x:auto;flex:1;padding:2px 0}
.dtab{flex:none;min-width:54px;border:1px solid var(--line);background:transparent;border-radius:12px;padding:5px 10px;text-align:center;line-height:1.15}
.dtab b{display:block;font:700 17px var(--display)}.dtab span{font-size:11px;color:var(--muted);text-transform:uppercase;font-weight:700;white-space:nowrap}
.dtab:hover{background:var(--soft)}.dtab.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}.dtab.on span{color:inherit;opacity:.85}
.modal.wz{width:min(580px,100%)}
.wz .steps{display:flex;gap:6px}.wz .steps i{flex:1;height:5px;border-radius:9px;background:var(--line)}.wz .steps i.on{background:var(--accent)}
.wz .opts{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.wz .opt{border:1.5px solid var(--line);background:var(--soft);border-radius:14px;padding:12px;display:flex;gap:8px;align-items:center;font-weight:600;text-align:left}
.wz .opt.on{border-color:var(--accent);background:var(--accent-soft)}
.wz .it{display:flex;gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--soft)}
.wz .sum{display:grid;gap:8px}.wz .sum div{display:flex;gap:10px;align-items:flex-start}.wz .sum svg{margin-top:2px;color:var(--accent)}
.wz .wzb{display:flex;flex-direction:column;gap:10px}
.wz .sgb{display:grid;gap:4px}
`;document.head.appendChild(css);
const lab=(d,t)=>{const dl=tripDays(t),i=dl.indexOf(d),dt=new Date(d+"T12:00:00");
  return(i>=0?"Giorno "+(i+1)+" · ":"")+dt.toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"})+(i<0?" (fuori viaggio)":"")};
const dayOpts=(t,val,none)=>{const dl=tripDays(t).slice();if(val&&dl.indexOf(val)<0)dl.push(val);
  return'<option value="">'+(none||"Senza giorno")+'</option>'+dl.map(d=>'<option value="'+d+'"'+(d===val?" selected":"")+'>'+esc(lab(d,t))+'</option>').join("")};

/* ---------- 1 e 4: giornata nei luoghi + scelta del giorno ---------- */
{const dc=$("#daycard"),rows=$("#rows");
 if(dc&&rows){dc.removeAttribute("data-w");dc.classList.remove("card");dc.classList.add("inlist");rows.parentNode.insertBefore(dc,rows)}}
const wd=d=>new Date(d+"T12:00:00");
function renderTabs(){
  const t=trip();let bar=$("#dtabs");
  if(!bar){bar=document.createElement("div");bar.id="dtabs";bar.className="dtabs";$("#daycard").before(bar);
    bar.addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b){const v=b.dataset.tab;flt.day=v==="all"?null:v;renderCal();renderList();renderProg();return}
      if(e.target.closest("[data-plan]"))planCore(null)})}
  const pr=$("#prog");if(pr)pr.hidden=true;
  if(!t.start){bar.hidden=true;return}bar.hidden=false;
  const dl=tripDays(t),und=t.places.some(p=>!p.date);
  bar.innerHTML='<div class="dt-s"><button type="button" class="dtab'+(!flt.day?" on":"")+'" data-tab="all"><b>Tutto</b><span>viaggio</span></button>'+
    dl.map((d,i)=>{const n=t.places.filter(p=>onDay(p,d)).length;return'<button type="button" class="dtab'+(flt.day===d?" on":"")+'" data-tab="'+d+'"><b>'+wd(d).getDate()+'</b><span>'+wd(d).toLocaleDateString("it-IT",{weekday:"short"})+(n?" · "+n:"")+'</span></button>'}).join("")+
    (und?'<button type="button" class="dtab'+(flt.day==="none"?" on":"")+'" data-tab="none"><b>?</b><span>senza giorno</span></button>':"")+'</div>'+
    '<span style="display:flex;gap:6px;flex:none">'+(flt.day&&/^\d/.test(flt.day)?'<button class="btn sm" type="button" data-dayroute="'+flt.day+'">'+ic("route")+'Percorso del giorno</button>':"")+'<button class="btn sm primary" type="button" data-plan="1">'+ic("spark")+'Pianifica viaggio</button></span>';
  const a=bar.querySelector(".dtab.on");if(a&&a.scrollIntoView)try{a.scrollIntoView({block:"nearest",inline:"center"})}catch(e){}}
const dayView=()=>{const t=trip();return!!(flt.day&&/^\d/.test(flt.day)&&t.start)};
{const _rl=renderList;renderList=function(){
  _rl();renderTabs();const t=trip(),dv=dayView(),rw=$("#rows");
  rw.style.display=dv?"none":"";
  ["#lSeg","#lCat"].forEach(s=>{const e=$(s);if(e)e.style.display=dv?"none":""});
  if(dv){const i=tripDays(t).indexOf(flt.day);$("#lTitle").textContent="Luoghi da visitare · giorno "+(i+1);return}
  if(t.start){
    rw.querySelectorAll(".row").forEach(r=>{const p=findP(r.dataset.id),inp=r.querySelector('input[type=date][data-a="date"]');if(!p||!inp)return;
      const s=document.createElement("select");s.className="dsel";s.dataset.a="date";s.setAttribute("aria-label","Giorno per "+p.name);s.innerHTML=dayOpts(t,p.date||"");inp.replaceWith(s)});
    if(flt.status==="all"&&flt.cat==="all"&&!flt.day){let last;
      rw.querySelectorAll(".row").forEach(r=>{const p=findP(r.dataset.id);if(!p)return;const d=p.date||"";if(d===last)return;last=d;
        r.insertAdjacentHTML("beforebegin",'<div class="dgh">'+ic(d?"cal":"pin")+'<span>'+esc(d?lab(d,t):"Senza giorno")+'</span>'+'</div>')})}
  }
}}
$("#rows").addEventListener("change",e=>{const el=e.target.closest('[data-a="date"]');if(!el)return;const r=el.closest(".row"),p=r&&findP(r.dataset.id);if(p){p.auto=false;save()}});
{const _rd=renderDay;renderDay=function(){_rd();
  const el=$("#daycard"),t=trip();if(!el||el.hidden)return;
  el.querySelectorAll(".ti").forEach(ti=>{const b=ti.querySelector('[data-pd="edit"][data-id]');if(!b||ti.dataset.enh)return;
    const p=t.places.find(x=>x.id===b.dataset.id);if(!p)return;ti.dataset.enh="1";const c=CATS[p.cat]||CATS.altro;
    const nm=b.previousElementSibling;if(nm)nm.insertAdjacentHTML("afterbegin",'<i class="cic" style="--c:'+c.c+'" title="'+esc(c.n)+'">'+ic(CI[p.cat]||"pin")+'</i>');
    const box=b.parentNode;
    if(p.note&&!/^(Lo voglio fare|Prenotato)$/.test(p.note))box.insertAdjacentHTML("beforeend",'<small>'+esc(p.note)+'</small>');
    box.insertAdjacentHTML("beforeend",'<div class="tact"><select class="dsel" data-ds="'+p.id+'" aria-label="Sposta in un altro giorno">'+dayOpts(t,p.date||"")+'</select>'+
      '<button class="ibtn done'+(p.done?" on":"")+'" type="button" data-dn="'+p.id+'" title="Segna come visitato" aria-label="Segna come visitato">'+ic("check")+'</button>'+
      '<a class="ibtn" href="'+gmaps(p)+'" target="_blank" rel="noopener" title="Apri in Maps" aria-label="Apri in Maps">'+ic("ext")+'</a></div>')})}}
$("#daycard").addEventListener("change",e=>{const s=e.target.closest("[data-ds]");if(!s)return;const t=trip(),p=findP(s.dataset.ds);if(!p)return;
  p.date=s.value;p.auto=false;save();renderAll();toast(s.value?"Spostato: "+p.name+" · "+lab(s.value,t):"Tolto dal programma: "+p.name)});
$("#daycard").addEventListener("click",e=>{const b=e.target.closest("[data-dn]");if(!b)return;const p=findP(b.dataset.dn);if(!p)return;p.done=!p.done;save();renderAll()});

/* ---------- 2: mezzo di trasporto preferito ---------- */
const ML=[["walk","A piedi"],["pt","Mezzi pubblici e treno"],["taxi","Taxi"],["car","Auto sul posto (noleggio o tua)"]];
function modeChips(host,st){const d=()=>{host.innerHTML=ML.map(m=>'<button type="button" class="btn sm'+(st[m[0]]?" primary":"")+'" data-m="'+m[0]+'">'+m[1]+'</button>').join("")};d();
  host.onclick=e=>{const b=e.target.closest("[data-m]");if(!b)return;st[b.dataset.m]=!st[b.dataset.m];st.dirty=true;d()}}
function modeState(t){const ok=k=>!(t.modes&&t.modes[k]===false);
  return{walk:ok("walk"),pt:ok("pt"),taxi:ok("taxi"),car:t.rent===true?true:t.rent===false?false:(ok("car")&&carAtDest(t))}}
function applyModes(t,st){if(!(st.walk||st.pt||st.taxi||st.car)){toast("Scegli almeno un mezzo");return}
  t.modes={walk:!!st.walk,pt:!!st.pt,taxi:!!st.taxi,car:!!st.car};t.rent=!!st.car}
const MHINT="Se non usi l'auto sul posto, non te la suggerisco negli spostamenti.";
{const _ot=openTrip;openTrip=function(t){
  if(!t){openWizard();return}
  _ot(t);const m=document.querySelector("#layer .modal"),foot=m&&m.querySelector(".mfoot");if(!foot)return;
  const st=modeState(t),h=document.createElement("label");h.innerHTML='Come ti muovi sul posto<div class="lk" id="wmx" style="margin-top:6px"></div><small class="hint">'+MHINT+'</small>';
  foot.before(h);modeChips(h.querySelector("#wmx"),st);
  const ok=$("#tok"),prev=ok.onclick;ok.onclick=function(ev){if(st.dirty)applyModes(t,st);return prev.call(this,ev)}}}

/* ---------- 3: wizard nuovo viaggio ---------- */
let W=null,box=null;
const gp=(o,p)=>p.split(".").reduce((a,k)=>a&&a[k],o),sp=(o,p,v)=>{const k=p.split("."),l=k.pop();k.reduce((a,x)=>a[x],o)[l]=v};
const bv=p=>esc(gp(W,p)||"");
const WT=()=>({start:W.start,end:W.end||W.start});
const TITLES=["Dove vai?","Quando parti?","Come arrivi?","Come ti muovi sul posto?","Dove dormi?","Hai già prenotato qualcosa?","Riepilogo"];
function openWizard(){
  W={step:0,name:"",from:"",to:"",people:["Lorenzo"],start:"",end:"",arr:"flight",pre:{},
    out:{num:"",date:"",time:"",from:"",to:"",ex:{}},ret:{num:"",date:"",time:""},train:{num:"",date:"",time:"",from:"",to:""},car:{from:"",to:"",date:""},
    modes:{walk:true,pt:true,taxi:true,car:null},hotel:{name:"",addr:"",lat:null,lon:null,in:"",out:""},items:[],hotels:[],pick:null,plan:true};
  modal("");const v=$("#veil");v.id="wzveil";box=v.querySelector(".modal");box.classList.add("wz");draw()}
window.openWizard=openWizard;
const field=(l,p,type,ph)=>'<label>'+l+'<input data-b="'+p+'" type="'+(type||"text")+'" value="'+bv(p)+'"'+(ph?' placeholder="'+esc(ph)+'"':"")+' autocomplete="off"></label>';
const BODY=[
 ()=>field("Destinazione","to","text","Es. Parigi")+field("Partenza da","from","text","Es. Chiavari")+field("Nome del viaggio (facoltativo)","name","text","Es. Weekend a Parigi")+
   '<label>Chi viaggia con te<div class="chips" id="wpp"></div><div style="display:flex;gap:6px;margin-top:6px"><input id="wpn" placeholder="Nome compagno di viaggio" maxlength="30"><button class="btn" id="wpa" type="button">Aggiungi</button></div></label>',
 ()=>'<div class="two">'+field("Andata","start","date")+field("Ritorno","end","date")+'</div><p class="hint" style="margin:0">'+(W.start?(()=>{const n=tripDays(WT()).length;return n+(n===1?" giorno":" giorni")+" · "+Math.max(0,n-1)+(n===2?" notte":" notti")+". Il ritorno è l'ultimo giorno. "})():"Con le date compilo il programma giorno per giorno. Puoi saltare e impostarle dopo.")+'</p>',
 ()=>{if(!W.out.date)W.out.date=W.start;if(!W.ret.date)W.ret.date=W.end||W.start;if(!W.train.date)W.train.date=W.start;if(!W.car.date)W.car.date=W.start;
   if(!W.train.from)W.train.from=W.from;if(!W.train.to)W.train.to=W.to;if(!W.car.from)W.car.from=W.from;if(!W.car.to)W.car.to=W.to;
   let h='<div class="opts">'+[["flight","Aereo","plane"],["train","Treno","train"],["car","Auto","car"],["none","Non lo so ancora","pin"]].map(o=>'<button type="button" class="opt'+(W.arr===o[0]?" on":"")+'" data-arr="'+o[0]+'">'+ic(o[2])+o[1]+'</button>').join("")+'</div>';
   if(W.arr==="flight")h+='<div class="hint">Andata</div><label>Aeroporto di partenza<input data-b="out.from" id="wsfi" value="'+bv("out.from")+'" placeholder="Città o codice, es. Genova o GOA" autocomplete="off"><div class="sgb" id="wsf"></div></label>'+
     '<label>Aeroporto di arrivo<input data-b="out.to" id="wsti" value="'+bv("out.to")+'" placeholder="Città o codice" autocomplete="off"><div class="sgb" id="wst"></div></label>'+
     '<div class="two">'+field("Numero volo","out.num","text","Es. FR1234")+field("Data","out.date","date")+'</div>'+field("Ora di partenza","out.time","time")+
     '<div class="hint">Ritorno (stesso percorso al contrario)</div><div class="two">'+field("Numero volo","ret.num","text","Es. FR1235")+field("Data","ret.date","date")+'</div>'+field("Ora di partenza","ret.time","time");
   else if(W.arr==="train")h+='<div class="two">'+field("Da","train.from","text","Stazione")+field("A","train.to","text","Stazione")+'</div><div class="two">'+field("Data","train.date","date")+field("Ora","train.time","time")+'</div>'+field("Treno (facoltativo)","train.num","text","Es. Frecciarossa 9612");
   else if(W.arr==="car")h+='<div class="two">'+field("Partenza","car.from","text","Città o indirizzo")+field("Arrivo","car.to","text","Città o indirizzo")+'</div>'+field("Data","car.date","date");
   else h+='<p class="hint" style="margin:0">Va bene: aggiungi voli o treni più tardi da «Prenotazioni».</p>';
   return h},
 ()=>{if(W.modes.car===null)W.modes.car=W.arr==="car";return'<div class="lk" id="wmx"></div><p class="hint" style="margin:0">'+MHINT+' Puoi cambiarlo quando vuoi da «Modifica».</p>'},
 ()=>{const hs=W.hotels,g=hGaps();
   if(!W.hotel.in)W.hotel.in=g.length?g[0].from:W.start;if(!W.hotel.out)W.hotel.out=g.length?g[0].to:(W.end||W.start);
   return hs.map((h,i)=>'<div class="it"><span><b>'+esc(h.name)+'</b><br><small>'+esc(fmtDate(h.in)+" → "+fmtDate(h.out))+'</small></span><button class="ibtn" type="button" data-hrm="'+i+'" aria-label="Rimuovi">'+ic("x")+'</button></div>').join("")+
   (hs.length?(g.length?'<div class="hint" style="color:var(--warn)">⚠ Notti senza hotel: '+g.map(x=>esc(fmtDate(x.from)+" → "+fmtDate(x.to))).join(", ")+'. Aggiungi un altro hotel.</div>':'<div class="hint" style="color:var(--ok)">Tutte le notti sono coperte.</div>'):"")+
   '<label>'+(hs.length?"Altro hotel":"Hotel (cerca per nome)")+'<input data-b="hotel.name" id="whn" value="'+bv("hotel.name")+'" placeholder="Scrivi il nome e scegli dall\'elenco" autocomplete="off"><div class="sgb" id="whs"></div></label><div class="hint" id="whm">'+(W.hotel.lat!=null?"Scelto: "+bv("hotel.name"):"")+'</div>'+
   '<div class="two">'+field("Check-in","hotel.in","date")+field("Check-out","hotel.out","date")+'</div><button class="btn sm" id="wha" type="button" style="align-self:flex-start">'+ic("plus")+'Aggiungi hotel</button>'+
   '<p class="hint" style="margin:0">Se cambi hotel durante il viaggio, aggiungine più d\'uno: le date devono coprire tutte le notti. Non ce l\'hai ancora? Vai avanti.</p>'},
 ()=>{const t=WT();return'<p class="hint" style="margin:0">Ristoranti, biglietti, visite già decise: le metto nel programma al giorno e all\'ora giusti.</p>'+
   '<label>Cerca luogo o locale<input id="wq" placeholder="Es. Moulin Rouge, Torre Eiffel, un ristorante…" autocomplete="off"><div class="sgb" id="wqs"></div></label>'+
   '<div id="wpk" class="it" style="display:'+(W.pick?"flex":"none")+'"></div>'+
   '<div id="wpf" style="display:'+(W.pick?"flex":"none")+';flex-direction:column;gap:8px"><div class="opts" style="grid-template-columns:1fr 1fr"><button type="button" class="opt on" id="wpm1">Solo quel giorno</button><button type="button" class="opt" id="wpm2">Dal … al …</button></div>'+
   '<div class="two" id="wp1"><label>Giorno<select id="wpd">'+dayOpts(t,"","Senza giorno")+'</select></label><label>Ora<input id="wpt" type="time" value="20:00"></label></div>'+
   '<div class="two" id="wp2" style="display:none"><label>Dal<select id="wpd2">'+tripDays(t).map(d=>'<option value="'+d+'">'+esc(lab(d,t))+'</option>').join("")+'</select></label><label>Al<select id="wpe">'+tripDays(t).map(d=>'<option value="'+d+'">'+esc(lab(d,t))+'</option>').join("")+'</select></label></div></div>'+
   '<button class="btn sm" id="wpadd" type="button" style="display:'+(W.pick?"inline-flex":"none")+';align-self:flex-start">'+ic("plus")+'Aggiungi al programma</button>'+
   W.items.map((x,i)=>'<div class="it"><span><b>'+esc(x.name)+'</b><br><small>'+esc(x.date?lab(x.date,t)+(x.end?" → "+lab(x.end,t):" · "+x.time):"Senza giorno")+'</small></span><button class="ibtn" type="button" data-rm="'+i+'" aria-label="Rimuovi">'+ic("x")+'</button></div>').join("")},
 ()=>{const t=WT(),n=tripDays(t).length,A={flight:"Aereo",train:"Treno",car:"Auto",none:"Da definire"}[W.arr];
   const md=ML.filter(m=>W.modes[m[0]]).map(m=>m[1]).join(", ")||"—";
   const R=(i,x)=>'<div>'+ic(i)+'<span>'+x+'</span></div>';
   return'<div class="sum">'+R("pin","<b>"+esc(W.name.trim()||(W.to?"Viaggio a "+W.to:"Nuovo viaggio"))+"</b>"+(W.from?"<br><small>da "+esc(W.from)+" a "+esc(W.to)+"</small>":""))+
    R("cal",W.start?esc(fmtDate(W.start)+(W.end?" – "+fmtDate(W.end):""))+" · "+n+(n===1?" giorno":" giorni"):"Date da definire")+
    R("plane","Arrivo: "+A)+R("route","Spostamenti: "+esc(md))+R("bed",W.hotels.length||W.hotel.name.trim()?esc(W.hotels.map(h=>h.name).concat(W.hotel.name.trim()?[W.hotel.name.trim()]:[]).join(", ")):"Hotel da aggiungere")+
    R("star",W.items.length?W.items.length+(W.items.length===1?" prenotazione nel programma":" prenotazioni nel programma"):"Nessuna prenotazione extra")+'</div>'+
    wWarn().map(x=>'<div class="hint" style="color:var(--warn)">⚠ '+esc(x)+'</div>').join("")+'<label style="flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" id="wpl"'+(W.plan?" checked":"")+(W.start?"":" disabled")+'> Compila il programma in automatico (luoghi, pasti, spostamenti)</label><div class="hint" id="wzm"></div>'}
];
const BIND=[
 ()=>{const d=()=>{$("#wpp").innerHTML=W.people.map((n,i)=>'<span class="chip2">'+esc(n)+(i?'<button type="button" data-i="'+i+'" aria-label="Rimuovi">×</button>':"")+'</span>').join("")};d();
   $("#wpp").onclick=e=>{const b=e.target.closest("button");if(b){W.people.splice(+b.dataset.i,1);d()}};
   const add=()=>{const v=$("#wpn").value.trim();if(v&&!W.people.includes(v)){W.people.push(v);$("#wpn").value="";d()}};
   $("#wpa").onclick=add;$("#wpn").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();add()}})},
 ()=>{},
 ()=>{box.querySelectorAll("[data-arr]").forEach(b=>b.onclick=()=>{W.arr=b.dataset.arr;draw()});
   if(W.arr!=="flight")return;
   const look=async k=>{const n=(gp(W,k+".num")||"").trim(),d=gp(W,k+".date");if(!n||!d)return;const nm=box.querySelector('[data-b="'+k+'.num"]');
     const say=x=>{let h=box.querySelector("#wfm"+k);if(!h&&nm){h=document.createElement("div");h.id="wfm"+k;h.className="hint";nm.closest("label").after(h)}if(h)h.textContent=x};
     say("Cerco il volo…");
     try{const m=mapFlight(await flightLookup(n,d)),o=W[k],set=(x,v)=>{if(!v)return;sp(W,k+"."+x,v);const e=box.querySelector('[data-b="'+k+"."+x+'"]');if(e)e.value=v};
       set("time",m.time);
       if(k==="out"){set("from",m.from);set("to",m.to);o.ex=o.ex||{};["dlat","dlon","alat","alon"].concat(XK).forEach(x=>{if(m[x]!==""&&m[x]!=null)o.ex[x]=m[x]})}
       say("Trovato: "+(m.al?m.al+" · ":"")+m.from+" → "+m.to+(m.time?" · "+m.time+(m.arr?"–"+m.arr:""):""))}
     catch(e){say(e&&e.code==="nokey"?"Per l'autocompilazione serve la chiave AeroDataBox (Impostazioni).":e&&e.code==="nf"?"Volo non trovato per quella data: compila a mano.":"Ricerca non riuscita: compila a mano.")}};
   ["out","ret"].forEach(k=>["num","date"].forEach(f=>{const e=box.querySelector('[data-b="'+k+"."+f+'"]');if(e)e.addEventListener("change",()=>look(k))}));
   [["out.from","wsfi","wsf","dlat","dlon",W.from],["out.to","wsti","wst","alat","alon",W.to]].forEach(([p,iid,bid,la,lo,city])=>{
     const el=$("#"+iid),bx=$("#"+bid);
     attachBox(el,bx,aptSearch,it=>{el.value=it.v;sp(W,p,it.v);W.out.ex[la]=it.lat;W.out.ex[lo]=it.lon});
     el.addEventListener("input",()=>{delete W.out.ex[la];delete W.out.ex[lo]});
     if(!el.value&&city&&!W.pre[p]){W.pre[p]=1;aptSearch(city).then(r=>{if(r[0]&&!gp(W,p)&&el.isConnected){el.value=r[0].v;sp(W,p,r[0].v);W.out.ex[la]=r[0].lat;W.out.ex[lo]=r[0].lon}}).catch(()=>{})}})},
 ()=>modeChips($("#wmx"),W.modes),
 ()=>{const n=$("#whn");attachBox(n,$("#whs"),v=>hotelSearch(v,{to:W.to}),it=>{n.value=it.name;W.hotel.name=it.name;W.hotel.addr=it.addr||"";W.hotel.lat=it.lat;W.hotel.lon=it.lon;$("#whm").textContent="Scelto: "+it.name+(it.addr?" · "+it.addr:"")},450);
   n.addEventListener("input",()=>{W.hotel.lat=null;W.hotel.lon=null;$("#whm").textContent=""});
   $("#wha").onclick=()=>{if(addHotel())draw();else toast("Scrivi il nome dell'hotel")};
   box.querySelectorAll("[data-hrm]").forEach(b=>b.onclick=()=>{W.hotels.splice(+b.dataset.hrm,1);W.hotel={name:"",addr:"",lat:null,lon:null,in:"",out:""};draw()})},
 ()=>{const pk=()=>{const on=!!W.pick;$("#wpk").style.display=on?"flex":"none";$("#wpf").style.display=on?"flex":"none";$("#wpadd").style.display=on?"inline-flex":"none";
     if(on)$("#wpk").innerHTML='<span><b>'+esc(W.pick.name)+'</b><br><small>'+esc(W.pick.sub||"")+'</small></span><button class="btn sm" id="wpc" type="button">Cambia</button>';
     const c=$("#wpc");if(c)c.onclick=()=>{W.pick=null;pk();$("#wq").focus()}};pk();
   attachBox($("#wq"),$("#wqs"),async v=>(await findPlaces(v,{to:W.to},false)).map(x=>({l:x.name,s:x.addr,x})),it=>{
     const x=it.x,c=typeof ocat==="function"?ocat(x):"altro";W.pick={name:it.l,sub:it.s||"",lat:+x.lat,lon:+x.lon,cat:(c==="alloggio"||c==="trasporti")?"altro":c};$("#wq").value="";pk()},350);
   let rg=false;const mode=r=>{rg=r;$("#wpm1").classList.toggle("on",!r);$("#wpm2").classList.toggle("on",r);$("#wp1").style.display=r?"none":"grid";$("#wp2").style.display=r?"grid":"none";if(r){const d=$("#wpd").value;if(d)$("#wpd2").value=d;if($("#wpe").value<$("#wpd2").value)$("#wpe").value=$("#wpd2").value}};
   $("#wpm1").onclick=()=>mode(false);$("#wpm2").onclick=()=>mode(true);$("#wpd2").onchange=()=>{if($("#wpe").value<$("#wpd2").value)$("#wpe").value=$("#wpd2").value};
   $("#wpadd").onclick=()=>{if(!W.pick)return;let it;if(rg){const a=$("#wpd2").value,b=$("#wpe").value;it={date:a,time:"08:30",end:b>a?b:""}}else it={date:$("#wpd").value,time:$("#wpt").value||"20:00",end:""};W.items.push(Object.assign({},W.pick,it));W.pick=null;draw()};
   box.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{W.items.splice(+b.dataset.rm,1);draw()})},
 ()=>{const c=$("#wpl");if(c)c.onchange=()=>{W.plan=c.checked}}
];
function addHotel(){const h=W.hotel;if(!h.name.trim())return false;
  W.hotels.push({name:h.name.trim(),addr:h.addr||"",lat:h.lat,lon:h.lon,in:h.in||W.start,out:h.out||W.end||W.start});
  W.hotel={name:"",addr:"",lat:null,lon:null,in:"",out:""};return true}
function hGaps(){if(!W.start||!W.end||W.end<=W.start||!W.hotels.length)return[];const g=[];let cur=null;
  for(let d=W.start;d<W.end;d=addDays(d,1)){const ok=W.hotels.some(h=>h.in<=d&&d<h.out);if(!ok){if(!cur)cur={from:d,to:addDays(d,1)};else cur.to=addDays(d,1)}else if(cur){g.push(cur);cur=null}}
  if(cur)g.push(cur);return g}
function wWarn(){const w=[],t=WT(),dl=tripDays(t);if(!W.start)return w;
  if(W.hotels.length)hGaps().forEach(g=>w.push("Nessun hotel per le notti "+fmtDate(g.from)+" → "+fmtDate(g.to)));
  if(W.arr==="flight"){if(W.out.date&&W.out.date!==W.start)w.push("Il volo di andata è il "+fmtDate(W.out.date)+" ma il viaggio parte il "+fmtDate(W.start));
    const rd=W.ret.date;if(rd&&W.end&&rd!==W.end)w.push("Il volo di ritorno è il "+fmtDate(rd)+" ma il viaggio finisce il "+fmtDate(W.end))}
  W.items.forEach(x=>{if(x.date&&dl.indexOf(x.date)<0)w.push(x.name+": giorno fuori dal viaggio");if(x.end&&dl.indexOf(x.end)<0)w.push(x.name+": ultimo giorno fuori dal viaggio")});
  return w}
function draw(){
  const n=TITLES.length,s=W.step;
  box.innerHTML='<div class="steps">'+TITLES.map((x,i)=>'<i class="'+(i<=s?"on":"")+'"></i>').join("")+'</div><h3>'+TITLES[s]+'</h3><div class="wzb">'+BODY[s]()+'</div>'+
    '<div class="mfoot"><button class="btn" id="wzx" type="button" style="margin-right:auto">Annulla</button>'+(s?'<button class="btn" id="wzb" type="button">Indietro</button>':"")+
    '<button class="btn primary" id="wzn" type="button">'+(s===n-1?"Crea viaggio":"Avanti")+'</button></div>';
  box.querySelectorAll("[data-b]").forEach(el=>{const f=()=>sp(W,el.dataset.b,el.value);el.addEventListener("input",f);el.addEventListener("change",f)});
  BIND[s]();
  $("#wzx").onclick=closeLayer;const b=$("#wzb");if(b)b.onclick=()=>{W.step--;draw()};
  $("#wzn").onclick=next;
  const f=box.querySelector('input:not([type=date]):not([type=time]):not([type=checkbox])');if(f&&!f.value&&s<2)f.focus();
  box.scrollTop=0}
function next(){
  if(W.step===0&&!W.to.trim()){toast("Scrivi dove vai");const e=box.querySelector('[data-b="to"]');if(e)e.focus();return}
  if(W.step===1&&W.start&&(!W.end||W.end<W.start))W.end=W.start;
  if(W.step===TITLES.length-1){finish();return}
  if(W.step===4)addHotel();
  W.step++;draw()}
async function finish(){
  const btn=$("#wzn"),msg=$("#wzm");btn.disabled=true;if(msg)msg.textContent="Creo il viaggio…";
  const t=ens(newTrip((W.name.trim()||"Viaggio a "+W.to.trim()),TRIPCOL[state.trips.length%TRIPCOL.length]));
  t.from=W.from.trim();t.to=W.to.trim();t.people=W.people.slice();t.start=W.start;t.end=W.start?(W.end&&W.end>=W.start?W.end:W.start):"";
  applyModes(t,W.modes);
  if(W.arr==="flight"){const o=W.out,ex=o.ex||{};
    if(o.num||o.from||o.to){
      const mk=(num,date,time,from,to,co)=>Object.assign({dep:date&&time?date+" "+time:"",arrt:"",depRev:"",arrRev:""},co,{num,date,time,from,to});
      t.book.out=mk(o.num,o.date,o.time,o.from,o.to,ex);
      t.book.ret=mk(W.ret.num,W.ret.date,W.ret.time,o.to,o.from,{dlat:ex.alat,dlon:ex.alon,alat:ex.dlat,alon:ex.dlon});
      for(const [k,r] of [["out",o],["ret",W.ret]]){if(!r.num||!r.date)continue;
        try{const m=mapFlight(await flightLookup(r.num,r.date));["num","from","to","date","time","arr"].forEach(x=>{if(m[x])t.book[k][x]=m[x]});XK.forEach(x=>{if(m[x]!==""&&m[x]!=null)t.book[k][x]=m[x]})}catch(e){}}
    } else if(W.ret.num){t.book.ret={num:W.ret.num,date:W.ret.date,time:W.ret.time,from:"",to:""}}}
  else if(W.arr==="train")t.book.train=Object.assign({},W.train);
  else if(W.arr==="car")t.book.car=Object.assign({},W.car);
  {const HL=[];for(const h of W.hotels.slice().sort((a,b)=>a.in<b.in?-1:1)){let lat=h.lat,lon=h.lon,addr=h.addr;
    if(lat==null){try{const r=await hotelSearch(h.name,{to:t.to});if(r[0]){lat=r[0].lat;lon=r[0].lon;addr=addr||r[0].addr}}catch(e){}}
    HL.push({name:h.name,addr:addr||"",in:h.in||t.start,out:h.out||t.end,lat,lon})}
   if(HL.length){t.book.hotel=HL[0];t.book.hotels=HL.slice(1)}}
  for(const x of W.items){const tm=x.time?(+x.time.slice(0,2))*60+(+x.time.slice(3)):1200;
    t.places.push({id:uid(),name:x.name,sub:x.sub,lat:x.lat,lon:x.lon,cat:x.cat||"altro",date:x.date,note:"Prenotato",done:false,fav:true,cost:0,desc:"",auto:false,full:!!x.end,end:x.end||undefined,t:x.end?510:(x.date?tm:null),dur:x.end?540:90})}
  state.trips.push(t);state.active=t.id;flt.day=null;selId=null;save();closeLayer();renderAll();fit(true);if(t.start)setCal(t.start);
  toast("Viaggio creato: "+t.name);
  if(W.plan&&t.start)setTimeout(()=>{try{planCore(null)}catch(e){}},500)}
renderList();try{renderDay()}catch(e){}
/* ---------- spese: torta per persona, totale al centro, chi deve a chi ---------- */
const PC=["#2a5bff","#ff5a3c","#1f9d55","#7a5af8","#d97706","#d6336c","#0b9d8a"];
const eC=c=>(c/100).toLocaleString("it-IT",{style:"currency",currency:"EUR",minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
renderSpese=function(){
  const t=ens(trip()),paid={};t.people.forEach(n=>paid[n]=0);t.exp.forEach(e=>{if(e.who in paid)paid[e.who]+=e.amt});
  const tot=t.exp.reduce((a,e)=>a+e.amt,0),bal=balances(t),st=settle(bal),R=44,C=2*Math.PI*R;let off=0,arcs="";
  t.people.forEach((n,i)=>{const v=paid[n];if(!v||!tot)return;const len=C*v/tot;
    arcs+='<circle r="'+R+'" cx="60" cy="60" fill="none" stroke="'+PC[i%PC.length]+'" stroke-width="16" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 60 60)"/>';off+=len});
  let h='<div class="ph">'+ic("check")+'Le mie spese<button class="btn sm primary" id="spAdd" type="button" style="margin-left:auto">'+ic("plus")+'Aggiungi</button></div><div class="sp">'+
    '<svg viewBox="0 0 120 120" role="img" aria-label="Spese per persona" style="width:100%;max-width:210px;margin:0 auto;display:block"><circle r="'+R+'" cx="60" cy="60" fill="none" stroke="var(--soft)" stroke-width="16"/>'+arcs+
    '<text x="60" y="61" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)" style="font-family:var(--display)">'+eC(tot)+'</text><text x="60" y="74" text-anchor="middle" font-size="8" fill="var(--muted)">totale</text></svg>'+
    '<div style="display:grid;gap:4px;margin-top:8px">'+t.people.map((n,i)=>'<div class="row" style="border:0;padding:2px 0"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+PC[i%PC.length]+';margin-right:6px"></i>'+esc(n)+'</span><b>'+eC(paid[n])+(tot?' <small style="color:var(--muted);font-weight:500">'+Math.round(paid[n]*100/tot)+'%</small>':"")+'</b></div>').join("")+'</div>';
  h+='<div class="bal"><b>Chi deve a chi</b>'+(!t.exp.length?'<div class="hint">Nessuna spesa inserita.</div>':st.length?st.map(s=>'<div>'+esc(s[0])+' → '+esc(s[1])+': <b>'+eC(s[2])+'</b></div>').join(""):'<div>Tutto pari.</div>')+'</div>';
  h+='<button class="btn sm" id="spAll" type="button" style="margin-top:8px;align-self:flex-start">'+ic("note")+'Tutte le spese ('+t.exp.length+')</button>';
  $("#spese").innerHTML=h+'</div>';
  $("#spAdd").onclick=addExp;
  $("#spAll").onclick=allExp};
function allExp(){
  const t=ens(trip()),tot=t.exp.reduce((a,e)=>a+e.amt,0);
  modal('<h3>Tutte le spese</h3>'+(t.exp.length?'<div class="sp">'+t.exp.slice().reverse().map(e=>'<div class="row"><span><b>'+esc(e.what||"Spesa")+'</b><br><small>'+esc(e.who)+(e.split&&e.split.length&&e.split.length<t.people.length?" · tra "+esc(e.split.join(", ")):" · tra tutti")+(e.date?" · "+esc(fmtDate(e.date)):"")+'</small></span><span><b>'+eC(e.amt)+'</b> <button class="ibtn" type="button" data-x="'+e.id+'" aria-label="Elimina">×</button></span></div>').join("")+'<div class="row"><b>Totale</b><b>'+eC(tot)+'</b></div></div>':'<p class="hint">Nessuna spesa inserita.</p>')+
    '<div class="mfoot"><button class="btn" id="spx" type="button">Chiudi</button><button class="btn primary" id="spn" type="button">'+ic("plus")+'Aggiungi spesa</button></div>');
  $("#spx").onclick=closeLayer;$("#spn").onclick=()=>addExp();
  document.querySelectorAll("#layer [data-x]").forEach(b=>b.onclick=()=>{t.exp=t.exp.filter(e=>e.id!==b.dataset.x);save();renderSpese();allExp()})}
try{renderSpese()}catch(e){}

/* ---------- posizione live: browser, e se non si può da Home Assistant ---------- */
const lsr=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
const HA_ENT=()=>lsr("haTracker")||"device_tracker.iphone_di_lorenzo";
let haTimer=null,haTok=null;
async function haToken(){
  const lt=lsr("haToken").trim();if(lt)return lt;
  let T=null;try{T=JSON.parse(lsr("hassTokens"))}catch(e){}
  if(!T||!T.access_token)return"";
  if(haTok&&haTok.exp>Date.now()+30000)return haTok.t;
  if(T.expires&&T.expires>Date.now()+30000){haTok={t:T.access_token,exp:T.expires};return T.access_token}
  if(!T.refresh_token||!T.clientId)return T.access_token;
  try{const r=await fetch("/auth/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=refresh_token&client_id="+encodeURIComponent(T.clientId)+"&refresh_token="+encodeURIComponent(T.refresh_token)});
    const j=await r.json();if(j.access_token){haTok={t:j.access_token,exp:Date.now()+(j.expires_in||1800)*1000};return j.access_token}}catch(e){}
  return""}
async function haPos(){
  const tok=await haToken();if(!tok)throw{code:"notoken"};
  const r=await fetch("/api/states/"+encodeURIComponent(HA_ENT()),{headers:{Authorization:"Bearer "+tok}});
  if(r.status===401){haTok=null;throw{code:"notoken"}}if(!r.ok)throw{code:"http"};
  const j=await r.json(),a=j.attributes||{};if(a.latitude==null||a.longitude==null)throw{code:"nopos"};
  return{lat:+a.latitude,lon:+a.longitude}}
function setMe(pos,first){me={lat:pos.lat,lon:pos.lon};$("#zLoc").classList.add("on");
  if(first){if(streetOn&&LM){LM.setCenter({lat:me.lat,lng:me.lon});LM.setZoom(15)}else{const[x,y]=P(me.lat,me.lon);flyTo(x,y,Math.min(view.w,0.5))}}
  renderPins()}
function locStop(){if(watchId!=null){try{navigator.geolocation.clearWatch(watchId)}catch(e){}watchId=null}
  if(haTimer){clearInterval(haTimer);haTimer=null}me=null;$("#zLoc").classList.remove("on");renderPins()}
async function startHA(){
  let first=true;
  const tick=async()=>{try{const pos=await haPos();setMe(pos,first);first=false}
    catch(e){
      if(first){locStop();
        if(e.code==="notoken"){const k=prompt("Posizione da Home Assistant: incolla un token di accesso a lungo termine (profilo di Home Assistant, Sicurezza). Oppure apri Home Assistant in questo browser ed esegui l'accesso.","");
          if(k&&k.trim()){try{localStorage.setItem("haToken",k.trim())}catch(_){}startHA()}else toast("Serve l'accesso a Home Assistant per la posizione")}
        else toast(e.code==="nopos"?"Home Assistant non ha ancora una posizione per il telefono":"Posizione da Home Assistant non disponibile")}}};
  haTimer=setInterval(tick,15000);await tick();if(first&&haTimer&&!me){}
  if(me)toast("Posizione dal telefono, tramite Home Assistant")}
function locToggle(){
  if(watchId!=null||haTimer){locStop();toast("Posizione disattivata");return}
  if(window.isSecureContext&&navigator.geolocation){
    toast("Chiedo la posizione…");
    watchId=navigator.geolocation.watchPosition(pos=>{const first=!me;setMe({lat:pos.coords.latitude,lon:pos.coords.longitude},first)},
      err=>{try{navigator.geolocation.clearWatch(watchId)}catch(e){}watchId=null;startHA()},{enableHighAccuracy:true,maximumAge:5000,timeout:15000});
  }else startHA()}
$("#zLoc").onclick=locToggle;

/* ---------- «Io» diventa «Lorenzo» nei viaggi già salvati ---------- */
{let ch=false;state.trips.forEach(t=>{const R=n=>n==="Io"?"Lorenzo":n;
  if(Array.isArray(t.people)&&t.people.includes("Io")){t.people=t.people.map(R);if(new Set(t.people).size<t.people.length)t.people=[...new Set(t.people)];ch=true}
  (t.exp||[]).forEach(e=>{if(e.who==="Io"){e.who="Lorenzo";ch=true}if(Array.isArray(e.split)&&e.split.includes("Io")){e.split=e.split.map(R);ch=true}})});
  if(ch){save();try{renderAll()}catch(e){}}}
/* ---------- titoli anche alle finestre vuote ---------- */
const EMPTY={insights:["check","Controllo del viaggio","Aggiungi qualche luogo e qui compariranno controlli e consigli."],sugg:["spark","Suggerimenti","Aggiungi un luogo o scegli una destinazione per ricevere idee."],book:["route","Prenotazioni","Nessuna prenotazione inserita."],trasp:["route","Trasporti","Aggiungi voli o treni in «Prenotazioni» per vedere i trasporti."],spese:["check","Le mie spese della vacanza","Nessuna spesa inserita."],pack:["check","Da portare e da fare","Nessuna voce in lista."]};
let tT=0;
function fillEmpty(){Object.keys(EMPTY).forEach(k=>{const el=document.querySelector('#dash>[data-w="'+k+'"]');if(!el||el.hidden)return;
  if(el.querySelector(".dov"))return;
  if(el.textContent.trim()===""){const e=EMPTY[k];el.innerHTML='<div class="ph">'+ic(e[0])+e[1]+'</div><p class="hint" style="margin:0">'+e[2]+'</p>'}})}
{const D=$("#dash");if(D)new MutationObserver(()=>{clearTimeout(tT);tT=setTimeout(fillEmpty,150)}).observe(D,{childList:true,subtree:true})}
setTimeout(fillEmpty,300);setTimeout(fillEmpty,2500);
})();
