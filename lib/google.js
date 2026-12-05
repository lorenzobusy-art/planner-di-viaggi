"use strict";
/* ===== Google Maps Platform: caricamento, ricerca luoghi, geocoding, luoghi vicini ===== */
(function(){
const lg=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
const G=window.G={};
G.key=()=>(window.GMAPS_KEY||"").trim()||lg("gmKey").trim();
let loading=null;
G.load=()=>{
  if(window.google&&google.maps&&google.maps.importLibrary)return Promise.resolve();
  if(loading)return loading;
  const k=G.key();if(!k)return Promise.reject({code:"nokey"});
  loading=new Promise((ok,ko)=>{
    window.gm_authFailure=()=>{loading=null;G.bad=true;ko({code:"auth"});try{toast("Chiave Google non valida o API non abilitate")}catch(e){}};
    const s=document.createElement("script");
    window.__gmReady=()=>ok();
    s.src="https://maps.googleapis.com/maps/api/js?key="+encodeURIComponent(k)+"&v=weekly&loading=async&callback=__gmReady&language=it&region=IT&libraries=maps,places,marker";
    s.async=true;s.onerror=()=>{loading=null;ko({code:"net"})};document.head.appendChild(s)});
  return loading};
G.askKey=()=>{const k=prompt("Chiave API Google Maps (Maps JavaScript API + Places API New):",G.key());if(k===null)return;try{localStorage.setItem("gmKey",k.trim())}catch(e){}location.reload()};
G.ok=()=>!!G.key()&&!G.bad;
const FIELDS=["displayName","formattedAddress","location","types","primaryType","rating","userRatingCount"];
const norm=p=>({name:p.displayName||"",addr:p.formattedAddress||"",lat:+p.location.lat().toFixed(6),lon:+p.location.lng().toFixed(6),types:p.types||[],rating:p.rating||0,n:p.userRatingCount||0});
G.cat=t=>{const h=(...a)=>a.some(x=>t.includes(x));
  if(h("restaurant","cafe","bar","bakery","food","meal_takeaway","pizza_restaurant","ice_cream_shop"))return"cibo";
  if(h("lodging","hotel","guest_house","hostel","resort_hotel","bed_and_breakfast"))return"alloggio";
  if(h("park","natural_feature","beach","campground","national_park","hiking_area"))return"natura";
  if(h("museum","tourist_attraction","church","place_of_worship","art_gallery","historical_landmark","monument","castle"))return"cultura";
  if(h("airport","train_station","transit_station","bus_station","subway_station"))return"trasporti";
  return"altro"};
/* ricerca testuale (come la barra di Google Maps) */
G.text=async(q,o)=>{o=o||{};await G.load();const{Place}=await google.maps.importLibrary("places");
  const req={textQuery:q,fields:FIELDS,maxResultCount:o.max||6,language:"it"};
  if(o.bounds)req.locationRestriction=o.bounds;
  else if(o.lat!=null)req.locationBias={center:{lat:o.lat,lng:o.lon},radius:Math.min(50000,o.radius||50000)};
  if(o.type){req.includedType=o.type;req.useStrictTypeFiltering=!!o.strict}
  const{places}=await Place.searchByText(req);let out=(places||[]).map(norm);
  if(o.bounds){const B=o.bounds;out=out.filter(x=>x.lat<=B.north&&x.lat>=B.south&&(B.west<=B.east?(x.lon>=B.west&&x.lon<=B.east):(x.lon>=B.west||x.lon<=B.east)))}
  return out};
const GC={};
G.geo=async q=>{q=(q||"").trim();if(!q)return null;if(GC[q]!==undefined)return GC[q];
  const r=await G.text(q,{max:1});return GC[q]=r[0]?{lat:r[0].lat,lon:r[0].lon,name:r[0].name,addr:r[0].addr}:null};
/* luoghi vicini ordinati per popolarità */
const KT={vedere:["tourist_attraction","museum","historical_landmark","church","art_gallery","park","castle","monument"],mangiare:["restaurant"],dormire:["lodging"]};
G.nearby=async(k,lat,lon,rad,limit)=>{await G.load();const{Place}=await google.maps.importLibrary("places");
  const{places}=await Place.searchNearby({fields:FIELDS,locationRestriction:{center:{lat:+lat,lng:+lon},radius:Math.min(50000,rad||12000)},includedPrimaryTypes:KT[k],maxResultCount:20,rankPreference:"POPULARITY",language:"it"});
  const sc=x=>(x.rating||0)*Math.log10((x.n||0)+10);
  return(places||[]).map(norm).sort((a,b)=>sc(b)-sc(a)).slice(0,limit||6).map(x=>({name:x.name,sub:x.addr,lat:x.lat,lon:x.lon,cat:k==="mangiare"?"cibo":k==="dormire"?"alloggio":G.cat(x.types),s:sc(x),
    desc:(x.rating?String(x.rating).replace(".",",")+"★":"")+(x.n?" · "+x.n.toLocaleString("it-IT")+" recensioni":""),cost:0}))};

/* percorsi (Routes API): DRIVE, WALK, TRANSIT, BICYCLE */
const RT={};
G.route=async(a,b,mode,withPath)=>{mode=mode||"DRIVE";
  const k=[mode,withPath?1:0].concat([a.lat,a.lon,b.lat,b.lon].map(x=>(+x).toFixed(4))).join();if(RT[k]!==undefined)return RT[k];
  try{await G.load();const{Route}=await google.maps.importLibrary("routes");
    const req={origin:{lat:+a.lat,lng:+a.lon},destination:{lat:+b.lat,lng:+b.lon},travelMode:({DRIVE:"DRIVING",WALK:"WALKING",BICYCLE:"BICYCLING"})[mode]||mode,fields:withPath?["durationMillis","distanceMeters","path"]:["durationMillis","distanceMeters"],language:"it"};
    if(mode==="DRIVE")req.routingPreference="TRAFFIC_UNAWARE";
    const{routes}=await Route.computeRoutes(req);const r=routes&&routes[0];
    RT[k]=r?{min:r.durationMillis/60000,km:r.distanceMeters/1000,path:withPath&&r.path?r.path.map(p=>[typeof p.lat==="function"?p.lat():p.lat,typeof p.lng==="function"?p.lng():p.lng]):null}:null}
  catch(e){RT[k]=null}
  return RT[k]};
/* indirizzo da coordinate (Geocoding API) */
G.rev=async(lat,lon)=>{try{await G.load();const{Geocoder}=await google.maps.importLibrary("geocoding");
  const{results}=await new Geocoder().geocode({location:{lat:+lat,lng:+lon},language:"it"});
  return results&&results[0]?results[0].formatted_address.replace(/,\s*(Italia|France|Francia|España|Spagna|Deutschland|Germania)$/,""):""}catch(e){return""}};
})();
