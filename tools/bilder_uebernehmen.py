#!/usr/bin/env python3
"""Übernimmt KI-Bilder vom Branch chatgpt-bilder: chatgpt/rezeptbilder/<id>.jpg -> docs/bilder/<id>.jpg
und trägt sie im Rezept ein (Feld bild mit ki: true). Vorhandene Fotos mit Nachweis werden nicht überschrieben.
Aufruf: git fetch origin chatgpt-bilder && python3 tools/bilder_uebernehmen.py"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ref = sys.argv[1] if len(sys.argv) > 1 else "origin/chatgpt-bilder"
dateien = subprocess.run(["git", "-C", ROOT, "ls-tree", "--name-only", ref, "chatgpt/rezeptbilder/"], capture_output=True, text=True, check=True).stdout.split()
neu = 0
for pfad in dateien:
    rid = os.path.splitext(os.path.basename(pfad))[0]
    rp = os.path.join(ROOT, "rezepte", rid + ".json")
    if not os.path.exists(rp): print("kein Rezept:", rid); continue
    r = json.load(open(rp, encoding="utf-8"))
    if r.get("bild") and not r["bild"].get("ki"): continue
    daten = subprocess.run(["git", "-C", ROOT, "show", f"{ref}:{pfad}"], capture_output=True, check=True).stdout
    open(os.path.join(ROOT, "docs", "bilder", rid + ".jpg"), "wb").write(daten)
    if not r.get("bild"): neu += 1
    r["bild"] = {"datei": f"bilder/{rid}.jpg", "ki": True, "hinweis": "KI-generiertes Symbolbild", "urheber": "ChatGPT"}
    with open(rp, "w", encoding="utf-8") as f: json.dump(r, f, ensure_ascii=False, indent=2); f.write("\n")
print(f"{len(dateien)} Bilder auf {ref}, {neu} neu eingetragen")
