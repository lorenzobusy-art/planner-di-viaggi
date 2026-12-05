/* visita: dentro o da fuori, durata, prenotazione; giro a piedi */
(function(){
const MUS=/museum|art_gallery|aquarium|zoo|amusement_park|theme_park|castle|palace|library/,REL=/church|cathedral|place_of_worship|synagogue|mosque|temple|abbey|basilica/,PARK=/park|garden/,OUT=/monument|landmark|historical_landmark|plaza|town_square|bridge|fountain|statue|stadium|tourist_attraction|arch|tower|point_of_interest/;
const fm=m=>m>=60?(Math.floor(m/60)+" h"+(m%60?" "+m%60:"")):m+" min";
/* proposta per un luogo, ricavata dai dati Google (tipo del luogo, numero di recensioni, recensioni) */
window.visitDefault=function(p){const v=(typeof infoOf==="function"&&infoOf(p))||{},ty=v.ty||(v.tys||[]).join(" ");
  let mode="out",inMin=60,outMin=15,tix=!!v.bk;
  if(/amusement_park|theme_park/.test(ty)){mode="in";inMin=540;tix=true}
  else if(MUS.test(ty)){mode="in";inMin=/museum|art_gallery/.test(ty)?(v.n>40000?180:v.n>10000?120:90):/castle|palace/.test(ty)?120:90;outMin=15;tix=tix||/museum|castle|palace|aquarium|zoo/.test(ty)}
  else if(REL.test(ty)){mode="in";inMin=40;outMin=10}
  else if(PARK.test(ty)&&!/amusement/.test(ty)){mode="in";inMin=60;outMin=0}
  else if(/natura/.test(p.cat||"")){mode="in";inMin=60;outMin=0}
  else{mode="out";inMin=60;outMin=15}
  return{mode,inMin,outMin,tix}};
window.visitTxt=function(p){const d=visitDefault(p);return d};
window.fmDur=fm;
/* alterna dentro/fuori su un luogo gia' nel programma e sposta gli orari dei successivi */
function toggleVisit(id){const t=trip(),p=t.places.find(x=>x.id===id);if(!p)return;const d=visitDefault(p),cur=p.visit||d.mode,nx=cur==="in"?"out":"in",
  nd=nx==="in"?d.inMin:d.outMin,od=durOf(p);p.visit=nx;p.dur=nd;
  if(p.date&&p.t!=null){t.places.filter(q=>q!==p&&onDay(q,p.date)&&q.t!=null&&q.t>p.t).forEach(q=>{q.t=Math.max(0,q.t+(nd-od))})}
  save();renderAll();try{renderDay()}catch(e){}toast((nx==="in"?"Entro: ":"Solo da fuori: ")+p.name+" · "+fm(nd))}

/* spostamenti con i mezzi dall'hotel e costo reale di un luogo lontano */
const TM={};
window.transitMin=async function(a,b){const k=[a.lat,a.lon,b.lat,b.lon].map(x=>(+x).toFixed(3)).join();if(k in TM)return TM[k];let m=null;
  try{if(window.G&&G.ok()){const g=await G.route(a,b,"TRANSIT");if(g&&g.min>0)m=Math.round(g.min)}}catch(e){}
  if(m==null){const km=hav(a.lat,a.lon,b.lat,b.lon)*1.3;m=Math.round(km<40?12+km/20*60:20+km/80*60)}return TM[k]=m};
window.prefetchTransit=async function(list,a){const L=list.filter(p=>p.tmin==null&&hav(a.lat,a.lon,p.lat,p.lon)>2.5);
  for(let i=0;i<L.length;i+=5)await Promise.all(L.slice(i,i+5).map(async p=>{p.tmin=await transitMin(a,p)}))};
window.isFar=p=>!!p.far||(p.tmin||0)>45;
window.costOf=p=>durOf(p)+15+(isFar(p)?2*(p.tmin||60):0);
window.farVerdict=p=>{if(!isFar(p))return"";const n=((infoOf(p)||{}).n)||0;return(n>=40000||(p.fame||0)>=8000)?"lontano ma da non perdere: vale il viaggio":"lontano: ti porta via mezza giornata"};
/* bottoni nella scheda del giorno */
{const _rd=renderDay;renderDay=function(){_rd();const el=document.getElementById("daycard"),t=trip();if(!el||el.hidden)return;
  el.querySelectorAll('[data-pd="edit"][data-id]').forEach(b=>{if(b.parentNode.querySelector(".vtg"))return;const p=t.places.find(x=>x.id===b.dataset.id);if(!p||p.cat==="cibo"||p.cat==="alloggio"||fullDay(p))return;
    const d=visitDefault(p),cur=p.visit||d.mode,dur=p.dur||(cur==="in"?d.inMin:d.outMin),tix=p.tix!=null?p.tix:d.tix;
    b.insertAdjacentHTML("afterend",' <button class="btn sm vtg" type="button" data-vis="'+p.id+'" title="Cambia tra entrare e vedere da fuori">'+(cur==="in"?"Entro":"Da fuori")+' · '+fm(dur)+'</button>'+(tix&&cur==="in"?' <span class="vtx" style="color:#b45309;font-weight:600;font-size:12px">🎟 meglio prenotare</span>':""))});
  if(!el._vk){el._vk=1;el.addEventListener("click",e=>{const b=e.target.closest("[data-vis]");if(b){toggleVisit(b.dataset.vis);return}const w=e.target.closest("[data-walk]");if(w)walkTour(w.dataset.walk)})}
  const d=flt.day;if(d&&/^\d/.test(d)){const outs=t.places.filter(p=>onDay(p,d)&&(p.visit==="out"));
    if(outs.length>=1&&!el.querySelector("[data-walk]")){const lk=el.querySelector(".lk");if(lk)lk.insertAdjacentHTML("beforeend",' <button class="btn sm" type="button" data-walk="'+d+'">'+ic("route")+'Giro a piedi</button>')}}}}
/* note sul viaggio: prenotazioni e giornate con tempo per passeggiare */
window.visitNotes=function(t){const out=[];
  (t.places||[]).filter(p=>p.date&&p.tix&&(p.visit||"in")==="in"&&p.cat!=="alloggio").forEach(p=>out.push({sev:"warn",text:"«"+p.name+"» ("+p.date.slice(8)+"/"+p.date.slice(5,7)+"): per entrare conviene prenotare il biglietto in anticipo."}));
  if(t.noroom&&t.noroom.length)out.push({sev:"info",text:"Non c'è stato posto per: "+t.noroom.map(x=>x.n+(x.w?" ("+x.w+(x.t?", "+fm(x.t)+" con i mezzi":"")+")":"")).join("; ")+". Togli qualche tappa o aggiungi un giorno se ci tieni."});
  try{const days=tripDays(t);days.forEach((d,i)=>{const pl=t.places.filter(p=>onDay(p,d));const o=pl.filter(p=>p.visit==="out");if(!o.length||!pl.length)return;
    const w=dayWindow(t,d,i,days.length),used=pl.reduce((a,p)=>a+durOf(p)+15,0),fr=w.e-w.s-used-(w.s<780&&w.e>840?70:0)-(w.e>1230?90:0);
    if(fr>=90&&!(pl.some(p=>fullDay(p))))out.push({sev:"info",text:d.slice(8)+"/"+d.slice(5,7)+": "+o.length+(o.length===1?" luogo visto":" luoghi visti")+" solo da fuori e circa "+fm(Math.round(fr/15)*15)+" liberi: ti propongo un giro a piedi?",act:["Proponi giro","walk:"+d]})})}catch(e){}
  return out};
/* giro a piedi: tappe da fuori + parchi vicini, in ordine, con tempi a piedi */
window.walkTour=async function(d){
  const t=trip(),pl=t.places.filter(p=>onDay(p,d)&&p.lat!=null);const stops=pl.filter(p=>p.visit==="out"||p.cat==="natura");
  if(!stops.length){toast("Segna prima qualche luogo come «Da fuori» in questo giorno");return}
  const hot=hPt(hotelAt(t,d))||stops[0];
  modal('<h3>Giro a piedi</h3><p class="hint" id="wtx">Cerco parchi e giardini lungo il percorso…</p><div id="wtl"></div><div class="mfoot"><button class="btn" id="wtx2" type="button">Chiudi</button></div>');
  $("#wtx2").onclick=closeLayer;
  const cen={lat:stops.reduce((a,p)=>a+p.lat,0)/stops.length,lon:stops.reduce((a,p)=>a+p.lon,0)/stops.length};
  let parks=[];try{if(window.G&&G.ok()){const have=new Set(pl.map(p=>nrm(p.name)));
    await G.load();const {Place}=await google.maps.importLibrary("places");
    const r=await Place.searchNearby({fields:["displayName","formattedAddress","location","rating","userRatingCount"],includedTypes:["park","garden"],locationRestriction:{center:{lat:cen.lat,lng:cen.lon},radius:1800},maxResultCount:15,language:"it"});
    parks=(r.places||[]).map(p=>({name:p.displayName||"",addr:p.formattedAddress||"",lat:p.location.lat(),lon:p.location.lng(),rating:p.rating||0,n:p.userRatingCount||0})).filter(x=>!have.has(nrm(x.name))&&x.rating>=4.2&&x.n>=800)}}catch(e){}
  const near=x=>Math.min(...stops.map(s=>hav(s.lat,s.lon,x.lat,x.lon))),pk=parks.filter(x=>near(x)<=.9).sort((a,b)=>(b.rating||0)-(a.rating||0)).slice(0,2).map(x=>({id:"pk"+x.name,name:x.name,lat:x.lat,lon:x.lon,cat:"natura",park:1,sub:x.addr||""}));
  const pts=orderPath([hot,...stops,...pk]).slice(1);let legs=[],tot=0,km=0,prev=hot;
  for(const p of pts){let m=null,k=null;try{const r=await G.route(prev,p,"WALK");if(r){m=r.min;k=r.km}}catch(e){}
    if(m==null){k=hav(prev.lat,prev.lon,p.lat,p.lon)*1.3;m=k/4.8*60}legs.push({p,m,k});tot+=m;km+=k;prev=p}
  const lnk="https://www.google.com/maps/dir/?api=1&travelmode=walking&origin="+hot.lat+","+hot.lon+"&destination="+pts[pts.length-1].lat+","+pts[pts.length-1].lon+(pts.length>1?"&waypoints="+pts.slice(0,-1).map(p=>p.lat+","+p.lon).join("%7C"):"");
  $("#wtx").innerHTML="Partenza dall'hotel, "+pts.length+" tappe: circa <b>"+fm(Math.round(tot))+"</b> a piedi ("+km.toFixed(1).replace(".",",")+" km), più il tempo per fermarsi."+(pk.length?" Ho aggiunto "+pk.length+(pk.length===1?" parco":" parchi")+" lungo la strada.":"");
  $("#wtl").innerHTML='<div class="sres">'+legs.map((l,i)=>'<div class="sitem" style="--c:'+(l.p.park?"#1f9d55":"#7a5af8")+'"><span class="cd"></span><div><b>'+(i+1)+". "+esc(l.p.name)+(l.p.park?" (parco: ci passi dentro)":"")+'</b><span>'+fm(Math.max(1,Math.round(l.m)))+" a piedi dalla tappa prima · "+l.k.toFixed(1).replace(".",",")+' km</span></div></div>').join("")+'</div>'+
    '<div class="mfoot"><a class="btn" target="_blank" rel="noopener" href="'+esc(lnk)+'">'+ic("ext")+'Apri in Google Maps</a>'+(pk.length?'<button class="btn primary" id="wtp" type="button">Aggiungi i parchi al giorno</button>':"")+'</div>';
  const b=$("#wtp");if(b)b.onclick=()=>{pk.forEach(x=>t.places.push({id:uid(),name:x.name,sub:x.sub,lat:x.lat,lon:x.lon,cat:"natura",desc:"Passeggiata nel parco",date:d,note:"Parco lungo il giro a piedi",done:false,fav:false,cost:0,auto:true,visit:"out",dur:20}));save();renderAll();closeLayer();toast("Parchi aggiunti al giorno")}};
})();
