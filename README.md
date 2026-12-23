# Unser Kochbuch

Rezepte, Kochgrundlagen und Handwerk (Grill, Fleischer, Bäcker, Konditor), als **Web-App** für Handy, Tablet und PC und als **PDF**.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `rezepte/` | ein Rezept je JSON-Datei (Format: siehe unten) |
| `wissen/` | Wissensseiten mit Text und Tabellen (Kerntemperaturen, Maße …) |
| `tools/build.py` | baut `docs/kochbuch.json`, `docs/druck.html` und `docs/kochbuch.pdf` |
| `docs/` | die Web-App (GitHub Pages: Branch `main`, Ordner `/docs`) |

Nach jeder Änderung an `rezepte/` oder `wissen/`:

```bash
python3 tools/build.py
```

## Kapitel

Grundlagen · Salat · Suppen · Eintöpfe · Fleisch (Chefkoch-Sammlungen Braten und Fleischgerichte) · Asiatisch · Pasta · Pizza · Aufläufe · Vegetarisch · Dips, Dressings und Soßen · Teig- und Backwaren · Kuchen und Teilchen · Desserts · Drinks · Gewürze (Rubrik Gewürzmischungen) · Anhang (die Sammlungen aus dem Chefkoch-Kochbuch plus Grundlagen, Gewürze, Anhang)

## Rezeptformat

```json
{
  "id": "dateiname-ohne-endung",
  "titel": "…", "kapitel": "Grill", "beschreibung": "ein bis zwei Sätze",
  "portionen": 4, "einheitPortion": "Portionen",
  "zeiten": {"vorbereitung": 20, "garen": 30, "ruhen": 0},
  "schwierigkeit": "leicht | mittel | anspruchsvoll",
  "tags": ["…"],
  "zutaten": [{"gruppe": "", "items": [{"menge": 500, "einheit": "g", "zutat": "…", "hinweis": ""}]}],
  "schritte": ["…"],
  "warum": "Technik dahinter", "tipps": ["…"], "varianten": ["…"],
  "quelle": "z. B. Chefkoch-Link oder Familienrezept"
}
```

Zeiten in Minuten. `menge` als Zahl (oder `null` für „nach Geschmack“), damit der Portionsrechner umrechnen kann. Zutaten in der Reihenfolge, in der sie verwendet werden.

## Web-App

Suche über Titel und Zutaten, Filter nach Kapitel, Portionsrechner, Kochmodus (Schritt für Schritt, Bildschirm bleibt an), Einkaufsliste, offline nutzbar, PDF-Download.

## Funktionen der App
- Portionsrechner mit küchentauglicher Rundung (Löffel auf Viertel, Stückzahlen auf halbe/ganze)
- Timer: ⏱ neben jeder Zeitangabe in den Schritten, mehrere parallel, Ton/Vibration, läuft weiter beim Seitenwechsel
- Kochmodus: großer Schritt, Display bleibt an, Zutaten ausklappbar, „Fertig“ zählt als gekocht
- „Was kann ich kochen?“: vorhandene Zutaten eingeben, Rezepte nach fehlenden Zutaten sortiert (Grundvorrat zählt nicht)
- Filter: gemerkt, bis 30/60 min, ohne bestimmte Allergene (nur Rezepte mit hinterlegten Allergenen)
- Merken (★), eigene Notizen, „gekocht“-Zähler je Rezept (nur im Browser gespeichert)
- Einkaufsliste nach Kategorien, gleiche Zutaten zusammengefasst; Auftrag an die To-Do-App (nur Zutaten)
- Teilen per Link, offline nutzbar, Druck/PDF
- Untergruppen: Feld `gruppe` als Pfad, z. B. `["Wild", "Reh", "Rehkeule"]`; Reihenfolge und bekannte Gruppen in `tools/build.py` (`GRUPPEN`). Fleisch: Tier > Stück (Stück nur ab etwa 3 Rezepten), Asiatisch: Art des Gerichts. Leere Gruppen erscheinen nicht, Rezepte ohne Gruppe stehen unter „Weitere“.
- Kacheln zeigen die Gesamtzahl der Rezepte; „Details“ unter jeder Kapitelüberschrift zeigt Anzahl je Gruppe, Herkunft (Feld `herkunft`, von `tools/build.py` aus `quelle`/`chefkoch` abgeleitet: Chefkoch, Eigenes Rezept, essen-und-trinken.de, Herstellerangaben …), Bilder und die Zahl der Chefkoch-Sammlung.
- `docs/rubriken.json`: Struktur (Kapitel › Gruppen) und Zuordnung je Rezept (Kapitel, Gruppe, Schnellfilter, Chefkoch-ID) für die To-Do-App und die Chefkoch-Sammlungen; wird bei jedem Build neu geschrieben.
- Schnellfilter (Gerichtsart und Küche) über `tags`: Braten, Gulasch, Rouladen, Hack, Wild, Festtag, Party, Beilage, Thai, Chinesisch, Japanisch, Indisch, Vietnamesisch, Koreanisch (Liste `SCHNELL` in `docs/app.js`).
- Optionale Rezeptfelder:, `untertitel`, `allergene` [..], `naehrwerte` {kcal, eiweiss, fett, kohlenhydrate, quelle}

