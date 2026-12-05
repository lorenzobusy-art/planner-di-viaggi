"use strict";
/* ===== ricerca limitata alla città/provincia del viaggio selezionato =====
   Con un viaggio che ha una destinazione («A» / «Destinazione»), la barra di ricerca
   cerca solo dentro la provincia (o il dipartimento/contea) di quella destinazione,
   allargata quanto basta per comprendere hotel e luoghi già nel viaggio vicini alla città.
   Dal menu dei risultati si può passare a «Cerca ovunque» per la singola ricerca. */
(function(){
const AREA={},AREA_P={};
let SCOPE_ALL=false,SCOPE_Q="";
const ll=x=>x&&x.lat!=null&&x.lon!=null&&isFinite(+x.lat)&&isFinite(+x.lon);
const inB=(B,lat,lon)=>!!B&&lat<=B.north&&lat>=B.south&&(B.west<=B.east?(lon>=B.west&&lon<=B.east):(lon>=B.west||lon<=B.east));
const bj=b=>{if(!b)return null;const j=typeof b.toJSON==="function"?b.toJSON():b;return(j&&isFinite(j.north))?{north:+j.north,south:+j.south,east:+j.east,west:+j.west}:null};
const grow=(B,lat,lon)=>{B.north=Math.max(B.north,lat);B.south=Math.min(B.south,lat);B.east=Math.max(B.east,lon);B.west=Math.min(B.west,lon)};
const pad=(B,k)=>{const dl=(B.north-B.south)*k,dg=(B.east-B.west)*k;return{north:B.north+dl,south:B.south-dl,east:B.east+dg,west:B.west-dg}};
const box=(c,km)=>{const dl=km/111,dg=km/(111*Math.max(.2,Math.cos(c.lat*Math.PI/180)));return{north:c.lat+dl,south:c.lat-dl,east:c.lon+dg,west:c.lon-dg}};
/* punti del viaggio che devono restare dentro l'area (hotel e luoghi vicini alla destinazione) */
function tripPts(t){const b=t.book||{};return[b.hotel].concat(b.hotels||[]).concat(t.places||[]).filter(ll).map(p=>({lat:+p.lat,lon:+p.lon}))}
function keyOf(t){return(t.id||"")+"|"+(t.to||"").trim().toLowerCase()+"|"+tripPts(t).map(p=>p.lat.toFixed(2)+","+p.lon.toFixed(2)).join(";")}
async function compute(t){
  const to=(t.to||"").trim(),P=tripPts(t);
  if(!to&&!P.length)return null;
  let name="",B=null,c=null;
  if(window.G&&G.ok()){
    try{await G.load();const{Geocoder}=await google.maps.importLibrary("geocoding");const gc=new Geocoder();
      const r0=to?(await gc.geocode({address:to,language:"it"})).results[0]:(await gc.geocode({location:{lat:P[0].lat,lng:P[0].lon},language:"it"})).results[0];
      if(r0){const loc=r0.geometry.location;c={lat:loc.lat(),lon:loc.lng()};
        const comps=r0.address_components||[],has=ty=>comps.find(x=>(x.types||[]).includes(ty));
        const tys=r0.types||[],isProv=tys.includes("administrative_area_level_2")||tys.includes("administrative_area_level_1")||tys.includes("country");
        const city=has("locality")||has("postal_town")||has("administrative_area_level_3"),prov=has("administrative_area_level_2"),country=has("country");
        if(isProv&&to){B=bj(r0.geometry.bounds||r0.geometry.viewport);name=r0.address_components[0].long_name}
        else{
          if(prov){try{const r1=(await gc.geocode({address:prov.long_name+(country?", "+country.long_name:""),language:"it"})).results.find(x=>(x.types||[]).includes("administrative_area_level_2"));
            if(r1)B=bj(r1.geometry.bounds||r1.geometry.viewport)}catch(e){}}
          const cb=bj(r0.geometry.bounds||r0.geometry.viewport);
          if(B&&cb){grow(B,cb.north,cb.east);grow(B,cb.south,cb.west)}
          if(!B&&cb)B=pad(cb,1.2);
          {const cn=city?city.long_name:(to||r0.address_components[0].long_name);name=cn+(B&&prov&&prov.long_name.toLowerCase()!==cn.toLowerCase()?" · "+prov.long_name:"")}}}}
    catch(e){}}
  if(!c&&to&&typeof geo==="function"){try{c=await geo(to)}catch(e){}}
  if(!c&&P.length)c={lat:P.reduce((a,p)=>a+p.lat,0)/P.length,lon:P.reduce((a,p)=>a+p.lon,0)/P.length};
  if(!c)return null;
  if(!B){B=box(c,30);name=name||to||"zona del viaggio"}
  /* l'hotel e i luoghi del viaggio entro 80 km dalla destinazione restano sempre cercabili */
  P.forEach(p=>{if(hav(c.lat,c.lon,p.lat,p.lon)<=80)grow(B,p.lat,p.lon)});
  B=pad(B,.03);
  return{b:B,c,name}}
window.tripArea=function(t){t=t||trip();if(!t)return Promise.resolve(null);const k=keyOf(t);
  if(k in AREA)return Promise.resolve(AREA[k]);
  if(!AREA_P[k])AREA_P[k]=compute(t).then(a=>{AREA[k]=a;delete AREA_P[k];return a},()=>{delete AREA_P[k];return null});
  return AREA_P[k]};
window.tripAreaNow=t=>{t=t||trip();const k=keyOf(t);return k in AREA?AREA[k]:undefined};
const scoped=()=>!SCOPE_ALL&&!!tripAreaNow();
/* ricerca Google nella barra principale */
gRun=function(v){clearTimeout(gS.t);if(!window.G||!G.ok()||v.length<2){gS.res=null;return}
  gS.t=setTimeout(async()=>{gS.q=v;gS.busy=true;gS.err="";renderDrop();
    try{const a=SCOPE_ALL?null:await tripArea();const c=(typeof LM!=="undefined"&&LM)?LM.getCenter():null;
      const r=await G.text(v,a?{max:8,bounds:a.b}:{max:6,lat:c?c.lat():null,lon:c?c.lng():null});
      gS.res=r.map(x=>({name:x.name,sub:x.addr,lat:x.lat,lon:x.lon,cat:G.cat(x.types),desc:"",cost:0}));
      if(!gS.res.length)gS.err=a?"Nessun risultato in "+a.name+". Prova «Cerca ovunque».":"Nessun risultato su Google."}
    catch(e){gS.res=null;gS.err=e&&e.code==="auth"?"Chiave Google non valida o API non abilitate.":"Ricerca Google non riuscita."}
    gS.busy=false;if(q.value.trim()===v)renderDrop()},350)};
/* ricerca «Cerca luogo» (Google o, senza chiave, OpenStreetMap) */
{const _os=oSearch;oSearch=async function(v){
  const a=SCOPE_ALL?null:await tripArea();if(!a)return _os(v);
  if(window.G&&G.ok()){try{return(await G.text(v,{max:6,bounds:a.b})).map(x=>({name:x.name,sub:x.addr,lat:x.lat,lon:x.lon,cat:G.cat(x.types),desc:"",cost:0}))}catch(e){}}
  const B=a.b,r=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=it&bounded=1&viewbox="+B.west+","+B.north+","+B.east+","+B.south+"&q="+encodeURIComponent(v));
  if(!r.ok)throw new Error("net");
  return(await r.json()).map(x=>({name:x.name||x.display_name.split(",")[0],sub:x.display_name,lat:+x.lat,lon:+x.lon,cat:ocat(x),desc:"",cost:0}))}}
/* elenco risultati: con l'area attiva mostra solo ciò che sta dentro */
renderDrop=function(){
  const v=q.value.trim();if(!v){closeDrop();return}
  if(SCOPE_Q&&SCOPE_Q!==v&&!v.startsWith(SCOPE_Q)){SCOPE_ALL=false;SCOPE_Q=""}
  const A=SCOPE_ALL?null:tripAreaNow(),B=A&&A.b;
  if(!SCOPE_ALL&&tripAreaNow()===undefined)tripArea().then(()=>{if(q.value.trim()===v&&!drop.hidden)renderDrop()});
  const k=norm(v);items=[];let h="";
  const sec=t=>{h+='<h4>'+t+'</h4>'};
  const add=(it,main,sub,go)=>{const i=items.push(it)-1;h+='<button type="button" class="ritem" data-i="'+i+'"><span class="t"><b>'+esc(main)+'</b><span>'+esc(sub)+'</span></span><span class="go">'+go+'</span></button>'};
  const t=trip(),cur0=tripAreaNow();
  if(cur0)add({type:"scope"},SCOPE_ALL?"Sto cercando ovunque":"Cerco solo in "+cur0.name,SCOPE_ALL?"Tocca per tornare a cercare solo nella zona di «"+t.name+"»":"Zona del viaggio «"+t.name+"». Tocca per cercare ovunque",SCOPE_ALL?"Solo zona":"Cerca ovunque");
  const saved=t.places.filter(p=>norm(p.name+" "+(p.sub||"")+" "+(p.note||"")).includes(k)).slice(0,4);
  const cur=CITIES.filter(c=>c.k.includes(k)&&(!B||inB(B,c.lat,c.lon))).sort((a,b)=>(norm(a.name).startsWith(k)?0:1)-(norm(b.name).startsWith(k)?0:1)).slice(0,5);
  const curNames=new Set(cur.map(c=>norm(c.name)));
  let big=[];if(BIG.length&&k.length>=2){const pre=[],inc=[];for(const c of BIG){if(curNames.has(c.k))continue;if(B&&!inB(B,c.lat,c.lon))continue;if(c.k.startsWith(k)){pre.push(c);if(pre.length>=6)break}else if(inc.length<6&&c.k.includes(k))inc.push(c)}big=pre.concat(inc).slice(0,6)}
  if(saved.length){sec("Nel viaggio");saved.forEach(p=>add({type:"saved",id:p.id},p.name,p.sub||(CATS[p.cat]||CATS.altro).n,"Mostra"))}
  if(gS.q===v&&gS.res&&gS.res.length){sec(B?"Google Maps · "+esc(A.name):"Google Maps");gS.res.forEach(r=>add({type:"g",...r},r.name,r.sub,"Aggiungi"))}
  else if(gS.busy&&gS.q===v)h+='<div class="empty"><span class="spin">'+ic("load")+'</span> Google sta cercando…</div>';
  else if(gS.err&&gS.q===v)h+='<div class="empty">'+esc(gS.err)+'</div>';
  if(cur.length){sec("Destinazioni");cur.forEach(c=>add({type:"city",...c},c.name,c.sub,"Aggiungi"))}
  if(big.length){sec(B?"Città e paesi della zona":"Città nel mondo");big.forEach(c=>add({type:"city",name:c.name,sub:cname(c.cc),lat:c.lat,lon:c.lon},c.name,cname(c.cc)+" · "+(c.pop>=1e6?(c.pop/1e6).toFixed(1).replace(".",",")+" mln":Math.round(c.pop/1000)+" mila")+" ab.","Aggiungi"))}
  if(aiState.q===v&&aiState.res&&aiState.res.length){sec("Risultati");aiState.res.forEach(r=>add({type:"ai",...r},r.name,(r.sub||"")+(r.desc?" · "+r.desc:""),"Aggiungi"))}
  sec("Cerca ovunque");
  if(aiState.busy)h+='<div class="empty"><span class="spin">'+ic("load")+'</span> Cerco…</div>';
  else if(aiState.err&&aiState.q===v)h+='<div class="empty">'+esc(aiState.err)+'</div>';
  if(sampleFn)add({type:"ask"},"Cerca luogo: «"+v+"»"+(B?" in "+A.name:""),"Luoghi reali, ristoranti, hotel, monumenti con coordinate","Cerca");
  const gq=B&&A?v+" "+A.name.split(" · ")[0]:v;
  add({type:"link",href:gmapsQ(gq)},"Google Maps: «"+gq+"»","Si apre in una nuova scheda","Apri");
  add({type:"link",href:tripadv(gq)},"Tripadvisor: «"+gq+"»","Hotel, ristoranti, attrazioni","Apri");
  drop.innerHTML=h;drop.hidden=false;
  const sel=actIdx>=0?drop.querySelector('[data-i="'+actIdx+'"]'):null;if(sel)sel.classList.add("act")};
{const _pi=pickItem;pickItem=function(it){
  if(it&&it.type==="scope"){SCOPE_ALL=!SCOPE_ALL;SCOPE_Q=SCOPE_ALL?q.value.trim():"";gS.res=null;gS.q="";aiState.res=null;aiState.err="";gRun(q.value.trim());renderDrop();q.focus();return}
  return _pi(it)}}
/* cambio di viaggio: azzera la ricerca ovunque e prepara l'area */
$("#tripSel").addEventListener("change",()=>{SCOPE_ALL=false;SCOPE_Q="";gS.res=null;gS.q="";setTimeout(()=>tripArea(),0)});
setTimeout(()=>{try{tripArea()}catch(e){}},1200);
})();
