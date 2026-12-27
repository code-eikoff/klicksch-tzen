// Holt zufällige YouTube-Videos samt Aufrufzahlen und schreibt videos.json.
// Aufruf: YOUTUBE_API_KEY=... node scripts/videos.mjs <Ausgabedatei>
import { writeFile } from "node:fs/promises";

const KEY = process.env.YOUTUBE_API_KEY?.trim();
const OUT = process.argv[2] || "videos.json";
const REGION = "DE";
const SEARCHES = 15; // je Lauf. Google erlaubt 100 am Tag, den Rest nutzt suche.php für eigene Themen
const PER_SIZE = 900; // höchstens so viele Videos je Größenordnung
const PER_CHANNEL = 4; // höchstens so viele Videos je Kanal, sonst wiederholt es sich
const MAX_KIDS = 60; // höchstens so viele Kindervideos insgesamt
const CHANNELS = 70; // aus so vielen Kanälen kommen je Lauf weitere Videos dazu. Kostet je Kanal nur 1 Einheit, eine Suche kostet 100

const WORDS = `Katze Hund Traktor Pizza Zaubertrick Bahnhof Schnee Flohmarkt Gitarre Rakete Pinguin Kuchen Angeln
Roller Karneval Domino Wohnwagen Schach Vulkan Bagger Frisur Seifenkiste Jonglieren Kaninchen Modellbahn Achterbahn
Blasmusik Garten Origami Skateboard Papagei cooking parrot marble lawnmower tutorial prank drone waterfall robot
vintage goat karaoke wedding dance magic train museum balloon typewriter goalkeeper squirrel yodel accordion
experiment parkour lego thunderstorm unboxing bakery
Schützenfest Grillen Sauna Kreuzfahrt Oldtimer Kleingarten Kegeln Bierzelt Weihnachtsmarkt Autobahn Baumarkt Dialekt
Polterabend Junggesellenabschied Freibad Almabtrieb Feuerwehr Tatort Schlager Hochzeitstanz Campingplatz Imkerei
Kettensäge Hochdruckreiniger Wattwanderung Ostalgie Trabant Mofa Lagerfeuer Schrebergarten Kegelclub Tauziehen
Straßenbahn Geisterstadt Bunker Höhle Leuchtturm Gewitter Hochwasser Nordlicht Zeitraffer Drohnenflug Sprengung
Parodie Poetry Kabarett Impro Synchro Panne Pannen Outtakes Interview Straßenumfrage Quizshow Werbung Reklame
Tango Salsa Breakdance Flashmob Beatbox Didgeridoo Theremin Dudelsack Alphorn Schlagzeug Klavier Kontrabass Techno
Punk Metal Jazz Blues Reggae Swing opera choir busker mashup remix soundcheck guitarist cover
curling sumo darts snooker billiards bowling surfing climbing freediving paragliding rally motocross drifting rowing
arm-wrestling wrestling boxing fencing archery triathlon marathon ultramarathon goal knockout
sushi barbecue sourdough espresso cocktail whisky cheese ramen tacos noodles street-food hot-sauce knife brewery
blacksmith woodworking welding pottery glassblowing restoration lockpicking 3d-printing soldering watchmaker tattoo barber
octopus owl raccoon otter hedgehog sloth llama crocodile shark spider snake bees ants cat-fail horse donkey
tornado volcano earthquake eclipse meteor glacier desert jungle iceland tokyo naples havana mumbai istanbul lisbon
submarine helicopter airport cockpit landing locomotive ferry crane demolition car-crash monster-truck tuning
illusion optical chain-reaction slow-motion hydraulic-press magnet liquid-nitrogen chemistry telescope mars
1980s 1990s commercial retro arcade speedrun chess speedcubing cosplay escape-room haunted urban-exploration documentary`.split(/\s+/);
const CAMERA = ["IMG", "DSC", "MOV", "MVI"];

// YouTube-Kategorien, die in der App als Themen wählbar sind (siehe TOPICS in app.js)
const TOPICS = ["10", "17", "20", "15", "23", "1", "2", "28", "26", "19", "22"];
const THIN = 80; // Themen mit weniger Videos werden gezielt aufgefüllt

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];

async function api(path, params) {
  const q = new URLSearchParams({ ...params, key: KEY });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${q}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.items || [];
}
const PART = "snippet,statistics,status,contentDetails";

