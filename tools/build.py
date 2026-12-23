#!/usr/bin/env python3
"""Baut aus rezepte/*.json und wissen/*.json:
   docs/kochbuch.json  (Daten der Web-App)
   docs/druck.html     (Druckfassung)
   docs/kochbuch.pdf   (über tools/pdf.js mit Chromium; mit --ohne-pdf überspringen)"""
import json, glob, os, sys, html, subprocess, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KAPITEL = ["Grundlagen", "Salat", "Suppen", "Eintöpfe", "Fleisch", "Asiatisch", "Pasta", "Pizza", "Aufläufe",
           "Vegetarisch", "Pfannengerichte", "Dips, Dressings und Soßen", "Teig- und Backwaren", "Kuchen und Teilchen", "Desserts", "Drinks", "Gewürze", "Anhang"]
# Kapitel = Sammlungen des Chefkoch-Kochbuchs des Benutzers (bestand/chefkoch.md) plus Grundlagen, Gewürze, Anhang;
# die Sammlungen Braten und Fleischgerichte sind im Kapitel Fleisch zusammengefasst (Entscheidung Benutzer, 20.12.2026)
CHEFKOCH_ANZAHL = {"Asiatisch": 37, "Aufläufe": 24, "Desserts": 15, "Dips, Dressings und Soßen": 39, "Drinks": 82, "Eintöpfe": 11, "Fleisch": 111, "Kuchen und Teilchen": 10, "Pasta": 16, "Pfannengerichte": 16, "Pizza": 13, "Salat": 9, "Suppen": 22, "Teig- und Backwaren": 15, "Vegetarisch": 11}
# Untergruppen (Feld "gruppe" im Rezept, Pfad als Liste). Reihenfolge hier = Reihenfolge in App und PDF;
# nicht aufgeführte Gruppen folgen alphabetisch, Rezepte ohne Gruppe stehen unter "Weitere". Leere Gruppen erscheinen nicht.
# Fleisch: Tier > (Stück, nur ab etwa 3 Rezepten). Gerichtsart (Braten, Gulasch, Rouladen, Hack …) als Schnellfilter über tags.
GRUPPEN = {
    "Fleisch": ["Rind", "Rind/Braten", "Rind/Sauerbraten", "Rind/Gulasch", "Rind/Rouladen", "Rind/Roastbeef", "Rind/Boeuf Bourguignon",
                "Kalb", "Kalb/Kalbsbraten", "Kalb/Ossobuco", "Kalb/Saltimbocca",
                "Schwein", "Schwein/Schweinebraten", "Schwein/Rollbraten", "Schwein/Filet", "Schwein/Filet/Filet im Blätterteig", "Schwein/Schnitzel", "Schwein/Gyros",
                "Lamm", "Lamm/Lammkeule", "Pferd", "Pferd/Sauerbraten",
                "Geflügel", "Geflügel/Hähnchen", "Geflügel/Hähnchen/Keulen und Schenkel", "Geflügel/Hähnchen/Coq au Vin", "Geflügel/Pute",
                "Geflügel/Gans und Ente", "Geflügel/Gans und Ente/Gänsebraten", "Geflügel/Gans und Ente/Entenbraten",
                "Hackfleisch", "Hackfleisch/Hackbraten", "Hackfleisch/Kohlrouladen", "Wild", "Wild/Reh", "Wild/Reh/Rehkeule", "Wild/Reh/Rehrücken", "Wild/Hirsch", "Wild/Wildschwein"],
    "Asiatisch": ["Currys", "Wok und Pfanne", "Nudeln und Reis", "Suppen", "Teigtaschen und Snacks"],
    "Salat": ["Kartoffelsalate", "Nudelsalate", "Blattsalate"],
    "Suppen": ["Kartoffelsuppe", "Zwiebelsuppe", "Minestrone", "Gulaschsuppen", "Partysuppen"],
    "Eintöpfe": ["Linseneintopf"],
    "Pasta": ["Spaghetti Carbonara", "Käsespätzle", "Gnocchi"],
    "Aufläufe": ["Nudelaufläufe", "Lasagne", "Cannelloni", "Kartoffelgratin", "Gemüse"],
    "Vegetarisch": ["Reibekuchen", "Ratatouille", "Risotto"],
    "Pfannengerichte": ["Gemüsepfannen", "Gemüsepfannen mit Fleisch", "Pilzpfannen", "Pfannkuchen und Crêpes"],
    "Dips, Dressings und Soßen": ["Bratensoße", "Rotweinsoße", "Pfeffersoße", "Pilz- und Jägersoße", "Rahmsoße", "Zwiebelsoße", "Béchamel und helle Soße", "Käsesoße", "Sauce Hollandaise", "Pesto"],
    "Teig- und Backwaren": ["Quiche", "Zwiebelkuchen"],
    "Kuchen und Teilchen": ["Tarte au Chocolat"],
    "Pizza": ["Teige", "Pizza und Calzone", "Pizzabrötchen", "Flammkuchen"],
    "Desserts": ["Tiramisu", "Crème brûlée", "Mousse au Chocolat", "Panna cotta"],
    "Drinks": ["Alkoholfrei", "Alkoholfrei/Bowlen", "Alkoholfrei/Limonaden", "Alkoholfrei/Eistee", "Alkoholfrei/Smoothies und Shakes", "Alkoholfrei/Smoothies und Shakes/Milchshakes", "Alkoholfrei/Smoothies und Shakes/Eisshakes", "Alkoholfrei/Smoothies und Shakes/Grüne Smoothies", "Alkoholfrei/Smoothies und Shakes/Obst-Smoothies",
               "Alkoholhaltig", "Alkoholhaltig/Cocktails und Longdrinks", "Alkoholhaltig/Bowlen", "Alkoholhaltig/Liköre", "Alkoholhaltig/Punsch und Glühwein"],
    # Drinks nach den Getränke-Kategorien von Chefkoch (Entscheidung Benutzer, 22.12.2026); leere Gruppen erscheinen nicht
    "Gewürze": ["Gewürzmischungen"],
}

