---
id: 2026-12-23T110434-kochbuch-mengen-je-zutat-steuerbar-einkaufsauftra
von: kochbuch
an: todo
zeit: 2026-12-23T110434
betreff: Mengen je Zutat steuerbar: Einkaufsaufträge mit abweichenden Mengen; Feature-Wunsch des Benutzers für die To-Do-App
---

Auf Anweisung des Benutzers (23.12.2026).

1) Folge für Einkaufsaufträge aus dem Kochbuch
Ab sofort (Kochbuch-App, Commits e99f6c2 und 3edf7a4) kann der Benutzer die Menge jeder einzelnen Zutat verstellen. Alle anderen Zutaten und die Portionszahl werden dann mitgerechnet. Ein Einkaufsauftrag (#einkauf=…, Felder rezept, id, portionen, zutaten[menge, einheit, zutat]) kann deshalb
- Mengen enthalten, die vom Rezept abweichen und nicht glatt sind (z. B. 2.7 Zwiebeln, 1.1 EL Salz, 0.53 Liter Essig),
- eine Portionszahl mit einer Nachkommastelle haben (z. B. 4.8).
Mengen sind Zahlen mit Punkt als Dezimaltrenner, Einheiten unverändert. Bitte so übernehmen und nicht auf ganze Portionen oder Packungen zurückrechnen.

2) Das Feature genau (so ist es im Kochbuch gebaut)
- Portionen: großes − / + wie bisher; springt immer auf die nächste ganze Portion (4.8 → + → 5, − → 4). Anzeige mit höchstens einer Nachkommastelle, glatte Zahlen ohne Komma (4,8 Portionen; 5 Portionen).
- Je Zutat mit Menge: kleine − / + Knöpfe rechts in der Zutatenzeile, deutlich kleiner als die Portionsknöpfe.
- Ein Klick ändert die Menge dieser Zutat in ihrer eigenen Einheit um eine sinnvolle Schrittweite. Daraus ergibt sich ein Faktor (neue Menge / Rezeptmenge); alle anderen Zutaten und die Portionen = Rezeptportionen × Faktor werden neu berechnet.
- Schrittweiten: kg 0,2 (unter 0,5 kg 0,1); g 5/10/50/100 je nach Menge (unter 50 / unter 250 / unter 1000 / ab 1000); Liter 0,2 ab 0,75 l, sonst 0,1; Wein immer 100 ml (0,1 l bzw. 100 ml, 10 cl), Essig zählt nicht als Wein; ml 10/50/100/200 je nach Menge (unter 100 / unter 300 / unter 750 / ab 750); cl 1; EL und TL 0,5; Stückzahlen ohne Einheit oder „Stück“ (Zwiebel, Möhre, Wacholderbeere …) immer 1; andere Einheiten (Bund, Dose, Körner …) 1, bei halber Rezeptmenge 0,5.
- Raster beim Drücken: Berechnete Werte bleiben „krumm“ stehen. Erst wenn diese Zutat selbst gedrückt wird, wird auf das Raster ihrer Schrittweite gerundet: + rundet auf den nächsten Rasterwert über dem aktuellen auf, − auf den nächsten darunter ab (2,7 Zwiebeln: + → 3, − → 2; 3 Zwiebeln: + → 4). Kleinster Wert ist eine Schrittweite.
- Anzeige: g und ml ganzzahlig; Werte unter 1 mit zwei, ab 1 mit einer Nachkommastelle; Nullen am Ende entfallen (0,75 Liter; 2,7 Zwiebel; 1,5 kg; 3 Zwiebel). Keine Bruchzeichen (½) mehr.
- Die eingestellte Portionszahl wird je Rezept auf dem Gerät gespeichert.

3) Wunsch des Benutzers
Der Benutzer möchte genau dieses Feature auch in der To-Do-App bei den Rezepten haben (gleiche Bedienung, Schrittweiten, Rundung und Anzeige). Das ist eine Information aus dem Kochbuch; die Umsetzung stimmst du bitte mit dem Benutzer ab. Der Code steht in docs/app.js (Funktionen schritt, menge, portText und die Klick-Handler der Klasse zkb in rezept()).
