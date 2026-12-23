{
const app = document.getElementById('app');
const km = document.getElementById('kochmodus');
let daten = null, filter = 'Alle', suche = '', vorrat = '', nurFav = false, maxZeit = 0;
const ohne = new Set();
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem('kb-' + k)) ?? d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem('kb-' + k, JSON.stringify(v)); } catch (e) {} };
let einkauf = lsGet('einkauf', []);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Zählbares (Stück, Zehen, Gläser …) ab 3 auf ganze, darunter auf halbe Stücke runden
const ZAEHLBAR = ['', 'Stk', 'Stück', 'Zehe', 'Zehen', 'Dose', 'Dosen', 'Glas', 'kl. Glas', 'Bund', 'Pck.', 'Pkt.', 'Scheibe', 'Scheiben', 'Becher', 'Blatt', 'Zweig', 'Zweige', 'Stange', 'Körner', 'Kopf', 'Knolle', 'Kugel', 'Würfel', 'Tasse', 'Schälchen', 'Beutel', 'Paket', 'Rolle', 'Handvoll', 'Stiel', 'Stängel', 'Flasche', 'Msp.', 'Spritzer', 'Schuss'];
// Schrittweite der Mengenknöpfe je Zutat in ihrer eigenen Einheit (Anweisung Benutzer, 23.12.2026)
// Anzeige-Reihenfolge der Zutaten (Wunsch Benutzer 23.12.2026): 1 Fisch/Fleisch, 2 Fett, 3 Alkohol, 4 Brühe/Fond,
// 5 Gemüse/Pilze/Nüsse/Obst, 6 Soßen, 7 Gewürze/Kräuter, 8 Sonstiges. Innerhalb einer Kategorie Rezeptreihenfolge; Daten bleiben unverändert.
const ZUT_KAT = [
  [4, /bratensaft/],
  [8, /erdnussbutter|erdnussmus|mandelmus|buttermilch|saucenbinder|zuckercouleur|alkoholfrei|vanillezucker|vanillinzucker|bourbon-vanille|kräuterfrischkäse|kräuterquark|kräuterschmelz|kräuter-printen|gewürzspekulatius|lebkuchen|apfelkraut|gurkenflüssigkeit|gurkensud|saft|sirup|konfitüre|gelee|limonade|kartoffelmehl|kartoffelstärke|nutella|eistee|honig(?!melone)|salzwasser|mineralwasser|kaffeebohne|mit kräutern|parmesanrinde|maultaschen|trockenfr/],
  [1, /paprikawurst/],
  [5, /hülsenfrücht|essiggurke|gewürzgurke|petersilienwurzel|pfefferschote|fleischtomate|paprikaschote|spitzpaprika/],
  [4, /brühe|brühw|bouillon|fond(?![a-zäöüß])|^sud$/],
  [2, /öl(?![a-zäöüß])|butter|schmalz|margarine|ghee|fett/],
  [6, /essig|balsamico|sauce|soße|senf(?!körner)|ketchup|tomatenmark|paste(?!te)|maggi|flüssigwürze|ketjap|sambal|tabasco|pesto|ajvar|mayonnaise|salatcreme|meerrettich|worcester|hoisin|sriracha|teriyaki/],
  [3, /(?<!sch)wein|bier|\brum\b|\bgin\b|sekt|likör|madeira|marsala|\bsake\b|mirin|noilly|vermouth|wermut|cognac|calvados|kirschwasser|schnaps|whisky|bourbon|cachaça|tequila|wodka|campari|amaretto|cointreau|triple sec|cassis|angostura|geist/],
  [7, /salz|pfeffer|paprika|curry|kümmel|koriander|muskat|zimt|nelke|piment|wacholder|lorbeer|sternanis|kardamom|kurkuma|safran|chili(pulver|flocken|fäden)|cayenne|knoblauch(pulver|granulat)|zwiebelpulver|ingwerpulver|gewürz|kräuter|petersilie|basilikum|thymian|rosmarin|oregano|majoran|salbei|estragon|schnittlauch|minze|dill|bärlauch|beifuß|lavendel|zitronengras|bouquet|vanilleschote|senfkörner|kresse|zitronenschale|zitronenabrieb|orangenschale|flüssigrauch/],
  [1, /fleisch|rind|schwein|kalb|lamm|hähnchen|huhn|hühner|pute|\bente\b|gans|gänse|\breh|hirsch|wild|speck|schinken|wurst|würst|salami|bacon|pancetta|guanciale|hackfleisch|sojahack|sojaschnetzel|filet|steak|braten|keule|rücken|schnitzel|roulade|gulasch|kotelett|tafelspitz|roastbeef|tatar|leber|knochen|karkasse|lachs|fisch|garnele|sardelle|spanferkel|bauch|mettenden|pinkel|geflügel|lende|nacken|schulter|schlegel|beinscheibe|brust|brüste|tofu|seitan|schwarte|kasseler/],
  [5, /zwiebel|knoblauch|karotte|möhre|gelbrübe|sellerie|lauch|porree|paprika|peperon|chili|tomate|kartoffel|gurke|zucchini|aubergine|kohl|wirsing|kraut|spinat|mangold|brokkoli|rettich|radieschen|rucola|salat|pilz|champignon|spargel|erbse|bohne|linse|hülsenfrücht|\bmais|fenchel|kürbis|pak choi|sprosse|bambus|zuckerschote|schalotte|olive|kapern|ingwer|nüss|nuss|mandel|kerne|sesam|marone|apfel|äpfel|birne|banane|beere|kirsch|ananas|mango|kiwi|orange|zitrone|limette|melone|maracuja|passionsfrucht|pfirsich|früchte|obst|algen|nori|suppengrün|suppengemüse|wurzelwerk|gemüse|avocado/],
];
function zutKat(name) { const n = (name || '').toLowerCase(); for (const [k, re] of ZUT_KAT) if (re.test(n)) return k; return 8; }
const zutSortiert = items => items.map((i, ii) => [i, ii]).sort((a, b) => zutKat(a[0].zutat) - zutKat(b[0].zutat) || a[1] - b[1]);
function schritt(i) {
  const e = i.einheit || '', b = i.menge, wein = /wein/i.test(i.zutat || '') && !/essig/i.test(i.zutat || '');
  if (e === 'kg') return b >= 0.5 ? 0.2 : 0.1;
  if (e === 'g') return b >= 1000 ? 100 : b >= 250 ? 50 : b >= 50 ? 10 : 5;
  if (e === 'Liter' || e === 'l') return wein ? 0.1 : b >= 0.75 ? 0.2 : 0.1;        // Wein immer 100 ml
  if (e === 'ml') return wein ? 100 : b >= 750 ? 200 : b >= 300 ? 100 : b >= 100 ? 50 : 10;
  if (e === 'cl') return wein ? 10 : 1;
  if (e === 'EL' || e === 'TL') return 0.5;                                        // halber Löffel ist abschätzbar
  if (e === '' || e === 'Stück' || e === 'Stk') return 1;                          // Gemüse & Co. in ganzen Stücken
  return Number.isInteger(b) ? 1 : 0.5;
}
// Portionen mit höchstens einer Nachkommastelle, glatte Zahlen ohne
const portText = p => String(Math.round(p * 10) / 10).replace('.', ',');
const nimm = id => lsGet(id, []);
const gemerkt = id => nimm('fav').includes(id);

