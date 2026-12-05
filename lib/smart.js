"use strict";
/* ===== aeroporti, hotel, mezzi consigliati e pianificazione viaggio/giornata ===== */
const nrm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
const ENC2=encodeURIComponent;

/* ---------- caselle con suggerimenti ---------- */
function attachBox(inp,box,search,pick,delay){
  let tm=0,seq=0;
  const show=items=>{box._items=items;box.innerHTML=items.map((it,i)=>'<button type="button" class="sgi" data-i="'+i+'"><b>'+esc(it.l)+'</b><small>'+esc(it.s||"")+'</small></button>').join("")};
  inp.addEventListener("input",()=>{clearTimeout(tm);const my=++seq;
    tm=setTimeout(async()=>{const v=inp.value.trim();if(v.length<2){show([]);return}
      box.innerHTML='<small class="hint">Cerco…</small>';
      try{const r=await search(v);if(my!==seq)return;show(r);if(!r.length)box.innerHTML='<small class="hint">Nessun risultato</small>'}
      catch(e){if(my===seq)box.innerHTML='<small class="hint">Ricerca non disponibile: controlla la connessione.</small>'}},delay||200)});
  box.addEventListener("click",e=>{const b=e.target.closest(".sgi");if(!b)return;const it=box._items[+b.dataset.i];box.innerHTML="";if(it)pick(it)});
}

/* ---------- aeroporti (elenco incluso, funziona anche offline) ---------- */
const ALIAS={roma:"rome",milano:"milan",napoli:"naples",venezia:"venice",firenze:"florence",torino:"turin",londra:"london",parigi:"paris",lisbona:"lisbon",praga:"prague",monaco:"munich",atene:"athens",berlino:"berlin",bruxelles:"brussels",copenaghen:"copenhagen",varsavia:"warsaw",mosca:"moscow",siviglia:"seville",ginevra:"geneva",zurigo:"zurich",cracovia:"krakow",bucarest:"bucharest",edimburgo:"edinburgh",dublino:"dublin",stoccolma:"stockholm",pechino:"beijing","il cairo":"cairo",barcellona:"barcelona",marrakech:"marrakesh",colonia:"cologne",francoforte:"frankfurt",amburgo:"hamburg",danzica:"gdansk",belgrado:"belgrade",siracusa:"syracuse",cagliari:"cagliari",new_york:"new york"};
let APT=null;
async function loadApt(){if(APT)return APT;try{const r=await fetch("data/airports.json");APT=(await r.json()).map(a=>({i:a[0],n:a[1],c:a[2],k:a[3],lat:a[4],lon:a[5],cn:nrm(a[2]),s:nrm(a[1]+" "+a[2]+" "+a[0])}))}catch(e){APT=[]}return APT}
async function aptSearch(q){
  const A=await loadApt(),qn=nrm(q);if(qn.length<2)return[];const vs=[qn];if(ALIAS[qn])vs.push(ALIAS[qn]);
  const out=[];
  for(const a of A){let sc=0;
    for(const v of vs){let s=0;
      if(a.i.toLowerCase()===v)s=100;else if(a.cn===v)s=90;else if(a.cn.startsWith(v))s=75;else if(a.s.includes(v))s=55;else if(v.split(" ").every(w=>a.s.includes(w)))s=45;
      if(s>sc)sc=s}
    if(sc){if(/international|internazionale/i.test(a.n))sc+=4;if(!/airport|aeroporto|international/i.test(a.n))sc-=3;out.push({a,sc})}}
  return out.sort((x,y)=>y.sc-x.sc||x.a.n.length-y.a.n.length).slice(0,8).map(({a})=>({l:(a.c||a.n)+" ("+a.i+")",s:a.n+" · "+a.k,v:(a.c||a.n)+" ("+a.i+")",lat:a.lat,lon:a.lon}))}

/* ---------- hotel (solo strutture ricettive) ---------- */
const LODG=/^(hotel|hostel|guest_house|apartment|motel|chalet|resort|bed_and_breakfast)$/;
function addrOf(x){const a=x.address||{},st=[a.road||a.pedestrian||a.footway||"",a.house_number||""].filter(Boolean).join(" "),city=a.city||a.town||a.village||a.municipality||"";
  return [st,[a.postcode||"",city].filter(Boolean).join(" ")].filter(Boolean).join(", ")||(x.display_name||"").split(",").slice(0,3).join(",").trim()}
const hotelItem=x=>({l:x.name||(x.display_name||"").split(",")[0],s:addrOf(x),name:x.name||(x.display_name||"").split(",")[0],addr:addrOf(x),lat:+x.lat,lon:+x.lon});
async function nomi(u){const r=await fetch(u);if(!r.ok)throw new Error("net");return r.json()}
window.nomi0=nomi;
const lev=(a,b)=>{const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i]);for(let j=1;j<=n;j++)d[0][j]=j;
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]};
const tsim=(a,b)=>{if(a===b)return 1;if(a.length>=3&&b.length>=3&&(b.startsWith(a)||a.startsWith(b)))return .85;
  const l=lev(a,b);if(Math.max(a.length,b.length)>=4&&l<=1)return .8;if(Math.max(a.length,b.length)>=6&&l<=2)return .65;if(a.length>=2&&b.startsWith(a))return .5;return 0};
const fuzzy=(q,name)=>{const qt=nrm(q).split(" ").filter(x=>x&&x!=="hotel"),nt=nrm(name).split(" ");if(!qt.length)return 1;
  return qt.reduce((a,x)=>a+Math.max(0,...nt.map(y=>tsim(x,y))),0)/qt.length};
async function findPlaces(q,t,lodging){
  if(window.G&&G.ok()){try{const c0=await geo(t.to);const r=await G.text(lodging?"hotel "+q:q,{max:8,lat:c0?c0.lat:null,lon:c0?c0.lon:null,radius:c0?50000:null,type:lodging?"lodging":undefined,strict:lodging});
    if(r.length)return r.map(x=>({name:x.name,addr:x.addr,lat:x.lat,lon:x.lon,category:lodging?"tourism":"",type:lodging?"hotel":""}))}catch(e){}}
  let bad=0,tot=0;const nomi=async u=>{tot++;try{return await window.nomi0(u)}catch(e){bad++;throw e}};
  const c=await geo(t.to),base="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=12&addressdetails=1&accept-language=it";
  const vb=c?"&viewbox="+(c.lon-1)+","+(c.lat+1)+","+(c.lon+1)+","+(c.lat-1):"";
  const qtok=nrm(q).split(" ").filter(x=>x.length>=3&&x!=="hotel"),qs=(lodging?[q,"hotel "+q]:[q]).concat(qtok.length>1?qtok.map(x=>lodging?"hotel "+x:x):[]);
  const [nm,ph]=await Promise.all([
    Promise.all(qs.map(x=>nomi(base+vb+"&q="+ENC2(x)).catch(()=>[]))).then(a=>a.flat()),
    Promise.all([lodging?"hotel "+q:q].concat(qtok.length>1?qtok.map(x=>lodging?"hotel "+x:x):[]).map(x=>nomi("https://photon.komoot.io/api/?limit=12&q="+ENC2(x)+(c?"&lat="+c.lat+"&lon="+c.lon:"")).catch(()=>({features:[]})))).then(a=>({features:a.flatMap(x=>x.features||[])}))]);
  const out=[],seen=new Set(),add=x=>{const k=nrm(x.name)+Math.round(x.lat*500)+Math.round(x.lon*500);if(seen.has(k))return;seen.add(k);out.push(x)};
  nm.forEach(x=>add({name:x.name||(x.display_name||"").split(",")[0],addr:addrOf(x),lat:+x.lat,lon:+x.lon,category:x.category,type:x.type}));
  (ph.features||[]).forEach(f=>{const p=f.properties||{},g=f.geometry.coordinates;
    add({name:p.name||"",addr:[[p.street,p.housenumber].filter(Boolean).join(" "),[p.postcode,p.city||p.county].filter(Boolean).join(" ")].filter(Boolean).join(", "),lat:g[1],lon:g[0],category:p.osm_key,type:p.osm_value})});
  let r=out.filter(x=>x.name);
  if(lodging)r=r.filter(x=>x.category==="tourism"&&LODG.test(x.type));
  if(!r.length&&bad>=tot)throw new Error("net");
  if(c){const near=r.filter(x=>hav(c.lat,c.lon,x.lat,x.lon)<150);if(near.length)r=near;
    const w=x=>(/^(tourism|leisure|historic)$/.test(x.category)?0:/^(railway|information|highway|amenity)$/.test(x.category)?3:1)*40+hav(c.lat,c.lon,x.lat,x.lon)*(lodging?1:.3);
    r.forEach(x=>x.fz=fuzzy(q,x.name));r=r.filter(x=>x.fz>0);r.sort((x,y)=>Math.round((y.fz-x.fz)*4)-0||w(x)-w(y))}
  return r.slice(0,8)}
