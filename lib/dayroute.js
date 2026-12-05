"use strict";
/* ===== tratte della giornata selezionata sulla mappa ===== */
(function(){
let LDR=null,tok=0,lastKey="",lastSig="",dt=0;
const RG={},COL={walk:"#16a34a",car:"#2563eb",taxi:"#2563eb",pt:"#9333ea",train:"#9333ea"};
async function geom(a,b,foot){
  if(window.G&&G.ok()){const g=await G.route(a,b,foot?"WALK":"DRIVE",true);if(g&&g.path&&g.path.length)return g.path}
  const base=foot?"https://routing.openstreetmap.de/routed-foot":"https://router.project-osrm.org",
    k=base+[a.lat,a.lon,b.lat,b.lon].map(x=>(+x).toFixed(4)).join();
  if(RG[k]!==undefined)return RG[k];
  try{const r=await fetch(base+"/route/v1/driving/"+a.lon+","+a.lat+";"+b.lon+","+b.lat+"?overview=full&geometries=geojson"),j=await r.json();
    RG[k]=j.routes&&j.routes[0]?j.routes[0].geometry.coordinates.map(c=>[c[1],c[0]]):null}catch(e){RG[k]=null}
  return RG[k]}
function segs(t,d){
  const S=[],pl=t.places.filter(p=>onDay(p,d)).sort((a,b)=>(a.t??99999)-(b.t??99999)),hot=hPt(hotelAt(t,d));
  (window.LASTSTEPS||[]).filter(x=>x.seg&&x.m!=null&&Math.floor(x.m/1440)===dnum(d)).forEach(x=>{const a=x.seg[0],b=x.seg[1];
    if(a&&b&&a.lat!=null&&b.lat!=null&&hav(a.lat,a.lon,b.lat,b.lon)<120)S.push({a:{lat:+a.lat,lon:+a.lon},b:{lat:+b.lat,lon:+b.lon}})});
  let prev=hot;pl.forEach(p=>{if(prev&&hav(prev.lat,prev.lon,p.lat,p.lon)>0.03)S.push({a:prev,b:{lat:p.lat,lon:p.lon}});prev={lat:p.lat,lon:p.lon}});
  return{S,hot,pl}}
async function draw(n){
  const my=++tok;
  if(typeof LM==="undefined"||!LM||!streetOn){if((n||0)<12)setTimeout(()=>draw((n||0)+1),800);return}
  if(!LDR)LDR={o:[],clear(){this.o.forEach(x=>x.setMap?x.setMap(null):x.map=null);this.o=[]},n(){return this.o.length}};window.__LDR=LDR;
  const t=ens(trip()),d=flt.day;
  if(!d||d==="none"||!/^\d/.test(d)||!t.start){LDR.clear();lastSig="";return}
  const {S,hot}=segs(t,d),sig=d+JSON.stringify(S)+(t.book.car?1:0);
  if(!S.length){LDR.clear();lastSig="";return}
  if(sig===lastSig&&LDR.n())return;
  const R=[],car=carAtDest(t);
  for(const s of S){
    const o=await legOpts(s.a,s.b,{car});if(my!==tok)return;
    const m=o?o.best.m:"car",g=await geom(s.a,s.b,m==="walk");if(my!==tok)return;
    R.push({g:g||[[s.a.lat,s.a.lon],[s.b.lat,s.b.lon]],m,o,real:!!g})}
  if(my!==tok)return;
  LDR.clear();lastSig=sig;
  const all=[];
  R.forEach(r=>{all.push(...r.g);const path=r.g.map(c=>({lat:c[0],lng:c[1]}));
    LDR.o.push(new google.maps.Polyline({path,map:LM,strokeColor:"#fff",strokeOpacity:.95,strokeWeight:9,clickable:false,zIndex:1}));
    const dotted=(r.m==="walk"||!r.real),dashed=(r.m==="pt"||r.m==="train"),col=COL[r.m]||"#2563eb";
    const ln=new google.maps.Polyline({path,map:LM,strokeColor:col,strokeWeight:5,zIndex:2,
      strokeOpacity:(dotted||dashed)?0:.95,
      icons:dotted?[{icon:{path:google.maps.SymbolPath.CIRCLE,fillOpacity:1,fillColor:col,strokeOpacity:0,scale:3},offset:"0",repeat:"10px"}]:dashed?[{icon:{path:"M 0,-1 0,1",strokeOpacity:1,strokeColor:col,strokeWeight:5,scale:2},offset:"0",repeat:"18px"}]:[]});
    LDR.o.push(ln)});
  if(hot){const hd=document.createElement("div");hd.className="lpin";hd.style.background="#0f172a";hd.textContent="H";
    LDR.o.push(new google.maps.marker.AdvancedMarkerElement({map:LM,position:{lat:hot.lat,lng:hot.lon},content:hd,zIndex:5}))}
  const key=(trip().id||"")+d;
  if(key!==lastKey&&all.length){lastKey=key;try{lmFit(all,50,16)}catch(e){}}}
{const _rd=renderDay;renderDay=function(){_rd();clearTimeout(dt);dt=setTimeout(()=>draw(0),200)}}
setTimeout(()=>draw(0),1500);
})();