// ---------- Fotos: nur lokal im Browser (IndexedDB), nicht im öffentlichen Repo ----------
const fotoDB = new Promise((ok, nein) => { try { const r = indexedDB.open('kb-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); } catch (e) { nein(e); } });
const fotoTx = (modus, fn) => fotoDB.then(db => new Promise((ok, nein) => { const t = db.transaction('f', modus); const q = fn(t.objectStore('f')); t.oncomplete = () => ok(q?.result); t.onerror = () => nein(t.error); }));
const fotoUrls = {};
async function fotoUrl(id) {
  if (id in fotoUrls) return fotoUrls[id];
  try { const b = await fotoTx('readonly', st => st.get(id)); return fotoUrls[id] = b ? URL.createObjectURL(b) : null; } catch (e) { return fotoUrls[id] = null; }
}
async function fotoSpeichern(id, datei) {
  const bild = await createImageBitmap(datei); const max = 1400, f = Math.min(1, max / Math.max(bild.width, bild.height));
  const c = document.createElement('canvas'); c.width = Math.round(bild.width * f); c.height = Math.round(bild.height * f); c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85));
  await fotoTx('readwrite', st => st.put(blob, id)); if (fotoUrls[id]) URL.revokeObjectURL(fotoUrls[id]); delete fotoUrls[id];
}
async function fotoLoeschen(id) { await fotoTx('readwrite', st => st.delete(id)); if (fotoUrls[id]) URL.revokeObjectURL(fotoUrls[id]); delete fotoUrls[id]; }
// eigenes Foto (Gerät) hat Vorrang vor dem hinterlegten freien Bild (data-bild)
function fotosEinsetzen(wurzel) { wurzel.querySelectorAll('[data-foto]').forEach(async el => { const u = (await fotoUrl(el.dataset.foto)) || el.dataset.bild; if (u) { el.style.backgroundImage = `url("${u}")`; el.classList.add('hat'); } }); }
const bildNachweis = b => b && b.ki ? `<p class="bildnachweis">${esc(b.hinweis || 'KI-generiertes Symbolbild')} (${esc(b.urheber || 'KI')})</p>` : b ? `<p class="bildnachweis">${esc(b.hinweis || 'Foto')}: <a href="${esc(b.quelle)}" target="_blank" rel="noopener">${esc(b.urheber || 'unbekannt')}</a>, ${b.lizenzUrl ? `<a href="${esc(b.lizenzUrl)}" target="_blank" rel="noopener">${esc(b.lizenz)}</a>` : esc(b.lizenz)}</p>` : '';

const ICONS = { 'Grundlagen': '📘', 'Salat': '🥗', 'Suppen': '🍲', 'Eintöpfe': '🥘', 'Fleisch': '🥩', 'Fleischgerichte': '🥩', 'Braten': '🍖', 'Asiatisch': '🥢', 'Pasta': '🍝', 'Pizza': '🍕', 'Aufläufe': '🧀', 'Vegetarisch': '🥦', 'Pfannengerichte': '🍳', 'Dips, Dressings und Soßen': '🥣', 'Teig- und Backwaren': '🥨', 'Kuchen und Teilchen': '🍰', 'Desserts': '🍮', 'Drinks': '🍹', 'Gewürze': '🧂', 'Anhang': '📎', 'Alle': '📖' };
const ICON_DATEI = { 'Alle': 'alle', 'Grundlagen': 'grundlagen', 'Salat': 'salat', 'Suppen': 'suppen', 'Eintöpfe': 'eintoepfe', 'Fleisch': 'fleischgerichte', 'Fleischgerichte': 'fleischgerichte', 'Braten': 'braten', 'Asiatisch': 'asiatisch', 'Pasta': 'pasta', 'Pizza': 'pizza', 'Aufläufe': 'auflaeufe', 'Vegetarisch': 'vegetarisch', 'Pfannengerichte': 'pfannengerichte', 'Dips, Dressings und Soßen': 'dips-dressings-sossen', 'Teig- und Backwaren': 'teig-backwaren', 'Kuchen und Teilchen': 'kuchen-teilchen', 'Desserts': 'desserts', 'Drinks': 'drinks', 'Gewürze': 'gewuerze', 'Anhang': 'anhang' };
const kapIcon = k => ICON_DATEI[k] ? `<img class="icimg" src="icons/${ICON_DATEI[k]}.png" alt="" width="40" height="40">` : (ICONS[k] || '🍽️');
function sterne(w) { const v = Math.round(w * 2) / 2; return '★'.repeat(Math.floor(v)) + (v % 1 ? '⯪' : '') + '☆'.repeat(5 - Math.ceil(v)); }

// ---------- Timer: erkennt Zeitangaben in Arbeitsschritten ----------
const ZEIT_RE = /(\d+(?:[,.]\d+)?½?|½)(?:\s*(?:–|-|bis)\s*(\d+(?:[,.]\d+)?½?))?\s*(Sekunden|Minuten|Minute|Min\.?|Stunden|Stunde|Std\.?)(?![a-zäöü])/g;
const zahl = t => t === '½' ? 0.5 : parseFloat(t.replace('½', '').replace(',', '.') || '0') + (t.includes('½') ? 0.5 : 0);
function mitTimern(text, name) {
  return esc(text).replace(ZEIT_RE, (m, a, b, u) => {
    const f = /^Sek/.test(u) ? 1 / 60 : /^St/.test(u) ? 60 : 1;
    const min = zahl(a) * f;
    return `${m}<button class="timerbtn" data-min="${min}" data-name="${esc(name)}" aria-label="Timer ${esc(m)} starten">⏱</button>`;
  });
}
let timer = lsGet('timer', []);
const timerLeiste = document.createElement('div'); timerLeiste.className = 'timerleiste'; document.body.appendChild(timerLeiste);
function piep() {
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [0, .4, .8].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.3, ac.currentTime + t); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .25); }); } catch (e) {}
  navigator.vibrate?.([300, 150, 300, 150, 300]);
}
function timerStart(min, name) {
  timer.push({ ende: Date.now() + min * 60000, name, min, gemeldet: false });
  lsSet('timer', timer); Notification?.permission === 'default' && Notification.requestPermission?.().catch?.(() => {}); timerTick();
}
function timerTick() {
  const jetzt = Date.now();
  for (const t of timer) if (!t.gemeldet && t.ende <= jetzt) { t.gemeldet = true; lsSet('timer', timer); piep(); try { if (Notification.permission === 'granted') new Notification('Timer abgelaufen', { body: t.name }); } catch (e) {} }
  timerLeiste.innerHTML = timer.map((t, n) => { const rest = Math.max(0, Math.round((t.ende - jetzt) / 1000)); const h = Math.floor(rest / 3600), m = Math.floor(rest % 3600 / 60), s = rest % 60;
    return `<div class="${rest ? '' : 'fertig'}"><span>${esc(t.name)}</span><b>${rest ? (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0') : 'Fertig!'}</b><button data-t="${n}" aria-label="Timer entfernen">✕</button></div>`; }).join('');
  timerLeiste.hidden = !timer.length;
}
timerLeiste.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) { timer.splice(+b.dataset.t, 1); lsSet('timer', timer); timerTick(); } });
document.addEventListener('click', e => { const b = e.target.closest('.timerbtn'); if (b) { timerStart(+b.dataset.min, b.dataset.name); b.classList.add('laeuft'); } });
setInterval(timerTick, 1000);

// ---------- Einkaufsliste: Kategorien ----------
const KATEGORIEN = [
  ['Gewürze & Saucen', ['majoran', 'oregano', 'kreuzkummel', 'koriander', 'gyros', 'sauce', 'sosse', 'paste', 'essig', 'senf', 'ketchup', 'pulver', 'gewurz', 'salz', 'pfeffer', 'lorbeer', 'paprika edelsu', 'paprika gerauchert']],
  ['Konserven & Gläser', ['zitronensaft', 'kokosmilch', 'erdnussbutter', 'bambus', 'maiskolbchen', 'tomatenmark', 'passiert', 'dose']],
  ['Fleisch & Fisch', ['hahnchen', 'huhn', 'huhner', 'pute', 'schwein', 'steak', 'schnitzel', 'rind', 'hack', 'fleisch', 'lachs', 'fisch', 'speck', 'wurst', 'nacken', 'karkasse']],
  ['Getränke', ['saft', 'wein', 'bier']],
  ['Kühlregal', ['milch', 'sahne', 'butter', 'kase', 'joghurt', 'quark', 'hefe', 'schmand', 'creme', 'mozzarella', 'parmesan']],
  ['Trockenwaren', ['reis', 'nudel', 'pasta', 'spaghetti', 'mehl', 'zucker', 'gries', 'linse', 'haferflocken', 'semmelbrosel', 'ol']],
  ['Obst & Gemüse', ['paprika', 'zwiebel', 'knoblauch', 'ingwer', 'tomate', 'kartoffel', 'karotte', 'mohre', 'salat', 'lauch', 'sellerie', 'zitrone', 'limette', 'apfel', 'basilikum', 'petersilie', 'kohl', 'gurke', 'pilz', 'champignon', 'zucchini', 'spinat', 'chili', 'schnittlauch', 'thymian', 'rosmarin', 'krauter', 'zitronengras']],
];
function kategorie(z, einheit) {
  const n = norm(z);
  if (['TL', 'EL', 'Prise'].includes(einheit) && /thymian|rosmarin|petersilie|basilikum|krauter/.test(n) && !/frisch/.test(n)) return 'Gewürze & Saucen';
  if (/(^|\s)eier?(\s|$)/.test(n)) return 'Kühlregal';
  for (const [k, w] of KATEGORIEN) if (w.some(x => x === 'ol' ? /ol$/.test(n) : n.includes(x))) return k;
  return 'Sonstiges';
}
// Grundvorrat wird bei „Was kann ich kochen?“ nicht als fehlend gezählt
// dazu getrocknete Gewürze (Pulver, Paprika edelsüß/geräuchert, Pfeffer, Lorbeer), damit „Paprika“ nicht Paprikapulver trifft
const istVorrat = z => { const n = norm(z); return /(^|\s)(salz|wasser|zucker)$/.test(n) || /ol$/.test(n) || /pfeffer|pulver|edelsu|gerauchert|lorbeer|gewurz/.test(n); };

