"""Outils de B.AI : météo, heure, recherche web, images, photos libres, PDF et PowerPoint.

Chaque outil renvoie un texte court pour le modèle. Les images et fichiers produits
sont ajoutés à la liste `pieces` du tour en cours, pour être affichés et téléchargés.
"""
from __future__ import annotations

import html
import io
import os
import re
import time
import unicodedata
import urllib.parse
from datetime import datetime
from zoneinfo import ZoneInfo

import requests
from fpdf import FPDF
from fpdf.enums import XPos, YPos
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

ICI = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(ICI, "logo.png")
POLICE = os.path.join(ICI, "fonts", "DejaVuSans.ttf")
POLICE_GRAS = os.path.join(ICI, "fonts", "DejaVuSans-Bold.ttf")
FUSEAU_DEFAUT = "Africa/Dakar"
ENTETES = {"User-Agent": "B.AI/2.0 (https://github.com/bambadiop501-cloud/mon_ia_bai)"}
DELAI = 20  # secondes, pour tous les appels à internet

JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
        "septembre", "octobre", "novembre", "décembre"]


def date_longue(d: datetime) -> str:
    return f"{JOURS[d.weekday()]} {d.day} {MOIS[d.month - 1]} {d.year}"


# ---------------------------------------------------------------- lieux et heure
def trouver_lieu(ville: str) -> dict | None:
    """Coordonnées et fuseau d'une ville (Open-Meteo, gratuit, sans clé)."""
    r = requests.get("https://geocoding-api.open-meteo.com/v1/search",
                     params={"name": ville, "count": 1, "language": "fr", "format": "json"},
                     headers=ENTETES, timeout=DELAI)
    r.raise_for_status()
    res = r.json().get("results") or []
    return res[0] if res else None


def heure(ville: str = "") -> str:
    fuseau, lieu = FUSEAU_DEFAUT, "Dakar"
    if ville:
        try:
            l = trouver_lieu(ville)
            if l and l.get("timezone"):
                fuseau, lieu = l["timezone"], f"{l['name']} ({l.get('country', '')})"
        except requests.RequestException:
            pass
    maintenant = datetime.now(ZoneInfo(fuseau))
    return f"À {lieu}, il est {maintenant:%H:%M}, nous sommes le {date_longue(maintenant)} (fuseau {fuseau})."


# ---------------------------------------------------------------- météo
METEO_CODES = {0: "ciel dégagé", 1: "plutôt dégagé", 2: "partiellement nuageux", 3: "couvert",
               45: "brouillard", 48: "brouillard givrant", 51: "bruine légère", 53: "bruine", 55: "bruine forte",
               56: "bruine verglaçante", 57: "bruine verglaçante", 61: "pluie faible", 63: "pluie", 65: "forte pluie",
               66: "pluie verglaçante", 67: "pluie verglaçante", 71: "neige faible", 73: "neige", 75: "forte neige",
               77: "grains de neige", 80: "averses", 81: "averses", 82: "fortes averses", 85: "averses de neige",
               86: "averses de neige", 95: "orage", 96: "orage avec grêle", 99: "orage avec grêle"}


def meteo(ville: str) -> str:
    try:
        lieu = trouver_lieu(ville)
        if not lieu:
            return f"Ville introuvable : {ville}."
        r = requests.get("https://api.open-meteo.com/v1/forecast", headers=ENTETES, timeout=DELAI, params={
            "latitude": lieu["latitude"], "longitude": lieu["longitude"], "timezone": "auto", "forecast_days": 3,
            "current": "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"})
        r.raise_for_status()
        d = r.json()
        c, j = d["current"], d["daily"]
        txt = (f"Météo à {lieu['name']} ({lieu.get('country', '')}) maintenant : "
               f"{METEO_CODES.get(c['weather_code'], 'temps variable')}, {c['temperature_2m']:.0f} °C "
               f"(ressenti {c['apparent_temperature']:.0f} °C), humidité {c['relative_humidity_2m']} %, "
               f"vent {c['wind_speed_10m']:.0f} km/h.")
        for i, jour in enumerate(j["time"][:3]):
            nom = ["Aujourd'hui", "Demain", "Après-demain"][i]
            pluie = j["precipitation_probability_max"][i]
            txt += (f"\n{nom} : {METEO_CODES.get(j['weather_code'][i], 'variable')}, "
                    f"{j['temperature_2m_min'][i]:.0f} à {j['temperature_2m_max'][i]:.0f} °C"
                    + (f", pluie {pluie} %" if pluie is not None else "") + ".")
        return txt + "\nSource : Open-Meteo."
    except (requests.RequestException, KeyError, TypeError, ValueError):
        return meteo_secours(ville)


def meteo_secours(ville: str) -> str:
    """Deuxième source (wttr.in) quand Open-Meteo est saturé."""
    try:
        r = requests.get(f"https://wttr.in/{urllib.parse.quote(ville)}", params={"format": "j1", "lang": "fr"},
                         headers=ENTETES, timeout=DELAI)
        r.raise_for_status()
        d = r.json()
        c = d["current_condition"][0]
        etat = (c.get("lang_fr") or c.get("weatherDesc") or [{"value": ""}])[0]["value"].lower()
        txt = (f"Météo à {ville} maintenant : {etat}, {c['temp_C']} °C (ressenti {c['FeelsLikeC']} °C), "
               f"humidité {c['humidity']} %, vent {c['windspeedKmph']} km/h.")
        noms = ["Aujourd'hui", "Demain", "Après-demain"]
        for i, j in enumerate(d.get("weather", [])[:3]):
            txt += f"\n{noms[i]} : {j['mintempC']} à {j['maxtempC']} °C."
        return txt + "\nSource : wttr.in."
    except (requests.RequestException, KeyError, IndexError, ValueError):
        return "Le service météo ne répond pas pour le moment."