async function hotelSearch(q,t){return(await findPlaces(q,t,true)).map(x=>({l:x.name,s:x.addr,name:x.name,addr:x.addr,lat:x.lat,lon:x.lon}))}
async function revAddr(lat,lon){if(window.G&&G.ok()){const g=await G.rev(lat,lon);if(g)return g}try{const x=await nomi("https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=it&zoom=18&lat="+lat+"&lon="+lon);return addrOf(x)}catch(e){return""}}

/* ---------- finestra prenotazione (voli con aeroporti, hotel con ricerca) ---------- */
const hotels=t=>[t.book.hotel].concat(t.book.hotels||[]).filter(h=>h&&h.name);
function hotelAt(t,d){const L=hotels(t);return L.find(h=>(!h.in||h.in<=d)&&(!h.out||d<h.out))||L.find(h=>(!h.in||h.in<=d)&&(!h.out||d<=h.out))||L[0]||t.book.hotel||{}}
const hPt=h=>(h&&h.lat!=null&&h.lon!=null)?{lat:+h.lat,lon:+h.lon}:null;
function hotelGaps(t){
  if(!t.start||!t.end||t.end<=t.start)return[];const L=hotels(t);if(!L.length)return[];
  if(L.some(h=>!h.in||!h.out))return[];
  const g=[];let cur=null;
  for(let d=t.start;d<t.end;d=addDays(d,1)){const ok=L.some(h=>h.in<=d&&d<h.out);
    if(!ok){if(!cur)cur={from:d,to:addDays(d,1)};else cur.to=addDays(d,1)}else if(cur){g.push(cur);cur=null}}
  if(cur)g.push(cur);return g}