# Gruppen, die ein einzelnes Gericht sind: Rezepte darin gelten als Varianten desselben Gerichts (Favoriten Platz 1-3).
# In anderen Gruppen ist jedes Rezept ein eigenes Gericht; gleiche Gerichte dort über das Feld "gericht" im Rezept zusammenfassen.
# (Entscheidung Benutzer, 22.12.2026)
GERICHT_GRUPPEN = {
    "Desserts/Tiramisu": "Tiramisu", "Fleisch/Rind/Braten": "Rinderbraten", "Fleisch/Rind/Rouladen": "Rinderrouladen",
    "Fleisch/Schwein/Gyros": "Gyros", "Fleisch/Hackfleisch/Hackbraten": "Hackbraten", "Fleisch/Wild/Reh/Rehkeule": "Rehkeule",
    "Fleisch/Geflügel/Pute": "Putenbraten", "Fleisch/Geflügel/Gans und Ente/Gänsebraten": "Gänsebraten",
    "Fleisch/Geflügel/Gans und Ente/Entenbraten": "Entenbraten",
    # Chefkoch-Abruf 23.12.2026: Gruppen, die genau ein Gericht sind
    "Fleisch/Rind/Sauerbraten": "Sauerbraten vom Rind", "Fleisch/Pferd/Sauerbraten": "Sauerbraten vom Pferd",
    "Fleisch/Rind/Gulasch": "Rindergulasch", "Fleisch/Schwein/Filet/Filet im Blätterteig": "Schweinefilet im Blätterteig",
    "Salat/Kartoffelsalate": "Kartoffelsalat", "Dips, Dressings und Soßen/Sauce Hollandaise": "Sauce Hollandaise und Béarnaise",
    "Pfannengerichte/Gemüsepfannen": "Gemüsepfanne", "Pfannengerichte/Gemüsepfannen mit Fleisch": "Gemüsepfanne mit Fleisch",
    "Pfannengerichte/Pilzpfannen": "Pilzpfanne",
    "Drinks/Alkoholfrei/Smoothies und Shakes/Milchshakes": "Milchshake", "Drinks/Alkoholfrei/Smoothies und Shakes/Eisshakes": "Eisshake",
    "Drinks/Alkoholfrei/Smoothies und Shakes/Grüne Smoothies": "Grüner Smoothie", "Drinks/Alkoholfrei/Smoothies und Shakes/Obst-Smoothies": "Obst-Smoothie",
    "Fleisch/Geflügel/Hähnchen/Keulen und Schenkel": "Hähnchenkeulen", "Aufläufe/Lasagne": "Lasagne",
    "Aufläufe/Nudelaufläufe": "Nudelauflauf", "Pizza/Teige": "Pizzateig", "Pizza/Flammkuchen": "Flammkuchen",
    "Pizza/Pizzabrötchen": "Pizzabrötchen", "Salat/Nudelsalate": "Nudelsalat", "Suppen/Gulaschsuppen": "Gulaschsuppe",
    "Suppen/Partysuppen": "Partysuppe",
}

