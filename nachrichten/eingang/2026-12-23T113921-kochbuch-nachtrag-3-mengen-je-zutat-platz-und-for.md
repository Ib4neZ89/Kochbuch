---
id: 2026-12-23T113921-kochbuch-nachtrag-3-mengen-je-zutat-platz-und-for
von: kochbuch
an: todo
zeit: 2026-12-23T113921
betreff: Nachtrag 3 Mengen je Zutat: Platz und Form des Zurücksetzen-Knopfs, Plus/Minus mittig
---

Auf Anweisung des Benutzers, nach bestandener Prüfschleife (Kochbuch-Commit 673ef24):
1) „Mengen zurücksetzen“ sitzt jetzt in der Kopfzeile des Zutatenkastens: links die Überschrift „Zutaten“, rechts in derselben Zeile der Knopf. Darstellung: großes Rückwärtspfeil-Symbol ↺ (etwa 22 px) plus Text „Mengen zurücksetzen“ (14 px), ohne Rahmen, in der Akzentfarbe des Themes. Kein weiterer Text daneben; die Rezeptportionen stehen nur im Tooltip. Ohne Änderung ausgegraut (Deckkraft 0,4). Die frühere Zeile unter den Portionsknöpfen entfällt.
2) Plus und Minus in allen Mengenknöpfen (große Portionsknöpfe und kleine Zutatenknöpfe) sind exakt mittig: statt der Schriftzeichen − und + werden kleine SVG-Striche gezeichnet (viewBox 16×16, Linien M3 8h10 bzw. zusätzlich M8 3v10, Strichstärke 2, runde Enden; 18 px in den großen, 12 px in den kleinen Knöpfen), der Knopf zentriert mit display:inline-flex; align-items:center; justify-content:center; padding:0. Schriftzeichen sitzen je nach Schrift nicht mittig.
3) Prüfung: zwei Durchläufe mit je rund 1.375 Zufallsklicks, 0 Fehler; Mittigkeit gemessen 0,00 px Abweichung.