## Bilder
- Hinterlegte Fotos sind frei lizenzierte Symbolbilder von Wikimedia Commons (`docs/bilder/`, Feld `bild` mit Urheber, Lizenz und Quelle); der Nachweis steht unter dem Bild und im PDF.
- Keine Fotos von Chefkoch: Das Repo und die Seite sind öffentlich, die Fotos dort sind urheberrechtlich geschützt.
- KI-generierte Symbolbilder (ChatGPT, über die Session „ChatGPT Prompt Expert“) liegen auf dem Branch `chatgpt-bilder` unter `chatgpt/rezeptbilder/<id>.jpg`; Übernahme mit `git fetch origin chatgpt-bilder && python3 tools/bilder_uebernehmen.py`, danach `python3 tools/build.py`. Sie sind in App und PDF als „KI-generiertes Symbolbild (ChatGPT)“ gekennzeichnet (Feld `bild.ki`).
- Kapitel-Icons: `docs/icons/<name>.png` (96 px, aus `chatgpt/kapitel-icons/` auf dem Branch `chatgpt-bilder`, KI-generiert); Zuordnung in `docs/app.js` (`ICON_DATEI`), Emoji nur noch als Ersatz.
- Eigene Fotos lassen sich je Rezept hochladen; sie bleiben nur im Browser des Geräts (IndexedDB) und haben Vorrang.

## Favoriten je Gericht

- `gericht` (optional): Name des Gerichts, wenn mehrere Rezepte dasselbe Gericht sind und nicht in einer Gericht-Gruppe stehen (z. B. „Aioli“, „Nussecken“). Ohne Angabe gilt die unterste Gruppe, wenn sie in `GERICHT_GRUPPEN` (`tools/build.py`) steht, sonst der Titel.
- `favorit` (optional): 1, 2, 3 … = Rangfolge innerhalb des Gerichts (keine Obergrenze). Die App zeigt 🥇 Favorit / 🥈 Platz 2 / 🥉 Platz 3 / Platz 4 …, sortiert danach und listet auf jeder Rezeptseite die anderen Rezepte desselben Gerichts. Über „Favoriten bearbeiten“ lassen sich Plätze in der App setzen, entfernen und umsortieren; gespeichert wird direkt im Repo mit einem GitHub-Zugangsschlüssel (fine-grained, nur dieses Repo, „Contents: Read and write“), der nur im Browser des Geräts liegt.
- `docs/rubriken.json` enthält je Rezept `gericht` und `favorit`.
- Untergruppe je Gericht: Haben 2 oder mehr Rezepte einer Gruppe dasselbe `gericht`, legt der Build automatisch eine Untergruppe mit dem Namen des Gerichts an (z. B. Drinks › Alkoholhaltig › Cocktails und Longdrinks › Mai Tai). `docs/rubriken.json` enthält die so ergänzte Gruppe.
