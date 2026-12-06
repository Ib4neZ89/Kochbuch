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

Grundlagen · Vorspeisen & Salate · Suppen · Fleisch · Geflügel · Fisch · Vegetarisch · Beilagen · Saucen & Fonds · Grill · Brot & Teige · Gebäck & Torten · Desserts · Anhang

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