# ---------------------------------------------------------------- appels prudents
def _get(url: str, essais: int = 2, **kw) -> requests.Response | None:
    """GET avec délai et une nouvelle tentative si le service dit « trop de demandes »."""
    kw.setdefault("headers", ENTETES)
    kw.setdefault("timeout", DELAI)
    for i in range(essais):
        try:
            r = requests.get(url, **kw)
        except requests.RequestException:
            r = None
        if r is not None and r.status_code == 200:
            return r
        if i < essais - 1:
            attente = 3
            if r is not None and r.status_code in (429, 503):
                try:
                    attente = min(6, int(r.headers.get("Retry-After", 3)))
                except ValueError:
                    pass
            time.sleep(attente)
    return None


# ---------------------------------------------------------------- recherche web
def _wikipedia(requete: str) -> list[dict]:
    """Dernier recours : articles Wikipédia en français."""
    r = _get("https://fr.wikipedia.org/w/api.php", params={"action": "query", "list": "search", "srsearch": requete,
                                                           "srlimit": 5, "format": "json", "utf8": 1})
    if not r:
        return []
    res = []
    for x in r.json().get("query", {}).get("search", []):
        titre = x.get("title", "")
        res.append({"title": titre, "body": re.sub(r"<[^>]+>", "", x.get("snippet", "")),
                    "href": "https://fr.wikipedia.org/wiki/" + urllib.parse.quote(titre.replace(" ", "_"))})
    return res


def _tavily(requete: str, actualites: bool) -> list[dict]:
    """Moteur fiable (gratuit jusqu'à 1 000 recherches par mois), seulement si TAVILY_API_KEY est réglé."""
    cle = os.environ.get("TAVILY_API_KEY", "").strip()
    if not cle:
        return []
    try:
        r = requests.post("https://api.tavily.com/search", timeout=DELAI,
                          headers={"Authorization": f"Bearer {cle}", **ENTETES},
                          json={"query": requete, "max_results": 6, "topic": "news" if actualites else "general",
                                **({"days": 30} if actualites else {})})
        if r.status_code != 200:
            return []
        # on écarte les résultats peu pertinents (score Tavily faible) : moins de sources hors sujet
        return [{"title": x.get("title", ""), "body": x.get("content", ""), "href": x.get("url", ""),
                 "date": x.get("published_date") or ""} for x in r.json().get("results", [])
                if not isinstance(x.get("score"), (int, float)) or x["score"] >= 0.35][:5]
    except (requests.RequestException, ValueError):
        return []


def recherche_web(requete: str, actualites: bool = False, debut: int = 1) -> str:
    """Plusieurs moteurs l'un après l'autre : le premier qui répond gagne."""
    try:
        from ddgs import DDGS
    except ImportError:  # ancien nom du paquet
        from duckduckgo_search import DDGS
    res, source = _tavily(requete, actualites), "web"
    moteurs = ["auto"] if actualites else ["auto", "google"]
    for moteur in ([] if res else moteurs):
        try:
            with DDGS(timeout=6) as d:
                f = d.news if actualites else d.text
                res = list(f(requete, region="fr-fr", max_results=6, backend=moteur))
            if res:
                break
        except Exception:
            continue
    if not res and not actualites:
        res, source = _wikipedia(requete), "Wikipédia"
    if not res:
        return ("La recherche web ne répond pas pour le moment (moteurs gratuits saturés). "
                "Dis-le simplement, réponds avec tes connaissances en précisant qu'elles peuvent dater, et propose de réessayer plus tard.")
    lignes = []
    for n, x in enumerate(res[:5], start=debut):
        url = x.get("href") or x.get("url") or ""
        date = f" ({x['date'][:10]})" if x.get("date") else ""
        lignes.append(f"- [{n}] {x.get('title', '')}{date} : {x.get('body', '')[:300]} [{url}]")
    entete = "Résultats" + (" (source : Wikipédia, les moteurs web étaient saturés)" if source == "Wikipédia" else "")
    return (entete + " — appuie-toi dessus et cite chaque information avec le numéro de sa source entre crochets, "
            "par exemple [1] ; ignore les résultats hors sujet :\n" + "\n".join(lignes))


# ---------------------------------------------------------------- images
TAILLES = {"carre": (1024, 1024), "portrait": (832, 1216), "paysage": (1216, 832)}


def lien_image_ia(description: str, format_image: str = "carre") -> str:
    w, h = TAILLES.get(format_image, TAILLES["carre"])
    return f"https://image.pollinations.ai/prompt/{urllib.parse.quote(description)}?width={w}&height={h}&nologo=true"


def _image_hf(description: str) -> bytes | None:
    """Secours : Hugging Face (FLUX.1 schnell), seulement si un jeton HF_TOKEN est réglé."""
    jeton = os.environ.get("HF_TOKEN", "").strip()
    if not jeton:
        return None
    try:
        r = requests.post("https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
                          headers={"Authorization": f"Bearer {jeton}", **ENTETES}, json={"inputs": description}, timeout=90)
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
            return r.content
    except requests.RequestException:
        pass
    return None


def image_ia(description: str, format_image: str = "carre") -> bytes | None:
    """Image IA : Pollinations (gratuit, parfois saturé, 3 essais), puis Hugging Face si un jeton est réglé."""
    url = lien_image_ia(description, format_image)
    for essai in range(3):
        try:
            r = requests.get(url + f"&seed={essai + 1}", headers=ENTETES, timeout=60)
            if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
                return r.content
            if r.status_code == 400:
                break
            if essai < 2:
                time.sleep(min(10, int(r.headers.get("Retry-After", 6) or 6)))
        except (requests.RequestException, ValueError):
            pass
    return _image_hf(description)


