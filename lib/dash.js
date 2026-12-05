(function(){
var KEY="pdv_dash_v3",D=document.getElementById("dash");if(!D)return;
var N={map:"Mappa",cal:"Calendario",day:"Giornata",prog:"Programma",insights:"Controllo del viaggio",sugg:"Suggerimenti",book:"Prenotazioni",list:"Luoghi da visitare",trasp:"Trasporti",spese:"Spese",pack:"Cosa portare"};
var DEFO=[].map.call(D.children,function(e){return e.dataset.w}),DEFF={map:2,cal:1,spese:1,day:2,prog:2,insights:2,sugg:2,book:2,list:4,trasp:4,pack:2},editing=false,st=null,cur=null;
try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!st||!st.order||!st.full)st={order:DEFO.slice(),full:Object.assign({},DEFF)};
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function kick(){setTimeout(function(){window.dispatchEvent(new Event("resize"))},80);setTimeout(function(){window.dispatchEvent(new Event("resize"))},400)}
function els(){var o={};[].forEach.call(D.children,function(e){if(e.dataset.w)o[e.dataset.w]=e});return o}
function apply(){var E=els(),ord=st.order.filter(function(i){return E[i]});Object.keys(E).forEach(function(i){if(ord.indexOf(i)<0)ord.push(i)});st.order=ord;
 ord.forEach(function(i){D.appendChild(E[i])});Object.keys(E).forEach(function(i){E[i].classList.remove("s1","s2","s4");E[i].classList.add("s"+(st.full[i]||2))});kick()}
function ids(){return [].map.call(D.children,function(e){return e.dataset.w})}
function move(id,dir){var v=[].filter.call(D.children,function(e){return !e.hidden}),i=v.findIndex(function(e){return e.dataset.w===id}),j=i+dir;if(i<0||j<0||j>=v.length)return;
 if(dir<0)D.insertBefore(v[i],v[j]);else D.insertBefore(v[j],v[i]);st.order=ids();save();kick()}
function ov(){[].forEach.call(D.querySelectorAll(".dov"),function(x){x.remove()});
 [].forEach.call(D.children,function(e){e.draggable=editing;if(!editing)return;var id=e.dataset.w,f=st.full[id]||2,o=document.createElement("div");o.className="dov";
  o.innerHTML='<span class="dl">'+(N[id]||id)+'</span><span class="db"><button data-a="p" title="Sposta prima">◀</button><button data-a="n" title="Sposta dopo">▶</button><button class="bw'+(f==1?" on":"")+'" data-a="w1">¼</button><button class="bw'+(f==2?" on":"")+'" data-a="w2">½</button><button class="bw'+(f==4?" on":"")+'" data-a="w4">Intera</button></span>';
  e.appendChild(o)})}
D.addEventListener("click",function(ev){var b=ev.target.closest(".dov button");if(!b)return;ev.preventDefault();ev.stopPropagation();var w=b.closest("#dash>[data-w]"),id=w.dataset.w,a=b.dataset.a;
 if(a==="p")move(id,-1);else if(a==="n")move(id,1);else{st.full[id]=+a.slice(1);save();apply()}ov()},true);
D.addEventListener("dragstart",function(ev){if(!editing)return;cur=ev.target.closest("#dash>[data-w]");if(!cur)return;cur.classList.add("dragging");try{ev.dataTransfer.setData("text/plain",cur.dataset.w);ev.dataTransfer.effectAllowed="move"}catch(e){}});
D.addEventListener("dragover",function(ev){if(!editing||!cur)return;ev.preventDefault();var t=ev.target.closest("#dash>[data-w]");if(!t||t===cur||t.hidden)return;var r=t.getBoundingClientRect(),after=t.classList.contains("w-full")?ev.clientY>r.top+r.height/2:ev.clientX>r.left+r.width/2;
 var ref=after?t.nextElementSibling:t;if(ref!==cur)D.insertBefore(cur,ref)});
D.addEventListener("dragend",function(){if(cur)cur.classList.remove("dragging");cur=null;st.order=ids();save();kick()});
D.addEventListener("drop",function(ev){ev.preventDefault()});
var bE=document.getElementById("dEdit"),bR=document.getElementById("dReset"),H=document.getElementById("dHint");
var bar=document.querySelector(".dbar");
function mode(on){bar.classList.toggle("on",on);editing=on;D.classList.toggle("edit",on);bE.textContent=on?"Fine":"Modifica dashboard";bR.hidden=H.hidden=!on;ov()}
bE.addEventListener("click",function(){mode(!editing)});
bR.addEventListener("click",function(){st={order:DEFO.slice(),full:Object.assign({},DEFF)};save();apply();ov()});
window.dashEdit=function(){mode(true)};
apply();
})();