editBook=function(k,ei){
  const t=ens(trip()),b=(ei==null?t.book[k]:((t.book.hotels=t.book.hotels||[])[ei]||{})),B=BK[k],isF=k==="out"||k==="ret",isH=k==="hotel";
  const pre={out:{date:t.start,from:"",to:""},ret:{date:t.end,from:"",to:""},train:{date:t.start,from:t.from,to:t.to},car:{date:t.start,from:t.from,to:t.to},shuttle:{date:t.end,from:"",to:""},hotel:(ei!=null?(()=>{const g=hotelGaps(t)[0];return{in:g?g.from:t.start,out:g?g.to:t.end,addr:""}})():{in:t.start,out:t.end,addr:""})}[k];
  let ex={},looked=false,picked=!!(isH&&b.lat!=null&&b.name),failed=false,manual=false;XK.concat(["lat","lon"]).forEach(x=>{if(b[x]!=null)ex[x]=b[x]});
  const field=f=>{const v=esc(b[f[0]]!=null?b[f[0]]:(pre[f[0]]||"")),ph=esc(f[2]);
    let lab=f[1],box="";
    if(isF&&(f[0]==="from"||f[0]==="to")){lab=f[0]==="from"?"Aeroporto di partenza":"Aeroporto di arrivo";box='<div class="sgb" id="sg_'+f[0]+'"></div>'}
    if(isH&&f[0]==="name"){lab="Hotel (cerca per nome)";box='<div class="sgb" id="sg_name"></div>'}
    return '<label>'+lab+'<input data-k="'+f[0]+'" type="'+(f[3]||"text")+'" value="'+v+'" placeholder="'+(isF&&f[0]==="from"||isF&&f[0]==="to"?"Città o codice, es. Genova o GOA":isH&&f[0]==="name"?"Scrivi il nome e scegli dall'elenco":ph)+'" autocomplete="off">'+box+'</label>'};
  modal('<h3>'+B.t+'</h3>'+B.f.map(field).join("")+
   (isH?'<div class="lk"><button class="btn sm" id="hz" type="button">'+ic("spark")+'Hotel consigliati in zona</button><button class="btn sm" id="hman" type="button">Non lo trovo: inserisci a mano</button></div>':"")+
   (isF?'<div class="lk"><button class="btn primary" id="bl" type="button">'+ic("spark")+'Compila dal numero volo</button></div>':"")+
   '<div id="bm" class="hint"></div>'+
   '<div class="mfoot"><button class="btn danger" id="bd" type="button" style="margin-right:auto">Svuota</button><button class="btn" id="bx" type="button">Annulla</button><button class="btn primary" id="bo" type="button">Salva</button></div>');
  const inp=n=>document.querySelector('#layer [data-k="'+n+'"]'),msg=$("#bm");
  $("#bx").onclick=closeLayer;$("#bd").onclick=()=>{t.book[k]={};save();closeLayer();renderAll()};
  if(isF){
    [["from","dlat","dlon"],["to","alat","alon"]].forEach(([f,la,lo])=>{
      const el=inp(f);
      attachBox(el,$("#sg_"+f),aptSearch,it=>{el.value=it.v;ex[la]=it.lat;ex[lo]=it.lon;looked=false},120);
      el.addEventListener("input",()=>{delete ex[la];delete ex[lo]});
      /* se c'è già un nome di città, propongo l'aeroporto più probabile */
      if(el.value&&ex[la]==null)aptSearch(el.value).then(r=>{if(r[0]&&!el.value.includes("(")&&ex[la]==null){el.value=r[0].v;ex[la]=r[0].lat;ex[lo]=r[0].lon}})});
    $("#bl").onclick=async()=>{
      const n=inp("num").value.trim(),d=inp("date").value;if(!n||!d){msg.textContent="Inserisci numero volo e data.";return}
      msg.textContent="Cerco il volo…";
      try{const m=mapFlight(await flightLookup(n,d));["num","from","to","date","time","arr"].forEach(x=>{if(m[x])inp(x).value=m[x]});XK.forEach(x=>{if(m[x]!==""&&m[x]!=null)ex[x]=m[x]});looked=true;
        msg.textContent="Trovato: "+(m.al?m.al+" · ":"")+m.from+" → "+m.to+(m.st?" · "+m.st:"")+". Controlla e premi Salva."}
      catch(e){msg.textContent=e.code==="nokey"?"Serve la chiave AeroDataBox: salvala in Impostazioni (ingranaggio in alto).":e.code==="key"?"Chiave non valida.":e.code==="nf"?"Volo non trovato per quella data.":"Ricerca non riuscita."}};
  }
  if(isH){
    const nm=inp("name"),ad=inp("addr");
    const choose=async it=>{nm.value=it.name;ex.lat=it.lat;ex.lon=it.lon;picked=true;
      ad.value=it.addr||"";msg.textContent="Hotel scelto. L'indirizzo verrà usato nei trasporti.";
      if(!it.addr){const a=await revAddr(it.lat,it.lon);if(a)ad.value=a}};
    attachBox(nm,$("#sg_name"),async v=>{try{return await hotelSearch(v,t)}catch(e){failed=true;throw e}},choose,450);
    nm.addEventListener("input",()=>{picked=false;delete ex.lat;delete ex.lon});
    $("#hz").onclick=async()=>{
      msg.textContent="Cerco hotel in zona…";
      try{const c=await geo(t.to);if(!c){msg.textContent="Imposta prima la destinazione («A») nel viaggio.";return}
        const r=await ovSearch("dormire",c.lat,c.lon,6000,8);
        const box=$("#sg_name");box._items=r.map(x=>({l:x.name,s:x.sub||x.desc,name:x.name,addr:x.sub,lat:x.lat,lon:x.lon}));
        box.innerHTML=box._items.map((it,i)=>'<button type="button" class="sgi" data-i="'+i+'"><b>'+esc(it.l)+'</b><small>'+esc(it.s||"")+'</small></button>').join("");
        msg.textContent=r.length?"Scegli un hotel dall'elenco.":"Nessun hotel trovato."}
      catch(e){failed=true;msg.textContent="Ricerca non disponibile: puoi scrivere il nome a mano."}};
    nm.addEventListener("click",()=>{});
    $("#hman").onclick=()=>{manual=true;msg.textContent="Scrivi il nome e l'indirizzo completo (via, numero, città): cerco la posizione dall'indirizzo.";const a=inp("addr");if(a)a.focus()};
  }
  /* partenza/arrivo di auto e treno, indirizzo hotel: suggerimenti da Google Maps */
  if(window.G&&G.ok()&&(k==="car"||k==="train"||k==="shuttle"||isH)){
    (isH?["addr"]:["from","to"]).forEach(f=>{const el=inp(f);if(!el)return;
      let bx=document.createElement("div");bx.className="sgb";bx.id="sg_g_"+f;el.after(bx);
      const near=t.to&&f!=="from"?t.to:"";
      attachBox(el,bx,async v=>{const r=await G.text(v+(near&&!nrm(v).includes(nrm(near))&&isH?" "+near:""),{max:6});return r.map(x=>({l:x.name,s:x.addr,v:isH?x.addr:(x.name+(x.addr&&!nrm(x.addr).startsWith(nrm(x.name))?", "+x.addr.split(",").slice(-2).join(",").trim():"")),lat:x.lat,lon:x.lon}))},
        it=>{el.value=it.v||it.l;if(isH&&!picked){ex.lat=it.lat;ex.lon=it.lon}},350)})}
  $("#bo").onclick=async()=>{
    const o={};document.querySelectorAll("#layer [data-k]").forEach(i=>o[i.dataset.k]=i.value.trim());
    if(isH&&o.name&&!picked&&!failed&&!manual){msg.textContent="Scegli l'hotel dall'elenco dei risultati, oppure premi «Non lo trovo: inserisci a mano».";return}
    if(isH&&o.name&&!picked&&(manual||failed)){msg.textContent="Cerco la posizione…";
      try{const q=(o.addr||o.name)+(o.addr&&t.to&&!nrm(o.addr).includes(nrm(t.to))?" "+t.to:"");let g0=null;if(window.G&&G.ok()){try{g0=await G.geo(q)}catch(e){}}if(g0){ex.lat=g0.lat;ex.lon=g0.lon}else{const r=await nomi("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+ENC2(q));if(r[0]){ex.lat=+r[0].lat;ex.lon=+r[0].lon}}}catch(e){}}
    if(isF&&!looked){ex.dep=o.date&&o.time?o.date+" "+o.time:"";ex.arrt=o.arr&&o.date?(o.arr<o.time?addDays(o.date,1):o.date)+" "+o.arr:"";ex.depRev="";ex.arrRev=""}
    const nb=Object.assign({},isF||isH?ex:{},o);
    if(ei!=null){t.book.hotels=t.book.hotels||[];if(!nb.name){if(t.book.hotels[ei])t.book.hotels.splice(ei,1)}else t.book.hotels[ei]=nb}else t.book[k]=nb;
    save();closeLayer();renderAll();
    if(isH){const g=hotelGaps(t);if(g.length){toast("Mancano notti: "+fmtDate(g[0].from)+" → "+fmtDate(g[0].to)+". Inserisci un altro hotel.");setTimeout(()=>editBook("hotel",(t.book.hotels||[]).length),400)}}};
};

/* ---------- mezzi consigliati tra due punti ---------- */
const MODE={walk:"A piedi",car:"Auto",taxi:"Taxi",pt:"Mezzi pubblici",train:"Treno / bus",shuttle:"Navetta gratuita dell'hotel"};
const RC={};
async function route1(base,a,b){
  if(window.G&&G.ok()){const g=await G.route(a,b,/foot/.test(base)?"WALK":"DRIVE");if(g)return{min:g.min,km:g.km}}
  const k=base+[a.lat,a.lon,b.lat,b.lon].map(x=>(+x).toFixed(4)).join();if(RC[k]!==undefined)return RC[k];
  try{const r=await fetch(base+"/route/v1/driving/"+a.lon+","+a.lat+";"+b.lon+","+b.lat+"?overview=false");const j=await r.json();
    RC[k]=j.routes&&j.routes[0]?{min:j.routes[0].duration/60,km:j.routes[0].distance/1000}:null}catch(e){RC[k]=null}
  return RC[k]}
const carAtDest=t=>t.rent===false?false:t.rent===true?true:!!(t.book.car&&(t.book.car.from||t.book.car.to||t.book.car.date))||!(t.book.out&&(t.book.out.num||t.book.out.date||t.book.out.dep));
async function legOpts(a,b,ctx){
  ctx=ctx||{};if(!a||!b)return null;
  const air=hav(a.lat,a.lon,b.lat,b.lon);
  const [car,walk]=await Promise.all([route1("https://router.project-osrm.org",a,b),air<4?route1("https://routing.openstreetmap.de/routed-foot",a,b):null]);
  const km=(car&&car.km)||air*1.3;
  const carMin=car?car.min*1.1:(km<25?8+km/35*60:km/65*60+5);
  const walkMin=walk?walk.min:km/4.8*60;
  let ptMin=km<40?12+km/20*60:20+km/80*60,ptReal=false;
  if(window.G&&G.ok()&&km>=1&&km<400){const g=await G.route(a,b,"TRANSIT");if(g&&g.min>0){ptMin=g.min;ptReal=true}}
  const O=[],PM=(typeof trip==="function"&&trip().modes)||{},okM=k=>PM[k]!==false,carOK=ctx.own||okM("car"),useCar=carOK&&(ctx.car||!okM("taxi"));
  if(walkMin<=75)O.push({m:"walk",min:walkMin,cmp:walkMin});
  if(useCar)O.push({m:"car",min:carMin,cmp:carMin+(ctx.park==null?10:ctx.park)});else if(km>3)O.push({m:"taxi",min:carMin,cmp:carMin+6});
  if(km>=1)O.push({m:km>40?"train":"pt",min:ptMin,cmp:ptMin+(ctx.car?6:0),est:!ptReal});
  try{const DZ={lat:48.8672,lon:2.7836},near=(p,q,r)=>hav(p.lat,p.lon,q.lat,q.lon)<r,
    hs=[trip().book.hotel].concat(trip().book.hotels||[]).filter(h=>h&&h.lat&&typeof hotelShuttle==="function"&&hotelShuttle(h)===true),
    pk=p=>near(p,DZ,1.5)||/disney/i.test(p.name||"");
    if(hs.some(h=>(near(a,h,0.15)&&pk(b))||(near(b,h,0.15)&&pk(a)))&&km>0.8)O.push({m:"shuttle",min:22,cmp:Math.min(...O.map(o=>o.cmp))-12,est:true})}catch(e){}
  {const F=O.filter(o=>o.m==="shuttle"||(o.m==="walk"?okM("walk"):o.m==="car"?(ctx.own||okM("car")):o.m==="taxi"?okM("taxi"):okM("pt")));if(F.length){O.length=0;F.forEach(x=>O.push(x))}}
  let best=O.reduce((x,y)=>y.cmp<x.cmp?y:x);
  const w=O.find(o=>o.m==="walk");if(w&&okM("walk")&&best.m!=="shuttle"&&(w.min<=12||(w.min<=25&&w.cmp<=best.cmp+3)))best=w;
  try{const xm=((trip().xf||{})[xfKey(a,b)]);if(xm){let c=O.find(o=>o.m===xm);if(!c){const bm={walk:walkMin,car:carMin,taxi:carMin,pt:ptMin,train:ptMin}[xm];if(bm!=null){c={m:xm,min:bm,cmp:bm,est:xm==='pt'||xm==='train'?!ptReal:false,pick:1};O.push(c)}}if(c){c.pick=1;best=c}}}catch(e){}
  return{km,air,opts:O,best,a,b}}
const kmTxt=k=>k<1?Math.round(k*1000)+" m":k.toFixed(k<10?1:0).replace(".",",")+" km";
const modeTxt=(o,x)=>MODE[x.m]+" · "+fD(Math.max(1,Math.round(x.min)))+" · "+kmTxt(x.m==="walk"?(o.km):o.km)+(x.est?" (stima)":"");
function modeLine(o){if(!o)return"";const alt=o.opts.filter(x=>x!==o.best).map(x=>MODE[x.m]+" "+fD(Math.max(1,Math.round(x.min)))+(x.est?" (stima)":""));
  return (o.best.pick?"Scelto: ":"Consigliato: ")+modeTxt(o,o.best)+(alt.length?" · alternative: "+alt.join(", "):"")}
const gmode={walk:"walking",car:"driving",taxi:"driving",pt:"transit",train:"transit"};
const dirUrl=(a,b,m)=>"https://www.google.com/maps/dir/?api=1&origin="+a.lat+","+a.lon+"&destination="+b.lat+","+b.lon+"&travelmode="+(gmode[m]||"driving");
const estLeg=(a,b,car)=>{const km=hav(a.lat,a.lon,b.lat,b.lon)*1.3;if(km<1.4)return Math.round(km/4.8*60)+2;if(car)return Math.round(km<25?8+km/35*60:km/65*60+5)+8;return Math.round(12+km/20*60)};

/* ---------- pianificazione viaggio e giornata ---------- */
const DUR={cultura:90,natura:90,cibo:75,alloggio:30,trasporti:30,altro:60};
const FULLDAY=/disney|asterix|astérix|gardaland|europa.?park|legoland|efteling|portaventura|mirabilandia|parco divertimenti|theme park|parc d.attractions|studios|universal|zoo\b|zoosafari|safari|aquapark|acquapark|oceanografic|parco giochi/i;
const fullDay=p=>p.full||FULLDAY.test((p.name||"")+" "+(p.sub||""));
const durOf=p=>p.dur||(fullDay(p)?540:/Museo|Galleria|Castello/.test(p.desc||"")?120:/Panorama/.test(p.desc||"")?30:/Parco|Giardino/.test(p.desc||"")?75:DUR[p.cat]||60);
const hm=m=>pad(Math.floor(m/60)%24)+":"+pad(Math.round(m%60));
function dayWindow(t,d,i,n){
  let s=570,e=1320;const o=t.book.out,r=t.book.ret;
  if(i===0){const arr=tmin(o.arrRev||o.arrt);if(arr!=null&&Math.floor(arr/1440)===dnum(d))s=Math.max(s,arr%1440+120)}
  if(i===n-1){const dep=tmin(r.depRev||r.dep);if(dep!=null&&Math.floor(dep/1440)===dnum(d))e=Math.min(e,dep%1440-(+t.buf||120)-60)}
  return{s,e}}
const capOf=w=>{const meals=(w.s<780&&w.e>840?70:0)+(w.e>1230?90:0);return Math.max(0,Math.min(4,Math.floor((w.e-w.s-meals)/110)))};
const isVisit=p=>p.cat!=="cibo"&&p.cat!=="alloggio";
const mkPlace=(s,extra)=>Object.assign({id:uid(),name:s.name,sub:s.sub||"",lat:s.lat,lon:s.lon,cat:s.cat,desc:s.desc||"",date:"",note:"Suggerito dal planner",done:false,fav:false,cost:0,auto:true},extra||{});
let PLANBUSY=false;
async function wikiFame(c,cands,have){
  const WK="https://it.wikipedia.org/w/api.php?format=json&origin=*&action=query&",q=encodeURIComponent;
  const SIGHT=/cattedral|basilica|chiesa|torre|arco di|palazzo|castello|museo|ponte|giardin|parco|piazza|cimitero|abbazia|op[eé]ra|teatro|catacomb|cappella|monument|tomba|fontana|bois|campo di|moulin|mulino|pant[hé]+on|louvre|reggia|villa |colonna|obelisco|cupola|cripta|santuario|orsay|invalides|conciergerie|sainte-chapelle|centre pompidou|grande arche|tuileries|montmartre|trocad|champs/i;
  const BAD=/stazione|metropolitana|\bRER\b|liceo|scuola|universit|ospedale|^via |rue |boulevard|avenue|arrondissement|quartiere|dipartimento|comune|stadio|aeroporto|cimitero di|ufficio|ministero|ambasciata|palazzo dello sport|palazzo dei congressi|omnisport|arena|sport\\b|ordine|diocesi|parrocchia|chiese di|musei di|storia|lista|giardini e parchi|campionat|torneo|corsa|battaglia/i;
  const pts=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)pts.push([i*.045,j*.066]);
  const gs=await Promise.allSettled(pts.map(([a,b])=>fetch(WK+"list=geosearch&gscoord="+(c.lat+a)+"%7C"+(c.lon+b)+"&gsradius=5000&gslimit=500").then(r=>r.json())));
  const pages=new Map();
  gs.forEach(r=>{if(r.status==="fulfilled"&&r.value.query)r.value.query.geosearch.forEach(g=>{if(SIGHT.test(g.title)&&(!BAD.test(g.title)||/champs/i.test(g.title)))pages.set(g.pageid,g)})});
  if(!pages.size)return false;
  const list=[...pages.values()],chunks=[];for(let i=0;i<list.length;i+=50)chunks.push(list.slice(i,i+50));
  const seen=[];
  const byTitle=new Map(list.map(g=>[g.title,g]));
  await Promise.allSettled(chunks.map(async ch=>{let cont="";
    for(let n=0;n<10;n++){const r=await fetch(WK+"prop=pageviews&pvipdays=30&titles="+q(ch.map(g=>g.title).join("|"))+cont).then(r=>r.json());
      if(r.query)Object.values(r.query.pages).forEach(pg=>{const g=byTitle.get(pg.title),v=Object.values(pg.pageviews||{}).reduce((a,x)=>a+(x||0),0);if(g&&v)seen.push({v,lat:g.lat,lon:g.lon,title:g.title})});
      if(!r.continue)break;cont="&continue="+q(r.continue.continue)+"&pvipcontinue="+q(r.continue.pvipcontinue)}}));
  if(!seen.length)return false;
  const toks=n=>nrm(n).split(/[^a-z0-9]+/).filter(x=>x.length>3);
  seen.sort((a,b)=>b.v-a.v).forEach(w=>{
    const tw=toks(w.title);let b=null,bd=.25;
    cands.forEach(p=>{if(p.lat==null)return;const d=hav(w.lat,w.lon,p.lat,p.lon);
      const same=d<.06||toks(p.name).some(x=>tw.some(y=>x===y||x.includes(y)||y.includes(x)));
      if(same&&d<bd){bd=d;b=p}});
    if(b){if(w.v>(b.fame||0))b.fame=w.v;return}
    if(w.v<300||have.has(nrm(w.title)))return;
    cands.push({name:w.title.replace(/ \((Parigi|[A-Z][a-zà-ù]+)\)$/,""),sub:"",lat:w.lat,lon:w.lon,cat:/parco|giardin|bois|lago/i.test(w.title)?"natura":"cultura",s:0,desc:"Molto noto",cost:0,fame:w.v})});
  return true}

let PLAN_OK=null,PLAN_MODE={};
function planReview(list,ref,need,only){
  const cats=[...new Set(list.map(p=>p.cat||"altro"))],on=new Set(list.map((p,i)=>i<need*2?i:-1)),hid=new Set();
  const vm={};list.forEach((p,i)=>{vm[i]=visitDefault(p)});
  const km=p=>{const d=hav(ref.lat,ref.lon,p.lat,p.lon);return d<1?Math.round(d*1000)+" m":d.toFixed(1).replace(".",",")+" km"};
  const fm=v=>v>=1e3?Math.round(v/1e3)+"k":v;
  modal('<h3>Cosa vuoi vedere?</h3><p class="hint">Ecco i luoghi consigliati, dal più famoso. Togli la spunta a quelli che non ti interessano: poi li inserisco nei giorni liberi.</p>'+
    '<div class="lk" id="rvc" style="margin-bottom:8px">'+cats.map(c=>'<button class="btn sm primary" type="button" data-c="'+c+'">'+((CATS[c]||CATS.altro).n)+'</button>').join("")+
    '<button class="btn sm ghost" type="button" data-a="all">Tutti</button><button class="btn sm ghost" type="button" data-a="none">Nessuno</button></div>'+
    '<div class="sres" id="rvl" style="max-height:48vh;overflow:auto"></div>'+
    '<div class="mfoot"><button class="btn" id="rvx" type="button">Annulla</button><button class="btn primary" id="rvo" type="button"></button></div>');
  const draw=()=>{$("#rvl").innerHTML=list.map((p,i)=>hid.has(p.cat||"altro")?"":'<label class="sitem" style="--c:'+(CATS[p.cat]||CATS.altro).c+';cursor:pointer;display:grid;flex-direction:row;text-align:left;grid-template-columns:64px minmax(0,1fr) 28px;gap:12px;align-items:center"><span class="rph" data-p="'+i+'" style="width:64px;height:64px;border-radius:10px;background:var(--line);overflow:hidden;display:block">'+(p.img?'<img alt="" src="'+esc(p.img)+'" style="width:100%;height:100%;object-fit:cover">':"")+'</span><div><b>'+esc(p.name)+'</b><span>'+esc(p.desc||p.sub||"")+' · '+km(p)+' dall\'hotel'+(p.fame?' · ~'+fm(p.fame)+' visite/mese':'')+'</span>'+(p.tmin?'<span style="display:block">🚇 '+p.tmin+' min dall\'hotel con i mezzi'+(farVerdict(p)?' · <b style="color:'+(/vale/.test(farVerdict(p))?'#1f9d55':'#b45309')+'">'+farVerdict(p)+'</b>':'')+'</span>':'')+(vm[i].tix&&vm[i].mode==="in"?'<span style="color:#b45309;font-weight:600;display:block">🎟 meglio prenotare il biglietto</span>':'')+'<span style="display:block;margin-top:4px"><button type="button" class="btn sm" data-vm="'+i+'">'+(vm[i].mode==="in"?"Entro · "+fmDur(vm[i].inMin):"Da fuori · "+fmDur(vm[i].outMin))+'</button></span>'+(liveBadge(p,trip())?'<span style="color:#b45309;font-weight:600;display:block">⚠ '+esc(liveBadge(p,trip()))+' (lo metto in un altro giorno)</span>':'')+'</div><input type="checkbox" data-i="'+i+'"'+(on.has(i)?" checked":"")+' style="width:20px;height:20px;margin:0;justify-self:end"></label>').join("");
    const n=list.filter((p,i)=>on.has(i)&&!hid.has(p.cat||"altro")).length;$("#rvo").textContent="Inserisci nei giorni ("+n+")"};
  draw();
  (async()=>{const t=trip();for(let i=0;i<list.length;i+=4)await Promise.all(list.slice(i,i+4).map(async p=>{if(p.img)return;const u=await photoFor(p,t);if(!u)return;p.img=u;
    const el=document.querySelector('#rvl .rph[data-p="'+list.indexOf(p)+'"]');if(el)el.innerHTML='<img alt="" src="'+esc(u)+'" style="width:100%;height:100%;object-fit:cover">'}))})();
  $("#rvl").addEventListener("click",e=>{const b=e.target.closest("[data-vm]");if(!b)return;e.preventDefault();const i=+b.dataset.vm;vm[i].mode=vm[i].mode==="in"?"out":"in";draw()});
  $("#rvl").onchange=e=>{const i=+e.target.dataset.i;e.target.checked?on.add(i):on.delete(i);draw()};
  $("#rvc").onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.a){list.forEach((p,i)=>{if(!hid.has(p.cat||"altro")){b.dataset.a==="all"?on.add(i):on.delete(i)}});draw();return}
    const c=b.dataset.c;hid.has(c)?hid.delete(c):hid.add(c);b.classList.toggle("primary",!hid.has(c));draw()};
  $("#rvx").onclick=closeLayer;
  $("#rvo").onclick=()=>{const sel=list.filter((p,i)=>on.has(i)&&!hid.has(p.cat||"altro"));closeLayer();
    PLAN_OK=new Set(sel.map(p=>nrm(p.name)));PLAN_MODE={};list.forEach((p,i)=>{if(sel.includes(p)){const m=vm[i];PLAN_MODE[nrm(p.name)]={visit:m.mode,dur:m.mode==="in"?m.inMin:m.outMin,tix:m.tix,tmin:p.tmin,far:p.far}}});planCore(only).finally(()=>{PLAN_OK=null})}}
async function planCore(only){
  if(PLANBUSY)return;
  const t=ens(trip());
  if(!t.start){toast("Imposta prima le date del viaggio");openTrip(t);return}
  const dl=tripDays(t),H=t.book.hotel,hot=hPt(hotels(t)[0]||H),hotC=hot,targets=only?[only]:dl;
  PLANBUSY=true;toast("Pianifico "+(only?"la giornata":"il viaggio")+"…");
  try{try{await loadHol(t)}catch(e){}
    const sn=snapshot();
    const before=t.places.slice();
    t.places=t.places.filter(p=>!(p.auto&&!p.done&&!p.fav&&targets.includes(p.date)));
    const pts=t.places.filter(p=>p.lat!=null);
    let c=hot||(t.to?await geo(t.to):null);
    if(!c&&pts.length)c={lat:pts.reduce((a,p)=>a+p.lat,0)/pts.length,lon:pts.reduce((a,p)=>a+p.lon,0)/pts.length};
    if(!c){PLANBUSY=false;toast("Non trovo la destinazione: imposta «A» nel viaggio o aggiungi un luogo");openTrip(t);return}
    const car=carAtDest(t);
    const info=targets.map(d=>{const w=dayWindow(t,d,dl.indexOf(d),dl.length),fixed=t.places.filter(p=>onDay(p,d));
      return{d,w,fixed,hot:hPt(hotelAt(t,d)),bud:(w.e-w.s-(w.s<780&&w.e>840?70:0)-(w.e>1230?90:0)-fixed.filter(isVisit).reduce((a,p)=>a+durOf(p)+15,0)),cap:fixed.some(p=>isVisit(p)&&fullDay(p))?0:Math.max(0,Math.min(12,Math.floor((w.e-w.s-(w.s<780&&w.e>840?70:0)-(w.e>1230?90:0)-fixed.filter(isVisit).reduce((a,p)=>a+durOf(p)+15,0))/50)))}});
    const pool=t.places.filter(p=>!p.date&&!p.done&&isVisit(p));
    const need=info.reduce((a,x)=>a+x.cap,0);let fetchFail=false,added=0,famOk=false;
    let cand=pool.slice(),sug=[];
    try{const have=new Set(t.places.map(p=>nrm(p.name)));
      sug=(await ovSearch("vedere",c.lat,c.lon,15000,150)).filter(s=>!have.has(nrm(s.name)));
      cand=cand.concat(sug)}catch(e){fetchFail=true}
    try{if(window.G&&G.ok()){const hv=new Set(t.places.map(p=>nrm(p.name))),hv2=new Set(cand.map(p=>nrm(p.name)));
      const fl=(await G.nearby("vedere",c.lat,c.lon,45000,20)).map(s=>Object.assign(s,{n:+((/([\d.]+) recensioni/.exec(s.desc||"")||[])[1]||"0").replace(/\./g,"")})).filter(s=>!hv.has(nrm(s.name))&&!hv2.has(nrm(s.name))&&hav(c.lat,c.lon,s.lat,s.lon)>10&&s.n>=20000)
        .map(s=>({name:s.name,sub:s.sub||"",lat:s.lat,lon:s.lon,cat:s.cat||"cultura",s:0,desc:"Lontano, molto visitato",cost:0,fame:Math.round(s.n/12),far:1}));
      cand=cand.concat(fl)}}catch(e){}
    /* fama: visualizzazioni Wikipedia degli ultimi 30 giorni dei luoghi vicini */
    try{famOk=await wikiFame(c,cand,new Set(t.places.map(p=>nrm(p.name))))}catch(e){}
    const sc=p=>{const nn=((typeof infoOf==="function"&&infoOf(p))||{}).n||0,f=Math.max(p.fame||0,nn/12);return(f?Math.log10(f+1):0)+(p.s||0)*.12};
    const maxF=Math.max(0,...cand.map(p=>p.fame||0)),thr=famOk?Math.max(300,maxF*.05):0;
    cand=cand.filter(p=>(pool.includes(p)||!famOk||(p.fame||0)>=thr)&&(pool.includes(p)||p.far||hav(c.lat,c.lon,p.lat,p.lon)<=14));
    if(!PLAN_OK){const sl=cand.filter(p=>!pool.includes(p)).sort((a,b)=>sc(b)-sc(a)).slice(0,30);
      if(sl.length){try{await prefetchHours(sl);await prefetchTransit(sl,hot||c)}catch(e){}t.places=before;PLANBUSY=false;planReview(sl,hot||c,Math.max(need,4),only);return}}
    else cand=cand.filter(p=>pool.includes(p)||PLAN_OK.has(nrm(p.name)));
    cand.forEach(p=>{const m=PLAN_MODE[nrm(p.name)];if(m){p.dur=m.dur;p.visit=m.visit;p.tix=m.tix;p.tmin=m.tmin;if(m.far)p.far=1}});
    const top=cand.slice().sort((a,b)=>(pool.includes(b)?1:0)-(pool.includes(a)?1:0)||sc(b)-sc(a)).slice(0,Math.max(need,0)+10);
    try{await prefetchHours(top)}catch(e){}
    const left=[],ord=[];
    {const B=info.reduce((a,x)=>a+(x.cap?Math.max(0,x.bud):0),0),dens=p=>sc(p);let tot=0;
     top.slice().sort((a,b)=>(pool.includes(b)?1:0)-(pool.includes(a)?1:0)||dens(b)-dens(a)).forEach(p=>{const c=costOf(p);if(pool.includes(p)||tot+c<=B*.9){left.push(p);tot+=c}})}
    info.forEach(x=>{const hold=left.filter(p=>!okDay(p,x.d));hold.forEach(p=>left.splice(left.indexOf(p),1));try{(x=>{const hot=x.hot||hotC;x.vis=x.fixed.filter(isVisit);
      if(!x.cap||!left.length)return;
      left.sort((a,b)=>sc(b)-sc(a));
      const seed=x.vis.length?{lat:x.vis.reduce((a,p)=>a+p.lat,0)/x.vis.length,lon:x.vis.reduce((a,p)=>a+p.lon,0)/x.vis.length}:left[0];
      const pick=[],st=hot||c;let anchor=seed;
      let used=0;
      {const ic=new Set(top.slice().sort((a,b)=>sc(b)-sc(a)).slice(0,14)),al=p=>info.filter(y=>y.cap&&okDay(p,y.d));
       left.filter(p=>ic.has(p)&&al(p).length===1&&al(p)[0].d===x.d).forEach(p=>{if(costOf(p)<=x.bud-used){used+=costOf(p);pick.push(left.splice(left.indexOf(p),1)[0])}});
       if(pick.length)anchor={lat:pick.reduce((a,p)=>a+p.lat,0)/pick.length,lon:pick.reduce((a,p)=>a+p.lon,0)/pick.length}}
      if(!x.vis.length&&!pick.length){let bi=-1,bs=-1e9;left.forEach((p,i)=>{if(costOf(p)>x.bud)return;const v=sc(p)-.05*hav(st.lat,st.lon,p.lat,p.lon);if(v>bs){bs=v;bi=i}});if(bi<0)return;anchor=left[bi];used+=costOf(left[bi]);pick.push(left.splice(bi,1)[0])}
      while(pick.length<x.cap&&left.length){
        let bi=-1,bs=1e9;left.forEach((p,i)=>{if(used+costOf(p)>x.bud)return;if(pick.length&&hav(anchor.lat,anchor.lon,p.lat,p.lon)>8)return;const v=hav(anchor.lat,anchor.lon,p.lat,p.lon)+.1*hav(st.lat,st.lon,p.lat,p.lon)-sc(p)*1.6;if(v<bs){bs=v;bi=i}});
        if(bi<0)break;
        used+=costOf(left[bi]);pick.push(left.splice(bi,1)[0]);
        anchor={lat:pick.reduce((a,p)=>a+p.lat,0)/pick.length,lon:pick.reduce((a,p)=>a+p.lon,0)/pick.length}}
      pick.forEach(p0=>{let p=p0;
        if(pool.includes(p0)){p.date=x.d}
        else{p=mkPlace(p0,Object.assign({date:x.d,fame:p0.fame},p0.visit?{visit:p0.visit,dur:p0.dur,tix:p0.tix}:{}));t.places.push(p);added++;
          p.note=p.fame?"Suggerito: tra i luoghi più cercati su Wikipedia a "+(t.to||"destinazione")+" (~"+(p.fame>=1e3?Math.round(p.fame/1e3)+"k":p.fame)+" visite/mese)":"Suggerito: vicino agli altri luoghi della giornata";if(p.visit)p.note+=" · "+(p.visit==="in"?"visita all'interno":"solo da fuori")+(p.tix&&p.visit==="in"?" · meglio prenotare":"")}
        x.vis.push(p)})})(x)}finally{left.push(...hold)}});
    /* pasti */
    let rest=[];const needMeal=info.some(x=>x.vis.length&&(x.w.e>1230||(x.w.s<780&&x.w.e>840)));
    if(needMeal){try{const have=new Set(t.places.map(p=>nrm(p.name)));rest=(await ovSearch("mangiare",c.lat,c.lon,10000,100)).filter(s=>!have.has(nrm(s.name)))}catch(e){fetchFail=true}}
    const used=new Set();
    const pickRest=ref=>{let bi=-1,bs=1e9;rest.forEach((r,i)=>{if(used.has(i))return;const sc=hav(ref.lat,ref.lon,r.lat,r.lon)*1.5-r.s*.6;if(sc<bs){bs=sc;bi=i}});if(bi<0)return null;used.add(bi);return rest[bi]};
    info.forEach(x=>{
      const cen=x.vis.length?{lat:x.vis.reduce((a,p)=>a+p.lat,0)/x.vis.length,lon:x.vis.reduce((a,p)=>a+p.lon,0)/x.vis.length}:(hot||c);
      const fc=x.fixed.filter(p=>p.cat==="cibo").length,seq0=orderPath([hot||c,...x.vis]).slice(1);
      let seq=seq0.slice();
      const fd=x.fixed.some(p=>isVisit(p)&&fullDay(p)),wantL=!fd&&!!x.vis.length&&x.w.s<780&&x.w.e>840&&fc<1,wantD=!fd&&!!x.vis.length&&x.w.e>1230&&fc<2;
      const mk=(m,ref)=>{const r=pickRest(ref);if(!r)return null;const p=mkPlace(r,{date:x.d});p.meal=m;t.places.push(p);return p};
      if(wantL){const lp=mk("lunch",cen);if(lp){let cur=x.w.s,prev=hot||c,idx=seq.length;
        for(let i=0;i<seq.length;i++){cur+=estLeg(prev,seq[i],car);if(cur>=780){idx=i;break}cur+=durOf(seq[i]);prev=seq[i]}
        seq.splice(idx,0,lp)}}
      if(wantD){const dp=mk("dinner",seq.length?seq[seq.length-1]:cen);if(dp)seq.push(dp)}
      const run=()=>{let cur=x.w.s,prev=hot||c;
        seq.forEach(p=>{cur+=(p.tmin&&hav(prev.lat,prev.lon,p.lat,p.lon)>8?p.tmin:estLeg(prev,p,car));if(p.meal==="lunch")cur=Math.max(cur,750);if(p.meal==="dinner")cur=Math.max(cur,1170);
          if(p.t==null||p.auto||!x.fixed.includes(p))p.t=cur;else cur=Math.max(cur,p.t);
          p.dur=durOf(p);cur=Math.max(cur,p.t)+p.dur;prev=p});return cur};
      let end=run();
      while(end>x.w.e+15){const j=seq.map((p,i)=>[p,i]).reverse().find(([p])=>isVisit(p)&&!x.fixed.includes(p));if(!j)break;
        const [p,i]=j;seq.splice(i,1);if(p.auto){const k2=t.places.indexOf(p);if(k2>=0)t.places.splice(k2,1)}else{p.date="";p.t=null}end=run()}
      x.n=seq.filter(isVisit).length;
    });
    if(!only){try{const nm=new Set(t.places.map(q=>nrm(q.name)));t.noroom=cand.filter(p=>!nm.has(nrm(p.name))&&!pool.includes(p)).sort((a,b)=>sc(b)-sc(a)).slice(0,6).map(p=>({n:p.name,t:p.tmin||0,w:typeof farVerdict==="function"?farVerdict(p):""}))}catch(e){}}
    t.places.sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999")||(a.t??99999)-(b.t??99999));
    save();renderAll();setCal(t.start);
    if(only)flt.day=only;renderCal();renderList();setTimeout(()=>renderProg(),0);
    const n=info.reduce((a,x)=>a+(x.n||0),0);
    toast((only?"Giornata pianificata: ":"Viaggio pianificato: ")+n+" visite"+(added?" ("+added+" suggerite)":"")+(fetchFail?" · alcune ricerche non sono riuscite":""),"Annulla",undoTo(sn,t.id));
  }catch(e){window.__perr=e;console.error(e);toast("Pianificazione non riuscita. Riprova.")}
  PLANBUSY=false}

/* ---------- scheda della giornata con percorso e mezzi ---------- */
let DV=0;
function renderDay(){
  let el=$("#daycard");if(!el){$("#prog").insertAdjacentHTML("beforebegin",'<div class="card" id="daycard"></div>');el=$("#daycard")}
  if(!el._ck){el._ck=1;
    el.addEventListener("click",e=>{const b=e.target.closest("[data-pd]");if(!b)return;const t=trip(),d=flt.day;
      if(b.dataset.pd==="add")return addWish(d);
      if(b.dataset.pd==="meal")return mealDlg(d);
      if(b.dataset.pd==="edit")return addWish(d,b.dataset.id);
      if(b.dataset.pd==="all")planCore(null).then(()=>{flt.day=d;renderCal();renderList();renderProg()});else planCore(d)})}
  const t=ens(trip()),d=flt.day;
  if(!d||d==="none"||!t.start||!/^\d/.test(d)){el.hidden=true;return}
  el.hidden=false;const my=++DV;
  const pl=t.places.filter(p=>onDay(p,d)).sort((a,b)=>(a.t??99999)-(b.t??99999)),hot=hPt(hotelAt(t,d));
  const anyDated=t.places.some(p=>p.date),dt=new Date(d+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});
  let h='<div class="ph">'+ic("cal")+esc(dt)+'<span style="margin-left:auto"><button class="btn sm'+(pl.length?"":" primary")+'" type="button" data-pd="day">'+ic("spark")+(pl.length?"Ripianifica giornata":"Pianifica giornata")+'</button></span></div>';
  h+='<div class="lk" style="margin:0 0 8px"><button class="btn sm" type="button" data-pd="add">'+ic("plus")+'Aggiungi una cosa che voglio fare</button> <button class="btn sm" type="button" data-pd="meal">'+ic("fork")+'Dove mangiare</button></div>';
  const tr=(window.LASTSTEPS||[]).filter(x=>!x.hd&&x.m!=null&&Math.floor(x.m/1440)===dnum(d));
  {const sh=t.book.shuttle;if(sh&&sh.date===d&&sh.time&&!tr.some(x=>/^Navetta/.test(x.lbl||"")))h+='<div class="tl trd"><h4>Navetta prenotata</h4><div class="ti"><b>'+esc(sh.time)+'</b><div><span>'+esc((sh.name?sh.name+" · ":"")+(sh.from||"?")+" → "+(sh.to||"?"))+'</span><small>'+esc(sh.note||"")+'</small></div></div></div>'}
  if(tr.length)h+='<div class="tl trd"><h4>Trasporti del giorno</h4>'+tr.map(x=>'<div class="ti"><b>'+hm(x.m%1440)+'</b><div><span>'+esc(x.lbl)+'</span><small>'+esc(x.sub||"")+'</small>'+(x.seg&&typeof xfBtn==="function"?xfBtn(x.seg[0],x.seg[1],(x.nm||x.gm||[])[0],(x.nm||x.gm||[])[1]):"")+'</div></div>').join("")+'</div>';
  else if(!window.LASTSTEPS&&!window.__lsBusy&&(t.book.out.date||t.book.out.dep||t.book.ret.date||t.book.ret.dep)){window.__lsBusy=true;legs(t).then(r=>{window.LASTSTEPS=r.steps},()=>{window.LASTSTEPS=[]}).then(()=>{window.__lsBusy=false;renderDay()})}
  if(!pl.length){
    h+='<p class="hint" style="margin:0">Giornata libera. '+(anyDated?"Pianifico questa giornata con luoghi vicini, pasti e spostamenti.":"Pianifico prima l'intero viaggio, poi questa giornata.")+'</p>';
    if(!anyDated)h+='<div class="lk" style="margin-top:8px"><button class="btn primary sm" type="button" data-pd="all">'+ic("spark")+'Pianifica viaggio e giornata</button></div>';
    el.innerHTML=h;return}
  const car=carAtDest(t);
  h+='<div class="tl">';
  pl.forEach((p,i)=>{
    h+='<div class="ti"><b>'+(p.t!=null?hm(p.t):"—")+'</b><div>'+(p.img?'<img class="pimg" loading="lazy" alt="" src="'+esc(p.img)+'">':"")+'<small class="lg" data-leg="'+i+'">'+(i===0&&!hot?"":"Calcolo percorso…")+'</small><span>'+esc(p.name)+'</span> <button class="btn sm" type="button" data-pd="edit" data-id="'+p.id+'">'+ic("note")+'Modifica</button><small>'+esc((CATS[p.cat]||CATS.altro).n)+(p.dur||p.t!=null?" · circa "+fD(durOf(p)):"")+(p.sub?" · "+esc(p.sub):"")+'</small></div></div>'});
  h+='</div><p class="hint">Tempi di spostamento: mezzi pubblici e treno sono stime; a piedi e in auto da OpenStreetMap.</p>';
  el.innerHTML=h;
  (async()=>{let prev=hot,pl0=pl;
    for(let i=0;i<pl.length;i++){const row=el.querySelector('[data-leg="'+i+'"]');if(!prev){prev=pl[i];continue}
      const o=await legOpts(prev,pl[i],{car});if(my!==DV)return;
      if(row&&o)row.innerHTML=(i===0?"Dall'hotel · ":"")+esc(modeLine(o))+' <a class="btn sm" target="_blank" rel="noopener" href="'+esc(dirUrl(prev,pl[i],o.best.m))+'">'+ic("ext")+'Percorso</a>'+xfBtn(prev,pl[i],i===0?"Hotel":prev.name,pl[i].name);
      prev=pl[i]}})();
}
{const _p=renderProg;renderProg=function(){_p();const t=trip(),el=$("#prog");
  if(t.start&&el&&!el.querySelector('[data-pd="trip"]')){const ph=el.querySelector(".ph");if(ph)ph.insertAdjacentHTML("afterend",'<div class="lk" style="margin:0 0 10px"><button class="btn primary sm" type="button" data-pd="trip">'+ic("spark")+'Pianifica viaggio</button></div>')}
  renderDay()}}