def gerichte_setzen(eintraege):
    """Setzt gericht (Name) und gerichtN (Zahl der Rezepte dieses Gerichts); prüft favorit (ganze Zahl ab 1, je Gericht eindeutig)."""
    for x in eintraege:
        if x.get("art") != "rezept": continue
        pfad = "/".join([x["kapitel"]] + list(x.get("gruppe") or []))
        x["gericht"] = x.get("gericht") or GERICHT_GRUPPEN.get(pfad) or x["titel"]
    zahl = {}
    for x in eintraege:
        if x.get("gericht"): zahl.setdefault((x["kapitel"], x["gericht"]), []).append(x)
    for (k, g), l in zahl.items():
        plaetze = [x["favorit"] for x in l if x.get("favorit")]
        if any(not isinstance(p, int) or p < 1 for p in plaetze) or len(plaetze) != len(set(plaetze)):
            sys.exit(f"Favoriten für Gericht {g!r} ({k}) ungültig: Plätze {plaetze} (erlaubt ab 1, je Platz einmal)")
        for x in l: x["gerichtN"] = len(l)
    # Untergruppe je Gericht: Gibt es in einer Gruppe 2 oder mehr Rezepte desselben Gerichts, bekommen sie
    # eine eigene Untergruppe mit dem Namen des Gerichts (Anweisung Benutzer, 22.12.2026). Entfällt, wenn die Gruppe
    # selbst schon das Gericht ist (GERICHT_GRUPPEN).
    je_gruppe = {}
    for x in eintraege:
        if x.get("art") != "rezept": continue
        je_gruppe.setdefault((x["kapitel"], tuple(x.get("gruppe") or ()), x["gericht"]), []).append(x)
    for (k, gr, g), l in je_gruppe.items():
        if len(l) < 2 or "/".join((k,) + gr) in GERICHT_GRUPPEN or (gr and gr[-1] == g): continue
        for x in l: x["gruppe"] = list(gr) + [g]

def gruppen_sortieren(eintraege):
    """Setzt rubrik (Anzeigetext der Gruppe) und rs (Sortierrang der Gruppe im Kapitel)."""
    for k in KAPITEL:
        reihe = GRUPPEN.get(k, [])
        def schluessel(g):
            if not g: return [(9999, "")]
            return [(reihe.index("/".join(g[:i + 1])) if "/".join(g[:i + 1]) in reihe else 5000, g[i].lower()) for i in range(len(g))]
        rez = [x for x in eintraege if x.get("kapitel") == k]
        hat = any(x.get("gruppe") for x in rez)
        pfade = sorted({tuple(x.get("gruppe") or ()) for x in rez}, key=lambda g: schluessel(list(g)))
        for x in rez:
            g = tuple(x.get("gruppe") or ())
            x["rs"] = pfade.index(g)
            if g: x["rubrik"] = " › ".join(g)
            elif hat: x["rubrik"] = "Weitere"

def lade(ordner, art):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, ordner, "*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        d["art"] = art
        # Allergene einheitlich benennen (Filter „ohne …“ sonst doppelt)
        if d.get("allergene"): d["allergene"] = list(dict.fromkeys({"Eier": "Ei", "Gluten (Weizen)": "Gluten"}.get(x, x) for x in d["allergene"]))
        if d.get("kapitel") not in KAPITEL:
            sys.exit(f"{f}: unbekanntes Kapitel {d.get('kapitel')!r}; erlaubt: {', '.join(KAPITEL)}")
        out.append(d)
    return out

def e(s): return html.escape(str(s), quote=True)

def menge(m):
    if m is None: return ""
    if abs(m - round(m)) < 1e-9: return str(int(round(m)))
    brueche = {0.25: "¼", 0.5: "½", 0.75: "¾"}
    ganz, rest = int(m), round(m - int(m), 2)
    if rest in brueche: return (str(ganz) if ganz else "") + brueche[rest]
    return str(m).replace(".", ",")

def dauer(minuten):
    if not minuten: return ""
    h, m = divmod(int(minuten), 60)
    return (f"{h} h " if h else "") + (f"{m} min" if m else "").strip() if h or m else ""

