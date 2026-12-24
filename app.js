(function(){
"use strict";
// Adresse von suche.php auf dem eigenen Webspace. Leer = eigene Themen nur aus der vorhandenen Liste.
var SEARCH_URL=window.KS_SEARCH||"https://aufecht.de/klick/suche.php";
// Themen: Nummern sind YouTubes Kategorien
var TOPICS=[["","Random"],["10","Musik"],["17","Sport"],["20","Gaming"],["15","Tiere"],["23","Comedy"],["1","Film & Animation"],["2","Autos"],["28","Technik & Wissen"],["26","Tipps & Style"],["19","Reisen"],["22","Leute & Alltag"]];
var JOKES=["Die Antwort ist 42. Die Frage lädt noch.","Habt ihr es schon mit Aus- und Wiedereinschalten versucht?","Man spaziert nicht einfach so in ein YouTube-Archiv.","Video wird aus der Cloud gepustet. Wie früher beim Spielmodul.",
"Schrödingers Video: gleichzeitig geladen und nicht geladen.","Viel laden. Sehr Video. Wow.","Bielefeld wird durchsucht … kein Ergebnis.","Der Fluxkompensator braucht noch 1,21 Gigawatt.","Am Ende gibt es Kuchen. Ehrlich.",
"Es ist nie das DNS. Es war das DNS.","Rickroll-Risiko wird berechnet: hoch.","Auf meinem Rechner lief es.","Das Internet wird kurz vom Netz genommen. Bitte nicht der Oma sagen.","Katzenvideos werden aussortiert. Scherz, die bleiben natürlich drin.",
"Es gibt 10 Arten von Menschen: Die einen verstehen Binär, die anderen warten hier.","Das Kraftniveau dieses Themas liegt bei über 9000.","Eine Ente aus Gummi prüft gerade den Code.","Laden mit 56k. Bitte nicht telefonieren.",
"Der Hamster im Serverraum macht kurz Pause.","Würfelwurf auf Internet: natürliche 1.","Jemand im Internet hat unrecht. Das klären wir noch schnell.","Dieser Ladebalken wurde wegen Lügens entlassen.","sudo lade schneller","Rote Hemden bitte zuerst durch das Portal.",
"Fehler 418: Der Server ist eine Teekanne.","Der Algorithmus tut so, als würde er nachdenken.","Noch schnell ein Backup vom Backup.","Tabs oder Leerzeichen? Der Server streitet noch."];
// Probelauf, falls videos.json fehlt: gerundete Näherungswerte, nicht aktuell
var DEMO=[["dQw4w9WgXcQ","Rick Astley – Never Gonna Give You Up",1.7e9],["9bZkp7q19f0","PSY – Gangnam Style",5.6e9],["jNQXAC9IVRw","Me at the zoo",3.8e8],["kJQP7kiw5Fk","Luis Fonsi – Despacito",8.8e9],["JGwWNGJdvx8","Ed Sheeran – Shape of You",6.5e9],["OPf0YbXqDm0","Mark Ronson – Uptown Funk",5.6e9],["fJ9rUzIMcZQ","Queen – Bohemian Rhapsody",1.9e9],["hT_nvWreIhg","OneRepublic – Counting Stars",4.2e9]];
function $(i){return document.getElementById(i)}
function show(i,v){$(i).hidden=!v}
function rnd(n){return Math.floor(Math.random()*n)}
function pick(a){return a[rnd(a.length)]}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
function full(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,".")}
function round(n){ // große Zahlen lesbar: 6.512.345.678 -> rund 6,5 Milliarden
 if(n<1e6)return"";var g=n>=9.95e8,v=Math.round(n/(g?1e8:1e5))/10;
 return"rund "+String(v).replace(".",",")+(g?" Milliarde":" Million")+(v===1?"":g?"n":"en");
}
["#fff","#ffe11a","#2ee6f2","#4be36a","#ff7ad1","#ff8a5c","#0b1a86"].forEach(function(c){Array.prototype.forEach.call(document.querySelectorAll(".bars"),function(b){var i=document.createElement("i");i.style.background=c;b.appendChild(i)})});
// Als Datei (file:, content:) oder in einer Vorschau geöffnet: YouTube verweigert mit Fehler 153
var isLocal=!/^https?:$/.test(location.protocol)||window.origin==="null";
if(isLocal){show("local",true);show("go",false);show("modes",false)}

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
var topic={k:"",t:"Random"},batch=0; // k = Kategorie, bei eigenem Thema q = Suchtext
function oops(m){var e=new Error("topic");e.say=m;return e}
function fresh(list){
 var seen=demo?[]:store("ks_seen")||[],f=list.filter(function(v){return seen.indexOf(v.id)<0});
 return f.length?f:list.slice();
}
function local(q){
 var w=q.toLowerCase().split(/\s+/);
 return demo?[]:all.filter(function(v){var s=(v.t+" "+v.c).toLowerCase();return w.every(function(x){return s.indexOf(x)>=0})});
}
function find(q){
 var mine=local(q);
 function fallback(m){if(mine.length>=5)return mine;throw oops(m)}
 if(!SEARCH_URL)return Promise.resolve().then(function(){return fallback("Zu „"+q+"“ sind zu wenige Videos in der Liste. Die Live-Suche ist noch nicht eingerichtet.")});
 var late=new Promise(function(ok,no){setTimeout(function(){no(new Error("late"))},25000)});
 return Promise.race([late,fetch(SEARCH_URL+"?n="+batch%3+"&q="+encodeURIComponent(q)).then(function(r){return r.json()})]).then(function(j){
  if(j.v&&j.v.length)return j.v;
  return fallback(j.e||"Zu „"+q+"“ hat YouTube nichts Passendes. Probiert ein anderes Wort.");
 },function(){return fallback("Die Live-Suche antwortet nicht. Versucht es gleich nochmal.")});
}
function ensure(){
 return load().then(function(){
  if(pool.length)return;
  if(topic.q)return find(topic.q).then(function(v){batch++;pool=fresh(v)});
  var list=topic.k?all.filter(function(v){return v.k===topic.k}):all;
  if(!list.length)throw oops("Für „"+topic.t+"“ sind noch keine Videos da. Sie kommen mit der nächsten Aktualisierung.");
  pool=fresh(list);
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
var yt=null,ytReady=null,watch=0,fails=0,phase="setup",cur=null,raf=0,tv=false,playing=false,shownAt=0,loader=0,phoneAt=0,awake=0;
function loadYT(){
 if(!ytReady)ytReady=new Promise(function(ok,no){
  window.onYouTubeIframeAPIReady=ok;
  var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=function(){ytReady=null;no(new Error("yt"))};document.head.appendChild(s);
 });
 return ytReady;
}
function playVideo(id){
 clearTimeout(watch);show("play",false);
 watch=setTimeout(function(){show("play",true);slim()},6000);
 if(yt&&yt.loadVideoById){yt.loadVideoById(id);return}
 // iframe selbst anlegen, damit die Referrer-Regel sicher gesetzt ist (sonst Fehler 153)
 var f=document.createElement("iframe");f.id="yt";f.title="YouTube-Video";f.tabIndex=-1;
 f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");f.setAttribute("allow","autoplay; encrypted-media; picture-in-picture");
 f.src="https://www.youtube.com/embed/"+encodeURIComponent(id)+"?enablejsapi=1&autoplay=1&controls=1&rel=0&playsinline=1&fs=0&iv_load_policy=3&origin="+encodeURIComponent(location.origin);
 $("tv").textContent="";$("tv").appendChild(f);
 yt=new YT.Player("yt",{events:{
  onReady:function(e){e.target.playVideo()},
  onStateChange:function(e){playing=e.data===1||e.data===3;if(e.data===1){clearTimeout(watch);show("play",false);fails=0}if(e.data===0&&(phase==="play"||phase==="shown"))e.target.playVideo();slim();sync()},
  onError:function(e){
   if(e.data===153){quit("YouTube meldet Fehler 153: Dein Browser schickt die Webadresse nicht mit. Öffne die App direkt über ihre https-Adresse und schalte Brave Shields für diese Seite testweise aus.");return}
   if(phase!=="play")return;
   if(++fails>8){quit("YouTube spielt gerade keine Videos ab. Versuche es später nochmal.");return}
   newVideo();
  }}});
}

// ---------- Ablauf ----------
function start(t){
 if(isLocal)return;
 if(t){topic=t;batch=0;pool=[]}
 fails=0;$("msg").textContent=$("pmsg").textContent="";
 var h=document.documentElement; // am Handy Vollbild, damit keine Browserleiste mitgespiegelt wird
 if(navigator.maxTouchPoints&&Math.min(screen.width,screen.height)<700&&h.requestFullscreen){var p=h.requestFullscreen();if(p&&p.catch)p.catch(function(){})}
 newVideo(topic.k||topic.q?2600:0);
}
var gen=0;
function newVideo(least){
 var my=++gen;least=least>0?least:0;phase="load";cancelAnimationFrame(raf);clearTimeout(watch);["setup","pair","topics"].forEach(function(i){show(i,false)});clearTimeout(loader);loader=setTimeout(function(){if(phase==="load"&&my===gen)joke(true)},least||!yt?0:400);sync();
 if(least&&yt&&yt.pauseVideo)yt.pauseVideo();
 Promise.all([ensure(),loadYT(),new Promise(function(ok){setTimeout(ok,least)})]).then(function(){
  if(phase!=="load"||my!==gen)return;
  cur=draw();phase="play";
  $("vt").textContent=cur.t;$("meta").textContent=demo?"Probelauf":[topic.k||topic.q?"Thema: "+topic.t:"",cur.c,cur.y&&"hochgeladen "+cur.y].filter(Boolean).join(" · ");
  show("meta",true);show("num",false);show("next",false);show("show",true);show("skip",true);
  show("game",true);joke(false);playVideo(cur.id);slim();$("show").focus();sync();
 }).catch(function(e){if(my!==gen||phase!=="load")return;if(e.say){topic={k:"",t:"Random"};pool=[];if(tv)quit(e.say);else openTopics(e.say);return}quit(e.message==="yt"?"YouTube ist nicht erreichbar. Prüfe die Internetverbindung.":"Videos konnten nicht geladen werden. Prüfe die Internetverbindung.")});
}
function reveal(){
 if(phase!=="play")return;phase="shown";shownAt=Date.now();
 show("show",false);show("skip",false);show("meta",false);show("next",true);show("num",true);slim();$("next").focus();sync();setTimeout(sync,1600);
 var t0=null,box=$("num"),still=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
 function put(n,end){box.textContent=(demo?"ca. ":"")+full(n);var s=document.createElement("small");s.textContent=[cur.n===1?"Aufruf":"Aufrufe",end&&round(n)].filter(Boolean).join(", ");box.appendChild(s)}
 function tick(t){
  if(t0===null)t0=t;var k=still?1:Math.min(1,(t-t0)/1500);k=1-Math.pow(1-k,3);
  put(k>=1?cur.n:Math.pow(cur.n,k),k>=1);if(k<1)raf=requestAnimationFrame(tick);
 }
 put(1);raf=requestAnimationFrame(tick);
}
function quit(msg){
 phase=tv?"pair":"setup";cancelAnimationFrame(raf);clearTimeout(watch);
 yt=null;playing=false;$("tv").textContent="";show("game",false);joke(false);show("topics",false);show("setup",!tv);show("pair",tv);
 $(tv?"pmsg":"msg").textContent=msg||"";$(tv?"pgo":"go").focus();sync();
}
// Solange das Handy steuert, bleibt am Fernseher nur eine schmale Zeile. Pfeiltasten oder Maus holen die Knöpfe zurück.
function slim(){
 var on=tv&&(phase==="play"||phase==="shown")&&phoneAt&&Date.now()-phoneAt<180000&&Date.now()>awake&&$("play").hidden;
 var was=$("game").classList.contains("slim");
 $("game").className=(on?"slim":"")+(phase==="shown"?" shown":"");
 if(was&&!on&&phase!=="setup")$(phase==="shown"?"next":"show").focus();
}
function wake(){awake=Date.now()+8000;slim()}
document.addEventListener("mousemove",function(e){if(tv&&(e.movementX||e.movementY))wake()});
function toggle(){if(!yt||!yt.playVideo)return;if(playing)yt.pauseVideo();else yt.playVideo()}


// ---------- Themenauswahl ----------
function tiles(pickTopic,now){
 var box=$("tiles");box.textContent="";
 TOPICS.forEach(function(t){
  var b=document.createElement("button");b.type="button";b.textContent=t[1];if(!now.q&&now.k===t[0])b.className="on";
  if(all&&!demo&&t[0]&&!all.some(function(v){return v.k===t[0]}))b.disabled=true;
  b.onclick=function(){pickTopic({k:t[0],t:t[1]})};box.appendChild(b);
 });
 $("ownq").value=now.q||"";
 $("own").onsubmit=function(e){e.preventDefault();var q=$("ownq").value.replace(/\s+/g," ").trim();if(q){$("ownq").blur();pickTopic({k:"",t:q,q:q})}else $("ownq").focus()};
}
function openTopics(msg){
 gen++;phase="topics";cancelAnimationFrame(raf);clearTimeout(watch);yt=null;playing=false;$("tv").textContent="";
 ["game","setup","pair"].forEach(function(i){show(i,false)});joke(false);show("topics",true);
 $("tmsg").textContent=typeof msg==="string"?msg:"";tiles(start,topic);
 ($("tiles").querySelector(".on")||$("tiles").firstChild).focus();sync();
}
$("topicgo").onclick=$("ptopic").onclick=$("gtopic").onclick=openTopics;$("tback").onclick=function(){quit()};

// ---------- Ladebildschirm ----------
var jokeT=0,boxR=0,last=-1;
function joke(on){
 clearInterval(jokeT);cancelAnimationFrame(boxR);show("load",on);if(!on)return;
 function next(){var i;do i=rnd(JOKES.length);while(i===last);last=i;$("joke").textContent=JOKES[i]}
 next();jokeT=setInterval(next,2800);
 $("lwhat").textContent=topic.k||topic.q?"Videos zum Thema „"+topic.t+"“ werden geholt":"Videos werden geholt";
 // Hüpfender Kasten: trifft er je genau die Ecke?
 var b=$("box"),W=$("load").clientWidth-b.offsetWidth,H=$("load").clientHeight-b.offsetHeight,x=Math.random()*W,y=Math.random()*H,v=Math.max(W,H)/5000,dx=v,dy=v*.8,t0=0,c=0,C=["#ffe11a","#2ee6f2","#4be36a","#ff7ad1","#ff8a5c","#fff"];
 function put(){b.style.transform="translate("+x+"px,"+y+"px)"}
 if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches){x=W/2;y=H*.12;put();return}
 boxR=requestAnimationFrame(function f(t){
  var d=t0?Math.min(50,t-t0):0,hit=false;t0=t;x+=dx*d;y+=dy*d;
  if(x<0||x>W){x=x<0?0:W;dx=-dx;hit=true}if(y<0||y>H){y=y<0?0:H;dy=-dy;hit=true}
  if(hit)b.style.background=C[++c%C.length];put();boxR=requestAnimationFrame(f);
 });
}
$("go").onclick=function(){start({k:"",t:"Random"})};$("show").onclick=reveal;$("next").onclick=$("skip").onclick=function(){newVideo()};
$("play").onclick=function(){if(yt&&yt.playVideo)yt.playVideo()};

// Fernbedienung/Tastatur: Pfeile wechseln den Knopf, OK drückt, Zurück führt zum Start
var backAt=0;
function back(){if(Date.now()-backAt<400)return;backAt=Date.now();if(phase==="pair")leaveTV();else if(phase!=="setup")quit()}
document.addEventListener("keydown",function(e){
 var k=e.keyCode,a=document.activeElement||document.body;
 if(k===461||k===10009||k===27){if(phase!=="setup"){e.preventDefault();back()}return}
 if((k===415||k===19||k===179||k===10252)&&(phase==="play"||phase==="shown")){toggle();return}
 if(k===13&&e.repeat){e.preventDefault();return}
 if($("game").classList.contains("slim")&&(k===13||(k>=37&&k<=40))){e.preventDefault();if(k!==13)wake();else if(phase==="play")reveal();else newVideo();return}
 if(tv&&awake>Date.now())awake=Date.now()+8000;
 if(k<37||k>40||(a.tagName==="INPUT"&&k%2))return;
 e.preventDefault();var dx=k===37?-1:k===39?1:0,dy=k===38?-1:k===40?1:0,best=null,bd=1e9;
 var btn=Array.prototype.filter.call(document.querySelectorAll("button,input"),function(b){return b.offsetParent!==null&&!b.disabled});
 if(btn.indexOf(a)<0){if(btn[0])btn[0].focus();return}
 var A=a.getBoundingClientRect();
 btn.forEach(function(b){
  var B=b.getBoundingClientRect(),x=(B.left+B.right-A.left-A.right)/2,y=(B.top+B.bottom-A.top-A.bottom)/2;
  if(b===a||(dx?x*dx<5||(B.top>=A.bottom||B.bottom<=A.top):y*dy<5))return;
  var over=dx||(B.left<A.right&&B.right>A.left),d=Math.abs(dx?x:y)+Math.abs(dx?y:x)*(over?.2:2);
  if(d<bd){bd=d;best=b}
 });
 if(best)best.focus();
});

// ---------- Verbindung Fernseher <-> Handy ----------
// Läuft über öffentliche MQTT-Vermittler (kostenlos, ohne Konto). Übertragen werden nur Knopfdrücke, Titel und Aufrufzahl.
var BROKERS=window.KS_BROKERS||["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"]; // 1. Zeichen des Codes: A oder B
function utf8(s){return unescape(encodeURIComponent(s)).split("").map(function(c){return c.charCodeAt(0)})}
function str(s){var b=utf8(s);return[b.length>>8,b.length&255].concat(b)}
function packet(type,body){var n=body.length,l=[];do{var d=n%128;n=Math.floor(n/128);l.push(n?d|128:d)}while(n);return new Uint8Array([type].concat(l,body))}
function connect(url,sub,onOpen,onMsg,onClose){
 var ws,ok=false,dead=false,buf=[],last=Date.now(),timer;
 function end(){if(dead)return;dead=true;clearInterval(timer);try{ws.close()}catch(e){}onClose(ok)}
 try{ws=new WebSocket(url,"mqtt")}catch(e){setTimeout(end,0);return{send:function(){},close:function(){dead=true}}}
 ws.binaryType="arraybuffer";
 ws.onopen=function(){ws.send(packet(16,str("MQTT").concat([4,2,0,60],str("ks"+Math.random().toString(36).slice(2,14)))))};
 ws.onclose=ws.onerror=end;
 ws.onmessage=function(e){
  last=Date.now();buf=buf.concat(Array.prototype.slice.call(new Uint8Array(e.data)));
  while(buf.length>1){
   var len=0,m=1,i=1,d;do{if(i>=buf.length)return;d=buf[i++];len+=(d&127)*m;m*=128}while(d&128);
   if(buf.length<i+len)return;
   var t=buf[0]>>4,b=buf.slice(i,i+len);buf=buf.slice(i+len);
   if(t===2){if(b[1]){end();return}ws.send(packet(130,[0,1].concat(str(sub),[0])))}
   else if(t===9){ok=true;onOpen()}
   else if(t===3){var x=null;try{x=JSON.parse(decodeURIComponent(escape(String.fromCharCode.apply(null,b.slice(2+(b[0]<<8)+b[1])))))}catch(err){}if(x&&typeof x==="object")onMsg(x)}
  }
 };
 timer=setInterval(function(){
  var idle=Date.now()-last;
  if(idle>(ok?45000:8000)){end();return}
  if(ok&&ws.readyState===1&&idle>15000)ws.send(new Uint8Array([192,0]));
 },4000);
 return{send:function(topic,o){if(ok&&!dead&&ws.readyState===1)ws.send(packet(48,str(topic).concat(utf8(JSON.stringify(o)))))},close:function(){dead=true;clearInterval(timer);try{ws.close()}catch(e){}}};
}
function route(c,to){return"klickschaetzer/"+c+"/"+to}

// Fernseher
var link=null,code="",ABC="CDEFHJKLMNPRTUVWXY3479";
function sync(){
 if(!link||!code)return;
 link.send(route(code,"fern"),{p:phase,t:cur&&(phase==="play"||phase==="shown")?String(cur.t).slice(0,200):"",
  n:phase==="shown"&&Date.now()-shownAt>1500?cur.n:0,d:demo,r:playing,h:topic.t,q:topic.q||"",k:topic.k,m:phase==="pair"?$("pmsg").textContent:""});
}
function pstat(){
 if(!tv)return;
 var on=Date.now()-phoneAt<25000;
 $("ph1").textContent=on?"✓ Handy verbunden":"Handy verbinden";
 ["phow","code"].forEach(function(i){show(i,!on)});show("qr",!on&&!!code&&!!$("qr").firstChild);
 $("pstat").textContent=on?"Tippt am Handy auf „Video starten“.":code?"Warte auf das Handy. Ohne Handy geht es mit der TV-Fernbedienung.":"Verbindung wird aufgebaut …";
$("ptopic").textContent="Thema: "+topic.t;slim();
}
setInterval(pstat,2000);
function drawQR(){
 var url=location.origin+location.pathname+"?r="+code;
 function go(){var q=window.qrcode(0,"M");q.addData(url);q.make();$("qr").innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true});pstat()}
 if(window.qrcode){go();return}
 var s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";s.crossOrigin="anonymous";
 s.integrity="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k";
 s.onload=go;s.onerror=function(){show("qr",false)};document.head.appendChild(s);
}
function tvLink(n){
 if(!tv)return;
 var id=store("ks_code");
 if(!/^[A-Z0-9]{5}$/.test(id||"")){id="";for(var i=0;i<5;i++)id+=pick(ABC);store("ks_code",id)}
 var c="AB".charAt(n)+id;
 link=connect(BROKERS[n],route(c,"tv"),function(){
  if(code!==c){code=c;$("code").textContent=c;drawQR()}pstat();sync();
 },function(m){
  phoneAt=Date.now();pstat();
  if(m.c==="hi")sync();
  else if(m.c==="start"){if(phase==="pair"||phase==="topics")start()}
  else if(m.c==="theme"){
   var hit=TOPICS.filter(function(t){return t[0]===m.k})[0],q=typeof m.q==="string"?m.q.replace(/\s+/g," ").trim().slice(0,60):"";
   if(q)start({k:"",t:q,q:q});else if(hit)start({k:hit[0],t:hit[1]});
  }
  else if(m.c==="show")reveal();
  else if(m.c==="next"){if(phase==="shown")newVideo()}
  else if(m.c==="skip"){if(phase==="play")newVideo()}
  else if(m.c==="toggle"){if(phase==="play"||phase==="shown")toggle()}
  else if(m.c==="low"||m.c==="loud"){if(yt&&yt.setVolume){yt.unMute();yt.setVolume(Math.max(0,Math.min(100,yt.getVolume()+(m.c==="low"?-15:15))))}}
  else if(m.c==="quit"){if(phase!=="pair")quit()}
 },function(was){
  // Steht der Code schon auf dem Schirm, beim selben Vermittler bleiben, sonst den anderen versuchen
  setTimeout(function(){tvLink(code||was?n:(n+1)%BROKERS.length)},1500);
 });
}
function enterTV(){
 if(isLocal)return;
 tv=true;phase="pair";phoneAt=0;show("setup",false);show("pair",true);$("pmsg").textContent="";pstat();$("pgo").focus();tvLink(code?"AB".indexOf(code.charAt(0)):0);
}
function leaveTV(){tv=false;if(link)link.close();link=null;quit()}
$("tvgo").onclick=enterTV;$("pgo").onclick=function(){start()};$("pback").onclick=leaveTV;
$("rgo").onclick=function(){location.search="?r="+(store("ks_remote")||"")};

// Handy als Fernbedienung
function remote(c){
 var bus=null,st=null,seen=0,tried=Date.now(),wait=0;
 document.title="Fernbedienung – Klickschätzer";
 show("setup",false);show("remote",true);
 $("rnew").onclick=function(){location.search="?r="};
 var valid=/^[AB][A-Z0-9]{5}$/.test(c);
 if(!valid){
  show("join",true);["rhead","rinfo","rctl"].forEach(function(i){show(i,false)});
  $("join").onsubmit=function(e){e.preventDefault();var v=$("rcode").value.replace(/\s/g,"").toUpperCase();if(/^[AB][A-Z0-9]{5}$/.test(v))location.search="?r="+v;else $("rcode").focus()};
  $("rcode").focus();return;
 }
 function send(x,o){o=o||{};o.c=x;if(bus)bus.send(route(c,"tv"),o)}
 function draw(){
  var on=st&&Date.now()-seen<25000,p=on?st.p:"",lost=!on&&(seen||Date.now()-tried>12000),run=p==="play"||p==="shown";
  $("rstat").className=lost?"bad":"";
  $("rstat").textContent=on?"✓ Verbunden":lost?"Nicht verbunden":"Verbinde mit "+c+" …";
  show("rctl",on);show("rquit",on&&p!=="pair");$("rtheme").textContent="Thema: "+(st&&st.h||"Random");$("rtheme").disabled=p==="load";
  Array.prototype.forEach.call(document.querySelectorAll("#rctl .two"),function(d){d.hidden=!run&&p!=="load"});
  $("rmain").textContent={play:"Aufrufe anzeigen",shown:"Nächstes Video",load:"Video wird gesucht …"}[p]||"Video starten";
  $("rmain").disabled=p==="load"||wait>Date.now();
  $("rskip").disabled=p!=="play"||wait>Date.now();["rplay","rlow","rloud"].forEach(function(i){$(i).disabled=!run});
  $("rplay").textContent=on&&st.r?"Pause":"Abspielen";
  var n=p==="shown"&&st.n;
  $("rnum").textContent=n?(st.d?"ca. ":"")+full(n):"";$("rround").textContent=n?[n===1?"Aufruf":"Aufrufe",round(n)].filter(Boolean).join(", "):"";
  $("rt").textContent=on?st.m||st.t||(p==="pair"?"Alles bereit":""):lost?"Der Fernseher antwortet nicht":"";
  $("rhint").textContent=p==="play"?"Schätzt laut: Wie viele Aufrufe hat das Video?":p==="pair"&&!st.m?"Der Fernseher wartet auf das erste Video.":lost?"Ist dort „Fernseher mit Handy steuern“ mit dem Code "+c+" offen? Sobald ja, verbindet sich das Handy von selbst.":"";
 }
 function open(){
  if(bus)bus.close();
  bus=connect(BROKERS["AB".indexOf(c.charAt(0))],route(c,"fern"),function(){send("hi")},function(m){if(!seen)store("ks_remote",c);if(!st||st.p!==m.p)wait=0;st=m;seen=Date.now();draw()},function(){setTimeout(open,1500)});
 }
function themes(on){show("remote",!on);show("topics",on);if(on){$("tmsg").textContent="";tiles(function(t){themes(false);send("theme",{k:t.k,q:t.q||""});wait=Date.now()+1500;draw();setTimeout(draw,1600)},{k:st&&st.k||"",q:st&&st.q||""});scrollTo(0,0)}}
 $("rtheme").onclick=function(){themes(true)};$("tback").onclick=function(){themes(false)};
 var lock=null;
 function awakeLock(){ // Handy-Display anlassen, sonst reißt die Verbindung ab
  if(navigator.wakeLock&&!document.hidden&&(!lock||lock.released))navigator.wakeLock.request("screen").then(function(l){lock=l}).catch(function(){});
 }
 document.addEventListener("click",function(){awakeLock();if(navigator.vibrate)navigator.vibrate(15)});
 function press(x){send(x);wait=Date.now()+1500;draw();setTimeout(draw,1600)} // gegen Doppeltippen
 $("rmain").onclick=function(){if(st)press({play:"show",shown:"next"}[st.p]||"start")};
 $("rskip").onclick=function(){press("skip")};$("rplay").onclick=function(){send("toggle")};$("rlow").onclick=function(){send("low")};$("rloud").onclick=function(){send("loud")};$("rquit").onclick=function(){press("quit")};
 setInterval(function(){if(!document.hidden)send("hi");draw()},8000);setTimeout(draw,12500);
 document.addEventListener("visibilitychange",function(){if(!document.hidden){awakeLock();if(Date.now()-seen>20000)open();else send("hi")}});
 draw();open();
}

var asRemote=!isLocal&&/[?&]r=([^&]*)/.exec(location.search);
if(!asRemote&&window.history&&history.pushState&&!isLocal){
 history.pushState({k:1},"");
 window.addEventListener("popstate",function(){if(phase==="setup"){history.back();return}history.pushState({k:1},"");back()});
}
if(asRemote)remote(decodeURIComponent(asRemote[1]).toUpperCase());
else if(!isLocal){$("go").focus();load().catch(function(){})}
})();