function menge(m, einheit) {
  if (m == null) return '';
  // Berechnete Werte werden „krumm“ gezeigt, nicht aufs Schrittraster gerundet (Anweisung Benutzer, 23.12.2026):
  // g/ml ganzzahlig, unter 1 zwei Nachkommastellen, sonst eine; Nullen am Ende entfallen
  const e = einheit ?? '';
  const r = ['g', 'ml'].includes(e) ? Math.round(m) : m < 1 ? Math.round(m * 100) / 100 : Math.round(m * 10) / 10;
  return String(r || (m > 0 ? (['g', 'ml'].includes(e) ? 1 : 0.01) : 0)).replace('.', ',');
}
function dauer(min) {
  if (!min) return '';
  if (min >= 1440) { const t = Math.floor(min / 1440), r = min % 1440; return t + (t === 1 ? ' Tag' : ' Tage') + (r ? ' ' + dauer(r) : ''); }
  const h = Math.floor(min / 60), m = min % 60;
  return ((h ? h + ' h ' : '') + (m ? m + ' min' : '')).trim();
}
function gesamt(r) { const z = r.zeiten || {}; return (z.vorbereitung || 0) + (z.garen || 0) + (z.ruhen || 0); }

function zaehleEinkauf() { document.getElementById('einkaufZahl').textContent = einkauf.filter(x => !x.erledigt).length || ''; }