/* riepilogo spostamenti consigliati per ogni giorno, nel programma */
const DSUM={};
async function daySum(t,d,pl,hot,car){
  let prev=hot,tot=0;const ms=new Set();
  for(const p of pl){if(!prev){prev=p;continue}const o=await legOpts(prev,p,{car});if(o){tot+=o.best.min;ms.add(MODE[o.best.m])}prev=p}
  return{tot,ms:[...ms]}}
function paintSums(){
  const t=trip();if(!t.start||!$("#prog"))return;const car=carAtDest(t);
  tripDays(t).forEach(async d=>{
    const pl=t.places.filter(p=>onDay(p,d)).sort((a,b)=>(a.t??99999)-(b.t??99999));if(!pl.length)return;
    const hot=hPt(hotelAt(t,d)),key=t.id+d+JSON.stringify(pl.map(p=>[p.id,p.lat,p.lon]))+JSON.stringify(t.modes||{})+JSON.stringify(hot||0)+(car?1:0);
    let r=DSUM[key];if(!r){try{r=DSUM[key]=await daySum(t,d,pl,hot,car)}catch(e){return}}
    const row=document.querySelector('#prog .drow[data-day="'+d+'"] .dt');if(!row)return;
    const old=row.querySelector(".dsum");if(old)old.remove();
    if(r.tot>0)row.insertAdjacentHTML("beforeend",'<small class="dsum" style="display:block;color:var(--muted)">Spostamenti ~'+fD(Math.max(1,Math.round(r.tot)))+" · "+esc(r.ms.join(", "))+'</small>')})}
{const _p2=renderProg;renderProg=function(){_p2();clearTimeout(window.__psT);window.__psT=setTimeout(paintSums,300)}}
$("#prog").addEventListener("click",e=>{if(e.target.closest('[data-pd="trip"]'))planCore(null)});
setTimeout(()=>renderProg(),0);
/* ridimensiona la mappa quando cambia l'altezza della colonna di destra */
(function(){const mc=document.querySelector(".mapcard");if(!mc||!window.ResizeObserver)return;let lh=0,raf=0;
  new ResizeObserver(()=>{const h=Math.round(mc.getBoundingClientRect().height);if(h===lh)return;lh=h;cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{window.dispatchEvent(new Event("resize"));try{if(typeof LM!=="undefined"&&LM)LM.invalidateSize()}catch(e){}})}).observe(mc)})();