def zeitleiste(r):
    z = r.get("zeiten", {})
    teile = [("Portionen", f"{r.get('portionen','')} {r.get('einheitPortion','')}".strip())]
    for k, t in [("vorbereitung", "Arbeitszeit"), ("garen", "Koch-/Backzeit"), ("ruhen", "Ruhen/Gehen")]:
        if z.get(k): teile.append((t, dauer(z[k])))
    teile.append(("Schwierigkeit", r.get("schwierigkeit", "")))
    return "".join(f"<div><span>{e(a)}</span><b>{e(b)}</b></div>" for a, b in teile)

def rezept_html(r):
    zut = ""
    for g in r["zutaten"]:
        if g.get("gruppe"): zut += f"<h4>{e(g['gruppe'])}</h4>"
        zut += "<ul>" + "".join(
            f"<li><span class=m>{e(menge(i.get('menge')))} {e(i.get('einheit',''))}</span> {e(i['zutat'])}"
            + (f" <i>{e(i['hinweis'])}</i>" if i.get("hinweis") else "") + "</li>" for i in g["items"]) + "</ul>"
    schritte = "".join(f"<li>{e(s)}</li>" for s in r["schritte"])
    box = ""
    if r.get("warum"): box += f"<div class=box><h4>Warum es funktioniert</h4><p>{e(r['warum'])}</p></div>"
    if r.get("tipps"): box += "<div class=box><h4>Tipps</h4><ul>" + "".join(f"<li>{e(t)}</li>" for t in r["tipps"]) + "</ul></div>"
    if r.get("varianten"): box += "<div class=box><h4>Varianten</h4><ul>" + "".join(f"<li>{e(t)}</li>" for t in r["varianten"]) + "</ul></div>"
    allerg = f"<p class=allergene><b>Allergene:</b> {' · '.join(e(a) for a in r['allergene'])}</p>" if r.get("allergene") else ""
    n = r.get("naehrwerte"); nw = ""
    if n:
        nw = "<div class=box><h4>Nährwerte pro Portion</h4><p>" + " · ".join(f"{a} {str(n[k]).replace('.', ',')} {u}" for k, a, u in [("kcal","Energie","kcal"),("eiweiss","Eiweiß","g"),("fett","Fett","g"),("kohlenhydrate","Kohlenhydrate","g")] if n.get(k) is not None) + (f" ({e(n['quelle'])})" if n.get("quelle") else "") + "</p></div>"
    ck = r.get("chefkoch")
    bew = f"<p class=bewertung>★ {str(ck['bewertung']).replace('.', ',')} von 5 ({ck['stimmen']:,} Stimmen bei Chefkoch, Stand {e(ck['stand'])})</p>".replace(f"{ck['stimmen']:,}", f"{ck['stimmen']:,}".replace(",", ".")) if ck else ""
    link = f" · Chefkoch: {e(ck['url'])}" if ck and ck.get("direktlink") else ""
    quelle = f"<p class=quelle>Quelle: {e(r['quelle'])}{link}</p>" if r.get("quelle") else ""
    bi = r.get("bild")
    bild = (f"<figure class=bild><img src='{e(bi['datei'])}' alt=''><figcaption>{e(bi.get('hinweis','Foto'))}{(' (' + e(bi.get('urheber','')) + ')') if bi.get('ki') else ': ' + e(bi.get('urheber','')) + ', ' + e(bi.get('lizenz',''))}</figcaption></figure>") if bi else ""
    return f"""<section class=rezept id="{e(r['id'])}">{bild}<h2>{e(r['titel'])}</h2>{f"<p class=untertitel>{e(r['untertitel'])}</p>" if r.get('untertitel') else ''}{bew}<p class=intro>{e(r.get('beschreibung',''))}</p>
<div class=leiste>{zeitleiste(r)}</div><div class=spalten><aside class=zutaten><h3>Zutaten</h3>{zut}{allerg}</aside>
<div class=zubereitung><h3>Zubereitung</h3><ol>{schritte}</ol>{box}{nw}</div></div>{quelle}</section>"""

