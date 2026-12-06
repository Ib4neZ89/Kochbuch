{
const app = document.getElementById('app');
const km = document.getElementById('kochmodus');
let daten = null, filter = 'Alle', suche = '';
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem('kb-' + k)) ?? d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem('kb-' + k, JSON.stringify(v)); } catch (e) {} };
let einkauf = lsGet('einkauf', []);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function menge(m, einheit) {
  if (m == null) return '';
  // küchentauglich runden: Löffel, Stück und Liter auf Viertel, Gramm/Milliliter ganzzahlig (ab 100 auf 5), sonst eine Nachkommastelle
  let r;
  if (['EL', 'TL', '', 'Stk', 'l', 'Prise'].includes(einheit ?? '')) r = Math.max(0.25, Math.round(m * 4) / 4);
  else if (['g', 'ml'].includes(einheit)) r = m >= 100 ? Math.round(m / 5) * 5 : m >= 10 ? Math.round(m) : Math.round(m * 2) / 2;
  else r = Math.round(m * 10) / 10;
  const g = Math.trunc(r), rest = Math.round((r - g) * 100) / 100;
  const b = {0.25: '¼', 0.5: '½', 0.75: '¾'}[rest];
  if (b) return (g ? g : '') + b;
  return String(r).replace('.', ',');
}
function dauer(min) {
  if (!min) return '';
  const h = Math.floor(min / 60), m = min % 60;
  return (h ? h + ' h ' : '') + (m ? m + ' min' : '');
}
function gesamt(r) { const z = r.zeiten || {}; return (z.vorbereitung || 0) + (z.garen || 0) + (z.ruhen || 0); }

function zaehleEinkauf() { document.getElementById('einkaufZahl').textContent = einkauf.filter(x => !x.erledigt).length || ''; }

function liste() {
  const q = norm(suche);
  const treffer = daten.eintraege.filter(x => (filter === 'Alle' || x.kapitel === filter) && (!q || norm(JSON.stringify([x.titel, x.beschreibung, x.tags, x.zutaten])).includes(q)));
  const kapMit = daten.kapitel.filter(k => daten.eintraege.some(x => x.kapitel === k));
  let html = `<h1>Unser Kochbuch</h1><p class="sub">${daten.eintraege.filter(x => x.art === 'rezept').length} Rezepte · Stand ${esc(daten.stand)}</p>
  <input class="suche" id="suche" type="search" placeholder="Rezept oder Zutat suchen …" value="${esc(suche)}" aria-label="Suche">
  <div class="chips">${['Alle', ...kapMit].map(k => `<button class="chip" data-k="${esc(k)}" aria-pressed="${k === filter}">${esc(k)}</button>`).join('')}</div>`;
  if (!treffer.length) html += `<p class="leer">Nichts gefunden. Anderen Begriff versuchen oder Filter auf „Alle“ stellen.</p>`;
  for (const k of daten.kapitel) {
    const t = treffer.filter(x => x.kapitel === k).sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
    if (!t.length) continue;
    html += `<section class="kap"><h2>${esc(k)}</h2>${t.map(x => `<a class="eintrag" href="#${esc(x.id)}"><div><b>${esc(x.titel)}</b><p>${esc(x.beschreibung || '')}</p></div><span>${x.art === 'rezept' ? esc(dauer(gesamt(x))) : 'Wissen'}</span></a>`).join('')}</section>`;
  }
  app.innerHTML = html;
  const s = document.getElementById('suche');
  s.addEventListener('input', () => { suche = s.value; const pos = s.selectionStart; liste(); const n = document.getElementById('suche'); n.focus(); n.setSelectionRange(pos, pos); });
  app.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { filter = c.dataset.k; liste(); }));
}