# ---------------------------------------------------------------- photos et schémas libres de droits
MOTS_VIDES = {"the", "of", "a", "an", "and", "in", "on", "at", "with", "for", "to", "from", "by", "photo", "picture",
              "image", "de", "la", "le", "les", "des", "du", "et", "en", "un", "une", "au", "aux", "sur"}


def _mots(t: str) -> set[str]:
    t = unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode()
    return {m[:-1] if m.endswith("s") and len(m) > 4 else m for m in re.findall(r"[a-z0-9]+", t) if m not in MOTS_VIDES and len(m) > 2}


def pertinence(sujet: str, texte: str) -> float:
    """Part des mots importants du sujet qu'on retrouve dans le titre ou la description (0 à 1)."""
    s = _mots(sujet)
    return 1.0 if not s else len(s & _mots(texte)) / len(s)


SEUIL = 0.5  # au moins la moitié des mots du sujet doivent se retrouver dans la photo choisie
LANGUE_ETRANGERE = re.compile(r"[-_ (](ar|ru|de|es|it|pt|zh|ja|ko|pl|uk|fa|he|hu|cs|nl|sv|tr|vi|id|ca|eu|gl|ro|bg|sr|hr|sk|sl|el|th|hi|bn|"
                              r"ta|uz|kk|az|be|ka|hy|mk|lt|lv|et|fi|da|no|nb|ur|ms|sq|bs|cy|ga|is|mt|af|sw|am)(?=[-_ .)]|$)", re.I)


def _bonus_langue(titre: str) -> float:
    """Schémas : légendes en français d'abord, puis sans texte ou en anglais ; les autres langues passent après."""
    t = re.sub(r"\.(svg|png|jpe?g)$", "", titre, flags=re.I)
    if re.search(r"[-_ (](fr|french|francais)(?=[-_ .)]|$)", t, re.I):
        return 0.3
    return -0.6 if LANGUE_ETRANGERE.search(t) else 0.0


def _photo_commons(sujet: str) -> dict | None:
    pages = []
    requetes = [f"{sujet} fr", sujet] if "diagram" in sujet.lower() else [sujet]
    for q in requetes:
        r = _get("https://commons.wikimedia.org/w/api.php", params={
            "action": "query", "generator": "search", "gsrsearch": q, "gsrnamespace": 6, "gsrlimit": 12,
            "prop": "imageinfo", "iiprop": "url|extmetadata|mime", "iiurlwidth": 1200, "format": "json"})
        if r:
            pages += list((r.json().get("query") or {}).get("pages", {}).values())
    choix, vus = [], set()
    for p in pages:
        if p.get("title") in vus:
            continue
        vus.add(p.get("title"))
        info = (p.get("imageinfo") or [{}])[0]
        mime = info.get("mime", "")
        if not (mime.startswith("image/") and info.get("thumburl")) or "gif" in mime or "tiff" in mime:
            continue
        meta = info.get("extmetadata", {})
        desc = re.sub(r"<[^>]+>", " ", meta.get("ImageDescription", {}).get("value", ""))[:400]
        score = max(pertinence(sujet, p.get("title", "")), 0.9 * pertinence(sujet, desc)) + _bonus_langue(p.get("title", ""))
        choix.append((score, -p.get("index", 99), info, meta, p.get("title", "")))
    for score, _, info, meta, titre in sorted(choix, key=lambda x: (x[0], x[1]), reverse=True):
        if score < SEUIL:
            break
        img = _get(info["thumburl"])
        if img and img.headers.get("content-type", "").startswith("image"):
            auteur = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "auteur inconnu")).strip()
            licence = meta.get("LicenseShortName", {}).get("value", "licence libre")
            return {"octets": img.content, "legende": f"{auteur[:60]}, {licence}, Wikimedia Commons",
                    "page": info.get("descriptionurl", ""), "titre": titre.replace("File:", "")}
    return None


