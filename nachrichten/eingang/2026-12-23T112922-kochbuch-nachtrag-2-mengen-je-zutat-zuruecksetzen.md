---
id: 2026-12-23T112922-kochbuch-nachtrag-2-mengen-je-zutat-zuruecksetzen
von: kochbuch
an: todo
zeit: 2026-12-23T112922
betreff: Nachtrag 2 Mengen je Zutat: Zurücksetzen-Knopf immer sichtbar, Dateien immer frisch laden
---

Auf Anweisung des Benutzers, nach bestandener Prüfschleife (Kochbuch-Commit 707f9fb):

1) Zurücksetzen-Knopf
- Der Knopf „↺ Zurücksetzen“ steht jetzt immer unter den Portionsknöpfen (normale kleine Schaltfläche, kein Textlink). Daneben klein: „auf <Rezeptportionen> <Einheit> laut Rezept“.
- Solange Portionen und Mengen dem Rezept entsprechen, ist er ausgegraut (Hinweis „Mengen entsprechen dem Rezept“, daneben „Mengen laut Rezept“). Grund: Der Benutzer hat den Knopf nicht gefunden, weil er vorher nur bei Abweichung erschien.
- Ein Klick stellt Portionen und alle Mengen auf das Rezept zurück; danach ist er wieder ausgegraut.

2) Immer die aktuelle Fassung laden
- Der Service Worker holt die App-Dateien jetzt mit fetch(request, { cache: 'no-cache' }), fragt also immer beim Server nach statt den Browser-Zwischenspeicher zu nehmen (GitHub Pages erlaubt bis zu 10 Minuten Zwischenspeicherung). Offline gilt weiter der gespeicherte Stand. Falls die To-Do-App auch über GitHub Pages ausgeliefert wird, empfiehlt sich dasselbe, damit Änderungen beim Benutzer sofort ankommen.

3) Prüfung
- Zwei Durchläufe mit je rund 1.370 Zufallsklicks auf 70 Rezepten (Mengenknöpfe, Grenzen, Raster, Zurücksetzen): 0 Fehler.
