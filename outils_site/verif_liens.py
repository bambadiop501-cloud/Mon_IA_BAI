"""Vérifie les liens d'écoles, d'examens, de banques et d'annales de My Futur.

Usage : python3 outils_site/verif_liens.py   (depuis la racine du dépôt)
Écrit un rapport Markdown sur la sortie standard. Ne modifie rien.
Code de sortie : 0 si tout répond, 1 s'il y a des liens à revoir.
"""
import concurrent.futures as cf
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request

RACINE = pathlib.Path(__file__).resolve().parent.parent / "site_myfutur"
# un site qui bloque les robots (403, 406…) existe quand même : on le compte comme joignable
OK = {401, 403, 405, 406, 412, 429}


def liens():
    texte = (RACINE / "index.html").read_text(encoding="utf-8")
    trouves = set(re.findall(r'(?:u|href)\s*[:=]\s*"(https://[^"\s]+)"', texte))
    monde = RACINE / "data" / "monde.json"
    if monde.exists():
        trouves |= set(re.findall(r'"u":"(https://[^"]+)"', monde.read_text(encoding="utf-8")))
    # on ignore les ressources techniques (polices, scripts, API)
    return sorted(u for u in trouves if not re.search(r"fonts\.|cdnjs|jsdelivr|unpkg|api\.|vercel\.app|unsplash", u))


def tester(u):
    req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (verification de liens My Futur)"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return u, r.status, ""
    except urllib.error.HTTPError as e:
        return u, e.code, ""
    except Exception as e:  # réseau, certificat, délai
        return u, 0, type(e).__name__ + ": " + str(e)[:80]


def main():
    tous = liens()
    with cf.ThreadPoolExecutor(12) as ex:
        res = list(ex.map(tester, tous))
    mauvais = [r for r in res if not (200 <= r[1] < 400 or r[1] in OK)]
    print(f"# Vérification des liens My Futur\n\n{len(tous)} liens testés, {len(mauvais)} à revoir.\n")
    for u, code, err in mauvais:
        print(f"- {u} → {code or 'pas de réponse'} {err}")
    return 1 if mauvais else 0


if __name__ == "__main__":
    sys.exit(main())
