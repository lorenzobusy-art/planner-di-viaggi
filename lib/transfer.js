/* Scelta del trasferimento tra due punti: tempi live, selezione, apertura nel navigatore */
(()=>{
const KEYF=(a,b)=>[a.lat,a.lon,b.lat,b.lon].map(x=>(+x).toFixed(4)).join(",");
window.xfKey=KEYF;
const MN={walk:"A piedi",car:"Auto",taxi:"Taxi",pt:"Mezzi pubblici",train:"Treno / bus",shuttle:"Navetta gratuita dell'hotel"};
const IC={walk:"🚶",car:"🚗",taxi:"🚕",pt:"🚌",train:"🚆",shuttle:"🚐"};
const fm=m=>{m=Math.max(1,Math.round(m));return m<60?m+" min":Math.floor(m/60)+" h "+String(m%60).padStart(2,"0")+" min"};
const kmT=k=>k<1?Math.round(k*1000)+" m":k.toFixed(k<10?1:0).replace(".",",")+" km";
const GM={walk:"walking",car:"driving",taxi:"driving",pt:"transit",train:"transit",shuttle:"driving"},AM={walk:"w",car:"d",taxi:"d",pt:"r",train:"r",shuttle:"d"};
const gUrl=(a,b,m)=>"https://www.google.com/maps/dir/?api=1&origin="+a.lat+","+a.lon+"&destination="+b.lat+","+b.lon+"&travelmode="+(GM[m]||"driving");
const aUrl=(a,b,m)=>"https://maps.apple.com/?saddr="+a.lat+","+a.lon+"&daddr="+b.lat+","+b.lon+"&dirflg="+(AM[m]||"d");
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
window.xfBtn=(a,b,an,bn)=>(a&&b&&a.lat!=null&&b.lat!=null)?' <button class="btn sm" type="button" data-xf="1" data-a="'+a.lat+','+a.lon+'" data-b="'+b.lat+','+b.lon+'" data-an="'+E(an||"")+'" data-bn="'+E(bn||"")+'">Cambia mezzo</button>':"";
async function live(a,b,mode){ // Google con traffico/orari attuali
  if(!(window.G&&G.ok&&G.ok()))return null;
  try{await G.load();const{Route}=await google.maps.importLibrary("routes");
    const tm={walk:"WALKING",car:"DRIVING",taxi:"DRIVING",pt:"TRANSIT",train:"TRANSIT"}[mode];if(!tm)return null;
    const req={origin:{lat:+a.lat,lng:+a.lon},destination:{lat:+b.lat,lng:+b.lon},travelMode:tm,fields:tm==="TRANSIT"?["durationMillis","distanceMeters","legs"]:["durationMillis","distanceMeters"],language:"it"};
    if(tm==="DRIVING"){req.routingPreference="TRAFFIC_AWARE";req.departureTime=new Date(Date.now()+60000)}
    if(tm==="TRANSIT")req.departureTime=new Date();
    const{routes}=await Route.computeRoutes(req);const r=routes&&routes[0];return r?{min:r.durationMillis/60000,km:r.distanceMeters/1000,steps:tm==="TRANSIT"?prev(r):null}:null}
  catch(e){return null}}
const VI={BUS:"🚌",INTERCITY_BUS:"🚌",TRAM:"🚊",SUBWAY:"🚇",METRO_RAIL:"🚇",HEAVY_RAIL:"🚆",COMMUTER_TRAIN:"🚆",RAIL:"🚆",TRAIN:"🚆",HIGH_SPEED_TRAIN:"🚄",LONG_DISTANCE_TRAIN:"🚄",MONORAIL:"🚝",FERRY:"⛴️",CABLE_CAR:"🚠",FUNICULAR:"🚠",TROLLEYBUS:"🚎"};
const tx=v=>v==null?"":(typeof v==="string"?v:(v.text||v.name||""));
const g1=(o,ks)=>{for(const k of ks){const v=k.split(".").reduce((a,x)=>a==null?a:a[x],o);if(v!=null&&v!=="")return typeof v==="object"?(v.text||v.name||v.displayName||""):v}return""};
function prev(r){try{const L=(r.legs||[])[0];if(!L)return null;const out=[];let wk=0;
  const flush=()=>{if(wk>0){out.push({k:"w",dur:fm(wk)});wk=0}};
  (L.steps||[]).forEach(st=>{const tm=String(st.travelMode||st.travel_mode||""),td=st.transitDetails||st.transit_details||st.transit;
    const ms=st.staticDurationMillis!=null?+st.staticDurationMillis:(st.durationMillis!=null?+st.durationMillis:(st.duration&&st.duration.value?st.duration.value*1000:0));
    if(td){flush();try{window.__xfTd=td}catch(e){}
      const vt=String(g1(td,["transitLine.vehicle.type","transit_line.vehicle.type","line.vehicle.type"])).toUpperCase(),
        dt=g1(td,["stopDetails.departureDateTime","departureDateTime","stop_details.departure_date_time","departure_time.value","departureTime"]);
      let hh="";try{if(dt){const d=dt instanceof Date?dt:new Date(dt);if(!isNaN(d))hh=d.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}}catch(e){}
      out.push({k:"t",ic:VI[vt]||"🚌",line:g1(td,["transitLine.nameShort","transitLine.name_short","transitLine.name","transit_line.name_short","transit_line.name","line.short_name","line.name"]),
        head:g1(td,["headsign"]),from:g1(td,["stopDetails.departureStop.name","stop_details.departure_stop.name","departureStop.name","departure_stop.name"]),
        to:g1(td,["stopDetails.arrivalStop.name","stop_details.arrival_stop.name","arrivalStop.name","arrival_stop.name"]),
        n:td.stopCount||td.num_stops,at:hh,col:g1(td,["transitLine.color","transit_line.color","line.color"]),dur:ms?fm(ms/60000):""})}
    else if(/WALK/i.test(tm)||!tm)wk+=ms/60000;});
  flush();return out.length?out:null}catch(e){return null}}
function stepsHtml(st){if(!st)return"";return'<div style="display:flex;flex-direction:column;gap:5px;font-size:13px;border-top:1px dashed var(--line,#ddd);padding-top:6px">'+st.map(x=>x.k==="w"?'<div>🚶 A piedi <small>'+E(x.dur)+'</small></div>':
  '<div>'+x.ic+' <b'+(x.col?' style="color:'+E(x.col)+'"':'')+'>'+E(x.line)+'</b>'+(x.head?' direzione '+E(x.head):'')+(x.at?' · parte alle <b>'+E(x.at)+'</b>':'')+'<br><small>'+(x.from||x.to?'da '+E(x.from||"?")+' a '+E(x.to||"?"):'')+(x.n?' · '+x.n+(x.n===1?' fermata':' fermate'):'')+(x.dur?' · '+E(x.dur):'')+'</small></div>').join("")+'</div>'}
function css(){if(document.getElementById("xfcss"))return;const s=document.createElement("style");s.id="xfcss";
  s.textContent="#xfo{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:14px}#xfo .xm{background:var(--panel,#fff);color:var(--ink,#222);border-radius:16px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 12px 40px rgba(0,0,0,.3)}#xfo h3{margin:0;font-size:16px}#xfo .xr{border:1px solid var(--line,#ddd);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}#xfo .xr.on{border-color:var(--accent,#2f6fed);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent,#2f6fed) 25%,transparent)}#xfo .xh{display:flex;align-items:center;gap:8px;font-weight:600}#xfo .xh span.t{margin-left:auto}#xfo .xs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#xfo small{opacity:.7}#xfo .tag{font-size:11px;padding:1px 7px;border-radius:99px;background:var(--line,#eee)}";
  document.head.appendChild(s)}
async function open(a,b,an,bn){css();const tr=trip();tr.xf=tr.xf||{};const key=KEYF(a,b);
  const o=await legOpts(a,b,{car:typeof carAtDest==="function"?carAtDest(tr):false}).catch(()=>null);
  const km=o?o.km:0,by={};(o?o.opts:[]).forEach(x=>by[x.m]=x);
  const carMin=(by.car||by.taxi||{}).min||(km<25?8+km/35*60:km/65*60+5),walkMin=(by.walk||{}).min||km/4.8*60,ptMin=(by.pt||by.train||{}).min||(km<40?12+km/20*60:20+km/80*60);
  const ms=["walk","car","taxi",km>40?"train":"pt"].concat(by.shuttle?["shuttle"]:[]);
  const base={walk:walkMin,car:carMin,taxi:carMin,pt:ptMin,train:ptMin,shuttle:22};
  const rec=o?o.best.m:null,cur=tr.xf[key]||null;
  const ov=document.createElement("div");ov.id="xfo";document.body.appendChild(ov);
  const close=()=>ov.remove();ov.addEventListener("click",e=>{if(e.target===ov)close()});
  const R={};ms.forEach(m=>R[m]={min:base[m],km,live:false});
  const draw=()=>{ov.innerHTML='<div class="xm"><h3>'+E(an||"Partenza")+' → '+E(bn||"Arrivo")+'</h3><small>'+kmT(km)+' in linea d\'aria circa · tempi '+(window.G&&G.ok&&G.ok()?'live da Google Maps (dove disponibili)':'stimati')+'</small>'+
    ms.map(m=>{const r=R[m],on=(cur||rec)===m;return'<div class="xr'+(on?" on":"")+'"><div class="xh"><span>'+IC[m]+'</span><span>'+MN[m]+'</span>'+(m===rec?'<span class="tag">consigliato</span>':'')+'<span class="t">'+fm(r.min)+(r.live?' <span class="tag">live</span>':' <small>stima</small>')+'</span></div>'+
      (m==="pt"||m==="train"?(r.steps?stepsHtml(r.steps):(window.G&&G.ok&&G.ok()?'<small>Cerco linee e orari…</small>':'<small>Anteprima linee disponibile con Google Maps attivo.</small>')):'')+'<div class="xs"><button class="btn sm'+(on?" primary":"")+'" type="button" data-pick="'+m+'">'+(on?"Selezionato":"Scegli")+'</button>'+(m==="shuttle"?'':'<a class="btn sm" target="_blank" rel="noopener" href="'+E(gUrl(a,b,m))+'">Google Maps</a><a class="btn sm" target="_blank" rel="noopener" href="'+E(aUrl(a,b,m))+'">Apple Maps</a>')+'</div></div>'}).join("")+
    '<div class="xs" style="justify-content:space-between">'+(cur?'<button class="btn sm" type="button" data-pick="">Ripristina consigliato</button>':'<span></span>')+'<button class="btn sm" type="button" data-close="1">Chiudi</button></div></div>';
    ov.querySelector("[data-close]").onclick=close;
    ov.querySelectorAll("[data-pick]").forEach(bt=>bt.onclick=()=>{const m=bt.dataset.pick;if(m)tr.xf[key]=m;else delete tr.xf[key];try{save()}catch(e){}
      try{if(window.__LDR&&window.__LDR.clear)window.__LDR.clear()}catch(e){}
      close();try{renderAll()}catch(e){try{renderDay()}catch(_){}}try{if(typeof renderTrasp==="function")renderTrasp()}catch(e){}})};
  draw();
  ms.forEach(m=>live(a,b,m).then(r=>{if(r&&ov.isConnected){R[m]={min:r.min,km:r.km,live:true,steps:r.steps};draw()}}))}
const P=s=>{const v=(s||"").split(",");return{lat:+v[0],lon:+v[1]}};
document.addEventListener("click",e=>{const b=e.target.closest("[data-xf]");if(!b)return;e.preventDefault();open(P(b.dataset.a),P(b.dataset.b),b.dataset.an,b.dataset.bn)});

/* Percorso totale del giorno sui navigatori, dalla posizione attuale */
function dayRoute(d){css();const tr=trip();
  const pl=tr.places.filter(p=>onDay(p,d)&&p.lat!=null&&p.lon!=null).sort((a,b)=>(a.t??99999)-(b.t??99999));
  const hot=(()=>{try{const h=hotelAt(tr,d);return h&&h.lat!=null?{lat:+h.lat,lon:+h.lon,name:h.name||"Hotel"}:null}catch(e){return null}})();
  const ov=document.createElement("div");ov.id="xfo";document.body.appendChild(ov);ov.addEventListener("click",e=>{if(e.target===ov)ov.remove()});
  let mode="mix",back=false,LG=null;
  const url=(app)=>{const st=pl.map(p=>({lat:p.lat,lon:p.lon}));if(back&&hot)st.push(hot);if(!st.length)return"";
    const ll=p=>p.lat+","+p.lon,dest=st[st.length-1],via=st.slice(0,-1);
    if(app==="g"){const tm={walk:"walking",pt:"transit",car:"driving"}[mode];
      if(mode==="pt")return"https://www.google.com/maps/dir/?api=1&destination="+ll(st[0])+"&travelmode=transit";
      return"https://www.google.com/maps/dir/?api=1&destination="+ll(dest)+(via.length?"&waypoints="+via.slice(0,9).map(ll).join("%7C"):"")+"&travelmode="+tm}
    const fl={walk:"w",pt:"r",car:"d"}[mode],ds=mode==="pt"?[st[0]]:st;
    return"https://maps.apple.com/?daddr="+ds.map(ll).join("+to:")+"&dirflg="+fl};
  const calc=async()=>{const st=pl.slice();if(back&&hot)st.push({lat:hot.lat,lon:hot.lon,name:hot.name});LG=[];let prev=hot&&pl.length?hot:null;
    for(let i=0;i<st.length;i++){const b=st[i];let o=null;try{if(prev)o=await legOpts(prev,b,{car:typeof carAtDest==="function"?carAtDest(tr):false})}catch(e){}
      LG.push({from:i===0?null:prev,to:b,o,first:i===0});prev=b}
    if(ov.isConnected)draw()};
  const legHtml=()=>{if(!LG)return'<small>Calcolo le tratte…</small>';return LG.map((l,i)=>{const m=l.o?l.o.best.m:"pt",mm={walk:"walk",car:"car",taxi:"car",pt:"pt",train:"pt",shuttle:"car"}[m],t=l.o?fm(l.o.best.min):"";
    const lab=(l.first?"Dalla tua posizione":E(l.from.name||"Tappa"))+" → "+E(l.to.name||"Tappa");
    const g=l.first?"https://www.google.com/maps/dir/?api=1&destination="+l.to.lat+","+l.to.lon+"&travelmode="+GM[m||"pt"]:gUrl(l.from,l.to,m),
      a=l.first?"https://maps.apple.com/?daddr="+l.to.lat+","+l.to.lon+"&dirflg="+AM[m||"pt"]:aUrl(l.from,l.to,m);
    return'<div class="xr"><div class="xh"><span>'+IC[m]+'</span><span style="font-weight:500">'+lab+'</span><span class="t">'+t+'</span></div><div class="xs"><small>'+MN[m]+(l.first?" · tempo stimato dall'hotel":"")+'</small>'+(m==="shuttle"?'':'<a class="btn sm" target="_blank" rel="noopener" href="'+E(g)+'">Google Maps</a><a class="btn sm" target="_blank" rel="noopener" href="'+E(a)+'">Apple Maps</a>')+'</div></div>'}).join("")};
  const draw=()=>{const n=pl.length;ov.innerHTML='<div class="xm"><h3>Percorso del giorno</h3><small>'+(n?n+(n===1?" tappa":" tappe")+" in ordine di orario · si parte dalla tua posizione attuale":"Nessun luogo con posizione in questo giorno.")+'</small>'+
    '<div class="xs">'+[["mix","🧭 Tutte le tratte"],["walk","🚶 Tutto a piedi"],["pt","🚌 Mezzi"],["car","🚗 Auto"]].map(m=>'<button class="btn sm'+(mode===m[0]?" primary":"")+'" type="button" data-m="'+m[0]+'">'+m[1]+'</button>').join("")+'</div>'+
    (hot?'<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" id="xdb"'+(back?" checked":"")+'> Torna in hotel alla fine</label>':"")+
    (mode==="mix"?'<small>Ogni tratta usa il mezzo consigliato (o quello che hai scelto con «Cambia mezzo»). I navigatori non mescolano i mezzi in un solo percorso: apri le tratte una alla volta.</small>'+legHtml():'')+(mode==="pt"?'<small>Con i mezzi pubblici i navigatori non gestiscono più tappe: si apre il percorso verso la prima.</small>':'')+
    (n&&mode!=="mix"?'<div class="xs"><a class="btn sm primary" target="_blank" rel="noopener" href="'+E(url("g"))+'">Apri in Google Maps</a><a class="btn sm" target="_blank" rel="noopener" href="'+E(url("a"))+'">Apri in Apple Maps</a></div>':'')+
    '<div class="xs" style="justify-content:flex-end"><button class="btn sm" type="button" data-close="1">Chiudi</button></div></div>';
    ov.querySelector("[data-close]").onclick=()=>ov.remove();
    ov.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{mode=b.dataset.m;draw()});const c=ov.querySelector("#xdb");if(c)c.onchange=()=>{back=c.checked;LG=null;draw();calc()}};
  draw();calc()}
window.openDayRoute=dayRoute;
document.addEventListener("click",e=>{const b=e.target.closest("[data-dayroute]");if(b){e.preventDefault();dayRoute(b.dataset.dayroute)}});
window.openTransfer=open;
})();