async function search(i, topic) {
  const q = { part: "id", type: "video", videoEmbeddable: "true", safeSearch: "strict", maxResults: 50, regionCode: REGION };
  if (i % 3 === 0) Object.assign(q, { q: pick(WORDS), order: "viewCount" });
  else if (i % 3 === 1) {
    const y = 2008 + rnd(new Date().getFullYear() - 2008);
    Object.assign(q, { q: pick(WORDS), publishedAfter: `${y}-01-01T00:00:00Z`, publishedBefore: `${y + 1}-01-01T00:00:00Z` });
  } else q.q = `${pick(CAMERA)} ${String(rnd(10000)).padStart(4, "0")}`; // kaum gesehene Privatvideos
  if (topic) Object.assign(q, { q: pick(WORDS), videoCategoryId: topic });
  q.q = q.q.replace(/(?<=\D)-/g, " "); // „-“ hieße bei YouTube „ohne dieses Wort“
  const ids = (await api("search", q)).map(v => v.id?.videoId).filter(Boolean);
  return ids.length ? api("videos", { part: PART, id: ids.join(","), maxResults: 50 }) : [];
}

function usable(v) {
  const c = v.contentDetails || {}, r = c.regionRestriction || {};
  return Number(v.statistics?.viewCount) >= 1 && v.status?.embeddable && v.snippet.liveBroadcastContent === "none"
    && c.contentRating?.ytRating !== "ytAgeRestricted" && !/^PT[0-5]?S$/.test(c.duration || "") && c.duration !== "P0D"
    && !r.blocked?.includes(REGION) && (!r.allowed || r.allowed.includes(REGION));
}

if (!KEY) { console.error("::error::Das Secret YOUTUBE_API_KEY fehlt (Settings → Secrets and variables → Actions)."); process.exit(1); }

function hint(m) {
  if (/has not been used|disabled|are blocked/i.test(m)) return `Die „YouTube Data API v3“ ist nicht aktiviert oder für diesen Schlüssel nicht erlaubt. (${m})`;
  if (/not valid|invalid/i.test(m)) return `YouTube erkennt den Schlüssel nicht. Secret YOUTUBE_API_KEY neu eintragen, ohne Leerzeichen. (${m})`;
  if (/referer|referrer|IP address/i.test(m)) return `Der Schlüssel ist auf Webseiten oder IP-Adressen beschränkt. In der Google Cloud Console bei „Anwendungseinschränkungen“ auf „Keine“ stellen. (${m})`;
  if (/quota/i.test(m)) return `Das Tageskontingent ist aufgebraucht. Morgen nochmal starten. (${m})`;
  return m;
}

// Bekannte Klassiker, damit neben Zufallsfunden auch Videos kommen, die viele schon gesehen haben. Was es nicht mehr gibt, fällt von selbst weg
const CLASSICS = `dQw4w9WgXcQ 9bZkp7q19f0 jNQXAC9IVRw kJQP7kiw5Fk JGwWNGJdvx8 RgKAFK5djSk OPf0YbXqDm0 fRh_vgS2dFE hT_nvWreIhg CevxZvSJLk8
YQHsXMglC9A e-ORhEE9VVg nfWlot6h_JM 60ItHLz5WEA fJ9rUzIMcZQ hTWKbfoikeg 1w7OgIMMRc4 8SbUC-UaAxE djV11Xbc914 fLexgOxsZu0
jofNR_WkoCE QH2-TGUlwu4 a1Y73sPHKxw 0Bmhjf0rKe8 J---aiyznGQ txqiwrbYGrs dMH0bHeiRNg EwTZ2xpQwpA ZZ5LpwO-An4 kfVsfOSbJY0
lp-EO5I60KA 2Vv-BfVoq4g pRpeEdMmmQ0 KQ6zr6kCPj8 y6120QOlsfU L_jWHffIx5E MtN1YnoL46Q uelHwf8o7_U ktvTqknDobU 7wtfhZwyrcc
pXRviuL6vMY YykjpeuMNEk 34Na4j8AVgA 4NRXx6U8ABQ DyDfgMOUjCI W3q8Od5qJio NeQM1c-XCDc`.split(/\s+/);

