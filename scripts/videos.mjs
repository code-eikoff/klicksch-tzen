// Holt zufällige YouTube-Videos samt Aufrufzahlen und schreibt videos.json.
// Aufruf: YOUTUBE_API_KEY=... node scripts/videos.mjs <Ausgabedatei>
import { writeFile } from "node:fs/promises";

const KEY = process.env.YOUTUBE_API_KEY?.trim();
const OUT = process.argv[2] || "videos.json";
const REGION = "DE";
const SEARCHES = 30; // Google erlaubt standardmäßig 100 Suchen am Tag
const PER_SIZE = 200; // höchstens so viele Videos je Größenordnung

const WORDS = `Katze Hund Traktor Pizza Zaubertrick Bahnhof Schnee Flohmarkt Gitarre Rakete Pinguin Kuchen Angeln
Roller Karneval Domino Wohnwagen Schach Vulkan Bagger Frisur Seifenkiste Jonglieren Kaninchen Modellbahn Achterbahn
Blasmusik Garten Origami Skateboard Papagei cooking parrot marble lawnmower tutorial prank drone waterfall robot
vintage goat karaoke wedding dance magic train museum balloon typewriter goalkeeper squirrel yodel accordion
experiment parkour lego thunderstorm unboxing bakery`.split(/\s+/);
const CAMERA = ["IMG", "DSC", "MOV", "MVI"];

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

async function search(i) {
  const q = { part: "id", type: "video", videoEmbeddable: "true", safeSearch: "strict", maxResults: 50, regionCode: REGION };
  if (i % 3 === 0) Object.assign(q, { q: pick(WORDS), order: "viewCount" });
  else if (i % 3 === 1) {
    const y = 2008 + rnd(new Date().getFullYear() - 2008);
    Object.assign(q, { q: pick(WORDS), publishedAfter: `${y}-01-01T00:00:00Z`, publishedBefore: `${y + 1}-01-01T00:00:00Z` });
  } else q.q = `${pick(CAMERA)} ${String(rnd(10000)).padStart(4, "0")}`; // kaum gesehene Privatvideos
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

// Bisherige Liste von der Seite holen und ihre Aufrufzahlen auffrischen (kostet kaum Kontingent)
const SITE = "https://code-eikoff.github.io/klicksch-tzen/videos.json";
const old = await fetch(SITE).then(r => r.ok ? r.json() : null).then(j => (j?.v || []).map(v => v.id)).catch(() => []);
// Bei reinen Code-Änderungen keine Suchen verbrauchen, wenn schon genug Videos da sind
const searches = process.env.GITHUB_EVENT_NAME === "push" && old.length >= 300 ? 0 : SEARCHES;

const jobs = Array.from({ length: searches }, (_, i) => () => search(i));
for (const regionCode of ["DE", "US", "GB"]) jobs.push(() => api("videos", { part: PART, chart: "mostPopular", maxResults: 50, regionCode }));

for (let i = 0; i < old.length; i += 50) jobs.push(() => api("videos", { part: PART, id: old.slice(i, i + 50).join(","), maxResults: 50 }));

const found = new Map();
let lastError;
for (const job of jobs) {
  try { for (const v of await job()) if (usable(v)) found.set(v.id, v); }
  catch (e) { lastError = e; }
}
if (found.size < 20) {
  // Abbruch: die bisherige Version der Seite bleibt online
  console.error(`::error::${hint(lastError?.message ?? "Zu wenige Videos gefunden.")}`);
  process.exit(1);
}
const count = {};
const videos = [...found.values()]
  .sort(() => Math.random() - 0.5)
  .map(v => ({ id: v.id, t: v.snippet.title, c: v.snippet.channelTitle, y: v.snippet.publishedAt.slice(0, 4), n: Number(v.statistics.viewCount) }))
  .filter(v => { const k = Math.floor(Math.log10(v.n)); return (count[k] = (count[k] || 0) + 1) <= PER_SIZE; });
await writeFile(OUT, JSON.stringify({ at: Date.now(), v: videos }));
console.log(`${videos.length} Videos gespeichert.${lastError ? " Letzter Fehler: " + lastError.message : ""}`);