def _photo_wikipedia(sujet: str) -> dict | None:
    sujet = re.sub(r"\b(diagram|schematic|illustration)\b", "", sujet, flags=re.I).strip() or sujet  # l'image d'un article est souvent un schéma
    for langue in ("en", "fr"):
        r = _get(f"https://{langue}.wikipedia.org/w/api.php", params={
            "action": "query", "generator": "search", "gsrsearch": sujet, "gsrlimit": 5,
            "prop": "pageimages", "piprop": "thumbnail", "pithumbsize": 1000, "format": "json"})
        if not r:
            continue
        pages = sorted((r.json().get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
        for p in pages:
            src = (p.get("thumbnail") or {}).get("source")
            if not src or pertinence(sujet, p.get("title", "")) < SEUIL:
                continue
            img = _get(src)
            if img:
                page = f"https://{langue}.wikipedia.org/wiki/" + urllib.parse.quote(p.get("title", "").replace(" ", "_"))
                return {"octets": img.content, "legende": f"image de l'article Wikipédia « {p.get('title', '')} », licence libre",
                        "page": page, "titre": p.get("title", "")}
    return None


def _photo_openverse(sujet: str) -> dict | None:
    r = _get("https://api.openverse.org/v1/images/", params={"q": sujet, "page_size": 8})
    if not r:
        return None
    for x in r.json().get("results", []):
        texte = x.get("title", "") + " " + " ".join(t.get("name", "") for t in x.get("tags") or [])
        if pertinence(sujet, texte) < SEUIL:
            continue
        img = _get(x.get("url", ""))
        if img and img.headers.get("content-type", "").startswith("image"):
            licence = f"CC {x.get('license', '').upper()} {x.get('license_version', '')}".strip()
            return {"octets": img.content, "legende": f"{x.get('creator') or 'auteur inconnu'}, {licence}, via Openverse",
                    "page": x.get("foreign_landing_url", ""), "titre": x.get("title", "")}
    return None


def photo_libre(sujet: str) -> dict | None:
    """Vraie photo ou schéma libre de droits, avec son crédit. On ne garde qu'une image qui correspond au sujet."""
    sources = (_photo_commons, _photo_wikipedia) if "diagram" in sujet.lower() else (_photo_commons, _photo_wikipedia, _photo_openverse)
    for source in sources:
        try:
            p = source(sujet)
            if p:
                return p
        except (KeyError, ValueError, TypeError):
            continue
    return None


def en_jpeg(octets: bytes, max_cote: int = 1600) -> io.BytesIO:
    """Toute image (PNG transparent, WebP…) en JPEG sur fond blanc, pour le PDF et le PowerPoint."""
    im = Image.open(io.BytesIO(octets))
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        fond = Image.new("RGB", im.size, (255, 255, 255))
        fond.paste(im, mask=im.split()[-1])
        im = fond
    else:
        im = im.convert("RGB")
    im.thumbnail((max_cote, max_cote))
    tampon = io.BytesIO()
    im.save(tampon, "JPEG", quality=86)
    tampon.seek(0)
    return tampon


# ---------------------------------------------------------------- PDF
EMOJIS = re.compile("[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0000FE0F]")


_MATH_SYM = {"alpha": "α", "beta": "β", "gamma": "γ", "delta": "δ", "Delta": "Δ", "epsilon": "ε", "theta": "θ", "lambda": "λ",
             "mu": "μ", "pi": "π", "sigma": "σ", "Sigma": "Σ", "omega": "ω", "Omega": "Ω", "phi": "φ", "rho": "ρ", "times": "×",
             "cdot": "·", "div": "÷", "pm": "±", "leq": "≤", "le": "≤", "geq": "≥", "ge": "≥", "neq": "≠", "ne": "≠", "approx": "≈",
             "infty": "∞", "to": "→", "rightarrow": "→", "longrightarrow": "→", "Longrightarrow": "⇒", "longleftarrow": "←", "leftrightarrow": "↔", "rightleftharpoons": "⇌", "uparrow": "↑", "downarrow": "↓", "Rightarrow": "⇒", "leftarrow": "←", "iff": "⇔", "Leftrightarrow": "⇔",
             "in": "∈", "notin": "∉", "subset": "⊂", "cup": "∪", "cap": "∩", "forall": "∀", "exists": "∃", "sum": "Σ", "int": "∫",
             "partial": "∂", "circ": "°", "degree": "°", "ldots": "…", "dots": "…", "cdots": "…", "quad": "  ", "qquad": "   "}
_FONCTIONS = {"sin", "cos", "tan", "ln", "log", "exp", "lim", "max", "min", "arctan", "arcsin", "arccos"}
_SUB = dict(zip("0123456789+-nix", "₀₁₂₃₄₅₆₇₈₉₊₋ₙᵢₓ"))
_SUP = dict(zip("0123456789+-nx", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿˣ"))
_BB = {"R": "ℝ", "N": "ℕ", "Z": "ℤ", "Q": "ℚ", "C": "ℂ"}


def _formule(m: str) -> str:
    """Une formule LaTeX devient du texte lisible : CO₂, x², Δ, √(…), (a)/(b), →."""
    x = m
    for _ in range(6):
        y = re.sub(r"\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}", r"(\1)/(\2)", x)
        y = re.sub(r"\\sqrt\s*\{([^{}]*)\}", r"√(\1)", y)
        y = re.sub(r"\\(?:text|mathrm|mathbf|operatorname|textbf|mathit)\s*\{([^{}]*)\}", r"\1", y)
        y = re.sub(r"\\(?:x|long)?rightarrow\s*\{([^{}]*)\}", r" →(\1) ", y)
        y = re.sub(r"\\mathbb\s*\{([A-Z])\}", lambda k: _BB.get(k.group(1), k.group(1)), y)
        if y == x:
            break
        x = y
    # \left et \right seuls (pas \rightarrow, \leftarrow, \leftrightarrow)
    x = re.sub(r"\\(?:left|right|displaystyle)(?![A-Za-z])|\\([,;!:])", lambda k: " " if k.group(1) and k.group(1) in ",;:" else "", x)
    x = re.sub(r"\\([A-Za-z]+)", lambda k: _MATH_SYM.get(k.group(1), f" {k.group(1)} " if k.group(1) in _FONCTIONS else k.group(1)), x)

    def indice(k, table, avant):
        v = k.group(1) if k.group(1) is not None else k.group(2)
        return "".join(table[c] for c in v) if all(c in table for c in v) else avant + v
    x = re.sub(r"_\{([^{}]*)\}|_([0-9A-Za-z+-])", lambda k: indice(k, _SUB, "_"), x)
    x = re.sub(r"\^\{([^{}]*)\}|\^([0-9A-Za-z+-])", lambda k: indice(k, _SUP, "^"), x)
    return re.sub(r"\s{2,}", " ", x.replace("{", "").replace("}", "")).strip()


def texte_maths(t: str) -> str:
    """Remplace les formules \\[…\\], \\(…\\), $$…$$ et $…$ par du texte lisible (le PDF n'affiche pas le LaTeX)."""
    t = re.sub(r"\\\[([\s\S]*?)\\\]", lambda k: _formule(k.group(1)), t)
    t = re.sub(r"\\\(([\s\S]*?)\\\)", lambda k: _formule(k.group(1)), t)
    t = re.sub(r"\$\$([\s\S]*?)\$\$", lambda k: _formule(k.group(1)), t)
    return re.sub(r"\$(?!\s)([^$\n]+?)(?<!\s)\$", lambda k: _formule(k.group(1)), t)


def _propre(t: str) -> str:
    """La police couvre le français et bien plus, mais pas les emojis. Les formules deviennent lisibles."""
    t = texte_maths(EMOJIS.sub("", t)).replace("__", "")
    return re.sub(r"(\S) +([.,])(?=\s|$)", r"\1\2", t)   # espace laissée par un emoji retiré


class _PDF(FPDF):
    titre_doc = ""

    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("dejavu", "", 8)
        self.set_text_color(120, 120, 130)
        self.cell(0, 8, self.titre_doc[:90], align="L")
        self.ln(10)

    def footer(self):
        self.set_y(-14)
        self.set_font("dejavu", "", 8)
        self.set_text_color(120, 120, 130)
        self.cell(0, 8, f"Créé avec B.AI · page {self.page_no()}/{{nb}}", align="C")


MARQUE = re.compile(r"^\s*\[\[\s*(?:image|illustration|photo|schema|schéma)\s*(\d+)\s*\]\]\s*$", re.I)


def _poser_image(pdf: FPDF, illus: dict, max_h: float = 95) -> None:
    """Image centrée et sa légende ; nouvelle page si la place manque."""
    try:
        tampon = en_jpeg(illus["octets"])
        w_px, h_px = Image.open(tampon).size
        tampon.seek(0)
    except Exception:
        return
    largeur = 150
    hauteur = largeur * h_px / w_px
    if hauteur > max_h:
        hauteur, largeur = max_h, max_h * w_px / h_px
    if pdf.get_y() + hauteur + 14 > pdf.h - 20:
        pdf.add_page()
    pdf.ln(2)
    pdf.image(tampon, x=(210 - largeur) / 2, w=largeur, h=hauteur)
    if illus.get("legende"):
        pdf.set_font("dejavu", "", 8.5)
        pdf.set_text_color(110, 110, 125)
        pdf.multi_cell(0, 4.6, _propre(illus["legende"])[:220], align="C")
        pdf.set_text_color(25, 25, 32)
    pdf.ln(4)


def _texte_md(t: str) -> str:
    """Garde le gras (**…**), retire ce que fpdf2 interpréterait de travers (code `…`, --, ~~, __)."""
    t = re.sub(r"`([^`]*)`", r"\1", t).replace("`", "")
    t = t.replace("--", "–").replace("~~", "").replace("__", "")
    return re.sub(r"(?<![*\w])\*([^*\s][^*]*?)\*(?![*\w])", r"\1", t)   # *italique* : la police n'a pas d'italique, on retire les étoiles


def _texte_simple(t: str) -> str:
    return _texte_md(t).replace("**", "").replace("__", "")


def _ligne(pdf, texte: str, h: float, retrait: float = 0, gras: bool = False) -> None:
    """Une ligne de texte qui ne fait jamais échouer le document : avec gras, sinon sans, sinon ignorée."""
    largeur = pdf.w - pdf.l_margin - pdf.r_margin - retrait
    for essai in (True, False):
        try:
            pdf.set_x(pdf.l_margin + retrait)
            pdf.multi_cell(largeur, h, texte if essai else texte.replace("**", ""), markdown=essai and not gras,
                           new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            return
        except Exception:
            continue


def _bloc_code(pdf, code: list) -> None:
    """Code sur fond gris clair, police plus petite, lignes coupées si elles sont trop longues."""
    if not code:
        return
    pdf.ln(1)
    pdf.set_font("dejavu", "", 9.2)
    pdf.set_fill_color(240, 241, 246)
    pdf.set_text_color(30, 34, 52)
    largeur = pdf.w - pdf.l_margin - pdf.r_margin
    for c in code:
        c = (c or " ").replace("\t", "    ")
        try:
            pdf.set_x(pdf.l_margin)
            pdf.multi_cell(largeur, 5.2, " " + c, fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        except Exception:
            continue
    pdf.set_text_color(25, 25, 32)
    pdf.ln(2)


def _tableau(pdf, rangs: list) -> None:
    """Tableau Markdown (| a | b |) en vrai tableau ; ligne de séparation |---| ignorée."""
    brut = [[x.strip() for x in r.strip("|").split("|")] for r in rangs]
    brut = [r for r in brut if not all(re.fullmatch(r":?-+:?", x or "-") for x in r)]
    cellules = [[_texte_simple(x) for x in r] for r in brut]
    if not cellules:
        return
    n = max(len(r) for r in cellules)
    cellules = [r + [""] * (n - len(r)) for r in cellules]
    pdf.ln(1)
    pdf.set_font("dejavu", "", 9.5)
    try:
        with pdf.table(text_align="LEFT", line_height=5.6, first_row_as_headings=len(cellules) > 1) as table:
            for r in cellules:
                ligne = table.row()
                for x in r:
                    ligne.cell(x)
    except Exception:  # repli : une ligne par rangée
        for r in cellules:
            _ligne(pdf, " · ".join(x for x in r if x), 5.6)
    pdf.ln(2)


def creer_pdf(titre: str, contenu: str, illustrations: list | None = None) -> bytes:
    """PDF soigné. Les lignes [[image 1]], [[image 2]]… du contenu placent les illustrations à cet endroit."""
    illustrations = list(illustrations or [])
    pdf = _PDF(format="A4")
    pdf.titre_doc = titre
    pdf.add_font("dejavu", "", POLICE)
    pdf.add_font("dejavu", "B", POLICE_GRAS)
    pdf.set_auto_page_break(True, margin=18)
    pdf.set_margins(18, 16, 18)
    pdf.add_page()
    # bandeau de titre
    pdf.set_fill_color(11, 11, 15)
    pdf.rect(0, 0, 210, 46, "F")
    if os.path.exists(LOGO):
        pdf.image(LOGO, x=18, y=9, h=28)
    pdf.set_xy(42, 13)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("dejavu", "B", 20)
    pdf.multi_cell(150, 9, _propre(titre)[:120])
    pdf.set_xy(42, 35)
    pdf.set_font("dejavu", "", 9)
    pdf.set_text_color(190, 190, 200)
    pdf.cell(0, 5, f"B.AI · {date_longue(datetime.now(ZoneInfo(FUSEAU_DEFAUT)))}")
    pdf.set_y(56)
    pdf.set_text_color(25, 25, 32)
    lignes = _propre(contenu).replace("\r", "").split("\n")
    places = {int(m.group(1)) for m in (MARQUE.match(l) for l in lignes) if m}
    if illustrations and illustrations[0] and 1 not in places:  # la première illustration ouvre le document
        _poser_image(pdf, illustrations[0], max_h=100)
        places.add(1)
    i = 0
    while i < len(lignes):
        l = lignes[i].rstrip()
        m = MARQUE.match(l)
        if m:
            k = int(m.group(1))
            if 1 <= k <= len(illustrations) and illustrations[k - 1]:
                _poser_image(pdf, illustrations[k - 1])
            i += 1
            continue
        if l.strip().startswith("```"):                      # bloc de code : fond gris, sans mise en forme
            code = []
            i += 1
            while i < len(lignes) and not lignes[i].strip().startswith("```"):
                code.append(lignes[i].rstrip())
                i += 1
            i += 1
            _bloc_code(pdf, code)
            continue
        if l.strip().startswith("|") and l.strip().endswith("|"):   # tableau Markdown
            rangs = []
            while i < len(lignes) and lignes[i].strip().startswith("|"):
                rangs.append(lignes[i].strip())
                i += 1
            _tableau(pdf, rangs)
            continue
        i += 1
        if not l.strip():
            pdf.ln(3)
            continue
        if re.fullmatch(r"\s*(-{3,}|\*{3,}|_{3,})\s*", l):           # trait de séparation
            pdf.set_draw_color(205, 205, 215)
            y = pdf.get_y() + 1.5
            pdf.line(pdf.l_margin, y, pdf.w - pdf.r_margin, y)
            pdf.ln(4)
            continue
        m = re.match(r"^\s*(#{1,4})\s+(.*)", l)
        if m:
            if pdf.get_y() > pdf.h - 45:                          # un titre ne reste jamais seul en bas de page
                pdf.add_page()
            pdf.ln(2)
            pdf.set_font("dejavu", "B", {1: 16, 2: 14, 3: 12, 4: 11}[len(m.group(1))])
            _ligne(pdf, _texte_simple(m.group(2)), 8, gras=True)
            pdf.ln(1)
            continue
        cit = re.match(r"^\s*>\s?(.*)", l)
        if cit:                                                   # citation / « à retenir » : encadré
            pdf.set_font("dejavu", "", 10.5)
            pdf.set_fill_color(243, 240, 255)
            pdf.set_text_color(40, 36, 70)
            try:
                pdf.set_x(pdf.l_margin)
                pdf.multi_cell(0, 6, "  " + _texte_simple(cit.group(1)), fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            except Exception:
                pass
            pdf.set_text_color(25, 25, 32)
            pdf.ln(2)
            continue
        puce = re.match(r"^(\s*)([-*•+]|\d{1,3}[.)]|[a-z][.)])\s+(.*)", l)
        pdf.set_font("dejavu", "", 11)
        if puce:
            niveau = min(2, len(puce.group(1).replace("\t", "  ")) // 2)
            marque = puce.group(2) if puce.group(2)[0].isalnum() else ("•" if niveau == 0 else "–")
            _ligne(pdf, f"{marque}  " + _texte_md(puce.group(3)), 6.4, retrait=6 + 7 * niveau)
        else:
            _ligne(pdf, _texte_md(l), 6.4)
    reste = [x for k, x in enumerate(illustrations, start=1) if x and k not in places]
    if reste:
        pdf.ln(4)
        pdf.set_font("dejavu", "B", 14)
        pdf.multi_cell(0, 8, "Illustrations")
        for x in reste:
            _poser_image(pdf, x)
    return bytes(pdf.output())


# ---------------------------------------------------------------- PowerPoint
NOIR, BLANC, GRIS, ACCENT = RGBColor(11, 11, 15), RGBColor(255, 255, 255), RGBColor(170, 170, 185), RGBColor(157, 140, 255)


def _fond(diapo, couleur):
    f = diapo.background.fill
    f.solid()
    f.fore_color.rgb = couleur


def _texte(diapo, x, y, w, h, texte, taille, couleur, gras=False):
    boite = diapo.shapes.add_textbox(x, y, w, h)
    tf = boite.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = texte
    p.font.size, p.font.bold, p.font.color.rgb = Pt(taille), gras, couleur
    return tf


def _image_dans(diapo, octets: bytes, x, y, w_max, h_max):
    """Place une image dans un cadre en gardant ses proportions."""
    tampon = en_jpeg(octets)
    w_px, h_px = Image.open(tampon).size
    tampon.seek(0)
    w, h = w_max, int(w_max * h_px / w_px)
    if h > h_max:
        h, w = h_max, int(h_max * w_px / h_px)
    diapo.shapes.add_picture(tampon, int(x + (w_max - w) / 2), int(y + (h_max - h) / 2), int(w), int(h))


def _remplir_points(tf, points: list, taille: float) -> None:
    """Puces avec **gras** respecté ; formules et emojis nettoyés."""
    for j, pt in enumerate(points):
        p = tf.paragraphs[0] if j == 0 else tf.add_paragraph()
        p.space_after = Pt(10)
        pt = re.sub(r"^\s*(?:[-*•]|\d+[.)])\s+", "", _propre(pt)).strip()
        morceaux = [("•  ", False)] + [(m, k % 2 == 1) for k, m in enumerate(re.split(r"\*\*", pt)) if m]
        for texte, gras in morceaux:
            r = p.add_run()
            r.text = re.sub(r"\*([^*\s][^*]*)\*", r"\1", texte)
            r.font.size, r.font.bold, r.font.color.rgb = Pt(taille), gras, RGBColor(30, 30, 40)


def creer_pptx(titre: str, diapos: list[dict], illustrations: dict | None = None, couverture: dict | None = None) -> bytes:
    """Présentation 16:9. `illustrations` associe le numéro d'une diapositive (1 = première après la couverture) à une image."""
    illustrations = illustrations or {}
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    vide = prs.slide_layouts[6]
    # couverture
    d = prs.slides.add_slide(vide)
    _fond(d, NOIR)
    if couverture:
        try:
            _image_dans(d, couverture["octets"], Inches(7.4), Inches(0.6), Inches(5.4), Inches(6.3))
        except Exception:
            couverture = None
    if os.path.exists(LOGO):
        d.shapes.add_picture(LOGO, Inches(0.8), Inches(0.7), height=Inches(1.6))
    largeur_titre = Inches(6.3) if couverture else Inches(11.5)
    titre = _propre(titre).replace("**", "").strip() or "Présentation"
    _texte(d, Inches(0.8), Inches(2.9), largeur_titre, Inches(2.4), titre,
           (44 if couverture else 46) - (12 if len(titre) > 70 else 6 if len(titre) > 45 else 0), BLANC, True)
    _texte(d, Inches(0.8), Inches(6.3), Inches(6.5), Inches(0.6),
           f"Préparé avec B.AI · {date_longue(datetime.now(ZoneInfo(FUSEAU_DEFAUT)))}", 14, GRIS)
    # contenu
    for i, s in enumerate(diapos or [], start=1):
        d = prs.slides.add_slide(vide)
        _fond(d, RGBColor(250, 250, 252))
        barre = d.shapes.add_shape(1, 0, 0, Inches(0.25), prs.slide_height)
        barre.fill.solid()
        barre.fill.fore_color.rgb = ACCENT
        barre.line.fill.background()
        illus = illustrations.get(i)
        largeur = Inches(6.6) if illus else Inches(11.6)
        titre_d = _propre(str(s.get("titre", ""))).replace("**", "").strip()
        taille_t = (32 if illus else 34) - (10 if len(titre_d) > 70 else 6 if len(titre_d) > 45 else 0)
        _texte(d, Inches(0.8), Inches(0.6), Inches(11.5) if not illus else Inches(6.8), Inches(1.2), titre_d, taille_t, NOIR, True)
        tf = _texte(d, Inches(0.8), Inches(1.9), largeur, Inches(5), "", 20, NOIR)
        points = [str(p) for p in (s.get("points") or []) if str(p).strip()][:10]
        _remplir_points(tf, points, (20 if illus else 22) if len(points) <= 5 else 17 if len(points) <= 7 else 15)
        if illus:
            try:
                _image_dans(d, illus["octets"], Inches(7.7), Inches(0.9), Inches(5.1), Inches(5.3))
                if illus.get("legende"):
                    _texte(d, Inches(7.7), Inches(6.3), Inches(5.1), Inches(0.5), _propre(illus["legende"])[:140], 10, GRIS)
            except Exception:
                pass
        _texte(d, Inches(11.6), Inches(6.85), Inches(1.4), Inches(0.4), str(i + 1), 12, GRIS)
    # diapositive de fin
    d = prs.slides.add_slide(vide)
    _fond(d, NOIR)
    _texte(d, Inches(0.8), Inches(2.6), Inches(11.5), Inches(1.4), "Merci de votre attention !", 44, BLANC, True)
    _texte(d, Inches(0.8), Inches(4.0), Inches(11.5), Inches(0.8), "Des questions ?", 24, GRIS)
    tampon = io.BytesIO()
    prs.save(tampon)
    return tampon.getvalue()


def nom_fichier(titre: str, ext: str) -> str:
    titre = titre.lower().replace("œ", "oe").replace("æ", "ae")
    sans_accents = unicodedata.normalize("NFKD", titre).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-z0-9]+", "-", sans_accents).strip("-")[:40]
    return f"{base or 'document'}-bai.{ext}"

# ---------------------------------------------------------------- clés et mots de passe : jamais envoyés à l'IA
_SECRETS = [r"\bsk-[A-Za-z0-9_\-]{16,}", r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}", r"\bgithub_pat_[A-Za-z0-9_]{20,}",
            r"\bAKIA[0-9A-Z]{16}\b", r"\bAIza[0-9A-Za-z_\-]{30,}", r"\bxox[abprs]-[A-Za-z0-9-]{10,}",
            r"\beyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{8,}", r"\b(?:sb_secret|rk_live|sk_live)_[A-Za-z0-9_]{10,}"]
_AFFECTATION = re.compile(r"((?:api[_ -]?key|apikey|secret|token|password|passwd|mot de passe|bearer|authorization)[\"']?\s*[:=]\s*[\"']?|Bearer\s+)([^\s\"',;)]{8,})", re.I)


def masquer_secrets(t: str) -> tuple[str, int]:
    """Remplace clés d'API, jetons et mots de passe par « [clé masquée] ». Renvoie (texte, nombre masqué)."""
    n = 0
    t = str(t or "")
    for motif in _SECRETS:
        t, k = re.subn(motif, "[clé masquée]", t)
        n += k

    def aff(m):
        nonlocal n
        if "clé masquée" in m.group(2):
            return m.group(0)
        n += 1
        return m.group(1) + "[clé masquée]"
    return _AFFECTATION.sub(aff, t), n


# ---------------------------------------------------------------- calcul exact (sans exécuter de code)
import ast as _ast
import ipaddress as _ip
import math as _math
import socket as _socket

_FONCTIONS = {"sqrt": _math.sqrt, "racine": _math.sqrt, "log": _math.log, "ln": _math.log, "log10": _math.log10,
              "exp": _math.exp, "sin": _math.sin, "cos": _math.cos, "tan": _math.tan, "abs": abs, "round": round,
              "arrondi": round, "floor": _math.floor, "ceil": _math.ceil, "factorielle": _math.factorial,
              "factorial": _math.factorial, "pgcd": _math.gcd, "gcd": _math.gcd, "min": min, "max": max}
_CONSTANTES = {"pi": _math.pi, "e": _math.e}
_OPS = {_ast.Add: lambda a, b: a + b, _ast.Sub: lambda a, b: a - b, _ast.Mult: lambda a, b: a * b,
        _ast.Div: lambda a, b: a / b, _ast.FloorDiv: lambda a, b: a // b, _ast.Mod: lambda a, b: a % b}


def _eval(n):
    if isinstance(n, _ast.Expression):
        return _eval(n.body)
    if isinstance(n, _ast.Constant) and isinstance(n.value, (int, float)) and not isinstance(n.value, bool):
        return n.value
    if isinstance(n, _ast.Name) and n.id in _CONSTANTES:
        return _CONSTANTES[n.id]
    if isinstance(n, _ast.UnaryOp) and isinstance(n.op, (_ast.USub, _ast.UAdd)):
        v = _eval(n.operand)
        return -v if isinstance(n.op, _ast.USub) else v
    if isinstance(n, _ast.BinOp):
        a, b = _eval(n.left), _eval(n.right)
        if isinstance(n.op, _ast.Pow):
            if abs(b) > 1000 or (isinstance(a, (int, float)) and abs(a) > 1e6 and abs(b) > 50):
                raise ValueError("puissance trop grande")
            return a ** b
        if type(n.op) in _OPS:
            return _OPS[type(n.op)](a, b)
    if isinstance(n, _ast.Call) and isinstance(n.func, _ast.Name) and n.func.id in _FONCTIONS and not n.keywords:
        args = [_eval(x) for x in n.args]
        if n.func.id in ("factorielle", "factorial") and (not args or args[0] > 500):
            raise ValueError("factorielle trop grande")
        return _FONCTIONS[n.func.id](*args)
    raise ValueError("expression non autorisée")


def calculer(expression: str) -> str:
    """Calcule une expression mathématique de façon exacte et sûre (aucun code n'est exécuté)."""
    e = (expression or "").strip()[:300]
    e = e.replace("×", "*").replace("÷", "/").replace("^", "**").replace("√", "sqrt").replace(",", ".")
    e = re.sub(r"(?<=\d)[  ](?=\d{3}\b)", "", e)  # 13 500 -> 13500
    e = re.sub(r"(\d+(?:\.\d+)?)\s*%(?!\s*[\d(])", r"(\1/100)", e)
    if not e:
        return "Échec : expression vide."
    try:
        v = _eval(_ast.parse(e, mode="eval"))
    except ZeroDivisionError:
        return "Échec : division par zéro."
    except Exception as x:
        return f"Échec du calcul ({x}). Utilise seulement des nombres, + - * / ** %, des parenthèses et sqrt, log, sin, cos, round."
    if isinstance(v, float):
        if v != v or v in (float("inf"), float("-inf")):
            return "Échec : résultat non défini."
        v = round(v, 10)
        if v == int(v) and abs(v) < 1e15:
            v = int(v)
    return f"{expression.strip()} = {v}"


# ---------------------------------------------------------------- lecture d'une page web
def _hote_public(hote: str) -> bool:
    try:
        for info in _socket.getaddrinfo(hote, None):
            a = _ip.ip_address(info[4][0])
            if a.is_private or a.is_loopback or a.is_link_local or a.is_reserved or a.is_multicast:
                return False
        return True
    except Exception:
        return False


def lire_page(url: str, max_car: int = 6000) -> str:
    """Récupère le texte principal d'une page web publique (http/https), sans scripts ni menus."""
    from urllib.parse import urlparse
    u = (url or "").strip()
    p = urlparse(u)
    if p.scheme not in ("http", "https") or not p.hostname:
        return "Échec : il faut une adresse complète qui commence par http:// ou https://."
    if not _hote_public(p.hostname):
        return "Échec : cette adresse n'est pas une page publique."
    try:
        r = requests.get(u, timeout=12, headers={"User-Agent": "Mozilla/5.0 (B.AI lecteur)"}, allow_redirects=True, stream=True)
        if not _hote_public(urlparse(r.url).hostname or ""):
            return "Échec : la page redirige vers une adresse non publique."
        brut = r.raw.read(1_500_000, decode_content=True)
    except Exception as x:
        return f"Échec : la page ne répond pas ({type(x).__name__})."
    if r.status_code >= 400:
        return f"Échec : la page renvoie l'erreur {r.status_code}."
    typ = r.headers.get("content-type", "")
    if "pdf" in typ:
        try:
            from pypdf import PdfReader
            t = "\n".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(brut)).pages[:15])
        except Exception:
            return "Échec : PDF illisible."
        titre = u
    else:
        h = brut.decode(r.encoding or "utf-8", errors="replace")
        m = re.search(r"<title[^>]*>(.*?)</title>", h, re.S | re.I)
        titre = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip()) if m else u
        h = re.sub(r"(?is)<(script|style|noscript|svg|nav|footer|header|form|aside)\b.*?</\1>", " ", h)
        h = re.sub(r"(?i)<br\s*/?>|</(p|div|li|h[1-6]|tr|section|article)>", "\n", h)
        t = html.unescape(re.sub(r"<[^>]+>", " ", h))
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    t = "\n".join(l.strip() for l in t.split("\n") if len(l.strip()) > 2)
    t, _ = masquer_secrets(t)
    if len(t) < 80:
        return "Échec : la page ne contient presque pas de texte lisible (elle demande peut-être une connexion)."
    coupe = " […] (page tronquée)" if len(t) > max_car else ""
    return f"Page « {titre[:120]} » ({u})\n\n{t[:max_car]}{coupe}"
