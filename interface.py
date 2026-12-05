"""B.AI : interface de discussion (Streamlit).

Lancer en local :   streamlit run interface.py
Clé DeepSeek : dans .streamlit/secrets.toml (DEEPSEEK_API_KEY = "...") ou dans la variable
d'environnement DEEPSEEK_API_KEY. Jamais dans le code.
"""
from __future__ import annotations

import base64
import html
import io
import json
import os
import random
import time
from urllib.parse import urlparse

import streamlit as st
from openai import (APIConnectionError, APIStatusError, APITimeoutError, AuthenticationError,
                    OpenAI, RateLimitError)
from pypdf import PdfReader

import importlib
import re
import uuid

import budget
import cerveau
import outils

# Après une mise à jour sur GitHub, Streamlit Cloud peut garder l'ancienne version de ces fichiers en mémoire :
# on la recharge si elle ne correspond pas à interface.py.
if (not hasattr(cerveau, "Tour") or not hasattr(outils, "_bloc_code")
        or "echecs" not in getattr(cerveau.Tour, "__dataclass_fields__", {})):
    outils = importlib.reload(outils)
    budget = importlib.reload(budget)
    cerveau = importlib.reload(cerveau)

ICI = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(ICI, "logo.png")
LOGO_PETIT = os.path.join(ICI, "logo-petit.png")
AVATAR_IA = LOGO_PETIT if os.path.exists(LOGO_PETIT) else LOGO
AVATAR_MOI = "🧑🏾‍💻"
MAX_CARACTERES_DOC = 20000
MAX_DISCUSSIONS = 12


def config(nom: str, defaut: str = "") -> str:
    """Lit un réglage dans les secrets Streamlit, sinon dans l'environnement."""
    try:
        valeur = st.secrets.get(nom)
    except Exception:  # pas de fichier secrets.toml
        valeur = None
    return str(valeur or os.environ.get(nom) or defaut)


CLE = config("DEEPSEEK_API_KEY")
MODELE = config("DEEPSEEK_MODEL", "deepseek-flash")
if MODELE in ("deepseek-chat", "deepseek-reasoner"):  # anciens noms retirés par DeepSeek en 2026
    MODELE = "deepseek-flash"
MODELE_FORT = "deepseek-v4-pro"  # « Réfléchir plus » (ne lit pas les images)
CODE_PROPRIO = config("CODE_PROPRIO")  # facultatif : lève la limite par visiteur pour toi
ADRESSE = config("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
for _nom in ("HF_TOKEN", "TAVILY_API_KEY"):  # facultatifs : secours pour les images IA et la recherche web
    if config(_nom):
        os.environ[_nom] = config(_nom)

st.set_page_config(page_title=cerveau.NOM, page_icon=AVATAR_IA, layout="centered")


@st.cache_resource
def client_ia(cle: str, adresse: str) -> OpenAI:
    return OpenAI(api_key=cle, base_url=adresse, timeout=120, max_retries=1)


@st.cache_resource
def compteurs() -> budget.Budget:
    """Partagé par tous les visiteurs : plafonds par jour, réglables dans les Secrets (en micro-dollars)."""
    return budget.Budget(session=int(config("BUDGET_VISITEUR", "40000")), ip=int(config("BUDGET_CONNEXION", "120000")),
                         jour=int(config("BUDGET_JOUR", "2000000")))


def adresse_ip() -> str:
    try:
        return str(st.context.headers.get("X-Forwarded-For", "")).split(",")[0].strip()
    except Exception:
        return ""


def formules(texte: str) -> str:
    """Les formules écrites \\( … \\) ou \\[ … \\] deviennent $ … $ et $$ … $$, que Streamlit sait afficher."""
    texte = re.sub(r"\\\[(.+?)\\\]", lambda m: "$$" + m.group(1).replace("\n", " ") + "$$", texte, flags=re.S)
    return re.sub(r"\\\((.+?)\\\)", lambda m: "$" + m.group(1).strip() + "$", texte, flags=re.S)


def photo_en_data_url(octets: bytes) -> tuple[str, bytes]:
    """Réduit la photo (1280 px, JPEG) : moins de données envoyées, moins de tokens. Renvoie (data URL, aperçu)."""
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(octets))).convert("RGB")
    im.thumbnail((1280, 1280))
    tampon = io.BytesIO()
    im.save(tampon, "JPEG", quality=80)
    data = tampon.getvalue()
    return "data:image/jpeg;base64," + base64.b64encode(data).decode(), data


