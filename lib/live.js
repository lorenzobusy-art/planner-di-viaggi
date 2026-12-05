/* avvisi live: eventi/scioperi (avvisi.json), festivi (Nager.Date), orari di apertura (Google Places) */
(function(){
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
const DN=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
window.ALERTS=[];
window.loadAlerts=async function(){try{const r=await fetch("avvisi.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;const j=await r.json();ALERTS=j.items||[];window.ALERTS_UPD=j.updated||"";try{renderInsights()}catch(e){}}catch(e){}};
const pts=t=>[t.book&&t.book.hotel].concat((t.book&&t.book.hotels)||[]).concat(t.places||[]).filter(p=>p&&p.lat!=null&&p.lon!=null);
/* festivi */
const HOL=LS("gmHol")||{},CC=LS("gmCC")||{},HBUSY={};
function ccOf(t){const p=pts(t)[0];return p?CC[(+p.lat).toFixed(1)+","+(+p.lon).toFixed(1)]:null}
window.loadHol=async function(t){const p=pts(t)[0];if(!p||!t.start)return;const ck=(+p.lat).toFixed(1)+","+(+p.lon).toFixed(1);
  try{let cc=CC[ck];
    if(!cc){if(HBUSY[ck]||!(window.G&&G.ok()))return;HBUSY[ck]=1;let r;try{await G.load();r=await new google.maps.Geocoder().geocode({location:{lat:+p.lat,lng:+p.lon}})}finally{setTimeout(()=>{delete HBUSY[ck]},60000)}
      const comp=((r.results||[]).flatMap(x=>x.address_components||[])).find(c=>(c.types||[]).includes("country"));cc=comp&&comp.short_name;if(!cc)return;CC[ck]=cc;LS("gmCC",CC)}
    let ch=false;for(const y of new Set([t.start.slice(0,4),(t.end||t.start).slice(0,4)])){const k=cc+y;if(HOL[k])continue;
      const j=await fetch("https://date.nager.at/api/v3/PublicHolidays/"+y+"/"+cc).then(r=>r.ok?r.json():[]);
      HOL[k]=(j||[]).filter(h=>h.global!==false).map(h=>({d:h.date,n:h.localName||h.name}));ch=true}
    if(ch){LS("gmHol",HOL);try{renderInsights()}catch(e){}}}catch(e){}};
function holAlerts(t){const cc=ccOf(t);if(!cc||!t.start)return[];const out=[];
  (typeof tripDays==="function"?tripDays(t):[]).forEach(d=>{const h=(HOL[cc+d.slice(0,4)]||[]).find(x=>x.d===d);
    if(h)out.push({from:d,to:d,text:"Giorno festivo ("+h.n+"): orari ridotti o chiusure, più folla nei luoghi simbolici e possibili cerimonie.",holiday:1})});return out}
/* orari */
const HR=LS("gmHrs2")||{},hk=p=>(p.name||"").toLowerCase().slice(0,40)+"|"+(+p.lat).toFixed(3)+","+(+p.lon).toFixed(3);
window.hoursOf=async function(p){if(p.lat==null)return null;const k=hk(p);if(k in HR)return HR[k];if(!(window.G&&G.ok()))return null;
  try{await G.load();const {Place}=await google.maps.importLibrary("places");
    const r=await Place.searchByText({textQuery:p.name,fields:["displayName","regularOpeningHours","businessStatus","primaryType","types","reviews","editorialSummary","userRatingCount"],maxResultCount:1,locationBias:{center:{lat:+p.lat,lng:+p.lon},radius:400}});
    const g=r.places&&r.places[0];let v=null;
    if(g){if(g.businessStatus==="CLOSED_PERMANENTLY")v={all:1};else{const per=(g.regularOpeningHours&&g.regularOpeningHours.periods)||[];
      if(per.length){const open=new Set();per.forEach(x=>{if(x.open)open.add(x.open.day)});v=(per.length===1&&!per[0].close)?{c:[]}:{c:[0,1,2,3,4,5,6].filter(d=>!open.has(d))}}}}
    if(g){v=v||{};v.ty=g.primaryType||"";v.tys=(g.types||[]).slice(0,8);v.n=g.userRatingCount||0;
      const tx=((g.editorialSummary||"")+" "+(g.reviews||[]).map(x=>(x.text&&x.text.text)||x.text||"").join(" ")).toLowerCase();
      v.bk=/(book|reserv|réserv|prenot)\w*[^.]{0,40}(ahead|advance|online|before|early|ticket|billet|slot|à l.avance|avance|prima|anticip)|(ticket|billet|bigliett)\w*[^.]{0,40}(online|advance|ahead|avance|prima|book|prenot|reserv)|timed.(entry|ticket)|skip.the.line|entry slot|créneau|coupe-file/.test(tx)}
    HR[k]=v;LS("gmHrs2",HR);return v}catch(e){return null}};
window.infoOf=p=>p.lat==null?null:(HR[hk(p)]||null);
window.prefetchHours=async function(list){for(let i=0;i<list.length;i+=6)await Promise.all(list.slice(i,i+6).map(hoursOf))};
const wd=d=>new Date(d+"T12:00:00").getDay();
window.closedOn=(p,d)=>{if(p.lat==null)return false;const v=HR[hk(p)];return !!v&&(!!v.all||(!!v.c&&v.c.includes(wd(d))))};
/* avvisi del viaggio */
window.tripAlerts=function(t){if(!t||!t.start)return[];const e=t.end||t.start,P=pts(t);
  const out=ALERTS.filter(a=>a.to>=t.start&&a.from<=e&&P.some(p=>hav(a.lat,a.lon,p.lat,p.lon)<=(a.r||2)+40)).concat(holAlerts(t),t.alerts||[]);
  loadHol(t);return out.sort((a,b)=>a.from.localeCompare(b.from))};
window.alertHit=(p,d,t)=>p.lat==null?null:(tripAlerts(t).find(a=>a.avoid&&d>=a.from&&d<=a.to&&hav(a.lat,a.lon,p.lat,p.lon)<=(a.r||1))||null);
window.okDay=(p,d)=>{const t=trip();return !alertHit(p,d,t)&&!closedOn(p,d)};
window.liveBadge=function(p,t){const days=typeof tripDays==="function"?tripDays(t):[],o=[];
  days.forEach(d=>{if(alertHit(p,d,t))o.push(d.slice(8)+"/"+d.slice(5,7)+": zona con evento")});
  const v=HR[hk(p)];if(v&&v.all)o.push("chiuso definitivamente");
  else if(v&&v.c&&v.c.length){const w=new Set(days.map(wd)),c=v.c.filter(x=>w.has(x));if(c.length)o.push("chiuso "+c.map(i=>DN[i]).join("/"))}
  return o.join(" · ")};
/* avviso per i luoghi gia' in programma */
window.liveConflicts=function(t){const out=[],seen=new Set();
  (t.places||[]).filter(p=>p.date&&p.lat!=null).forEach(p=>{const E=p.end&&p.end>p.date?p.end:p.date;(typeof tripDays==="function"?tripDays(t):[]).filter(d=>d>=p.date&&d<=E).forEach(d=>{
    const a=alertHit(p,d,t);if(a&&!seen.has(p.id+d)){seen.add(p.id+d);out.push("«"+p.name+"» è previsto il "+d.slice(8)+"/"+d.slice(5,7)+" in una zona con evento: valuta di spostarlo.")}
    if(closedOn(p,d)&&!seen.has(p.id+"c"+d)){seen.add(p.id+"c"+d);out.push("«"+p.name+"» sembra chiuso il "+d.slice(8)+"/"+d.slice(5,7)+" ("+DN[wd(d)]+").")}});
    if(!(hk(p) in HR)&&!HBUSY[p.id]){HBUSY[p.id]=1;hoursOf(p).then(()=>{try{renderInsights()}catch(e){}})}});
  return out};
document.addEventListener("DOMContentLoaded",()=>{setTimeout(loadAlerts,600);setInterval(loadAlerts,20*60e3)});
if(document.readyState!=="loading")setTimeout(loadAlerts,600);
})();