/* ---------- «una cosa che voglio fare» in una giornata ---------- */
const WDUR=[[30,"30 min"],[45,"45 min"],[60,"1 ora"],[90,"1 ora e 30"],[120,"2 ore"],[180,"3 ore"],[240,"4 ore"],[300,"5 ore"]];
function addWish(d,id){
  const t=ens(trip()),ed=id?t.places.find(p=>p.id===id):null;if(id&&!ed)return;
  let pick=ed?{l:ed.name,s:ed.sub||"",x:{lat:ed.lat,lon:ed.lon,category:"",type:""}}:null;
  const cur=ed?(fullDay(ed)?"day":ed.t!=null?"time":"free"):"time";
  const tv=ed&&ed.t!=null?pad(Math.floor(ed.t/60))+":"+pad(ed.t%60):"09:00",dv=ed&&ed.dur&&!fullDay(ed)?ed.dur:90;
  modal('<h3>'+(ed?"Modifica attività":"Cosa vuoi fare il "+esc(new Date(d+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long"}))+"?")+'</h3>'+
    (ed?'<p style="margin:0 0 8px"><b>'+esc(ed.name)+'</b><br><small>'+esc(ed.sub||"")+'</small></p>':
      '<div id="wsel"><label>Luogo o attività<input id="wq" placeholder="Es. Disneyland, Moulin Rouge, un ristorante…" autocomplete="off"></label><div class="sgb" id="wsg"></div></div><div id="wch" class="hint" style="display:none"></div>')+
    '<label>Quando<select id="wm"><option value="time"'+(cur==="time"?" selected":"")+'>A un orario preciso</option><option value="day"'+(cur==="day"?" selected":"")+'>Tutta la giornata</option><option value="free"'+(cur==="free"?" selected":"")+'>Orario libero (lo decide il piano)</option></select></label>'+
    '<div class="two" id="wtm"><label>Ora di inizio<input id="wt" type="time" value="'+tv+'"></label><label>Durata<select id="wd">'+WDUR.map(([m,l])=>'<option value="'+m+'"'+(m===(WDUR.find(x=>x[0]>=dv)||[90])[0]?" selected":"")+'>'+l+'</option>').join("")+'</select></label></div>'+
    '<div class="mact">'+(ed?'<button class="btn" id="wdel" type="button" style="margin-right:auto">Elimina</button>':'')+'<button class="btn" id="wx" type="button">Annulla</button><button class="btn primary" id="wok" type="button"'+(ed?"":" disabled")+'>Conferma</button></div>');
  const sync=()=>{const m=$("#wm").value;$("#wtm").style.display=m==="time"?"":"none"};$("#wm").onchange=sync;sync();
  $("#wx").onclick=closeLayer;
  if(ed&&$("#wdel"))$("#wdel").onclick=()=>{t.places=t.places.filter(p=>p.id!==ed.id);save();closeLayer();renderAll();toast("Attività eliminata")};
  if(!ed)attachBox($("#wq"),$("#wsg"),async v=>(await findPlaces(v,t,false)).map(x=>({l:x.name,s:x.addr,x})),
    it=>{pick=it;$("#wsel").style.display="none";const c=$("#wch");c.style.display="";c.innerHTML="<b>"+esc(it.l)+"</b><br>"+esc(it.s||"")+' <button class="btn sm" id="wchg" type="button">Cambia</button>';
      $("#wok").disabled=false;$("#wchg").onclick=()=>{pick=null;c.style.display="none";$("#wsel").style.display="";$("#wok").disabled=true;$("#wq").focus()}});
  $("#wok").onclick=()=>{if(!pick)return;const m=$("#wm").value,tt=$("#wt").value,tm=tt?(+tt.slice(0,2))*60+(+tt.slice(3)):540,du=+$("#wd").value;
    const x=pick.x,cat=ed?ed.cat:(()=>{const c=ocat(x);return c==="alloggio"||c==="trasporti"?"altro":c})();
    const p=ed||{id:uid(),name:pick.l,sub:pick.s||"",lat:+x.lat,lon:+x.lon,cat,date:d,note:"Lo voglio fare",done:false,fav:true,cost:0,desc:""};
    p.auto=false;p.fav=true;p.full=m==="day";
    if(m==="day"){p.t=510;p.dur=540}else if(m==="time"){p.t=tm;p.dur=du}else{p.t=null;delete p.dur}
    if(!ed)t.places.push(p);save();closeLayer();renderAll();toast((ed?"Aggiornato: ":"Aggiunto: ")+p.name+(m==="day"?" (tutta la giornata)":""))};
}
/* ---------- foto dei luoghi (Wikipedia) ---------- */
let PH_BUSY=false;
async function photoFor(p,t){
  const W="https://it.wikipedia.org/w/api.php?format=json&origin=*&action=query&prop=pageimages&piprop=thumbnail&pithumbsize=240&pilimit=10&";
  const toks=n=>nrm(n).split(" ").filter(x=>x.length>3),tn=toks(p.name);
  const pick=r=>{const pg=Object.values((r.query||{}).pages||{}).filter(x=>x.thumbnail).sort((a,b)=>(a.index||0)-(b.index||0));
    return pg.find(x=>toks(x.title).some(y=>tn.some(z=>y===z||y.includes(z)||z.includes(y))))};
  try{if(p.lat!=null){const g=pick(await fetch(W+"generator=geosearch&ggscoord="+p.lat+"%7C"+p.lon+"&ggsradius=400&ggslimit=10").then(r=>r.json()));if(g)return g.thumbnail.source}
    const s=pick(await fetch(W+"generator=search&gsrlimit=5&gsrsearch="+ENC2(p.name+" "+(t.to||""))).then(r=>r.json()));if(s)return s.thumbnail.source}catch(e){}
  return""}
async function ensurePhotos(){
  if(PH_BUSY)return;const t=trip(),todo=t.places.filter(p=>isVisit(p)&&!p.img&&!p.imgTry).slice(0,40);if(!todo.length)return;
  PH_BUSY=true;let got=0;
  for(let i=0;i<todo.length;i+=4){await Promise.all(todo.slice(i,i+4).map(async p=>{const u=await photoFor(p,t);p.imgTry=1;if(u){p.img=u;got++}}))}
  PH_BUSY=false;save();if(got){try{renderList();renderDay()}catch(e){}}}
{const _rl=renderList;renderList=function(){_rl();const t=trip();
  document.querySelectorAll("#rows .row[data-id]").forEach(r=>{const p=t.places.find(x=>x.id===r.dataset.id);
    if(p&&p.img&&!r.querySelector(".pimg")){const c=r.children[2];if(c)c.insertAdjacentHTML("afterbegin",'<img class="pimg" loading="lazy" alt="" src="'+esc(p.img)+'">')}});
  setTimeout(ensurePhotos,300)}}

/* ---------- piu hotel nello stesso viaggio ---------- */
{const _rb=renderBook;renderBook=function(){_rb();const t=ens(trip()),el=$("#book");if(!el)return;
  const ex=t.book.hotels||[],g=hotelGaps(t);
  const bi=[...el.querySelectorAll(".bi")].find(x=>x.querySelector('[data-bk="hotel"]'));
  if(bi){let h="";
    ex.forEach((x,i)=>{h+='<div class="hx"><span>'+bsum("hotel",x)+'</span><button class="btn sm" type="button" data-hx="'+i+'">Modifica</button></div>'});
    if(g.length)h+='<p class="hint warn">Mancano notti: '+g.map(x=>fmtDate(x.from)+" → "+fmtDate(x.to)).join(", ")+'.</p>';
    if(t.book.hotel&&t.book.hotel.name)h+='<div class="lk"><button class="btn sm" type="button" data-hx="new">'+ic("plus")+'Aggiungi un altro hotel</button></div>';
    bi.insertAdjacentHTML("beforeend",h)}
  if(!el._hx){el._hx=1;el.addEventListener("click",e=>{const b=e.target.closest("[data-hx]");if(!b)return;const t=ens(trip());
    editBook("hotel",b.dataset.hx==="new"?(t.book.hotels||[]).length:+b.dataset.hx)})}
}}