function vorratsTreffer(r, begriffe) {
  const zut = r.zutaten.flatMap(g => g.items.map(i => i.zutat)).filter((z, n, a) => a.indexOf(z) === n);
  const pruef = zut.filter(z => !istVorrat(z));
  const da = pruef.filter(z => begriffe.some(t => norm(z).includes(t)));
  return { da, fehlt: pruef.filter(z => !da.includes(z)) };
}
// Schnellfilter: Gerichtsart und Küche (Rezept-tags); erscheinen nur, wenn ein Rezept das Stichwort trägt
const SCHNELL = ['Braten', 'Gulasch', 'Rouladen', 'Hack', 'Wild', 'Festtag', 'Party', 'Beilage', 'Thai', 'Chinesisch', 'Japanisch', 'Indisch', 'Vietnamesisch', 'Koreanisch'];
let stichwort = '';
// Favoriten je Gericht (Feld favorit 1-3 im Rezept, aus dem Repo; Entscheidung Benutzer 22.12.2026)
const FAV_TEXT = { 1: '🥇 Favorit', 2: '🥈 Platz 2', 3: '🥉 Platz 3' };
const favText = p => FAV_TEXT[p] || `Platz ${p}`;
const favBadge = x => x.favorit && x.gerichtN > 1 ? ` <span class="favbadge f${x.favorit}">${favText(x.favorit)}</span>` : '';
function gerichtListe(r) {
  if (!r.gericht || !(r.gerichtN > 1)) return '';
  const l = daten.eintraege.filter(x => x.gericht === r.gericht && x.kapitel === r.kapitel).sort((a, b) => (a.favorit || 99) - (b.favorit || 99) || a.titel.localeCompare(b.titel, 'de'));
  return `<section class="gerichte"><h3>Rezepte für „${esc(r.gericht)}“ (${l.length})</h3><ul>${l.map(x => `<li>${x.id === r.id ? `<b>${esc(x.titel)}</b> (dieses)` : `<a href="#${esc(x.id)}">${esc(x.titel)}</a>`}${x.favorit ? ` <span class="favbadge f${x.favorit}">${favText(x.favorit)}</span>` : ''}</li>`).join('')}</ul>
  <button class="btn klein" id="favEdit">✎ Favoriten bearbeiten</button><div id="favEditor" hidden></div></section>`;
}
// ---------- Favoriten in der App bearbeiten, gespeichert direkt im Repo (Entscheidung Benutzer, 23.12.2026) ----------
// Schreibt rezepte/<id>.json (Quelle) sowie docs/kochbuch.json und docs/rubriken.json (ausgelieferte Daten) in einem Commit.
// Zugang: GitHub-Zugangsschlüssel (fine-grained, nur dieses Repo, Contents: Read and write), nur im Browser dieses Geräts gespeichert.
const GH_REPO = 'Ib4neZ89/Kochbuch', GH_ZWEIG = 'main';
async function gh(tok, pfad, opt = {}) {
  const r = await fetch(`https://api.github.com/repos/${GH_REPO}${pfad}`, { ...opt, cache: 'no-store', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(`GitHub ${r.status}${t ? ': ' + t.slice(0, 160) : ''}`); e.status = r.status; throw e; }
  return r.json();
}
const b64Text = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
async function favSpeichern(tok, aend, gericht) {
  for (let versuch = 0; versuch < 3; versuch++) {
    const ref = await gh(tok, `/git/ref/heads/${GH_ZWEIG}`), basis = ref.object.sha;
    const com = await gh(tok, `/git/commits/${basis}`);
    const baum = await gh(tok, `/git/trees/${com.tree.sha}?recursive=1`);
    const lies = async pfad => { const t = baum.tree.find(x => x.path === pfad); if (!t) throw new Error(pfad + ' fehlt im Repo'); return JSON.parse(b64Text((await gh(tok, `/git/blobs/${t.sha}`)).content)); };
    const dateien = [];
    for (const [id, pl] of Object.entries(aend)) {
      const pfad = `rezepte/${id}.json`, r = await lies(pfad);
      if (pl) r.favorit = pl; else delete r.favorit;
      dateien.push({ path: pfad, mode: '100644', type: 'blob', content: JSON.stringify(r, null, 2) + '\n' });
    }
    const kb = await lies('docs/kochbuch.json');
    for (const x of kb.eintraege) if (x.id in aend) { if (aend[x.id]) x.favorit = aend[x.id]; else delete x.favorit; }
    dateien.push({ path: 'docs/kochbuch.json', mode: '100644', type: 'blob', content: JSON.stringify(kb, null, 1) });
    const rb = await lies('docs/rubriken.json');
    for (const x of rb.zuordnung || []) if (x.id in aend) x.favorit = aend[x.id] || null;
    dateien.push({ path: 'docs/rubriken.json', mode: '100644', type: 'blob', content: JSON.stringify(rb, null, 1) });
    const neuBaum = await gh(tok, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: com.tree.sha, tree: dateien }) });
    const text = `Favoriten „${gericht}“ in der App geändert\n\n` + Object.entries(aend).map(([id, p]) => `${id}: ${p ? 'Platz ' + p : 'kein Favorit'}`).join('\n');
    const neuCom = await gh(tok, '/git/commits', { method: 'POST', body: JSON.stringify({ message: text, tree: neuBaum.sha, parents: [basis] }) });
    try { await gh(tok, `/git/refs/heads/${GH_ZWEIG}`, { method: 'PATCH', body: JSON.stringify({ sha: neuCom.sha, force: false }) }); return; }
    catch (e) { if (e.status !== 422 || versuch === 2) throw e; }  // in der Zwischenzeit geändert: neu aufsetzen
  }
}
const favAnwenden = aend => { for (const x of daten.eintraege) if (x.id in aend) { if (aend[x.id]) x.favorit = aend[x.id]; else delete x.favorit; } };
// Bis GitHub Pages die neue Fassung ausliefert (etwa 1–2 Minuten), gelten die gespeicherten Änderungen aus dem Gerät
function favOffenAnwenden() {
  const offen = lsGet('favOffen', {}), rest = {};
  for (const [id, p] of Object.entries(offen)) { const x = daten.eintraege.find(e => e.id === id); if (x && (x.favorit || null) !== p) rest[id] = p; }
  favAnwenden(rest); lsSet('favOffen', rest);
}
function favEditorBinden(r, neu) {
  const knopf = document.getElementById('favEdit'); if (!knopf) return;
  knopf.onclick = () => {
    const box = document.getElementById('favEditor'); box.hidden = false; knopf.hidden = true;
    const l = daten.eintraege.filter(x => x.gericht === r.gericht && x.kapitel === r.kapitel);
    const titel = Object.fromEntries(l.map(x => [x.id, x.titel + (x.id === r.id ? ' (dieses)' : '')]));
    const rang = l.filter(x => x.favorit).sort((a, b) => a.favorit - b.favorit).map(x => x.id);
    const andere = () => l.filter(x => !rang.includes(x.id)).sort((a, b) => a.titel.localeCompare(b.titel, 'de')).map(x => x.id);
    const mal = (meldung = '') => {
      const tok = lsGet('ghToken', '');
      box.innerHTML = `<p class="favhilfe">Die Reihenfolge ist die Platzierung. ▲▼ verschiebt, „Entfernen“ nimmt den Platz weg, „Als Platz …“ macht ein Rezept zum Favoriten.</p>
      ${rang.length ? `<ol class="favliste">${rang.map((id, i) => `<li><span class="favbadge f${i + 1}">${esc(favText(i + 1))}</span><span class="t">${esc(titel[id])}</span><span class="k"><button class="btn klein" data-a="hoch" data-id="${esc(id)}" ${i ? '' : 'disabled'} aria-label="nach oben">▲</button><button class="btn klein" data-a="runter" data-id="${esc(id)}" ${i < rang.length - 1 ? '' : 'disabled'} aria-label="nach unten">▼</button><button class="btn klein" data-a="weg" data-id="${esc(id)}">Entfernen</button></span></li>`).join('')}</ol>` : '<p class="favhilfe">Noch kein Favorit.</p>'}
      ${andere().length ? `<h4>Ohne Platz</h4><ul class="favliste">${andere().map(id => `<li><span class="t">${esc(titel[id])}</span><span class="k"><button class="btn klein" data-a="dazu" data-id="${esc(id)}">Als Platz ${rang.length + 1}</button></span></li>`).join('')}</ul>` : ''}
      ${tok ? '' : `<div class="favschluessel"><label for="ghTok">GitHub-Zugangsschlüssel</label><input id="ghTok" type="password" autocomplete="off" placeholder="github_pat_…"><small>Einmal je Gerät nötig, damit die App im Repo speichern darf. Anlegen auf <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com › Fine-grained tokens</a>: nur Repository „Kochbuch“, Berechtigung „Contents: Read and write“. Der Schlüssel bleibt nur in diesem Browser.</small></div>`}
      <div class="favknoepfe"><button class="btn haupt" id="favSpeichern">Speichern</button><button class="btn" id="favAbbruch">Abbrechen</button>${tok ? '<button class="linkbtn" id="favTokWeg">Schlüssel auf diesem Gerät löschen</button>' : ''}</div><p class="favstatus" id="favStatus" role="status">${esc(meldung)}</p>`;
      box.querySelectorAll('[data-a]').forEach(k => k.onclick = () => {
        const id = k.dataset.id, i = rang.indexOf(id), a = k.dataset.a;
        if (a === 'hoch') [rang[i - 1], rang[i]] = [rang[i], rang[i - 1]];
        if (a === 'runter') [rang[i + 1], rang[i]] = [rang[i], rang[i + 1]];
        if (a === 'weg') rang.splice(i, 1);
        if (a === 'dazu') rang.push(id);
        mal();
      });
      document.getElementById('favAbbruch').onclick = () => neu();
      const weg = document.getElementById('favTokWeg'); if (weg) weg.onclick = () => { lsSet('ghToken', ''); mal('Schlüssel gelöscht.'); };
      document.getElementById('favSpeichern').onclick = async () => {
        const aend = {};
        for (const x of l) { const p = rang.indexOf(x.id) + 1 || null; if ((x.favorit || null) !== p) aend[x.id] = p; }
        if (!Object.keys(aend).length) return neu();
        const feld = document.getElementById('ghTok'); if (feld && feld.value.trim()) lsSet('ghToken', feld.value.trim());
        const tok2 = lsGet('ghToken', ''); if (!tok2) return mal('Bitte zuerst den GitHub-Zugangsschlüssel eintragen.');
        const st = document.getElementById('favStatus'); st.textContent = 'Speichere im Repo …'; box.querySelectorAll('button,input').forEach(k => k.disabled = true);
        try {
          await favSpeichern(tok2, aend, r.gericht);
          favAnwenden(aend); lsSet('favOffen', { ...lsGet('favOffen', {}), ...aend });
          neu(); const s2 = document.querySelector('.gerichte'); if (s2) s2.insertAdjacentHTML('beforeend', '<p class="favstatus">✓ Im Repo gespeichert. Auf anderen Geräten erscheint die Änderung nach ein bis zwei Minuten.</p>');
        } catch (e) {
          if (e.status === 401 || e.status === 403 || e.status === 404) { lsSet('ghToken', ''); mal('Der Schlüssel wurde abgelehnt (keine Berechtigung oder abgelaufen). Bitte einen neuen eintragen.'); }
          else mal('Speichern fehlgeschlagen: ' + e.message);
        }
      };
    };
    mal();
  };
}
// Gewählter Pfad in der Gruppenleiste (Kapitel › Gruppe › Untergruppe); wirkt als Filter (Anweisung Benutzer, 22.12.2026)
let gpfad = [];
let filterOffen = false;
// Darstellung der Rezeptliste (Anweisung Benutzer, 23.12.2026): Liste, Kacheln, Kompakt, Galerie; je Gerät gemerkt
const ANSICHTEN = { liste: 'Liste', kacheln: 'Kacheln', kompakt: 'Kompakt', galerie: 'Galerie (Bilder)' };
let ansicht = ANSICHTEN[lsGet('ansicht', 'liste')] ? lsGet('ansicht', 'liste') : 'liste';
let spalten = [0, 1, 2, 3, 4, 5, 6].includes(lsGet('spalten', 0)) ? lsGet('spalten', 0) : 0; // 0 = automatisch
// Mindestbreite je Spalte, damit Texte lesbar bleiben; reicht die Breite nicht, werden es weniger Spalten (Hinweis neben der Auswahl)
const MIN_SPALTE = { liste: 300, kompakt: 280, kacheln: 135, galerie: 110 };
function spaltenAnwenden() {
  let max = 6;
  app.querySelectorAll('.kap.sp').forEach(el => {
    const n = Math.max(1, Math.min(spalten, Math.floor((el.clientWidth + 18) / (MIN_SPALTE[ansicht] + 18))));
    max = Math.min(max, n);
    el.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
  });
  const h = document.getElementById('spHinweis');
  if (h) h.textContent = spalten && max < spalten ? `hier höchstens ${max}` : '';
}
addEventListener('resize', () => { if (app.querySelector('.kap.sp')) spaltenAnwenden(); });
function gruppenLeisten() {
  if (filter === 'Alle') return '';
  const pfade = [...new Set(daten.eintraege.filter(x => x.kapitel === filter && x.rubrik).sort((a, b) => (a.rs || 0) - (b.rs || 0)).map(x => x.rubrik))].map(r => r.split(' › '));
  if (!pfade.length) return '';
  let html = '';
  for (let i = 0; i <= gpfad.length; i++) {
    const kinder = [];
    for (const p of pfade) if (p.length > i && gpfad.slice(0, i).every((g, j) => p[j] === g) && !kinder.includes(p[i])) kinder.push(p[i]);
    if (!kinder.length) break;
    html += `<div class="chips gruppen" role="group" aria-label="${i ? 'Untergruppen von ' + esc(gpfad[i - 1]) : 'Gruppen in ' + esc(filter)}" data-ebene="${i}">${kinder.map(g => `<button class="chip" data-g="${esc(g)}" aria-pressed="${gpfad[i] === g}">${esc(g)}</button>`).join('')}</div>`;
  }
  return html ? `<div class="gleiste">${html}</div>` : '';
}
// Scrollt so, dass das Ziel direkt unter Kopfzeile und Gruppenleiste (beide bleiben oben stehen) beginnt
function hinScrollen(el, mitLeiste = true) {
  if (!el) return;
  const kopf = document.querySelector('.top')?.offsetHeight || 0, leiste = mitLeiste ? (app.querySelector('.gleiste')?.offsetHeight || 0) : 0;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - kopf - leiste - 8, behavior: 'smooth' });
}
function zurGruppe() {
  const ziel = gpfad.join(' › ');
  hinScrollen(ziel ? [...app.querySelectorAll('h3.rubrik')].find(e => e.dataset.r === ziel || e.dataset.r.startsWith(ziel + ' › ')) : app.querySelector('.kap'));
}
// Detailansicht je Kapitel (aufklappbar): Anzahl je Gruppe, Herkunft der Rezepte und Bilder
function kapDetail(k) {
  const alle = daten.eintraege.filter(x => x.kapitel === k);
  const rez = alle.filter(x => x.art === 'rezept');
  const zaehl = (l, f) => Object.entries(l.reduce((m, x) => { const v = f(x); if (v) m[v] = (m[v] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
  const rang = Object.fromEntries(rez.map(x => [x.rubrik || '', x.rs || 0]));
  const gruppen = zaehl(rez, x => x.rubrik || '').sort((a, b) => rang[a[0]] - rang[b[0]]);
  const herkunft = zaehl(rez, x => x.herkunft || 'Sonstige');
  const bilder = zaehl(rez, x => x.bild ? (x.bild.ki ? 'KI-generiert' : 'Foto mit Lizenz (Wikimedia Commons)') : 'ohne Bild');
  const ck = (daten.chefkochAnzahl || {})[k];
  const li = l => l.map(([a, n]) => `<li>${esc(a)}: <b>${n}</b></li>`).join('');
  return `<details class="kapdetail"><summary>Details</summary><p>${alle.length} ${alle.length === 1 ? 'Eintrag' : 'Einträge'}${rez.length !== alle.length ? `, davon ${rez.length} Rezepte` : ''}${ck ? ` · in der Chefkoch-Sammlung: ${ck}` : ''}</p>`
    + (gruppen.length > 1 || (gruppen[0] && gruppen[0][0]) ? `<h4>Gruppen</h4><ul>${li(gruppen)}</ul>` : '')
    + `<h4>Herkunft</h4><ul>${li(herkunft)}</ul><h4>Bilder</h4><ul>${li(bilder)}</ul></details>`;
}
function liste() {
  const q = norm(suche);
  const begriffe = vorrat.split(/[,;\n]+/).map(t => norm(t.trim())).filter(t => t.length >= 3);
  const favs = nimm('fav');
  const alleAllergene = [...new Set(daten.eintraege.flatMap(x => x.allergene || []))].sort();
  const gziel = filter !== 'Alle' && gpfad.length ? gpfad.join(' › ') : '';
  const nFilter = (nurFav ? 1 : 0) + (stichwort ? 1 : 0) + (maxZeit ? 1 : 0) + ohne.size;
  const treffer = daten.eintraege.filter(x => (filter === 'Alle' || x.kapitel === filter)
    && (!gziel || x.rubrik === gziel || (x.rubrik || '').startsWith(gziel + ' › '))
    && (!q || norm(JSON.stringify([x.titel, x.untertitel, x.beschreibung, x.tags, x.zutaten])).includes(q))
    && (!nurFav || favs.includes(x.id))
    && (!stichwort || (x.tags || []).some(t => norm(t) === norm(stichwort)))
    && (!maxZeit || (x.art === 'rezept' && gesamt(x) && gesamt(x) <= maxZeit))
    && (!ohne.size || (x.art === 'rezept' && x.allergene && !x.allergene.some(a => ohne.has(a)))));
  const meta = x => x.art === 'rezept' ? [x.chefkoch ? `<span class="st">★ ${String(x.chefkoch.bewertung).replace('.', ',')}</span>` : '', esc(dauer(gesamt(x))), esc(x.schwierigkeit || ''), x.portionen ? esc(`${x.portionen} ${x.einheitPortion || 'Portionen'}`) : ''].filter(Boolean).map(t => t.replace(/<[^>]+>/g, '').length <= 16 ? `<span class="mt">${t}</span>` : t).join(' · ') : 'Wissensseite';
  const zeile = x => `<a class="eintrag" href="#${esc(x.id)}">${x.art === 'rezept' ? `<span class="mini" data-foto="${esc(x.id)}"${x.bild ? ` data-bild="${esc(x.bild.datei)}"` : ''} aria-hidden="true">${ICONS[x.kapitel] || ''}</span>` : ''}<div class="txt"><b>${favs.includes(x.id) ? '<span class="stern">★</span> ' : ''}${esc(x.titel)}${favBadge(x)}</b><span class="meta">${meta(x)}</span><p>${esc(x.beschreibung || '')}</p></div><span class="zeit">${x.art === 'rezept' ? esc(dauer(gesamt(x))) : 'Wissen'}</span></a>`;
  let html = `<h1>Unser Kochbuch</h1><p class="sub">${daten.eintraege.filter(x => x.art === 'rezept').length} Rezepte · Stand ${esc(daten.stand)}</p>
  <input class="suche" id="suche" type="search" placeholder="Rezept oder Zutat suchen …" value="${esc(suche)}" aria-label="Suche">
  <div class="kacheln">${['Alle', ...daten.kapitel].map(k => { const n = k === 'Alle' ? daten.eintraege.length : daten.eintraege.filter(x => x.kapitel === k).length, ck = (daten.chefkochAnzahl || {})[k];
    return `<button class="kachel${n ? '' : ' leer'}" data-k="${esc(k)}" aria-pressed="${k === filter}"><span class="ic" aria-hidden="true">${kapIcon(k)}</span><b>${esc(k)}</b><small>${(() => { const r = daten.eintraege.filter(x => (k === 'Alle' || x.kapitel === k) && x.art === 'rezept').length, w = n - r; return n ? [r ? r + (r === 1 ? ' Rezept' : ' Rezepte') : '', w ? w + (w === 1 ? ' Wissensseite' : ' Wissensseiten') : ''].filter(Boolean).join(' · ') : 'noch leer'; })()}</small></button>`; }).join('')}</div>
  ${gruppenLeisten()}
  <div class="werkzeug"><details class="filterbox"${filterOffen ? ' open' : ''}><summary>Filter${nFilter ? ` <span class="zahl">${nFilter}</span>` : ''}</summary>
    <div class="fgruppe"><h4>Merkliste</h4><div class="chips"><button class="chip" id="fFav" aria-pressed="${nurFav}">★ Gemerkt</button></div></div>
    <div class="fgruppe"><h4>Gerichtsart und Küche</h4><div class="chips">${SCHNELL.filter(w => daten.eintraege.some(x => (x.tags || []).some(t => norm(t) === norm(w)))).map(w => `<button class="chip" data-w="${esc(w)}" aria-pressed="${stichwort === w}">${esc(w)}</button>`).join('')}</div></div>
    <div class="fgruppe"><h4>Zeit</h4><div class="chips">${[30, 60].map(m => `<button class="chip" data-z="${m}" aria-pressed="${maxZeit === m}">bis ${m} min</button>`).join('')}</div></div>
    <div class="fgruppe"><h4>Ohne Allergen</h4><div class="chips">${alleAllergene.map(a => `<button class="chip" data-a="${esc(a)}" aria-pressed="${ohne.has(a)}">ohne ${esc(a)}</button>`).join('')}</div></div>
  </details><div class="ansichtwahl"><label for="ansicht">Ansicht</label><select id="ansicht">${Object.entries(ANSICHTEN).map(([k, t]) => `<option value="${k}"${k === ansicht ? ' selected' : ''}>${t}</option>`).join('')}</select><label for="spalten">Spalten</label><select id="spalten">${[0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}"${n === spalten ? ' selected' : ''}>${n || 'Auto'}</option>`).join('')}</select><span id="spHinweis" class="sphinweis"></span></div></div>
  <p class="treffer">${treffer.length} ${treffer.length === 1 ? 'Eintrag' : 'Einträge'}${nFilter ? ` · ${nFilter} ${nFilter === 1 ? 'Filter' : 'Filter'} aktiv · <button class="linkbtn" id="fReset">zurücksetzen</button>` : ''}</p>
  ${ohne.size ? '<p class="hinweis">Rezepte ohne hinterlegte Allergene sind ausgeblendet.</p>' : ''}
  <details class="vorrat" ${vorrat ? 'open' : ''}><summary>Was kann ich kochen?</summary><label for="vorrat">Was ist da? Zutaten mit Komma trennen. Salz, Pfeffer, Zucker, Öl und Wasser zählen als Vorrat.</label><input class="suche" id="vorrat" placeholder="z. B. Hähnchen, Paprika, Reis" value="${esc(vorrat)}"></details>`;
  if (begriffe.length) {
    const rang = daten.eintraege.filter(x => x.art === 'rezept').map(r => ({ r, ...vorratsTreffer(r, begriffe) })).filter(x => x.da.length).sort((a, b) => a.fehlt.length - b.fehlt.length || b.da.length - a.da.length);
    html += `<section class="kap"><h2>Passt zu deinem Vorrat</h2>${rang.length ? rang.map(x => `<a class="eintrag" href="#${esc(x.r.id)}"><div><b>${esc(x.r.titel)}</b><p>${x.fehlt.length ? 'Es fehlt: ' + esc(x.fehlt.join(', ')) : 'Alles da.'}</p></div><span>${x.da.length} von ${x.da.length + x.fehlt.length}</span></a>`).join('') : '<p class="leer">Kein Rezept enthält diese Zutaten.</p>'}</section>`;
  }
  if (!treffer.length) html += `<p class="leer">Nichts gefunden. Anderen Begriff versuchen oder Filter zurücksetzen.</p>`;
  for (const k of daten.kapitel) {
    const t = treffer.filter(x => x.kapitel === k).sort((a, b) => (a.rs || 0) - (b.rs || 0) || (a.gericht || a.titel).localeCompare(b.gericht || b.titel, 'de') || (a.favorit || 9) - (b.favorit || 9) || a.titel.localeCompare(b.titel, 'de'));
    if (t.length) html += `<section class="kap ans-${ansicht}${spalten ? ' sp sp-' + spalten : ''}"><h2>${esc(k)}</h2>${kapDetail(k)}${t.map((x, n) => (x.rubrik && x.rubrik !== t[n - 1]?.rubrik ? `<h3 class="rubrik" data-r="${esc(x.rubrik)}">${esc(x.rubrik)}</h3>` : '') + zeile(x)).join('')}</section>`;
  }
  app.innerHTML = html;
  const fokus = (id, v) => { const n = document.getElementById(id); n.focus(); n.setSelectionRange(v, v); };
  const s = document.getElementById('suche');
  s.addEventListener('input', () => { suche = s.value; const pos = s.selectionStart; liste(); fokus('suche', pos); });
  const v = document.getElementById('vorrat');
  v.addEventListener('input', () => { vorrat = v.value; const pos = v.selectionStart; liste(); fokus('vorrat', pos); });
  app.querySelectorAll('.kachel[data-k]').forEach(c => c.addEventListener('click', () => { filter = c.dataset.k; gpfad = []; liste(); const gl = app.querySelector('.gleiste'); gl ? hinScrollen(gl, false) : hinScrollen(app.querySelector('.kap'), false); }));
  fotosEinsetzen(app);
  spaltenAnwenden();
  document.getElementById('ansicht').onchange = e => { ansicht = e.target.value; lsSet('ansicht', ansicht); liste(); };
  document.getElementById('spalten').onchange = e => { spalten = +e.target.value; lsSet('spalten', spalten); liste(); };
  const gl = app.querySelector('.gleiste'); if (gl) gl.style.top = (document.querySelector('.top')?.offsetHeight || 0) + 'px';
  app.querySelectorAll('.gruppen .chip[aria-pressed=true]').forEach(c => { const row = c.parentElement; if (c.offsetLeft + c.offsetWidth > row.clientWidth) row.scrollLeft = c.offsetLeft - 16; });
  app.querySelectorAll('.gruppen .chip[data-g]').forEach(c => c.addEventListener('click', () => { const i = +c.closest('.gruppen').dataset.ebene; gpfad = gpfad[i] === c.dataset.g ? gpfad.slice(0, i) : [...gpfad.slice(0, i), c.dataset.g]; liste(); hinScrollen(app.querySelector('.gleiste'), false); }));
  app.querySelectorAll('.chip[data-w]').forEach(c => c.addEventListener('click', () => { stichwort = stichwort === c.dataset.w ? '' : c.dataset.w; liste(); }));
  app.querySelectorAll('.chip[data-z]').forEach(c => c.addEventListener('click', () => { maxZeit = maxZeit === +c.dataset.z ? 0 : +c.dataset.z; liste(); }));
  app.querySelectorAll('.chip[data-a]').forEach(c => c.addEventListener('click', () => { ohne.has(c.dataset.a) ? ohne.delete(c.dataset.a) : ohne.add(c.dataset.a); liste(); }));
  document.getElementById('fFav').onclick = () => { nurFav = !nurFav; liste(); };
  app.querySelector('.filterbox').addEventListener('toggle', e => { filterOffen = e.target.open; });
  const fr = document.getElementById('fReset'); if (fr) fr.onclick = () => { nurFav = false; stichwort = ''; maxZeit = 0; ohne.clear(); liste(); };
}

function gekocht(id) { const g = nimm('gekocht-' + id), heute = new Date().toLocaleDateString('de-DE'); if (g[g.length - 1] !== heute) { g.push(heute); lsSet('gekocht-' + id, g); } }
function rezept(r) {
  let port = lsGet('port-' + r.id, r.portionen);
  const zeichne = () => {
    const f = port / r.portionen;
    const z = r.zeiten || {};
    const leiste = [['Gesamtzeit', dauer(gesamt(r))], ['Arbeitszeit', dauer(z.vorbereitung)], ['Koch-/Backzeit', dauer(z.garen)], ['Ruhen/Gehen', dauer(z.ruhen)], ['Schwierigkeit', r.schwierigkeit]].filter(x => x[1]);
    const nw = r.naehrwerte;
    app.innerHTML = `<a class="zurueck" href="#">← Alle Rezepte</a>
    <div class="hero" data-foto="${esc(r.id)}"><label class="fotoknopf">📷 <span>Foto hinzufügen</span><input type="file" accept="image/*" id="fotoWahl" hidden></label><button class="fotoknopf weg" id="fotoWeg" hidden>Eigenes Foto entfernen</button></div><div id="nachweis">${bildNachweis(r.bild)}</div>
    <h1>${esc(r.titel)}${favBadge(r)}</h1>${r.untertitel ? `<p class="untertitel">${esc(r.untertitel)}</p>` : ''}
    ${r.chefkoch ? `<p class="bewertung"><span class="sterne" aria-label="${String(r.chefkoch.bewertung).replace('.', ',')} von 5 Sternen">${sterne(r.chefkoch.bewertung)}</span> <b>${String(r.chefkoch.bewertung).replace('.', ',')}</b> <span>(${r.chefkoch.stimmen.toLocaleString('de-DE')} Stimmen bei Chefkoch${r.chefkoch.topRezept ? ' · Top-Rezept' : ''})</span></p>` : ''}<p class="intro">${esc(r.beschreibung || '')}</p>
    <div class="leiste">${leiste.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    <div class="aktionen">
      <button class="btn haupt" id="kochen">Kochmodus</button><button class="btn" id="liste">Auf die Einkaufsliste</button><a class="btn" id="todo" href="#" target="_blank" rel="noopener">An To-Do-Einkaufsliste</a>
      <button class="btn" id="merken" aria-pressed="${gemerkt(r.id)}">${gemerkt(r.id) ? '★ Gemerkt' : '☆ Merken'}</button><button class="btn" id="teilen">Teilen</button>
    </div>
    <div class="spalten"><aside class="zutaten"><div class="zkopf"><h3>Zutaten</h3><button class="zurueckknopf" id="mengeZurueck"${Math.abs(port - r.portionen) > 1e-6 ? ` title="auf ${esc(portText(r.portionen))} ${esc(r.einheitPortion || 'Portionen')} laut Rezept"` : ' disabled title="Mengen entsprechen dem Rezept"'}><span class="ic" aria-hidden="true">↺</span>Mengen zurücksetzen</button></div><div class="portionen"><span>Für <b>${portText(port)}</b> ${esc(r.einheitPortion || 'Portionen')}</span><button class="btn" id="minus" aria-label="weniger Portionen"${Math.ceil(port - 1e-3) - 1 < 1 ? ' disabled' : ''}><svg class="pm" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button><button class="btn" id="plus" aria-label="mehr Portionen"><svg class="pm" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg></button></div>${r.zutaten.map((g, gi) => (g.gruppe ? `<h4>${esc(g.gruppe)}</h4>` : '') + `<ul>${zutSortiert(g.items).map(([i, ii]) => `<li><span class="m">${esc(menge(i.menge == null ? null : i.menge * f, i.einheit))} ${esc(i.einheit)}</span><span class="zt">${esc(i.zutat)}${i.hinweis ? `<i>${esc(i.hinweis)}</i>` : ''}</span>${i.menge > 0 ? `<span class="zk"><button class="zkb" data-z="${gi}-${ii}" data-d="-1" aria-label="weniger ${esc(i.zutat)}"${Math.ceil(i.menge * f / schritt(i) - 1e-3) - 1 < 1 ? ' disabled title="kleinste Menge erreicht"' : ''}><svg class="pm" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button><button class="zkb" data-z="${gi}-${ii}" data-d="1" aria-label="mehr ${esc(i.zutat)}"><svg class="pm" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg></button></span>` : ''}</li>`).join('')}</ul>`).join('')}${r.allergene?.length ? `<p class="allergene"><b>Allergene</b> ${r.allergene.map(esc).join(' · ')}</p>` : ''}</aside>
    <div class="zub"><h3>Zubereitung</h3><ol>${r.schritte.map((s, n) => `<li>${mitTimern(s, r.titel + ' · Schritt ' + (n + 1))}</li>`).join('')}</ol>
    <p class="hinweis">⏱ neben einer Zeitangabe startet einen Timer.</p>
    ${r.warum ? `<div class="box"><h4>Warum es funktioniert</h4><p>${esc(r.warum)}</p></div>` : ''}
    ${r.tipps?.length ? `<div class="box"><h4>Tipps</h4><ul>${r.tipps.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${r.varianten?.length ? `<div class="box"><h4>Varianten</h4><ul>${r.varianten.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${gerichtListe(r)}
    ${nw ? `<h3 class="nwkopf">Nährwerte pro Portion</h3><div class="naehrwerte">${[['Energie', nw.kcal, 'kcal'], ['Eiweiß', nw.eiweiss, 'g'], ['Fett', nw.fett, 'g'], ['Kohlenhydrate', nw.kohlenhydrate, 'g']].filter(x => x[1] != null).map(([a, b, c]) => `<div><b>${String(b).replace('.', ',')} ${c}</b><span>${a}</span></div>`).join('')}</div>${nw.quelle ? `<p class="quelle">${esc(nw.quelle)}</p>` : ''}` : ''}
    <div class="box eigen"><h4>Meine Notizen</h4><textarea id="notiz" rows="3" placeholder="z. B. weniger Currypaste, Kinder mochten es">${esc(lsGet('notiz-' + r.id, ''))}</textarea>
    <p class="gekocht">${(() => { const g = nimm('gekocht-' + r.id); return g.length ? `Gekocht: ${g.length}×, zuletzt am ${esc(g[g.length - 1])}` : 'Noch nicht gekocht.'; })()} <button class="btn klein" id="gekocht">Heute gekocht</button></p></div>
    ${r.quelle ? `<p class="quelle">Quelle: ${esc(r.quelle)}</p>` : ''}
    ${r.chefkoch?.url ? `<p class="cklink"><a class="btn" href="${esc(r.chefkoch.url)}" target="_blank" rel="noopener">${r.chefkoch.direktlink ? 'Rezept auf Chefkoch öffnen ↗' : 'Auf Chefkoch suchen ↗'}</a>${r.chefkoch.direktlink ? '' : '<small>Direktlink noch nicht hinterlegt</small>'}</p>` : ''}</div></div>`;
    const zk = document.getElementById('mengeZurueck'); if (zk) zk.onclick = () => { port = r.portionen; lsSet('port-' + r.id, port); zeichne(); };
    // Portionsknöpfe springen auf die nächste ganze Portion
    document.getElementById('minus').onclick = () => { const n = Math.ceil(port - 1e-3) - 1; if (n >= 1) { port = n; lsSet('port-' + r.id, port); zeichne(); } };
    document.getElementById('plus').onclick = () => { port = Math.floor(port + 1e-3) + 1; lsSet('port-' + r.id, port); zeichne(); };
    // Mengenknöpfe je Zutat: neue Menge auf das Raster der Schrittweite, alle anderen Zutaten und die Portionen ziehen mit
    app.querySelectorAll('.zkb').forEach(k => k.onclick = () => {
      const [gi, ii] = k.dataset.z.split('-').map(Number), i = r.zutaten[gi].items[ii], s = schritt(i), jetzt = i.menge * f;
      // Toleranz von 1/1000 Schritt gegen Rechenungenauigkeit (sonst bleibt z. B. 0,500006 l bei − auf 0,5 l stehen)
      const q = jetzt / s, neu = Math.round((+k.dataset.d > 0 ? Math.floor(q + 1e-3) + 1 : Math.ceil(q - 1e-3) - 1) * s * 1e6) / 1e6;
      if (neu < s - 1e-9) return;
      port = r.portionen * neu / i.menge; lsSet('port-' + r.id, port); zeichne();
    });
    document.getElementById('kochen').onclick = () => kochmodus(r, f);
    favEditorBinden(r, zeichne);
    const hero = app.querySelector('.hero');
    fotoUrl(r.id).then(u => {
      if (u) { hero.style.backgroundImage = `url("${u}")`; hero.classList.add('hat'); hero.querySelector('span').textContent = 'Eigenes Foto ändern'; document.getElementById('fotoWeg').hidden = false; document.getElementById('nachweis').innerHTML = '<p class="bildnachweis">Eigenes Foto, nur auf diesem Gerät gespeichert</p>'; }
      else if (r.bild) { hero.style.backgroundImage = `url("${r.bild.datei}")`; hero.classList.add('hat'); hero.querySelector('span').textContent = 'Eigenes Foto'; }
    });
    document.getElementById('fotoWahl').onchange = async e => { const d = e.target.files[0]; if (!d) return; try { await fotoSpeichern(r.id, d); zeichne(); } catch (x) { alert('Das Foto konnte nicht gespeichert werden.'); } };
    document.getElementById('fotoWeg').onclick = async () => { if (confirm('Foto von diesem Gerät entfernen?')) { await fotoLoeschen(r.id); zeichne(); } };
    document.getElementById('merken').onclick = () => { const l = nimm('fav'); lsSet('fav', l.includes(r.id) ? l.filter(x => x !== r.id) : [...l, r.id]); zeichne(); };
    document.getElementById('teilen').onclick = e => { const url = location.href.split('#')[0] + '#' + r.id;
      if (navigator.share) navigator.share({ title: r.titel, url }).catch(() => {}); else navigator.clipboard?.writeText(url).then(() => e.target.textContent = 'Link kopiert ✓', () => {}); };
    document.getElementById('notiz').oninput = e => lsSet('notiz-' + r.id, e.target.value);
    document.getElementById('gekocht').onclick = () => { gekocht(r.id); zeichne(); };
    document.getElementById('todo').href = todoLink(r, port, f);
    document.getElementById('liste').onclick = e => {
      for (const g of r.zutaten) for (const i of g.items) einkauf.push({ menge: i.menge == null ? null : i.menge * f, einheit: i.einheit || '', zutat: i.zutat, rezept: r.titel, erledigt: false });
      lsSet('einkauf', einkauf); zaehleEinkauf(); e.target.textContent = 'Hinzugefügt ✓';
    };
  };
  zeichne();
}

function wissen(w) {
  app.innerHTML = `<a class="zurueck" href="#">← Übersicht</a><div class="wissen"><h1>${esc(w.titel)}</h1><p class="intro">${esc(w.beschreibung || '')}</p>
  ${w.abschnitte.map(a => `<h3>${esc(a.titel)}</h3>${a.text ? `<p>${esc(a.text)}</p>` : ''}${a.tabelle ? `<table><thead><tr>${a.tabelle[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${a.tabelle.slice(1).map(z => `<tr>${z.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`).join('')}</div>`;
}

const einkaufText = x => x.text ?? `${menge(x.menge, x.einheit)} ${x.einheit} ${x.zutat}`.replace(/\s+/g, ' ').trim();
function einkaufsliste() {
  // gleiche Zutat mit gleicher Einheit (offen) zusammenfassen, nach Kategorien gruppieren
  const zeilen = [];
  einkauf.forEach((x, n) => {
    const stamm = z => { const n = norm(z); return /[el]n$/.test(n) ? n.slice(0, -1) : n; }; // Zwiebeln = Zwiebel, Tomaten = Tomate
    const key = x.text ? 't' + n : [x.erledigt, stamm(x.zutat), x.einheit].join('|');
    let z = zeilen.find(z => z.key === key);
    if (!z) zeilen.push(z = { key, idx: [], menge: x.menge, einheit: x.einheit, zutat: x.zutat, text: x.text, rezepte: new Set(), erledigt: x.erledigt, kat: x.text ? 'Sonstiges' : kategorie(x.zutat, x.einheit) });
    else if (z.menge != null && x.menge != null) z.menge += x.menge; else if (x.menge != null) z.menge = x.menge;
    if (z.idx.length && x.zutat && x.zutat.length > z.zutat.length) z.zutat = x.zutat; // längere (Plural-)Form anzeigen
    z.idx.push(n); z.rezepte.add(x.rezept);
  });
  const kats = [...KATEGORIEN.map(k => k[0]), 'Sonstiges'].filter(k => zeilen.some(z => z.kat === k));
  app.innerHTML = `<a class="zurueck" href="#">← Übersicht</a><div class="einkauf"><h1>Einkaufsliste</h1>
  ${zeilen.length ? kats.map(k => `<h3>${esc(k)}</h3><ul>${zeilen.filter(z => z.kat === k).sort((a, b) => a.erledigt - b.erledigt).map(z => `<li class="${z.erledigt ? 'erledigt' : ''}"><input type="checkbox" data-n="${z.idx.join(',')}" ${z.erledigt ? 'checked' : ''} aria-label="erledigt"><span>${esc(einkaufText(z))} <small>· ${esc([...z.rezepte].join(', '))}</small></span></li>`).join('')}</ul>`).join('') + `
  <div class="aktionen"><button class="btn" id="kopieren">Liste kopieren</button><button class="btn" id="erledigteWeg">Erledigte entfernen</button><button class="btn" id="alleWeg">Alles leeren</button></div>` : '<p class="leer">Noch leer. Im Rezept „Auf die Einkaufsliste“ tippen.</p>'}</div>`;
  app.querySelectorAll('input[data-n]').forEach(c => c.addEventListener('change', () => { c.dataset.n.split(',').forEach(n => einkauf[n].erledigt = c.checked); lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); }));
  const b = id => document.getElementById(id);
  if (b('kopieren')) {
    b('kopieren').onclick = e => navigator.clipboard.writeText(kats.map(k => { const o = zeilen.filter(z => z.kat === k && !z.erledigt); return o.length ? k + ':\n' + o.map(z => '• ' + einkaufText(z)).join('\n') : ''; }).filter(Boolean).join('\n\n')).then(() => e.target.textContent = 'Kopiert ✓', () => e.target.textContent = 'Kopieren nicht möglich');
    b('erledigteWeg').onclick = () => { einkauf = einkauf.filter(x => !x.erledigt); lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); };
    b('alleWeg').onclick = () => { einkauf = []; lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); };
  }
}

// Einkaufsauftrag an die To-Do-App (Format mit der To-Do-Session abgestimmt, 06.12.2026).
// Nur Zutaten (Menge, Einheit, Name) – keine Hinweise, Schritte oder Tipps (Anweisung Benutzer).
const TODO_APP = 'https://ib4nez89.github.io/To-Do-List-App/';
function todoLink(r, port, f) {
  const o = { rezept: r.titel, id: r.id, portionen: Math.round(port * 10) / 10, zutaten: r.zutaten.flatMap(g => g.items.map(i => {
    const m = i.menge == null ? null : Number(menge(i.menge * f, i.einheit).replace(/^(\d*)([¼½¾])$/, (_, g, b) => String((+g || 0) + {'¼': .25, '½': .5, '¾': .75}[b])).replace(',', '.'));
    return { menge: m, einheit: i.einheit || '', zutat: i.zutat };
  })) };
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return TODO_APP + '#einkauf=' + b64;
}

let wakeLock = null;
function kochmodus(r, f = 1) {
  let zutatenAuf = false;
  let n = 0;
  const zu = () => { km.hidden = true; document.removeEventListener('keydown', taste); wakeLock?.release?.(); wakeLock = null; };
  const taste = e => { if (e.key === 'ArrowRight') geh(1); else if (e.key === 'ArrowLeft') geh(-1); else if (e.key === 'Escape') zu(); };
  const geh = d => { n = Math.max(0, Math.min(r.schritte.length - 1, n + d)); zeichne(); };
  const zeichne = () => {
    km.innerHTML = `<div class="kopf"><span>${esc(r.titel)} · Schritt ${n + 1} von ${r.schritte.length}</span><button class="btn" id="kmZu">Schließen</button></div>
    <div class="schritt"><p>${mitTimern(r.schritte[n], r.titel + ' · Schritt ' + (n + 1))}</p></div>
    <details class="kmzutaten" ${zutatenAuf ? 'open' : ''}><summary>Zutaten</summary><ul>${r.zutaten.flatMap(g => zutSortiert(g.items).map(x => x[0])).map(i => `<li><b>${esc(menge(i.menge == null ? null : i.menge * f, i.einheit))} ${esc(i.einheit)}</b> ${esc(i.zutat)}</li>`).join('')}</ul></details>
    <div class="nav"><button class="btn" id="kmZurueck" ${n === 0 ? 'disabled' : ''}>← Zurück</button><button class="btn haupt" id="kmWeiter">${n === r.schritte.length - 1 ? 'Fertig' : 'Weiter →'}</button></div>`;
    km.querySelector('#kmZu').onclick = zu;
    km.querySelector('#kmZurueck').onclick = () => geh(-1);
    km.querySelector('#kmWeiter').onclick = () => { if (n === r.schritte.length - 1) { gekocht(r.id); zu(); route(); } else geh(1); };
    km.querySelector('.kmzutaten').ontoggle = e => zutatenAuf = e.target.open;
  };
  km.hidden = false; zeichne(); document.addEventListener('keydown', taste);
  navigator.wakeLock?.request('screen').then(w => wakeLock = w, () => {});
}

function route() {
  if (!daten) return;
  const h = decodeURIComponent(location.hash.slice(1));
  window.scrollTo(0, 0);
  if (!h) return liste();
  if (h === 'einkauf') return einkaufsliste();
  const x = daten.eintraege.find(e => e.id === h);
  if (!x) return liste();
  document.title = x.titel + ' · Unser Kochbuch';
  x.art === 'rezept' ? rezept(x) : wissen(x);
}

// ---------- Themes ----------
const THEMES = { auto: 'Auto', papier: 'Papier', nacht: 'Nacht', olive: 'Olive', meer: 'Mittelmeer', kontrast: 'Kontrast' };
function themeSetzen(t) { document.documentElement.dataset.theme = t; lsSet('theme', t); document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--acc').trim().replace(/^light-dark.*/, '') || '#b5452a'); }
const themeWahl = document.getElementById('theme');
if (themeWahl) { themeWahl.innerHTML = Object.entries(THEMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join(''); themeWahl.value = lsGet('theme', 'auto'); themeWahl.onchange = () => themeSetzen(themeWahl.value); }
themeSetzen(lsGet('theme', 'auto'));

window.addEventListener('hashchange', route);
fetch('kochbuch.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { daten = d; favOffenAnwenden(); zaehleEinkauf(); route(); })
  .catch(() => { app.innerHTML = '<p class="leer">Das Kochbuch konnte nicht geladen werden. Seite neu laden.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