// Bisherige Liste von der Seite holen und ihre Aufrufzahlen auffrischen (kostet kaum Kontingent)
const SITES = ["https://klicks.aufecht.de/videos.json", "http://klicks.aufecht.de/videos.json", "https://code-eikoff.github.io/klicksch-tzen/videos.json"];
let old = [];
for (const site of SITES) {
  if (!old.length) old = await fetch(site).then(r => r.ok ? r.json() : null).then(j => (j?.v || []).map(v => v.id)).catch(() => []);
}
// Bei reinen Code-Änderungen nur dünne Themen auffüllen, wenn schon genug Videos da sind
const quick = process.env.GITHUB_EVENT_NAME === "push" && old.length >= 300;

const found = new Map();
let lastError;
async function run(job) {
  try { for (const v of await job()) if (usable(v)) found.set(v.id, v); }
  catch (e) { lastError = e; }
}
const load = async ids => { for (let i = 0; i < ids.length; i += 50) await run(() => api("videos", { part: PART, id: ids.slice(i, i + 50).join(","), maxResults: 50 })); };
await load([...new Set([...CLASSICS, ...old])]);
for (const regionCode of ["DE", "US", "GB"]) {
  await run(() => api("videos", { part: PART, chart: "mostPopular", maxResults: 50, regionCode }));
  // Nicht jede Kategorie hat eine Bestenliste, solche Fehler sind harmlos
  for (const videoCategoryId of TOPICS) await api("videos", { part: PART, chart: "mostPopular", videoCategoryId, maxResults: 50, regionCode }).then(l => { for (const v of l) if (usable(v)) found.set(v.id, v); }, () => {});
}
const size = t => [...found.values()].filter(v => v.snippet.categoryId === t).length;
const thin = TOPICS.map(t => [size(t), t]).filter(t => t[0] < THIN).sort((a, b) => a[0] - b[0]).map(t => t[1]);
const jobs = thin.map(t => () => search(rnd(2), t));
if (!quick) {
  while (jobs.length < SEARCHES) jobs.push(jobs.length % 2 ? () => search(rnd(3)) : () => search(rnd(2), pick(TOPICS)));
}
for (const job of jobs) await run(job);
// Weitere Videos aus zufälligen Kanälen, die schon vertreten sind: von jedem ein paar ältere und neuere
const kids = v => v.status?.madeForKids === true;
const channels = [...new Set([...found.values()].filter(v => !kids(v)).map(v => v.snippet.channelId))].filter(c => /^UC/.test(c)).sort(() => Math.random() - 0.5).slice(0, CHANNELS);
const more = [];
for (const c of channels) {
  // Nicht jeder Kanal gibt seine Liste her, solche Fehler sind harmlos
  const l = await api("playlistItems", { part: "contentDetails", playlistId: "UU" + c.slice(2), maxResults: 50 }).catch(() => []);
  more.push(...l.map(x => x.contentDetails?.videoId).filter(id => id && !found.has(id)).sort(() => Math.random() - 0.5).slice(0, 3));
}
await load(more);
if (found.size < 20) {
  // Abbruch: die bisherige Version der Seite bleibt online
  console.error(`::error::${hint(lastError?.message ?? "Zu wenige Videos gefunden.")}`);
  process.exit(1);
}
const count = {}, perChannel = {};
let kidCount = 0;
const videos = [...found.values()]
  .sort(() => Math.random() - 0.5)
  .filter(v => (!kids(v) || ++kidCount <= MAX_KIDS) && (perChannel[v.snippet.channelId] = (perChannel[v.snippet.channelId] || 0) + 1) <= PER_CHANNEL)
  .map(v => ({ id: v.id, t: v.snippet.title, c: v.snippet.channelTitle, y: v.snippet.publishedAt.slice(0, 4), n: Number(v.statistics.viewCount), k: v.snippet.categoryId }))
  .filter(v => { const k = Math.floor(Math.log10(v.n)); return (count[k] = (count[k] || 0) + 1) <= PER_SIZE; });
await writeFile(OUT, JSON.stringify({ at: Date.now(), v: videos }));
console.log(`${videos.length} Videos gespeichert. Je Thema: ${TOPICS.map(t => t + "=" + videos.filter(v => v.k === t).length).join(" ")}.${lastError ? " Letzter Fehler: " + lastError.message : ""}`);