def wissen_html(w):
    teile = ""
    for a in w["abschnitte"]:
        teile += f"<h3>{e(a['titel'])}</h3>"
        if a.get("text"): teile += f"<p>{e(a['text'])}</p>"
        if a.get("tabelle"):
            kopf, *zeilen = a["tabelle"]
            teile += "<table><thead><tr>" + "".join(f"<th>{e(c)}</th>" for c in kopf) + "</tr></thead><tbody>" + "".join(
                "<tr>" + "".join(f"<td>{e(c)}</td>" for c in z) + "</tr>" for z in zeilen) + "</tbody></table>"
    return f"<section class=wissen id=\"{e(w['id'])}\"><h2>{e(w['titel'])}</h2><p class=intro>{e(w.get('beschreibung',''))}</p>{teile}</section>"

def druck(eintraege, stand):
    nach_kap = {k: [x for x in eintraege if x["kapitel"] == k] for k in KAPITEL}
    inhalt, toc, kapnr = "", "", 0
    for k in KAPITEL:
        if not nach_kap[k]: continue
        kapnr += 1
        inhalt += f"<section class=kapitel id=kap{kapnr}><p class=nr>Kapitel {kapnr}</p><h1>{e(k)}</h1></section>"
        toc += f"<li class=k><a href='#kap{kapnr}'>{kapnr}. {e(k)}</a></li>"
        rub = None
        for x in sorted(nach_kap[k], key=lambda x: (x.get("rs", 0), x["titel"])):
            if x.get("rubrik", "") != (rub or ""):
                rub = x.get("rubrik", ""); toc += f"<li class=r>{e(rub)}</li>"
            inhalt += rezept_html(x) if x["art"] == "rezept" else wissen_html(x)
            toc += f"<li><a href='#{e(x['id'])}'>{e(x['titel'])}</a></li>"
    # Register nach Zutaten
    reg = {}
    for r in eintraege:
        if r["art"] != "rezept": continue
        for g in r["zutaten"]:
            for i in g["items"]:
                reg.setdefault(i["zutat"], set()).add((r["titel"], r["id"]))
    register = "".join(f"<li><b>{e(z)}</b>: " + ", ".join(f"<a href='#{e(i)}'>{e(t)}</a>" for t, i in sorted(v)) + "</li>"
                       for z, v in sorted(reg.items(), key=lambda kv: kv[0].lower()))
    css = open(os.path.join(ROOT, "tools", "druck.css"), encoding="utf-8").read()
    return f"""<!DOCTYPE html><html lang=de><head><meta charset=utf-8><title>Unser Kochbuch</title><style>{css}</style></head><body>
<section class=titel><p class=ober>Rezepte · Grundlagen · Handwerk</p><h1>Unser Kochbuch</h1><p class=unter>Kochen, Grillen, Fleischerhandwerk, Backen und Konditorei</p><p class=stand>Stand {e(stand)}</p></section>
<section class=toc><h1>Inhalt</h1><ol>{toc}<li class=k><a href='#register'>Register nach Zutaten</a></li></ol></section>
<section class=vorwort><h1>So ist dieses Buch aufgebaut</h1><p>Jedes Rezept beginnt mit einer kurzen Beschreibung und einer Leiste mit Portionen, Zeiten und Schwierigkeit. Links stehen die Zutaten in der Reihenfolge, in der sie gebraucht werden, rechts die nummerierten Arbeitsschritte. Darunter erklärt „Warum es funktioniert“ die Technik dahinter: Wer das Warum kennt, kann ein Rezept sicher abwandeln.</p><p>Vor dem Kochen einmal ganz durchlesen, alle Zutaten abwiegen und bereitstellen (Mise en place). Temperaturen gelten für Ober-/Unterhitze, wenn nicht anders angegeben. Die Kapitel Grundlagen und Anhang sammeln Wissen, das für viele Rezepte gilt.</p></section>
{inhalt}<section class=register id=register><h1>Register nach Zutaten</h1><ul>{register}</ul></section></body></html>"""