@st.cache_data
def logo_base64() -> str:
    with open(AVATAR_IA, "rb") as f:
        return base64.b64encode(f.read()).decode()


# ---------------------------------------------------------------- état de la session (propre à chaque visiteur)
for cle, defaut in {"messages": [], "galerie": [], "memoire": [], "discussions": [], "action": None,
                    "doc_texte": "", "doc_nom": "", "doc_id": "", "sid": uuid.uuid4().hex, "proprio": False}.items():
    st.session_state.setdefault(cle, defaut)
S = st.session_state
IP = adresse_ip()

# ---------------------------------------------------------------- style
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&display=swap');
@keyframes entree{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes lueur{0%,100%{filter:drop-shadow(0 0 6px rgba(255,255,255,.35))}50%{filter:drop-shadow(0 0 18px rgba(190,180,255,.75))}}
[data-testid="stChatMessage"]{border-radius:20px;padding:12px 14px;animation:entree .5s ease-out both;border:1px solid rgba(255,255,255,.06)}
[data-testid="stChatMessage"]:has([data-testid="stChatMessageAvatarUser"]){background:rgba(157,140,255,.10)}
.bai-tete{display:flex;align-items:center;gap:14px;margin:4px 0 6px}
.bai-tete img{width:54px;height:54px;object-fit:cover;border-radius:16px;animation:lueur 4s ease-in-out infinite}
.bai-tete h1{font-family:'Space Grotesk',sans-serif;font-size:2.3rem;margin:0;padding:0;letter-spacing:-.02em}
.bai-tete p{margin:0;opacity:.7;font-size:.95rem}
.bai-accueil{border:1px solid rgba(255,255,255,.08);border-radius:22px;padding:18px 20px;margin:8px 0 14px;
  background:radial-gradient(120% 140% at 0% 0%,rgba(157,140,255,.16),transparent 60%),rgba(255,255,255,.02)}
.bai-accueil b{font-family:'Space Grotesk',sans-serif;font-size:1.15rem}
.bai-sources{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}
.bai-sources a{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:5px 11px;border-radius:999px;font-size:.8rem;
  text-decoration:none;color:inherit;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}
.bai-sources a:hover{border-color:#9D8CFF;background:rgba(157,140,255,.14)}
.bai-sources b{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#9D8CFF;color:#0B0B0F;font-size:.7rem}
.bai-sources span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
.bai-etiquette{font-size:.78rem;opacity:.65;margin:8px 0 2px}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>""", unsafe_allow_html=True)


# ---------------------------------------------------------------- documents joints
def lire_fichier(f) -> tuple[str, str]:
    """Renvoie (texte, message). PDF : 40 premières pages ; texte brut sinon."""
    nom = f.name
    try:
        if nom.lower().endswith(".pdf"):
            lecteur = PdfReader(io.BytesIO(f.getvalue()))
            morceaux = [(p.extract_text() or "") for p in lecteur.pages[:40]]
            texte = "\n".join(morceaux).strip()
            if not texte:
                return "", "Ce PDF ne contient pas de texte lisible (c'est peut-être un scan)."
            suite = f" (40 premières pages sur {len(lecteur.pages)})" if len(lecteur.pages) > 40 else ""
        else:
            texte, suite = f.getvalue().decode("utf-8", errors="replace"), ""
        texte, masques = outils.masquer_secrets(texte)
        if masques:
            suite += " (clé ou mot de passe masqué, non envoyé)"
        if len(texte) > MAX_CARACTERES_DOC:
            texte, suite = texte[:MAX_CARACTERES_DOC], suite + " (début du document seulement)"
        return texte, f"Document lu : {nom}{suite}."
    except Exception as e:
        return "", f"Lecture impossible ({type(e).__name__})."


# ---------------------------------------------------------------- discussions (comme un historique de conversations)
def titre_discussion(messages: list) -> str:
    premier = next((m["content"] for m in messages if m["role"] == "user"), "Discussion")
    return (premier[:38] + "…") if len(premier) > 40 else premier


def ranger_discussion() -> None:
    if S.messages:
        S.discussions.insert(0, {"titre": titre_discussion(S.messages), "messages": S.messages, "galerie": S.galerie})
        del S.discussions[MAX_DISCUSSIONS:]
    S.messages, S.galerie, S.action = [], [], None


# ---------------------------------------------------------------- menu latéral
with st.sidebar:
    st.image(AVATAR_IA, width=56)
    if st.button("✨ Nouvelle discussion", use_container_width=True, type="primary"):
        ranger_discussion()
        st.rerun()
    if S.discussions:
        st.caption("Discussions récentes")
        for i, d in enumerate(list(S.discussions)):
            if st.button(f"💬 {d['titre']}", key=f"disc-{i}", use_container_width=True):
                choisie = S.discussions.pop(i)
                ranger_discussion()
                S.messages, S.galerie = choisie["messages"], choisie["galerie"]
                st.rerun()

    st.divider()
    reflechir = st.toggle("🧠 Réfléchir plus", help="Un modèle plus puissant (DeepSeek V4 Pro) pour les problèmes difficiles. "
                                                   "Plus lent et environ 5 fois plus coûteux : il use le crédit du jour plus vite.")
    prof = st.toggle("🎓 Prof pas à pas", help="B.AI te guide étape par étape avec des questions et des indices, au lieu de donner la réponse.")
    reste = 1.0 if S.proprio else max(0.0, min(1.0, 1 - compteurs().part_utilisee(S.sid)))
    st.progress(reste, text=f"Crédit du jour : {round(reste * 100)} % restant")
    with st.expander("⚙️ Réglages"):
        creativite = st.slider("Créativité", 0.0, 1.3, 0.7, 0.1, help="Bas : réponses précises. Haut : réponses plus inventives.")
        if CODE_PROPRIO and not S.proprio:
            code = st.text_input("Code du propriétaire", type="password", help="Lève la limite par visiteur (pour toi seulement).")
            if code and code == CODE_PROPRIO:
                S.proprio = True
                st.rerun()
        elif S.proprio:
            st.caption("✅ Mode propriétaire : pas de limite par visiteur.")
    if S.galerie:
        with st.expander(f"🖼️ Images de la discussion ({len(S.galerie)})"):
            cols = st.columns(3)
            for i, g in enumerate(S.galerie, start=1):
                cols[(i - 1) % 3].image(g["octets"], caption=f"Image {i}")
    with st.expander("📄 Document", expanded=bool(S.doc_nom)):
        if S.doc_nom:
            st.caption(f"En cours : **{S.doc_nom}**")
            if st.button("Retirer le document", use_container_width=True):
                S.doc_texte = S.doc_nom = S.doc_id = ""
                st.rerun()
        else:
            st.caption("Joins un PDF ou un fichier texte avec le trombone, dans la barre de message.")
    with st.expander("🧠 Ce que B.AI retient", expanded=bool(S.memoire)):
        if S.memoire:
            for i, fait in enumerate(list(S.memoire)):
                c1, c2 = st.columns([5, 1])
                c1.caption(fait)
                if c2.button("✕", key=f"oubli-{i}", help="Oublier"):
                    S.memoire.pop(i)
                    st.rerun()
            if st.button("Tout oublier", use_container_width=True):
                S.memoire = []
                st.rerun()
        else:
            st.caption("Rien pour l'instant. Dis-lui par exemple « retiens que je suis en terminale ». "
                       "Cette mémoire reste propre à toi : garde-la avec le bouton « Sauvegarder » ci-dessous.")
        # sauvegarde personnelle : un petit fichier que la personne garde et recharge à sa prochaine visite
        sauvegarde = {"app": "B.AI", "version": 1, "memoire": S.memoire[-15:], "discussions": [
            {"titre": d["titre"], "messages": [{"role": x["role"], "content": x["content"]} for x in d["messages"] if not x.get("erreur")]}
            for d in ([{"titre": titre_discussion(S.messages), "messages": S.messages}] if S.messages else []) + S.discussions][:MAX_DISCUSSIONS]}
        st.download_button("💾 Sauvegarder mémoire et discussions", json.dumps(sauvegarde, ensure_ascii=False, indent=1),
                           file_name="bai-sauvegarde.json", mime="application/json", use_container_width=True)
        fichier_sauv = st.file_uploader("Reprendre une sauvegarde", type=["json"], key="reprise", label_visibility="collapsed")
        if fichier_sauv is not None and S.get("reprise_id") != fichier_sauv.file_id:
            S.reprise_id = fichier_sauv.file_id
            try:
                d = json.loads(fichier_sauv.getvalue().decode("utf-8")[:2_000_000])
                assert d.get("app") == "B.AI"
                S.memoire = [str(f)[:200] for f in d.get("memoire", []) if str(f).strip()][-15:]
                S.discussions = [{"titre": str(x.get("titre", "Discussion"))[:60], "galerie": [],
                                  "messages": [{"role": m["role"], "content": str(m["content"])}
                                               for m in x.get("messages", []) if m.get("role") in ("user", "assistant")]}
                                 for x in d.get("discussions", [])][:MAX_DISCUSSIONS]
                st.toast("Sauvegarde reprise : B.AI se souvient de toi.", icon="🧠")
                st.rerun()
            except Exception:
                st.error("Ce fichier n'est pas une sauvegarde de B.AI.")
    st.caption(f"{cerveau.NOM} 3.1 · {MODELE if not reflechir else MODELE_FORT}")


# ---------------------------------------------------------------- affichage d'un message
def afficher_sources(sources: list, texte: str = "") -> None:
    """N'affiche que les sources citées dans la réponse ([1], [2]…) ; à défaut, les 4 premières."""
    if not sources:
        return
    citees = {int(n) for n in re.findall(r"\[(\d+)\]", texte or "")}
    choisies = [s for s in sources if s.get("n") in citees] or sources[:4]
    puces = "".join(
        f'<a href="{html.escape(s["url"])}" target="_blank" rel="noopener" title="{html.escape(s["titre"])}">'
        f'<b>{s.get("n", i)}</b><span>{html.escape(urlparse(s["url"]).netloc.replace("www.", ""))}</span></a>'
        for i, s in enumerate(choisies[:8], start=1) if s["url"].startswith("http"))
    st.markdown(f'<div class="bai-etiquette">Sources</div><div class="bai-sources">{puces}</div>', unsafe_allow_html=True)


def afficher_pieces(pieces: list, prefixe: str, dernier: bool) -> None:
    for j, p in enumerate(pieces):
        if p["type"] == "image":
            with st.container(border=True):
                if p.get("octets"):
                    st.image(p["octets"], caption=p.get("legende", ""))
                else:
                    st.image(p["url"], caption=p.get("legende", ""))
                c1, c2, c3 = st.columns(3)
                if p.get("octets"):
                    c1.download_button("📥 Télécharger", p["octets"], file_name=p.get("nom", "image.jpg"), mime="image/jpeg",
                                       key=f"{prefixe}-dl-{j}", use_container_width=True)
                elif p.get("url"):
                    c1.link_button("🔗 Ouvrir", p["url"], use_container_width=True)
                if p.get("ia") and p.get("description") and c2.button("🔁 Autre version", key=f"{prefixe}-av-{j}", use_container_width=True):
                    S.action = {"type": "image", "description": p["description"], "format": p.get("format", "carre")}
                    st.rerun()
                if p.get("lien"):
                    c3.link_button("Source", p["lien"], use_container_width=True)
        elif p["type"] == "fichier":
            taille = len(p["octets"]) / 1024
            icone = "📄" if p["nom"].endswith(".pdf") else "📊"
            st.download_button(f"{icone} Télécharger {p['nom']} · {taille:.0f} Ko", p["octets"], file_name=p["nom"], mime=p["mime"],
                               key=f"{prefixe}-f-{j}", type="primary", use_container_width=True)


def afficher_plan(plan: dict) -> None:
    """Plan de travail de B.AI : étapes cochées au fur et à mesure."""
    etapes, faites = plan.get("etapes", []), plan.get("faites", 0)
    if not etapes:
        return
    with st.container(border=True):
        st.markdown(f"**🗺️ Plan de travail** · {faites}/{len(etapes)}" + (f" — {plan['objectif']}" if plan.get("objectif") else ""))
        st.progress(faites / len(etapes))
        for k, e in enumerate(etapes):
            st.markdown(("✅ ~~" + e + "~~") if k < faites else ("▶️ **" + e + "**" if k == faites else "⬜ " + e))


def choisir_suite(cle: str, choix: dict) -> None:
    """Pastille touchée sous la dernière réponse : régénérer ou poser la question proposée."""
    valeur = st.session_state.get(cle)
    if valeur in choix:
        S.action = choix[valeur]


def afficher_message(i: int, m: dict, dernier: bool) -> None:
    with st.chat_message(m["role"], avatar=AVATAR_MOI if m["role"] == "user" else AVATAR_IA):
        if m.get("etapes"):
            with st.expander(f"🛠️ {len(m['etapes'])} outil{'s' if len(m['etapes']) > 1 else ''} utilisé{'s' if len(m['etapes']) > 1 else ''}"):
                for e in m["etapes"]:
                    st.caption(e)
        if m.get("plan"):
            afficher_plan(m["plan"])
        if m.get("photo"):
            st.image(m["photo"], width=220)
        if m.get("erreur"):
            st.error(m["content"])
        else:
            st.markdown(formules(m["content"]) if m["role"] == "assistant" else m["content"])
        afficher_sources(m.get("sources", []), m.get("content", ""))
        afficher_pieces(m.get("pieces", []), f"m{i}", dernier)
        if dernier and m["role"] == "assistant":
            choix_suite = {"🔁 Régénérer": {"type": "regen"}}
            choix_suite.update({f"↳ {s}": {"type": "ask", "texte": s} for s in m.get("suggestions", [])})
            st.pills("Pour continuer", list(choix_suite), key=f"suite-{i}-{len(S.messages)}", label_visibility="collapsed",
                     on_change=choisir_suite, args=(f"suite-{i}-{len(S.messages)}", choix_suite))


# ---------------------------------------------------------------- en-tête et accueil
st.markdown(f"""<div class="bai-tete"><img src="data:image/png;base64,{logo_base64()}" alt="">
<div><h1>{cerveau.NOM}</h1><p>Ton assistant personnel : il cherche, explique, lit tes photos, crée des PDF, des PowerPoint et des images.</p></div></div>""",
            unsafe_allow_html=True)

if not CLE:
    st.warning("La clé DeepSeek n'est pas encore réglée. Sur Streamlit Cloud : *Manage app → Settings → Secrets*, "
               "puis ajoute la ligne `DEEPSEEK_API_KEY = \"ta-clé\"`. En local : fichier `.streamlit/secrets.toml`.")

SUGGESTIONS = [("🌤️", "Quel temps fait-il à Dakar ?"), ("📊", "Fais-moi un PowerPoint illustré sur le recyclage au Sénégal"),
               ("🎓", "Aide-moi à choisir mes études après le bac"), ("📄", "Fais-moi une fiche PDF illustrée sur le cœur humain")]
choix = None
if not S.messages:
    st.markdown('<div class="bai-accueil"><b>Salut, moi c\'est B.AI 👋</b><br>Pose-moi une question, ou demande-moi un document, '
                'une présentation, une image. Je peux aussi lire tes PDF et tes photos (exercice, cours, schéma).</div>', unsafe_allow_html=True)
    cols = st.columns(2)
    for i, (icone, s) in enumerate(SUGGESTIONS):
        if cols[i % 2].button(f"{icone}  {s}", key=f"sugg-{i}", use_container_width=True):
            choix = s

for i, m in enumerate(S.messages):
    afficher_message(i, m, dernier=(i == len(S.messages) - 1))

saisie = st.chat_input(f"Écris à {cerveau.NOM}…", accept_file=True, file_type=["pdf", "txt", "md", "png", "jpg", "jpeg", "webp"],
                       disabled=not CLE)


# ---------------------------------------------------------------- actions des boutons (autre version, régénérer, suite)
def autre_version(action: dict) -> None:
    """Nouvelle version d'une image IA, sans repasser par le modèle."""
    desc, fmt = action["description"], action.get("format", "carre")
    with st.chat_message("assistant", avatar=AVATAR_IA):
        with st.spinner("🎨 Nouvelle version de l'image…"):
            img = outils.image_ia(f"{desc}, variation {random.randint(2, 999)}", fmt)
        tour = cerveau.Tour(S.memoire, S.galerie)
        if img:
            n = cerveau._ajouter_galerie(tour, img, "Image créée par IA", desc, "ia")
            piece = {"type": "image", "octets": img, "legende": f"Image {n} · créée par IA", "description": desc, "format": fmt,
                     "ia": True, "nom": outils.nom_fichier(desc[:40], "jpg")}
            texte = f"Voici une autre version (image {n})."
        else:
            piece = {"type": "image", "url": outils.lien_image_ia(desc, fmt) + f"&seed={random.randint(10, 9999)}",
                     "legende": desc[:140], "description": desc, "format": fmt, "ia": True}
            texte = "Le service d'images était saturé : la nouvelle version se charge directement ici."
    S.messages.append({"role": "assistant", "content": texte, "pieces": [piece]})
    st.rerun()


texte = choix
regenerer = False
action, S.action = S.action, None
if action:
    if action["type"] == "image":
        autre_version(action)
    elif action["type"] == "ask":
        texte = action["texte"]
    elif action["type"] == "regen" and S.messages and S.messages[-1]["role"] == "assistant":
        S.messages.pop()
        if S.messages and S.messages[-1]["role"] == "user":
            texte, regenerer = S.messages[-1]["content"], True

photo_url, photo_apercu = "", b""
if saisie is not None:
    texte = outils.masquer_secrets((saisie.text or "").strip())[0]
    for f in saisie.files or []:
        if f.name.lower().rsplit(".", 1)[-1] in ("png", "jpg", "jpeg", "webp"):
            try:
                photo_url, photo_apercu = photo_en_data_url(f.getvalue())
                if not texte:
                    texte = "Aide-moi avec ce que montre cette photo."
            except Exception:
                st.toast("Cette photo n'a pas pu être lue. Essaie une autre image.")
            continue
        if f.file_id != S.doc_id:
            contenu, info = lire_fichier(f)
            if contenu:
                S.doc_texte, S.doc_nom, S.doc_id = contenu, f.name, f.file_id
            st.toast(info)
            if not texte:
                texte = f"J'ai joint « {f.name} ». Résume-le en quelques points." if contenu else ""

# ---------------------------------------------------------------- nouveau message
autorise, raison = compteurs().verifier(S.sid, IP, S.proprio) if texte and CLE else (True, "")
if texte and CLE and not autorise:
    if not regenerer:
        S.messages.append({"role": "user", "content": texte})
    S.messages.append({"role": "assistant", "erreur": True, "content": (
        "⏳ B.AI a atteint sa limite d'utilisation pour aujourd'hui. Elle protège le service pour tout le monde. Reviens demain !"
        if raison == "jour" else
        "⏳ Tu as utilisé ton crédit du jour sur B.AI. Il revient demain. En attendant, tu peux utiliser My Futur : myfutur.vercel.app")})
    st.rerun()
if texte and CLE:
    if not regenerer:
        S.messages.append({"role": "user", "content": texte, **({"photo": photo_apercu} if photo_apercu else {})})
        with st.chat_message("user", avatar=AVATAR_MOI):
            if photo_apercu:
                st.image(photo_apercu, width=220)
            st.markdown(texte)
    with st.chat_message("assistant", avatar=AVATAR_IA):
        etat = st.empty()
        tour = cerveau.Tour(S.memoire, S.galerie)
        historique = [{"role": m["role"], "content": m["content"]} for m in S.messages if not m.get("erreur")]
        if photo_url and historique:  # la photo n'est envoyée qu'avec la question qui l'accompagne
            historique[-1] = {"role": "user", "content": [{"type": "text", "text": historique[-1]["content"]},
                                                          {"type": "image_url", "image_url": {"url": photo_url}}]}
        modele = MODELE_FORT if reflechir and not photo_url else MODELE
        systeme = cerveau.consignes(S.memoire, S.doc_texte, S.doc_nom, S.galerie, prof=prof)
        erreur, debut = False, time.time()
        try:
            with st.spinner(f"{cerveau.NOM} réfléchit en profondeur…" if modele == MODELE_FORT else f"{cerveau.NOM} réfléchit…"):
                flux = cerveau.repondre(client_ia(CLE, ADRESSE), modele, historique, systeme, creativite,
                                        tour, lambda t: etat.info(t), effort="high" if modele == MODELE_FORT else "low")
                reponse = st.write_stream(flux)
        except AuthenticationError:
            erreur, reponse = True, "🔑 Ma clé DeepSeek est refusée. Il faut la vérifier dans les réglages (Secrets) de l'appli."
        except APIStatusError as e:
            erreur = True
            if e.status_code == 402:
                reponse = "🛠️ B.AI fait une pause technique (le crédit du service IA est épuisé). Réessaie un peu plus tard."
            else:
                reponse = f"Le service IA a répondu une erreur ({e.status_code}). Réessaie dans un instant."
        except RateLimitError:
            erreur, reponse = True, "⏳ Trop de demandes en même temps. Réessaie dans une minute."
        except (APIConnectionError, APITimeoutError):
            erreur, reponse = True, "📡 Je n'arrive pas à joindre le service IA. Vérifie la connexion et réessaie."
        etat.empty()
        compteurs().ajouter(S.sid, IP, tour.cout)  # coût réel de la réponse, d'après les tokens
        if not isinstance(reponse, str):
            reponse = "".join(map(str, reponse or []))
        if erreur:
            st.error(reponse)
        elif not reponse.strip():
            reponse = "Voilà !" if tour.pieces else "Je n'ai pas de réponse cette fois. Tu peux reformuler ?"
    S.messages.append({"role": "assistant", "content": reponse.strip(), "pieces": tour.pieces, "erreur": erreur,
                       "etapes": tour.etapes, "sources": tour.sources, "suggestions": tour.suggestions, "plan": tour.plan,
                       "duree": round(time.time() - debut)})
    st.rerun()  # réaffiche proprement : étapes, sources, images, boutons et menu à jour