function rezept(r) {
  let port = lsGet('port-' + r.id, r.portionen);
  const zeichne = () => {
    const f = port / r.portionen;
    const z = r.zeiten || {};
    const leiste = [['Gesamtzeit', dauer(gesamt(r))], ['Arbeitszeit', dauer(z.vorbereitung)], ['Koch-/Backzeit', dauer(z.garen)], ['Ruhen/Gehen', dauer(z.ruhen)], ['Schwierigkeit', r.schwierigkeit]].filter(x => x[1]);
    const nw = r.naehrwerte;
    app.innerHTML = `<a class="zurueck" href="#">← Alle Rezepte</a>
    <h1>${esc(r.titel)}</h1>${r.untertitel ? `<p class="untertitel">${esc(r.untertitel)}</p>` : ''}<p class="intro">${esc(r.beschreibung || '')}</p>
    <div class="leiste">${leiste.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    <div class="aktionen">
      <button class="btn haupt" id="kochen">Kochmodus</button><button class="btn" id="liste">Auf die Einkaufsliste</button><a class="btn" id="todo" href="#" target="_blank" rel="noopener">An To-Do-Einkaufsliste</a>
    </div>
    <div class="spalten"><aside class="zutaten"><h3>Zutaten</h3><div class="portionen"><span>Für <b>${port}</b> ${esc(r.einheitPortion || 'Portionen')}</span><button class="btn" id="minus" aria-label="weniger Portionen">−</button><button class="btn" id="plus" aria-label="mehr Portionen">+</button></div>${r.zutaten.map(g => (g.gruppe ? `<h4>${esc(g.gruppe)}</h4>` : '') + `<ul>${g.items.map(i => `<li><span class="m">${esc(menge(i.menge == null ? null : i.menge * f, i.einheit))} ${esc(i.einheit)}</span><span>${esc(i.zutat)}${i.hinweis ? `<i>${esc(i.hinweis)}</i>` : ''}</span></li>`).join('')}</ul>`).join('')}${r.allergene?.length ? `<p class="allergene"><b>Allergene</b> ${r.allergene.map(esc).join(' · ')}</p>` : ''}</aside>
    <div class="zub"><h3>Zubereitung</h3><ol>${r.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${r.warum ? `<div class="box"><h4>Warum es funktioniert</h4><p>${esc(r.warum)}</p></div>` : ''}
    ${r.tipps?.length ? `<div class="box"><h4>Tipps</h4><ul>${r.tipps.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${r.varianten?.length ? `<div class="box"><h4>Varianten</h4><ul>${r.varianten.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${nw ? `<h3 class="nwkopf">Nährwerte pro Portion</h3><div class="naehrwerte">${[['Energie', nw.kcal, 'kcal'], ['Eiweiß', nw.eiweiss, 'g'], ['Fett', nw.fett, 'g'], ['Kohlenhydrate', nw.kohlenhydrate, 'g']].filter(x => x[1] != null).map(([a, b, c]) => `<div><b>${String(b).replace('.', ',')} ${c}</b><span>${a}</span></div>`).join('')}</div>${nw.quelle ? `<p class="quelle">${esc(nw.quelle)}</p>` : ''}` : ''}
    ${r.quelle ? `<p class="quelle">Quelle: ${esc(r.quelle)}</p>` : ''}</div></div>`;
    document.getElementById('minus').onclick = () => { if (port > 1) { port--; lsSet('port-' + r.id, port); zeichne(); } };
    document.getElementById('plus').onclick = () => { port++; lsSet('port-' + r.id, port); zeichne(); };
    document.getElementById('kochen').onclick = () => kochmodus(r);
    document.getElementById('todo').href = todoLink(r, port, f);
    document.getElementById('liste').onclick = e => {
      for (const g of r.zutaten) for (const i of g.items) einkauf.push({ text: `${menge(i.menge == null ? null : i.menge * f, i.einheit)} ${i.einheit} ${i.zutat}`.trim(), rezept: r.titel, erledigt: false });
      lsSet('einkauf', einkauf); zaehleEinkauf(); e.target.textContent = 'Hinzugefügt ✓';
    };
  };
  zeichne();
}

function wissen(w) {
  app.innerHTML = `<a class="zurueck" href="#">← Übersicht</a><div class="wissen"><h1>${esc(w.titel)}</h1><p class="intro">${esc(w.beschreibung || '')}</p>
  ${w.abschnitte.map(a => `<h3>${esc(a.titel)}</h3>${a.text ? `<p>${esc(a.text)}</p>` : ''}${a.tabelle ? `<table><thead><tr>${a.tabelle[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${a.tabelle.slice(1).map(z => `<tr>${z.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}`).join('')}</div>`;
}

function einkaufsliste() {
  app.innerHTML = `<a class="zurueck" href="#">← Übersicht</a><div class="einkauf"><h1>Einkaufsliste</h1>
  ${einkauf.length ? `<ul>${einkauf.map((x, n) => `<li class="${x.erledigt ? 'erledigt' : ''}"><input type="checkbox" data-n="${n}" ${x.erledigt ? 'checked' : ''} aria-label="erledigt"><span>${esc(x.text)} <small style="color:var(--mut)">· ${esc(x.rezept)}</small></span></li>`).join('')}</ul>
  <div class="aktionen"><button class="btn" id="kopieren">Liste kopieren</button><button class="btn" id="erledigteWeg">Erledigte entfernen</button><button class="btn" id="alleWeg">Alles leeren</button></div>` : '<p class="leer">Noch leer. Im Rezept „Auf die Einkaufsliste“ tippen.</p>'}</div>`;
  app.querySelectorAll('input[data-n]').forEach(c => c.addEventListener('change', () => { einkauf[c.dataset.n].erledigt = c.checked; lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); }));
  const b = id => document.getElementById(id);
  if (b('kopieren')) {
    b('kopieren').onclick = e => navigator.clipboard.writeText(einkauf.filter(x => !x.erledigt).map(x => '• ' + x.text).join('\n')).then(() => e.target.textContent = 'Kopiert ✓', () => e.target.textContent = 'Kopieren nicht möglich');
    b('erledigteWeg').onclick = () => { einkauf = einkauf.filter(x => !x.erledigt); lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); };
    b('alleWeg').onclick = () => { einkauf = []; lsSet('einkauf', einkauf); zaehleEinkauf(); einkaufsliste(); };
  }
}

// Einkaufsauftrag an die To-Do-App (Format mit der To-Do-Session abgestimmt, 06.12.2026).
// Nur Zutaten (Menge, Einheit, Name) – keine Hinweise, Schritte oder Tipps (Anweisung Benutzer).
const TODO_APP = 'https://ib4nez89.github.io/To-Do-List-App/';
function todoLink(r, port, f) {
  const o = { rezept: r.titel, id: r.id, portionen: port, zutaten: r.zutaten.flatMap(g => g.items.map(i => {
    const m = i.menge == null ? null : Number(menge(i.menge * f, i.einheit).replace(/^(\d*)([¼½¾])$/, (_, g, b) => String((+g || 0) + {'¼': .25, '½': .5, '¾': .75}[b])).replace(',', '.'));
    return { menge: m, einheit: i.einheit || '', zutat: i.zutat };
  })) };
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return TODO_APP + '#einkauf=' + b64;
}

let wakeLock = null;
function kochmodus(r) {
  let n = 0;
  const zu = () => { km.hidden = true; document.removeEventListener('keydown', taste); wakeLock?.release?.(); wakeLock = null; };
  const taste = e => { if (e.key === 'ArrowRight') geh(1); else if (e.key === 'ArrowLeft') geh(-1); else if (e.key === 'Escape') zu(); };
  const geh = d => { n = Math.max(0, Math.min(r.schritte.length - 1, n + d)); zeichne(); };
  const zeichne = () => {
    km.innerHTML = `<div class="kopf"><span>${esc(r.titel)} · Schritt ${n + 1} von ${r.schritte.length}</span><button class="btn" id="kmZu">Schließen</button></div>
    <div class="schritt"><p>${esc(r.schritte[n])}</p></div>
    <div class="nav"><button class="btn" id="kmZurueck" ${n === 0 ? 'disabled' : ''}>← Zurück</button><button class="btn haupt" id="kmWeiter">${n === r.schritte.length - 1 ? 'Fertig' : 'Weiter →'}</button></div>`;
    km.querySelector('#kmZu').onclick = zu;
    km.querySelector('#kmZurueck').onclick = () => geh(-1);
    km.querySelector('#kmWeiter').onclick = () => n === r.schritte.length - 1 ? zu() : geh(1);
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

window.addEventListener('hashchange', route);
fetch('kochbuch.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { daten = d; zaehleEinkauf(); route(); })
  .catch(() => { app.innerHTML = '<p class="leer">Das Kochbuch konnte nicht geladen werden. Seite neu laden.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