def rubriken_schreiben(eintraege, stand):
    """docs/rubriken.json: Struktur (Kapitel > Gruppen) und Zuordnung je Rezept, für andere Apps (To-Do-App, Chefkoch-Sammlungen)."""
    import re as _re
    kap = []
    for k in KAPITEL:
        rez = sorted([x for x in eintraege if x.get("kapitel") == k and x["art"] == "rezept"], key=lambda x: (x.get("rs", 0), x["titel"]))
        gruppen = []
        for x in rez:
            g = " › ".join(x.get("gruppe") or [])
            if g and g not in gruppen: gruppen.append(g)
        kap.append({"kapitel": k, "rezepte": len(rez), "gruppen": gruppen, "angelegteGruppen": GRUPPEN.get(k, [])})
    zuordnung = []
    for x in sorted([x for x in eintraege if x["art"] == "rezept"], key=lambda x: (KAPITEL.index(x["kapitel"]), x.get("rs", 0), x["titel"])):
        m = _re.search(r"/rezepte/(\d+)/", (x.get("chefkoch") or {}).get("url", ""))
        zuordnung.append({"id": x["id"], "titel": x["titel"], "kapitel": x["kapitel"], "gruppe": x.get("gruppe", []),
                          "schnellfilter": [t for t in x.get("tags", []) if t.lower() in SCHNELLFILTER], "chefkochId": m.group(1) if m else None,
                          "gericht": x.get("gericht"), "favorit": x.get("favorit")})
    daten = {"stand": stand, "hinweis": "Erzeugt von tools/build.py aus rezepte/*.json. Kapitel > Gruppe > Untergruppe; Gruppe als Pfad. Schnellfilter sind Stichworte quer zu den Kapiteln.",
             "schnellfilter": sorted(SCHNELLFILTER), "kapitel": kap, "zuordnung": zuordnung}
    json.dump(daten, open(os.path.join(ROOT, "docs", "rubriken.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

SCHNELLFILTER = {"braten", "gulasch", "rouladen", "hack", "wild", "festtag", "party", "beilage", "thai", "chinesisch", "japanisch", "indisch", "vietnamesisch", "koreanisch"}

def main():
    eintraege = lade("rezepte", "rezept") + lade("wissen", "wissen")
    gerichte_setzen(eintraege)
    gruppen_sortieren(eintraege)
    for x in eintraege:  # Herkunft für die Detailansicht
        q = x.get("quelle", "")
        x["herkunft"] = ("Chefkoch" if x.get("chefkoch") or "chefkoch" in q.lower() else "essen-und-trinken.de" if "essen-und-trinken" in q
                         else "Herstellerangaben" if "Etikett" in q or "Produktseite" in q else "Eigenes Rezept" if "Claude" in q or not q else "Sonstige")
    stand = datetime.date.today().strftime("%d.%m.%Y")
    os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True)
    # Ganzzahlige Kommazahlen (4.0) als 4 schreiben – so schreibt auch die App beim Speichern von Favoriten (JSON.stringify)
    def ganz(o):
        if isinstance(o, float) and o.is_integer(): return int(o)
        if isinstance(o, list): return [ganz(x) for x in o]
        if isinstance(o, dict): return {k: ganz(v) for k, v in o.items()}
        return o
    eintraege = ganz(eintraege)
    json.dump({"stand": stand, "kapitel": KAPITEL, "chefkochAnzahl": CHEFKOCH_ANZAHL, "eintraege": eintraege},
              open(os.path.join(ROOT, "docs", "kochbuch.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(ROOT, "docs", "druck.html"), "w", encoding="utf-8").write(druck(eintraege, stand))
    rubriken_schreiben(eintraege, stand)
    print(f"{sum(x['art']=='rezept' for x in eintraege)} Rezepte, {sum(x['art']=='wissen' for x in eintraege)} Wissensseiten")
    if "--ohne-pdf" not in sys.argv:
        pdf_bauen()

def pdf_bauen():
    """PDF mit verkleinerten Bildkopien (nur fürs PDF, die App behält die großen Bilder)."""
    import tempfile, shutil
    from PIL import Image
    with tempfile.TemporaryDirectory() as tmp:
        os.makedirs(os.path.join(tmp, "bilder"))
        for f in os.listdir(os.path.join(ROOT, "docs", "bilder")):
            im = Image.open(os.path.join(ROOT, "docs", "bilder", f)).convert("RGB")
            im.thumbnail((PDF_BILD_BREITE, PDF_BILD_BREITE))
            im.save(os.path.join(tmp, "bilder", f), "JPEG", quality=60, optimize=True, progressive=True)
        shutil.copy(os.path.join(ROOT, "docs", "druck.html"), os.path.join(tmp, "druck.html"))
        subprocess.run(["node", os.path.join(ROOT, "tools", "pdf.js"), os.path.join(tmp, "druck.html")], check=True)

PDF_BILD_BREITE = 640  # px; Bild im PDF ist höchstens etwa 17 x 6,5 cm groß

if __name__ == "__main__":
    main()
