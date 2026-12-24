(function(){
"use strict";
// Probelauf, falls videos.json fehlt: gerundete Näherungswerte, nicht aktuell
var DEMO=[["dQw4w9WgXcQ","Rick Astley – Never Gonna Give You Up",1.7e9],["9bZkp7q19f0","PSY – Gangnam Style",5.6e9],["jNQXAC9IVRw","Me at the zoo",3.8e8],["kJQP7kiw5Fk","Luis Fonsi – Despacito",8.8e9],["JGwWNGJdvx8","Ed Sheeran – Shape of You",6.5e9],["OPf0YbXqDm0","Mark Ronson – Uptown Funk",5.6e9],["fJ9rUzIMcZQ","Queen – Bohemian Rhapsody",1.9e9],["hT_nvWreIhg","OneRepublic – Counting Stars",4.2e9]];
function $(i){return document.getElementById(i)}
function show(i,v){$(i).hidden=!v}
function rnd(n){return Math.floor(Math.random()*n)}
function pick(a){return a[rnd(a.length)]}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function full(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,".")}
["#fff","#ffe11a","#2ee6f2","#4be36a","#ff7ad1","#ff8a5c","#0b1a86"].forEach(function(c){Array.prototype.forEach.call(document.querySelectorAll(".bars"),function(b){var i=document.createElement("i");i.style.background=c;b.appendChild(i)})});
// Als Datei (file:, content:) oder in einer Vorschau geöffnet: YouTube verweigert mit Fehler 153
var isLocal=!/^https?:$/.test(location.protocol)||window.origin==="null";
if(isLocal){show("local",true);show("go",false)}

// ---------- Videos ----------
// videos.json schreibt GitHub zweimal täglich (scripts/videos.mjs), der API-Schlüssel bleibt dort
var all=null,pool=[],demo=false;
function load(){
 if(all)return Promise.resolve();
 return fetch("videos.json",{cache:"no-cache"}).then(function(r){
  if(r.status===404)return null;
  if(!r.ok)throw new Error("http");
  return r.json();
 }).then(function(j){
  demo=!(j&&j.v&&j.v.length);
  all=demo?DEMO.map(function(d){return{id:d[0],t:d[1],n:d[2],c:"",y:""}}):j.v;
  $("stand").textContent=demo?"Probelauf: Die Videoliste von GitHub fehlt noch. Bis dahin laufen nur 8 bekannte Videos mit ungefähren Zahlen.":full(all.length)+" Videos bereit. Aufrufe vom "+new Date(j.at).toLocaleDateString("de-DE")+".";
 });
}
function ensure(){
 return load().then(function(){
  if(pool.length)return;
  var seen=demo?[]:store("ks_seen")||[];
  pool=all.filter(function(v){return seen.indexOf(v.id)<0});
  if(!pool.length){pool=all.slice();store("ks_seen",[])}
 });
}
// Erst Größenordnung losen, dann Video: so kommen Mini- und Megahits gleich oft dran
function draw(){
 var b={};pool.forEach(function(v){var k=Math.floor(Math.log(v.n)/Math.LN10+1e-9);(b[k]=b[k]||[]).push(v)});
 var v=pick(b[pick(Object.keys(b))]);pool.splice(pool.indexOf(v),1);
 if(!demo){var s=store("ks_seen")||[];s.push(v.id);store("ks_seen",s.slice(-3000))}
 return v;
}
// ---------- Player ----------
var yt=null,ytReady=null,watch=0,fails=0,phase="setup",cur=null,raf=0;
function loadYT(){
 if(!ytReady)ytReady=new Promise(function(ok,no){
  window.onYouTubeIframeAPIReady=ok;
  var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=function(){ytReady=null;no(new Error("yt"))};document.head.appendChild(s);
 });
 return ytReady;
}
function playVideo(id){
 clearTimeout(watch);show("play",false);
 watch=setTimeout(function(){show("play",true)},6000);
 if(yt&&yt.loadVideoById){yt.loadVideoById(id);return}
 // iframe selbst anlegen, damit die Referrer-Regel sicher gesetzt ist (sonst Fehler 153)
 var f=document.createElement("iframe");f.id="yt";f.title="YouTube-Video";f.tabIndex=-1;
 f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");f.setAttribute("allow","autoplay; encrypted-media; picture-in-picture");
 f.src="https://www.youtube.com/embed/"+encodeURIComponent(id)+"?enablejsapi=1&autoplay=1&controls=1&rel=0&playsinline=1&fs=0&iv_load_policy=3&origin="+encodeURIComponent(location.origin);
 $("tv").textContent="";$("tv").appendChild(f);
 yt=new YT.Player("yt",{events:{
  onReady:function(e){e.target.playVideo()},
  onStateChange:function(e){if(e.data===1){clearTimeout(watch);show("play",false);fails=0}},
  onError:function(e){
   if(e.data===153){quit("YouTube meldet Fehler 153: Dein Browser schickt die Webadresse nicht mit. Öffne die App direkt über ihre https-Adresse und schalte Brave Shields für diese Seite testweise aus.");return}
   if(phase!=="play")return;
   if(++fails>8){quit("YouTube spielt gerade keine Videos ab. Versuche es später nochmal.");return}
   newVideo();
  }}});
}

// ---------- Ablauf ----------
function start(){
 if(isLocal)return;
 fails=0;$("msg").textContent="";
 var h=document.documentElement; // am Handy Vollbild, damit keine Browserleiste mitgespiegelt wird
 if(navigator.maxTouchPoints&&Math.min(screen.width,screen.height)<700&&h.requestFullscreen){var p=h.requestFullscreen();if(p&&p.catch)p.catch(function(){})}
 newVideo();
}
function newVideo(){
 phase="load";cancelAnimationFrame(raf);clearTimeout(watch);show("setup",false);show("load",true);
 Promise.all([ensure(),loadYT()]).then(function(){
  if(phase!=="load")return;
  cur=draw();phase="play";
  $("vt").textContent=cur.t;$("meta").textContent=demo?"Probelauf":[cur.c,cur.y&&"hochgeladen "+cur.y].filter(Boolean).join(" · ");
  show("meta",true);show("num",false);show("next",false);show("show",true);show("skip",true);
  show("game",true);show("load",false);playVideo(cur.id);$("show").focus();
 }).catch(function(e){quit(e.message==="yt"?"YouTube ist nicht erreichbar. Prüfe die Internetverbindung.":"Videos konnten nicht geladen werden. Prüfe die Internetverbindung.")});
}
function reveal(){
 if(phase!=="play")return;phase="shown";
 show("show",false);show("skip",false);show("meta",false);show("next",true);show("num",true);$("next").focus();
 var t0=null,box=$("num"),still=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
 function put(n){box.textContent=(demo?"ca. ":"")+full(n);var s=document.createElement("small");s.textContent="Aufrufe";box.appendChild(s)}
 function tick(t){
  if(t0===null)t0=t;var k=still?1:Math.min(1,(t-t0)/1500);k=1-Math.pow(1-k,3);
  put(k>=1?cur.n:Math.pow(cur.n,k));if(k<1)raf=requestAnimationFrame(tick);
 }
 put(1);raf=requestAnimationFrame(tick);
}
function quit(msg){
 phase="setup";cancelAnimationFrame(raf);clearTimeout(watch);
 yt=null;$("tv").textContent="";show("game",false);show("load",false);show("setup",true);
 $("msg").textContent=msg||"";$("go").focus();
}
$("go").onclick=start;$("show").onclick=reveal;$("next").onclick=newVideo;$("skip").onclick=newVideo;
$("play").onclick=function(){if(yt&&yt.playVideo)yt.playVideo()};

// Fernbedienung/Tastatur: Pfeile wechseln den Knopf, OK drückt, Zurück führt zum Start
var backAt=0;
function back(){if(Date.now()-backAt<400)return;backAt=Date.now();if(phase!=="setup")quit()}
document.addEventListener("keydown",function(e){
 var k=e.keyCode,a=document.activeElement;
 if(k===461||k===10009||k===27){if(phase!=="setup"){e.preventDefault();back()}return}
 if(k===13&&e.repeat){e.preventDefault();return}
 if(k<37||k>40||(a.tagName==="INPUT"&&k%2))return;
 var all=Array.prototype.filter.call(document.querySelectorAll("button,input"),function(b){return b.offsetParent!==null});
 if(!all.length)return;e.preventDefault();
 var i=all.indexOf(a)+(k<39?-1:1);all[Math.max(0,Math.min(all.length-1,i))].focus();
});
if(window.history&&history.pushState&&!isLocal){
 history.pushState({k:1},"");
 window.addEventListener("popstate",function(){if(phase==="setup"){history.back();return}history.pushState({k:1},"");back()});
}
if(!isLocal){$("go").focus();load().catch(function(){})}
})();
