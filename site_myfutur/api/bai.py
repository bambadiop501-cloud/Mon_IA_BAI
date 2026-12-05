"""B.AI officiel sur Vercel : même cerveau que l'appli Streamlit (cerveau.py, outils.py), servi en Python.

POST /api/bai
  {"action": "chat", "device": "...", "messages": [...], "memoire": [...], "doc": "...", "doc_nom": "...",
   "prof": false, "reflechir": false, "creativite": 0.7, "jeton": "..."}  -> flux NDJSON (une ligne JSON par événement)
  {"action": "doc", "nom": "x.pdf", "b64": "..."}                       -> {"ok", "texte", "message"}
  {"action": "proprio", "pass": "..."}                                    -> {"ok", "jeton"}  (mot de passe admin)
La clé DeepSeek et MF_SERVER_KEY restent sur le serveur (variables Vercel).
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import io
import json
import re
import os
import sys
import time
from http.server import BaseHTTPRequestHandler

ICI = os.path.dirname(os.path.abspath(__file__))
for _c in (os.path.join(ICI, "..", "bai_lib"), os.path.join(os.getcwd(), "bai_lib")):
    if os.path.isdir(_c) and _c not in sys.path:
        sys.path.insert(0, _c)

import requests  # noqa: E402

SB_URL = "https://busxfzhkgtooexcwmezd.supabase.co/rest/v1/rpc/mf_api"
SB_KEY = "sb_publishable_IPb18Hu8_KAjs9Ye0k8nMQ_iD5B5vU9"  # clé publique, sans droits propres
MAX_CORPS = 4_000_000
MAX_DOC = 20000
MODELE = "deepseek-flash"
MODELE_FORT = "deepseek-v4-pro"


def _cle_serveur() -> str:
    return os.environ.get("MF_SERVER_KEY", "")


def _cle_ia() -> str:
    return os.environ.get("DEEPSEEK_API_KEY") or os.environ.get("Deepseek_Api_key") or os.environ.get("DEEPSEEK_KEY") or ""


def _ip_hash(ip: str) -> str:
    return hashlib.sha256((ip + "|" + _cle_serveur()).encode()).hexdigest()[:32]


def _base(action: str, device: str, arg, ip: str) -> dict:
    """Même base que le site (quotas, Pro). Sans MF_SERVER_KEY : pas de limite (développement)."""
    if not _cle_serveur():
        return {"ok": True, "reason": "no_db"}
    corps = {"p_key": _cle_serveur(), "p_action": action, "p_device": str(device or ""),
             "p_arg": None if arg is None else (json.dumps(arg) if isinstance(arg, (dict, list)) else str(arg)),
             "p_ip": _ip_hash(ip)}
    r = requests.post(SB_URL, json=corps, timeout=15,
                      headers={"apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY})
    r.raise_for_status()
    return r.json()


# ---------------------------------------------------------------- jeton propriétaire (30 jours, signé avec MF_SERVER_KEY)
def _signer(exp: int) -> str:
    sig = hmac.new(_cle_serveur().encode(), f"proprio|{exp}".encode(), hashlib.sha256).hexdigest()[:40]
    return f"{exp}.{sig}"


def _jeton_valide(j: str) -> bool:
    try:
        exp_s, _ = str(j).split(".", 1)
        exp = int(exp_s)
    except Exception:
        return False
    return bool(_cle_serveur()) and exp > time.time() and hmac.compare_digest(_signer(exp), str(j))


# ---------------------------------------------------------------- clé d'accès (Face ID, empreinte) sans base de données
# Le téléphone garde la clé privée (déverrouillée par Face ID). Le serveur signe un « certificat » (HMAC) qui
# lie la clé publique au propriétaire ; à chaque connexion il vérifie la signature du téléphone puis rend un jeton.
_ORIGINES_CLE = re.compile(r"^https://(bai(-[a-z0-9-]+)?\.vercel\.app|myfutur\.vercel\.app)$")


def _b64d(t: str) -> bytes:
    t = str(t or "")
    return base64.urlsafe_b64decode(t + "=" * (-len(t) % 4))


def _hm(msg: str) -> str:
    return hmac.new(_cle_serveur().encode(), msg.encode(), hashlib.sha256).hexdigest()


def _defi() -> str:
    ts = int(time.time())
    return f"{ts}.{_hm(f'defi|{ts}')[:32]}"


def _defi_ok(d: str) -> bool:
    try:
        ts = int(str(d).split(".", 1)[0])
    except Exception:
        return False
    return 0 <= time.time() - ts <= 180 and hmac.compare_digest(f"{ts}.{_hm(f'defi|{ts}')[:32]}", str(d))


def _client_ok(client_b64: str, genre: str):
    """Vérifie clientDataJSON ; rend (hôte, octets bruts) ou None."""
    try:
        brut = _b64d(client_b64)
        cd = json.loads(brut)
        defi = _b64d(cd.get("challenge", "")).decode()
    except Exception:
        return None
    origine = str(cd.get("origin", ""))
    if cd.get("type") != genre or not _defi_ok(defi) or not _ORIGINES_CLE.match(origine):
        return None
    return origine.split("://", 1)[1].split(":", 1)[0], brut


def _cert(hote: str, cid: str, pub: bytes, alg: int) -> str:
    return _hm(f"cle|{hote}|{cid}|{hashlib.sha256(pub).hexdigest()}|{alg}")[:48]


def _verifier_signature(pub_der: bytes, alg: int, donnees: bytes, sig: bytes) -> bool:
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec, padding
    try:
        cle = serialization.load_der_public_key(pub_der)
        if alg == -7:
            cle.verify(sig, donnees, ec.ECDSA(hashes.SHA256()))
        elif alg == -257:
            cle.verify(sig, donnees, padding.PKCS1v15(), hashes.SHA256())
        elif alg == -8:
            cle.verify(sig, donnees)
        else:
            return False
        return True
    except Exception:
        return False


# ---------------------------------------------------------------- contrôle des messages reçus
def _messages_propres(msgs) -> list | None:
    if not isinstance(msgs, list) or not msgs or len(msgs) > 40:
        return None
    propres, images = [], 0
    for m in msgs[-24:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
            return None
        c = m.get("content")
        if isinstance(c, str):
            propres.append({"role": m["role"], "content": c[:12000]})
        elif isinstance(c, list) and m["role"] == "user":
            parts = []
            for p in c:
                if isinstance(p, dict) and p.get("type") == "text":
                    parts.append({"type": "text", "text": str(p.get("text", ""))[:12000]})
                elif isinstance(p, dict) and p.get("type") == "image_url":
                    u = str((p.get("image_url") or {}).get("url", ""))
                    if not u.startswith(("data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,")) or len(u) > 1_500_000:
                        return None
                    images += 1
                    parts.append({"type": "image_url", "image_url": {"url": u}})
                else:
                    return None
            propres.append({"role": "user", "content": parts})
        else:
            return None
    if images > 1:
        return None
    while propres and propres[0]["role"] != "user":
        propres.pop(0)
    return propres or None


def _piece_json(p: dict) -> dict:
    d = {k: v for k, v in p.items() if k != "octets"}
    if p.get("octets"):
        d["b64"] = base64.b64encode(p["octets"]).decode()
    return d


class handler(BaseHTTPRequestHandler):
    def log_message(self, *a):  # pas de journal des requêtes (contenu privé)
        pass

    def _json(self, code: int, data: dict) -> None:
        corps = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(corps)))
        self.end_headers()
        self.wfile.write(corps)

    def _ip(self) -> str:
        return str(self.headers.get("x-forwarded-for", "") or self.client_address[0]).split(",")[0].strip()

    def _meme_origine(self) -> bool:
        hote = self.headers.get("host", "")
        origine = self.headers.get("origin") or self.headers.get("referer") or ""
        if not origine or hote in origine:
            return True
        # le site séparé de B.AI (projet Vercel « bai ») passe par un relais vers cette API
        return bool(re.match(r"^https://bai(-[a-z0-9-]+)?\.vercel\.app(/|$)", origine))

    def do_GET(self):
        self._json(200, {"ok": True, "service": "B.AI", "ia": bool(_cle_ia())})

    def do_POST(self):
        if not self._meme_origine():
            return self._json(403, {"ok": False, "erreur": "origine"})
        try:
            n = int(self.headers.get("content-length") or 0)
        except ValueError:
            n = 0
        if n <= 0 or n > MAX_CORPS:
            return self._json(413, {"ok": False, "erreur": "taille"})
        try:
            b = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return self._json(400, {"ok": False, "erreur": "json"})
        action = b.get("action")
        if action == "proprio":
            return self._proprio(b)
        if action == "defi":
            return self._json(200, {"ok": bool(_cle_serveur()), "defi": _defi()})
        if action == "cle_enreg":
            return self._cle_enreg(b)
        if action == "cle_connexion":
            return self._cle_connexion(b)
        if action == "doc":
            return self._doc(b)
        if action == "chat":
            return self._chat(b)
        return self._json(400, {"ok": False, "erreur": "action"})

    # -------------------------------------------------------------- mot de passe propriétaire → jeton
    def _proprio(self, b: dict):
        mdp = str(b.get("pass", ""))[:100]
        if not mdp:
            return self._json(400, {"ok": False})
        try:
            r = _base("admin", "admin-panel-0000000", {"pass": mdp, "action": "stories", "arg": {}}, self._ip())
        except Exception:
            return self._json(503, {"ok": False, "erreur": "occupe"})
        if r.get("reason") == "locked":
            return self._json(429, {"ok": False, "erreur": "bloque"})
        if not r.get("ok") or r.get("reason") == "no_db":
            return self._json(401, {"ok": False, "erreur": "refuse"})
        return self._json(200, {"ok": True, "jeton": _signer(int(time.time()) + 30 * 86400)})

    # -------------------------------------------------------------- Face ID : enregistrer la clé (propriétaire déjà connecté)
    def _cle_enreg(self, b: dict):
        if not _jeton_valide(b.get("jeton", "")):
            return self._json(401, {"ok": False, "erreur": "refuse"})
        c = _client_ok(b.get("client", ""), "webauthn.create")
        cid = str(b.get("id", ""))[:300]
        try:
            alg = int(b.get("alg"))
            pub = _b64d(b.get("pub", ""))
            from cryptography.hazmat.primitives import serialization
            serialization.load_der_public_key(pub)
        except Exception:
            return self._json(400, {"ok": False, "erreur": "cle"})
        if not c or not cid or alg not in (-7, -257, -8) or len(pub) > 1000:
            return self._json(400, {"ok": False, "erreur": "cle"})
        return self._json(200, {"ok": True, "cert": _cert(c[0], cid, pub, alg)})

    # -------------------------------------------------------------- Face ID : connexion → nouveau jeton 30 jours
    def _cle_connexion(self, b: dict):
        c = _client_ok(b.get("client", ""), "webauthn.get")
        try:
            cid = str(b.get("id", ""))[:300]
            alg = int(b.get("alg"))
            pub = _b64d(b.get("pub", ""))
            auth = _b64d(b.get("auth", ""))
            sig = _b64d(b.get("sig", ""))
        except Exception:
            return self._json(400, {"ok": False, "erreur": "cle"})
        if not c or len(auth) < 37:
            return self._json(401, {"ok": False, "erreur": "refuse"})
        hote, brut = c
        if not hmac.compare_digest(_cert(hote, cid, pub, alg), str(b.get("cert", ""))):
            return self._json(401, {"ok": False, "erreur": "refuse"})
        # l'empreinte du site doit correspondre, et l'élève doit avoir été vérifié (Face ID / code du téléphone)
        if auth[:32] != hashlib.sha256(hote.encode()).digest() or (auth[32] & 0x05) != 0x05:
            return self._json(401, {"ok": False, "erreur": "refuse"})
        if not _verifier_signature(pub, alg, auth + hashlib.sha256(brut).digest(), sig):
            return self._json(401, {"ok": False, "erreur": "refuse"})
        return self._json(200, {"ok": True, "jeton": _signer(int(time.time()) + 30 * 86400)})

    # -------------------------------------------------------------- document joint : on renvoie son texte
    def _doc(self, b: dict):
        import outils
        nom = str(b.get("nom", "document"))[:120]
        try:
            octets = base64.b64decode(str(b.get("b64", "")), validate=False)
        except Exception:
            return self._json(400, {"ok": False, "message": "Fichier illisible."})
        try:
            suite = ""
            if nom.lower().endswith(".pdf"):
                from pypdf import PdfReader
                lecteur = PdfReader(io.BytesIO(octets))
                texte = "\n".join((p.extract_text() or "") for p in lecteur.pages[:40]).strip()
                if not texte:
                    return self._json(200, {"ok": False, "message": "Ce PDF ne contient pas de texte lisible (c'est peut-être un scan)."})
                if len(lecteur.pages) > 40:
                    suite = f" (40 premières pages sur {len(lecteur.pages)})"
            else:
                texte = octets.decode("utf-8", errors="replace")
            texte, masques = outils.masquer_secrets(texte)
            if masques:
                suite += " (clé ou mot de passe masqué, non envoyé)"
            if len(texte) > MAX_DOC:
                texte, suite = texte[:MAX_DOC], suite + " (début du document seulement)"
            return self._json(200, {"ok": True, "texte": texte, "message": f"Document lu : {nom}{suite}."})
        except Exception as e:
            return self._json(200, {"ok": False, "message": f"Lecture impossible ({type(e).__name__})."})

    # -------------------------------------------------------------- discussion (flux NDJSON)
    def _chat(self, b: dict):
        cle = _cle_ia()
        if not cle:
            return self._json(503, {"ok": False, "erreur": "maintenance"})
        msgs = _messages_propres(b.get("messages"))
        if not msgs:
            return self._json(400, {"ok": False, "erreur": "messages"})
        device = str(b.get("device", ""))[:64]
        proprio = _jeton_valide(b.get("jeton", ""))
        a_image = any(isinstance(m["content"], list) for m in msgs)
        fort = bool(b.get("reflechir")) and not a_image
        ip = self._ip()
        pro = proprio
        if not proprio:
            try:
                if fort:
                    dq = _base("deep", device, None, ip)
                    if not dq.get("ok"):
                        return self._json(402, {"ok": False, "erreur": dq.get("reason") or "pro_only"})
                q = _base("use", device, "msg", ip)
            except Exception:
                return self._json(503, {"ok": False, "erreur": "occupe"})
            if not q.get("ok"):
                why = q.get("reason") or "quota"
                return self._json(400 if why == "device" else 402, {"ok": False, "erreur": why, "pro": bool(q.get("pro"))})
            pro = bool(q.get("pro"))

        import cerveau
        from openai import OpenAI

        memoire = [str(x)[:200] for x in (b.get("memoire") or [])][:20]
        doc = str(b.get("doc", ""))[:MAX_DOC]
        doc_nom = str(b.get("doc_nom", ""))[:120]
        try:
            temp = max(0.0, min(1.3, float(b.get("creativite", 0.7))))
        except (TypeError, ValueError):
            temp = 0.7
        systeme = cerveau.consignes(memoire, doc, doc_nom, [], prof=bool(b.get("prof")))
        tour = cerveau.Tour(memoire=list(memoire), galerie=[])
        client = OpenAI(api_key=cle, base_url=os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com"), timeout=110, max_retries=1)

        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-transform")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()

        def envoyer(ev: dict) -> None:
            try:
                self.wfile.write((json.dumps(ev, ensure_ascii=False) + "\n").encode())
                self.wfile.flush()
            except Exception:
                pass

        texte, erreur = "", ""
        try:
            flux = cerveau.repondre(client, MODELE_FORT if fort else MODELE, msgs, systeme, temp, tour,
                                    lambda t: envoyer({"t": "etat", "d": t}), effort="high" if (fort or pro) else "low")
            for morceau in flux:
                texte += morceau
                envoyer({"t": "txt", "d": morceau})
        except Exception as e:
            nom = type(e).__name__
            erreur = ("B.AI est très demandé en ce moment, réessaie dans une minute." if "RateLimit" in nom else
                      "La connexion à l'IA a coupé. Réessaie." if ("Timeout" in nom or "Connection" in nom) else
                      "B.AI est en maintenance pour quelques minutes." if ("Authentication" in nom or "PermissionDenied" in nom) else
                      "Petit souci de mon côté. Réessaie ou reformule.")
        quota = None
        if not proprio and tour.cout:
            try:
                c = _base("charge", device, str(int(tour.cout)), ip)
                if c.get("ok"):
                    quota = {"pro": bool(c.get("pro")), "left": c.get("left"), "pct_left": c.get("pct_left")}
            except Exception:
                pass
        envoyer({"t": "fin", "erreur": erreur, "suggestions": tour.suggestions, "sources": tour.sources,
                 "etapes": tour.etapes, "plan": tour.plan, "memoire": tour.memoire,
                 "pieces": [_piece_json(p) for p in tour.pieces], "quota": quota, "proprio": proprio})
