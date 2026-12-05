"use strict";
/* ===== «Dove mangiare»: tipologia, pasto e zona in cui sei a quell'ora ===== */
(function(){
const TYPES=[["any","Qualsiasi"],["local","Tipica del posto"],["pizza","Pizza"],["fish","Pesce"],["meat","Carne e griglia"],["asia","Asiatica"],["veg","Vegetariana"],["fast","Veloce"],["bar","Bar e panini"]];
const FIL={
 any:['["amenity"~"restaurant|fast_food"]'],
 local:['["amenity"="restaurant"]["cuisine"~"regional|local|traditional|italian|french|spanish|portuguese|german|greek|bistro|brasserie|mediterranean"]'],
 pizza:['["amenity"~"restaurant|fast_food"]["cuisine"~"pizza"]'],
 fish:['["amenity"="restaurant"]["cuisine"~"fish|seafood"]'],
 meat:['["amenity"~"restaurant|fast_food"]["cuisine"~"steak|grill|barbecue|bbq|burger"]'],
 asia:['["amenity"~"restaurant|fast_food"]["cuisine"~"chinese|japanese|thai|indian|vietnamese|korean|asian|sushi|ramen"]'],
 veg:['["amenity"~"restaurant|cafe|fast_food"]["diet:vegetarian"~"yes|only"]','["amenity"~"restaurant|cafe|fast_food"]["cuisine"~"vegetarian|vegan"]'],
 fast:['["amenity"="fast_food"]','["amenity"~"restaurant|fast_food"]["cuisine"~"sandwich|kebab|burger"]'],
 bar:['["amenity"~"cafe|bar"]','["shop"="bakery"]["name"]']};
const HOSTS=["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter"];
async function ov(q){
  const body="data="+encodeURIComponent("[out:json][timeout:25];("+q+");out center 250;");
  const j=await Promise.any(HOSTS.map(async h=>{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);
    try{const r=await fetch(h,{method:"POST",body,signal:ac.signal});if(!r.ok)throw new Error("net");return await r.json()}finally{clearTimeout(to)}})).catch(()=>{throw new Error("net")});
  return j.elements||[]}
function ctx(t,d,mt){
  const all=t.places.filter(p=>onDay(p,d)&&p.cat!=="cibo").sort((a,b)=>(a.t??99999)-(b.t??99999));
  let before=null,after=null;
  if(all.some(p=>p.t!=null)){all.forEach(p=>{if(p.t!=null&&p.t<=mt)before=p;else if(!after&&(p.t==null||p.t>mt))after=p})}
  else if(all.length){const i=Math.floor((all.length-1)/2);before=all[i];after=all[i+1]||null}
  const hot=hPt(hotelAt(t,d));
  let c=before||hot||after,nm=before?before.name:hot?"l'hotel":after?after.name:"";
  if(!c&&t.places.length){c={lat:t.places.reduce((a,x)=>a+x.lat,0)/t.places.length,lon:t.places.reduce((a,x)=>a+x.lon,0)/t.places.length};nm="il centro del viaggio"}
  return{c,nm,next:after&&c&&after!==before?after:null}}
async function findOv(type,c,next){
  const q=r=>FIL[type].map(f=>"nwr"+f+'["name"](around:'+r+","+c.lat+","+c.lon+");").join("");
  let els=await ov(q(1200));
  if(els.filter(e=>e.tags&&e.tags.name).length<4)els=await ov(q(3500));
  const seen=new Set();
  return els.filter(e=>e.tags&&e.tags.name&&(e.lat||e.center)&&e.tags.opening_hours!=="off").map(e=>{const ll=e.center||e,t=e.tags,d=hav(c.lat,c.lon,ll.lat,ll.lon),dn=next?hav(next.lat,next.lon,ll.lat,ll.lon):0;
    const b=(t.website||t["contact:website"]?.12:0)+(t.phone?.05:0)+(t.opening_hours?.12:0)+(t.wikidata?.3:0)+(t.cuisine?.05:0);
    return{name:t.name,lat:ll.lat,lon:ll.lon,cat:"cibo",d,s:d+0.35*dn-b,cui:(t.cuisine||"").replace(/;/g,", ").replace(/_/g," "),oh:t.opening_hours||"",sub:[t["addr:street"]&&(t["addr:street"]+(t["addr:housenumber"]?" "+t["addr:housenumber"]:"")),t["addr:city"]].filter(Boolean).join(", ")}})
   .sort((a,b)=>a.s-b.s).filter(x=>{const n=x.name.toLowerCase();if(seen.has(n))return false;seen.add(n);return true}).slice(0,6)}
const NQ={any:["ristorante","restaurant"],local:["trattoria","restaurant"],pizza:["pizzeria"],fish:["seafood restaurant","fish restaurant"],meat:["steakhouse","grill restaurant"],asia:["asian restaurant","sushi"],veg:["vegetarian restaurant"],fast:["fast food","burger"],bar:["cafe","bakery"]};
async function findNom(type,c,next){
  const dl=.034,dg=.034/Math.cos(c.lat*Math.PI/180),vb=[c.lon-dg,c.lat+dl,c.lon+dg,c.lat-dl].join(",");
  const L=await Promise.all(NQ[type].map(async q=>{const r=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=25&bounded=1&extratags=1&addressdetails=1&accept-language=it&viewbox="+vb+"&q="+encodeURIComponent(q));if(!r.ok)throw new Error("net");return r.json()}));
  const seen=new Set();
  return L.flat().filter(x=>/^(amenity|shop)$/.test(x.category)).map(x=>{const t=x.extratags||{},d=hav(c.lat,c.lon,+x.lat,+x.lon),dn=next?hav(next.lat,next.lon,+x.lat,+x.lon):0,a=x.address||{};
    const b=(t.website||t["contact:website"]?.12:0)+(t.opening_hours?.12:0)+(t.cuisine?.05:0);
    return{name:x.name||x.display_name.split(",")[0],lat:+x.lat,lon:+x.lon,cat:"cibo",d,s:d+0.35*dn-b,cui:(t.cuisine||"").replace(/;/g,", ").replace(/_/g," "),oh:t.opening_hours||"",sub:[a.road&&(a.road+(a.house_number?" "+a.house_number:"")),a.city||a.town||a.village].filter(Boolean).join(", ")}})
   .sort((a,b)=>a.s-b.s).filter(x=>{const n=x.name.toLowerCase();if(seen.has(n))return false;seen.add(n);return true}).slice(0,6)}
async function findG(type,c,next){
  const r=await G.text(NQ[type][0],{max:20,lat:c.lat,lon:c.lon,radius:1800,type:type==="bar"?"cafe":"restaurant",strict:false});
  const seen=new Set();
  return r.map(x=>{const d=hav(c.lat,c.lon,x.lat,x.lon),dn=next?hav(next.lat,next.lon,x.lat,x.lon):0,b=x.rating?(x.rating-3.5)*0.25*Math.min(1,Math.log10(x.n+1)/3):0;
    return{name:x.name,lat:x.lat,lon:x.lon,cat:"cibo",d,s:d+0.35*dn-b,cui:x.rating?String(x.rating).replace(".",",")+"★ · "+x.n.toLocaleString("it-IT")+" recensioni":"",oh:"",sub:x.addr}})
   .filter(x=>x.d<4).sort((a,b)=>a.s-b.s).filter(x=>{const n=x.name.toLowerCase();if(seen.has(n))return false;seen.add(n);return true}).slice(0,6)}
async function find(type,c,next){
  if(window.G&&G.ok()){try{const r=await findG(type,c,next);if(r.length)return r}catch(e){}}
  const fx=f=>f().then(r=>{if(!r.length)throw new Error("empty");return r});
  try{return await Promise.any([fx(()=>findOv(type,c,next)),fx(()=>findNom(type,c,next))])}
  catch(e){if(e.errors&&e.errors.some(x=>x.message==="empty")&&!e.errors.some(x=>x.message==="net"&&false))return[];throw new Error("net")}}
window.mealDlg=function(d){
  const t=ens(trip());if(!d||!/^\d/.test(d)||!t.start){toast("Scegli prima un giorno del viaggio");return}
  let meal="pranzo",res=[],cur=null;
  const dt=new Date(d+"T12:00:00").toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});
  modal('<h3>Dove mangiare</h3><p class="hint" id="mh">'+esc(dt)+'. Scegli il pasto e che cosa hai voglia di mangiare: cerco vicino a dove sarai a quell\'ora.</p>'+
   '<div class="lk" id="mm"><button class="btn primary" type="button" data-m="pranzo">Pranzo</button><button class="btn" type="button" data-m="cena">Cena</button></div>'+
   '<div class="lk" id="mty" style="margin-top:8px">'+TYPES.map(x=>'<button class="btn sm" type="button" data-t="'+x[0]+'">'+x[1]+'</button>').join("")+'</div>'+
   '<div id="mr" style="margin-top:12px"></div><div class="mfoot"><button class="btn primary" id="mx" type="button">Chiudi</button></div>');
  $("#mx").onclick=closeLayer;
  $("#mm").onclick=e=>{const b=e.target.closest("button");if(!b)return;meal=b.dataset.m;$("#mm").querySelectorAll("button").forEach(x=>x.classList.toggle("primary",x===b))};
  $("#mty").onclick=async e=>{const b=e.target.closest("button");if(!b)return;const ty=b.dataset.t,mt=meal==="cena"?1200:780,x=ctx(t,d,mt);
    $("#mty").querySelectorAll("button").forEach(y=>y.classList.toggle("primary",y===b));
    if(!x.c){$("#mr").innerHTML='<p class="hint">Aggiungi prima un hotel o un luogo in questo giorno, così so dove cercare.</p>';return}
    cur={d,mt,meal};$("#mr").innerHTML='<p class="hint">Cerco vicino a <b>'+esc(x.nm)+"</b> ("+(meal==="cena"?"cena":"pranzo")+" alle "+hm(mt)+")…</p>";
    let r;try{r=await find(ty,x.c,x.next)}catch(er){$("#mr").innerHTML='<p class="hint">Ricerca non riuscita (rete lenta). Riprova tra un attimo.</p>';return}
    res=r;
    $("#mr").innerHTML='<p class="hint">Vicino a <b>'+esc(x.nm)+"</b>"+(x.next?", verso "+esc(x.next.name):"")+".</p>"+(r.length?r.map((p,i)=>'<div class="sitem" style="--c:'+CATS.cibo.c+'"><span class="cd"></span><div><b>'+esc(p.name)+'</b><span>a '+kmTxt(p.d)+(p.cui?" · "+esc(p.cui):"")+(p.oh?" · "+esc(p.oh.slice(0,48)):"")+(p.sub?" · "+esc(p.sub):"")+'</span></div><div class="ac"><button class="btn sm primary" type="button" data-add="'+i+'">Aggiungi</button></div></div>').join(""):'<p class="hint">Nessun locale di questo tipo qui vicino. Prova un\'altra tipologia.</p>')};
  $("#mr").onclick=e=>{const b=e.target.closest("[data-add]");if(!b||!cur)return;const s=res[+b.dataset.add];if(!s)return;
    const tr=ens(trip());tr.places=tr.places.filter(p=>!(p.date===cur.d&&p.meal===cur.meal&&p.auto));
    const p=mkPlace(s,{date:cur.d,t:cur.mt,dur:60,meal:cur.meal,note:"Scelto da te",auto:false});tr.places.push(p);
    save();closeLayer();flt.day=cur.d;renderCal();renderList();renderPins();setTimeout(()=>renderProg(),0);toast(s.name+" aggiunto al "+cur.meal)}};
{const _r=runSuggest;runSuggest=function(k){if(k==="mangiare"&&/^\d/.test(flt.day||"")&&trip().start)return mealDlg(flt.day);return _r.apply(this,arguments)}}
})();
