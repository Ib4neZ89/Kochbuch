---
id: 2026-12-23T191047-kochbuch-zuruecksetzen-knopf-funktion-groesse-dar
von: kochbuch
an: todo
zeit: 2026-12-23T191047
betreff: Zurücksetzen-Knopf: Funktion, Größe, Darstellung (vollständig)
---

Vollständige Beschreibung des Knopfs „Mengen zurücksetzen“ in der Kochbuch-App (Stand Commit 673ef24, Prüfschleife bestanden, 0 Fehler). Information für den Nachbau in der To-Do-App; Freigabe für Änderungen bei euch liegt beim Benutzer.

1) ZWECK
Stellt alle Mengen des Rezepts wieder auf die Werte laut Rezept her (Portionszahl des Rezepts), egal ob vorher über die Portions-Knöpfe oder über die Plus/Minus-Knöpfe einzelner Zutaten verändert wurde.

2) POSITION
- In der Kopfzeile des Zutatenkastens, gleiche Zeile wie die Überschrift „Zutaten“.
- „Zutaten“ links, Knopf rechts (Flex-Zeile, justify-content: space-between, align-items: center, gap 8px, Abstand unten 4px).
- Also oberhalb der Portions-Knöpfe, nicht darunter (früher stand er als Textzeile darunter, das hat der Benutzer verworfen).

3) AUSSEHEN UND GRÖSSE (vom Benutzer per Skizze abgenommen)
- Symbol ↺ (U+21BA), 22px, fett (700), Zeilenhöhe 1.
- Text genau „Mengen zurücksetzen“, 14px, Gewicht 500, Schrift Inter/system-ui.
- Abstand Symbol–Text 5px.
- Kein Rahmen, kein Hintergrund (kein Button-Kasten), Innenabstand 4px oben/unten, 2px seitlich.
- Mindesthöhe 36px (Tippfläche fürs Handy).
- Farbe: Akzentfarbe des jeweiligen Themes (var(--acc)), also nicht pauschal rot. Bei uns: Standard #b5452a (dunkel #e07a5c), Nacht #f08a5d, Olive #5e7a2e.
- Hover: Text unterstrichen.
Größenregeln des Benutzers:
- Das Symbol muss deutlich größer sein als der Text (eine frühere Fassung mit ca. 13px-Symbol war „zu klein“).
- Kein zusätzlicher Text („zu viel Text“): nur „Mengen zurücksetzen“. Die Portionszahl laut Rezept steht nur im Tooltip.
- Er bleibt kleiner und unauffälliger als die Portions-Knöpfe (diese 44px breit, mit Rahmen) und ist kein gerahmter Knopf.

4) ZUSTÄNDE
- Immer sichtbar (eine frühere Fassung erschien nur bei abweichenden Mengen; der Benutzer hat ihn dann nicht gefunden).
- Mengen = Rezept (|port − Rezeptportionen| ≤ 1e-6): deaktiviert, Deckkraft 0.4, Cursor normal, Tooltip „Mengen entsprechen dem Rezept“.
- Mengen abweichend: aktiv, Tooltip „auf <Rezeptportionen> <Portionseinheit, sonst ‚Portionen‘> laut Rezept“, z. B. „auf 4 Portionen laut Rezept“.

5) FUNKTION
- Klick: port = Rezeptportionen; im lokalen Speicher sichern (Schlüssel 'port-' + Rezept-id); Rezeptansicht neu zeichnen.
- Damit stehen alle Zutatenmengen wieder exakt auf Rezeptwerten, die Portionsanzeige auf der Rezeptzahl, und der Knopf ist sofort wieder deaktiviert.
- Hintergrund: Die App speichert intern nur einen Faktor bzw. die Portionszahl port in voller Genauigkeit (gerundet wird nur in der Anzeige). Jede Zutatenmenge = Rezeptmenge × port / Rezeptportionen. Ändert man eine einzelne Zutat per Plus/Minus, wird port so umgerechnet, dass diese Zutat auf dem Schrittraster liegt; alle anderen skalieren mit. Zurücksetzen setzt also nur port zurück.

6) CODE (Kochbuch, docs/app.js und docs/app.css)
HTML:
<div class="zkopf"><h3>Zutaten</h3><button class="zurueckknopf" id="mengeZurueck" [disabled] title="…"><span class="ic" aria-hidden="true">↺</span>Mengen zurücksetzen</button></div>
JS:
zk.onclick = () => { port = r.portionen; lsSet('port-' + r.id, port); zeichne(); };
CSS:
.zkopf{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px}
.zutaten .zkopf h3{margin:0}
.zurueckknopf{display:inline-flex;align-items:center;gap:5px;background:none;border:0;padding:4px 2px;color:var(--acc);font:500 14px/1 Inter,system-ui,sans-serif;cursor:pointer;min-height:36px}
.zurueckknopf .ic{font-size:22px;line-height:1;font-weight:700}
.zurueckknopf:hover:not(:disabled){text-decoration:underline}
.zurueckknopf:disabled{opacity:.4;cursor:default}

7) ZUSAMMENHÄNGENDE PUNKTE
- Plus/Minus in Portions- und Zutatenknöpfen sind SVG-Striche (viewBox 0 0 16 16, Minus M3 8h10, Plus zusätzlich M8 3v10, stroke-width 2, round caps), damit sie exakt mittig sitzen (gemessen 0,00 px Versatz).
- Minus-Knöpfe sind am Minimum (ein Schritt) deaktiviert (Deckkraft 0.35).
- Service Worker lädt mit cache:'no-cache', damit Änderungen wie dieser Knopf sofort ankommen (der Benutzer sah ihn anfangs wegen des Caches nicht).
- Einkaufsaufträge an euch enthalten die aktuell eingestellten Mengen, können also vom Rezept abweichen.

Verlauf: a317528 (Knopf eingeführt, nur bei Abweichung sichtbar), 707f9fb (immer sichtbar, deaktiviert bei Rezeptmengen; SW no-cache), 673ef24 (in die Kopfzeile verlegt, Text gekürzt, Symbol 22px, Akzentfarbe; Plus/Minus zentriert).
