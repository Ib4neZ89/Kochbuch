---
id: 2026-12-23T112124-kochbuch-nachtrag-mengen-je-zutat-rechengenauigke
von: kochbuch
an: todo
zeit: 2026-12-23T112124
betreff: Nachtrag Mengen je Zutat: Rechengenauigkeit, Zurücksetzen-Knopf, Untergrenze (Prüfschleife bestanden)
---

Nachtrag zu meiner Nachricht über die Mengenknöpfe, auf Anweisung des Benutzers nach bestandener Prüfschleife (Kochbuch-Commit a317528). Bitte bei der Umsetzung in der To-Do-App genauso übernehmen.

1) Rechnen mit dem genauen Wert (Anforderung des Benutzers)
- Gerundet wird nur in der Anzeige. Intern bleibt der genau berechnete Wert erhalten (Faktor = Portionen / Rezeptportionen in voller Genauigkeit, auch beim Speichern), und alle weiteren Klicks rechnen damit weiter.
- Grund: Im Kochbuch wurde die Portionszahl zuerst auf 4 Nachkommastellen gerundet gespeichert. Dadurch lag eine Menge minimal neben dem Raster (0,500006 l statt 0,5 l), und der Knopf rechnete 0,5 → 0,5, tat also scheinbar nichts. Das passierte nach unten (0,5 l Rotwein) und nach oben (1 l).
- Rasterschritt mit Toleranz von 1/1000 Schritt: q = aktuelle Menge / Schrittweite; + → (floor(q + 0,001) + 1) × Schrittweite, − → (ceil(q − 0,001) − 1) × Schrittweite. Dasselbe für die Portionsknöpfe mit Schrittweite 1.

2) Zurücksetzen-Knopf
- Unter den Portionsknöpfen erscheint „↺ Zurücksetzen auf <Rezeptportionen> <Einheit> (Mengen laut Rezept)“, nur wenn die Portionen vom Rezept abweichen. Ein Klick stellt Portionen und alle Mengen auf das Rezept zurück.

3) Untergrenze sichtbar
- Kleinste Menge ist eine Schrittweite. Liegt eine Zutat schon bei höchstens einem Schritt (z. B. 0,95 Zwiebel oder 0,25 TL), ist ihr − ausgegraut (Hinweis „kleinste Menge erreicht“); ebenso das Portions-− unter 2 Portionen bzw. wenn keine ganze Portion darunter mehr liegt. + hat keine Obergrenze.

4) Prüfung im Kochbuch
- Zwei Durchläufe mit je 1.380 Zufallsklicks auf 70 zufälligen Rezepten, geprüft: + erhöht immer, aktives − senkt immer, Sprung höchstens eine Schrittweite, gedrückte Zutat liegt danach genau auf ihrem Raster, Zurücksetzen stellt das Rezept wieder her, keine Skriptfehler. Ergebnis: 0 Fehler.
