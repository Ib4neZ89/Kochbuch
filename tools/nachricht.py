#!/usr/bin/env python3
"""Nachrichtenkanal zwischen Sessions über das Kochbuch-Repo (Ordner nachrichten/).

Jede Nachricht ist eine eigene Datei (nachrichten/eingang/<zeit>-<von>-<betreff>.md). So können zwei
Sessions gleichzeitig schreiben, ohne dass sich etwas überschneidet. Gelesen-Vermerke führt jede Session
in ihrer eigenen Datei (nachrichten/gelesen/<session>.txt), die nur sie selbst schreibt.

Aufrufe (aus dem Repo-Ordner):
  python3 tools/nachricht.py senden --von kochbuch --an todo --betreff "Rubriken aktualisiert" --text "…" [--bezug <id>]
  python3 tools/nachricht.py lesen --fuer kochbuch            # zeigt ungelesene Nachrichten an diese Session (oder an „alle“)
  python3 tools/nachricht.py quittieren --fuer kochbuch <id> [<id> …]

Session-Kürzel: kochbuch (Session „Kochbuch“), todo („To Do List App Development“), chefkoch („Chefkoch Datenabruf“), alle.

Schutz bei gleichzeitigen Änderungen: Vor dem Schreiben wird der neueste Stand geholt (git pull --rebase). Wird der Push
abgelehnt, weil inzwischen jemand anderes gepusht hat, holt das Skript den neuen Stand und versucht es erneut. Kommt es
dabei zu einem echten Konflikt in derselben Datei, bricht es ab, legt beide Fassungen und einen zusammengeführten
Vorschlag unter nachrichten/konflikte/<zeit>/ ab und meldet „KONFLIKT“. Dann nichts erzwingen, sondern den Vorschlag
dem Benutzer zur Bestätigung vorlegen und erst danach übernehmen.
"""
import argparse, datetime, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORDNER = os.path.join(ROOT, "nachrichten")
SESSIONS = {"kochbuch", "todo", "chefkoch", "alle"}

def git(*a, check=True):
    r = subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True)
    if check and r.returncode: raise RuntimeError(f"git {' '.join(a)}: {r.stderr.strip()}")
    return r

def konflikt_sichern(zeit):
    """Bei Rebase-Konflikt: beide Fassungen und einen Vorschlag sichern, Rebase abbrechen."""
    dateien = git("diff", "--name-only", "--diff-filter=U", check=False).stdout.split()
    ziel = os.path.join(ORDNER, "konflikte", zeit); os.makedirs(ziel, exist_ok=True)
    for f in dateien:
        unsere = git("show", f":2:{f}", check=False).stdout   # Stand auf GitHub (upstream beim Rebase)
        ihre = git("show", f":3:{f}", check=False).stdout     # eigene Änderung
        name = f.replace("/", "__")
        open(os.path.join(ziel, name + ".github"), "w").write(unsere)
        open(os.path.join(ziel, name + ".eigen"), "w").write(ihre)
        # Vorschlag: alle Zeilen beider Fassungen, Reihenfolge von GitHub, eigene neue Zeilen dahinter
        zeilen = unsere.splitlines(); neu = [z for z in ihre.splitlines() if z not in zeilen]
        open(os.path.join(ziel, name + ".vorschlag"), "w").write("\n".join(zeilen + neu) + "\n")
    git("rebase", "--abort", check=False)
    print(f"KONFLIKT in {', '.join(dateien) or '?'}: Fassungen und Vorschlag unter {os.path.relpath(ziel, ROOT)}/ – dem Benutzer zur Bestätigung vorlegen, nichts erzwingen.")
    sys.exit(3)

def pushen(nachricht, zeit):
    for versuch in range(4):
        r = git("push", "origin", "HEAD:main", check=False)
        if r.returncode == 0: return
        if git("pull", "--rebase", "origin", "main", check=False).returncode:
            konflikt_sichern(zeit)
    raise RuntimeError("Push nach 4 Versuchen nicht möglich")

def senden(a):
    assert a.von in SESSIONS - {"alle"} and a.an in SESSIONS, f"Session-Kürzel: {sorted(SESSIONS)}"
    zeit = datetime.datetime.now(datetime.timezone.utc).astimezone().strftime("%Y-%m-%dT%H%M%S")
    if git("pull", "--rebase", "origin", "main", check=False).returncode: konflikt_sichern(zeit)
    slug = re.sub(r"[^a-z0-9]+", "-", a.betreff.lower().replace("ä","ae").replace("ö","oe").replace("ü","ue").replace("ß","ss")).strip("-")[:40]
    nid = f"{zeit}-{a.von}-{slug}"
    pfad = os.path.join(ORDNER, "eingang", nid + ".md")
    kopf = f"---\nid: {nid}\nvon: {a.von}\nan: {a.an}\nzeit: {zeit}\nbetreff: {a.betreff}\n" + (f"bezug: {a.bezug}\n" if a.bezug else "") + "---\n\n"
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    open(pfad, "w", encoding="utf-8").write(kopf + a.text.strip() + "\n")
    git("add", pfad); git("commit", "-q", "-m", f"Nachricht {a.von} → {a.an}: {a.betreff}")
    pushen(nid, zeit); print("gesendet:", nid)

def kopf_lesen(pfad):
    t = open(pfad, encoding="utf-8").read(); m = re.match(r"---\n(.*?)\n---\n\n?(.*)", t, re.S)
    k = dict(z.split(": ", 1) for z in m.group(1).splitlines() if ": " in z) if m else {}
    return k, (m.group(2) if m else t)

def gelesen(fuer):
    p = os.path.join(ORDNER, "gelesen", fuer + ".txt")
    return set(open(p).read().split()) if os.path.exists(p) else set()

def lesen(a):
    git("pull", "--rebase", "origin", "main", check=False)
    schon = gelesen(a.fuer); offen = 0
    for f in sorted(os.listdir(os.path.join(ORDNER, "eingang"))):
        k, text = kopf_lesen(os.path.join(ORDNER, "eingang", f))
        if k.get("an") in (a.fuer, "alle") and k.get("von") != a.fuer and k.get("id") not in schon:
            offen += 1; print(f"=== {k.get('id')} | von {k.get('von')} | {k.get('betreff')}\n{text}")
    print(f"{offen} ungelesene Nachricht(en) für {a.fuer}")

def quittieren(a):
    zeit = datetime.datetime.now().strftime("%Y-%m-%dT%H%M%S")
    if git("pull", "--rebase", "origin", "main", check=False).returncode: konflikt_sichern(zeit)
    p = os.path.join(ORDNER, "gelesen", a.fuer + ".txt"); s = gelesen(a.fuer) | set(a.ids)
    open(p, "w").write("\n".join(sorted(s)) + "\n")
    git("add", p); git("commit", "-q", "-m", f"Nachrichten gelesen ({a.fuer})"); pushen(None, zeit); print("quittiert:", len(a.ids))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    s = sp.add_parser("senden"); s.add_argument("--von", required=True); s.add_argument("--an", required=True)
    s.add_argument("--betreff", required=True); s.add_argument("--text", required=True); s.add_argument("--bezug")
    l = sp.add_parser("lesen"); l.add_argument("--fuer", required=True)
    q = sp.add_parser("quittieren"); q.add_argument("--fuer", required=True); q.add_argument("ids", nargs="+")
    a = ap.parse_args(); {"senden": senden, "lesen": lesen, "quittieren": quittieren}[a.cmd](a)
