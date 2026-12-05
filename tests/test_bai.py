"""Tests de B.AI sans internet ni clé : python tests/test_bai.py"""
import io
import os
import sys
from types import SimpleNamespace as N

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from PIL import Image  # noqa: E402

import cerveau  # noqa: E402
import outils  # noqa: E402


def morceau(contenu=None, appels=None):
    return N(choices=[N(delta=N(content=contenu, tool_calls=appels))])


def fausse_image(couleur=(200, 30, 40), taille=(400, 300), mode="RGB"):
    tampon = io.BytesIO()
    Image.new(mode, taille, couleur if mode == "RGB" else couleur + (128,)).save(tampon, "PNG")
    return tampon.getvalue()


class FauxClient:
    """Imite client.chat.completions.create(stream=True) : 1er tour = appel d'outil, 2e tour = texte + suggestions."""

    def __init__(self):
        self.tours = []
        self.chat = N(completions=N(create=self.create))

    def create(self, **kw):
        self.tours.append(kw)
        if kw["messages"][-1]["role"] == "tool":
            return iter([morceau("C'est "), morceau("fait !\n>"), morceau(">> Un PDF | Plus simple")])
        f1 = N(name="creer_powerpoint", arguments='{"titre": "Test", "diapos": [{"titre": "A", ')
        f2 = N(name=None, arguments='"points": ["un", "deux"], "illustration": {"source": "galerie", "numero": 1}}]}')
        return iter([morceau("Je prépare ça."),
                     morceau(appels=[N(index=0, id="c1", function=f1)]),
                     morceau(appels=[N(index=0, id=None, function=f2)])])


def test_boucle_outil_galerie_suggestions():
    tour = cerveau.Tour(memoire=[], galerie=[{"octets": fausse_image(), "legende": "x", "description": "red", "source": "ia"}])
    etapes = []
    texte = "".join(cerveau.repondre(FauxClient(), "deepseek-chat", [{"role": "user", "content": "un ppt"}],
                                     "consignes", 0.7, tour, etapes.append))
    assert texte.startswith("Je prépare ça.") and texte.rstrip().endswith("C'est fait !"), repr(texte)
    assert ">>>" not in texte and tour.suggestions == ["Un PDF", "Plus simple"], tour.suggestions
    assert tour.pieces and tour.pieces[0]["nom"] == "test-bai.pptx" and tour.pieces[0]["octets"][:2] == b"PK"
    assert etapes == ["📊 PowerPoint…"] and "1 illustration" in tour.etapes[0], tour.etapes


def test_pdf_illustrations_placees():
    illus = [{"octets": fausse_image(), "legende": "Schéma 1"}, {"octets": fausse_image((20, 40, 200), mode="RGBA"), "legende": "Image 2"}]
    pdf = outils.creer_pdf("L’œuvre — 12 500 €", "# Titre\nTexte **gras** 😀\n[[image 2]]\n- point", illus)
    assert pdf[:4] == b"%PDF" and len(pdf) > 8000


def test_pptx_illustrations():
    data = outils.creer_pptx("Titre", [{"titre": "A", "points": ["x"]}, {"titre": "B", "points": ["y"]}],
                             {1: {"octets": fausse_image(), "legende": "photo"}}, {"octets": fausse_image((0, 0, 0))})
    assert data[:2] == b"PK" and len(data) > 20000


def test_pertinence_et_sources():
    assert outils.pertinence("human heart diagram", "File:Diagram of the human heart (cropped).svg") >= 0.99
    assert outils.pertinence("Lake Retba Senegal", "File:Dakar market.jpg") < outils.SEUIL
    s = cerveau._sources("Résultats :\n- Campus France : texte [https://www.campusfrance.org/fr]\n- Autre (2026-01-01) : t [https://ex.org/a]")
    assert [x["url"] for x in s] == ["https://www.campusfrance.org/fr", "https://ex.org/a"]
    s2 = cerveau._sources("Résultats :\n- [3] Bac 2026 (2026-08-21) : 54,5 % [https://www.rts.sn/bac]\n- [4] Autre : x [https://ex.org/b]")
    assert [(x["n"], x["url"]) for x in s2] == [(3, "https://www.rts.sn/bac"), (4, "https://ex.org/b")]


def test_memoire_et_noms():
    tour = cerveau.Tour(memoire=[], galerie=[])
    assert cerveau.executer("retenir", {"fait": "Je vis à Thiès"}, tour) == "C'est retenu."
    assert tour.memoire == ["Je vis à Thiès"] and "Je vis à Thiès" in cerveau.consignes(tour.memoire)
    assert outils.nom_fichier("Révision : la cellule", "pdf") == "revision-la-cellule-bai.pdf"
    assert "Échec" in cerveau.executer("creer_powerpoint", {"titre": "X", "diapos": []}, tour)




def test_budget_tokens_et_plafonds():
    import budget
    u = {"prompt_tokens": 3400, "prompt_cache_hit_tokens": 3200, "prompt_cache_miss_tokens": 200, "completion_tokens": 150}
    c_flash, c_pro = budget.cout("deepseek-flash", u), budget.cout("deepseek-v4-pro", u)
    assert 600 < c_flash < 700 and c_pro == pytest_approx(c_flash * 3)
    b = budget.Budget(session=2000, ip=3000, jour=5000)
    assert b.verifier("a", "1.1.1.1") == (True, "")
    b.ajouter("a", "1.1.1.1", 2100)
    assert b.verifier("a", "1.1.1.1") == (False, "session")
    assert b.verifier("a", "1.1.1.1", illimite=True) == (True, "")
    assert b.verifier("b", "1.1.1.1") == (True, "") and b.restant("b", "1.1.1.1") == 0  # 900 restants sur l'IP < 1 message moyen
    b.ajouter("b", "1.1.1.1", 1000)
    assert b.verifier("c", "1.1.1.1") == (False, "ip") and b.verifier("c", "2.2.2.2") == (True, "")
    b.ajouter("c", "2.2.2.2", 2000)
    assert b.verifier("d", "3.3.3.3", illimite=True) == (False, "jour")


def pytest_approx(v, tol=3):
    class A:
        def __eq__(self, o):
            return abs(o - v) <= tol
    return A()


def test_cout_compte_dans_la_boucle():
    class Client(FauxClient):
        def create(self, **kw):
            assert kw["extra_body"]["stream_options"]["include_usage"] and kw["extra_body"]["reasoning_effort"] == "high"
            return iter([morceau("Bonjour"), N(choices=[], usage={"prompt_tokens": 1000, "prompt_cache_hit_tokens": 0,
                                                                  "prompt_cache_miss_tokens": 1000, "completion_tokens": 100})])
    tour = cerveau.Tour(memoire=[], galerie=[])
    texte = "".join(cerveau.repondre(Client(), "deepseek-v4-pro", [{"role": "user", "content": "x"}], "s", 0.7, tour,
                                     lambda t: None, effort="high"))
    assert texte == "Bonjour" and tour.cout == budget_cout_attendu()


def budget_cout_attendu():
    return int(1000 * 1.32 + 100 * 3.96 + 0.999)


def test_formules_et_prof():
    import importlib.util, re
    src = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "interface.py")).read()
    bloc = src[src.index("def formules"):src.index("def photo_en_data_url")]
    ns = {"re": re}
    exec(bloc, ns)
    assert ns["formules"](r"On a \(x^2=4\) donc \[x = \pm 2\]") == "On a $x^2=4$ donc $$x = \\pm 2$$"
    assert "Mode Prof pas à pas" in cerveau.consignes([], prof=True) and "Mode Prof" not in cerveau.consignes([])


def test_pdf_code_tableaux_et_echecs():
    contenu = ("# Python\n```python\nnom = \"Awa\"        # str\nfor i in range(3):\n    print(i)\n```\n"
               "| Type | Exemple |\n|---|:---:|\n| `int` | `42` |\n\n- **Gras** et `code` --x-- ~~y~~\n" + "z" * 300)
    data = outils.creer_pdf("Fiche Python", contenu, [])
    assert data[:4] == b"%PDF" and len(data) > 5000
    tour = cerveau.Tour(memoire=[], galerie=[])
    orig = outils.creer_pdf
    outils.creer_pdf = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("x"))
    try:
        assert "UNE seule fois" in cerveau.executer("creer_pdf", {"titre": "a", "contenu": "b"}, tour)
        assert "N'essaie plus" in cerveau.executer("creer_pdf", {"titre": "a", "contenu": "b"}, tour)
    finally:
        outils.creer_pdf = orig


def test_formules_lisibles_dans_le_pdf():
    import outils
    assert outils.texte_maths(r"\( 6\,CO_2 \xrightarrow{\text{lumière}} C_6H_{12}O_6 \)") == "6 CO₂ →(lumière) C₆H₁₂O₆"
    assert outils.texte_maths("Prix : 5 $ et 10 $") == "Prix : 5 $ et 10 $"


def test_fleches_listes_numerotees_et_diapo_de_fin():
    # \rightarrow ne doit plus devenir « arrow » (\right était retiré avant)
    assert "→" in outils._formule(r"CO_2 \rightarrow O_2") and "arrow" not in outils._formule(r"a \leftarrow b")
    pdf = outils.creer_pdf("Test", "1. un\n2. deux\n  - sous-point\n> à retenir\n---\n|a|b|\n|-|-|\n|1|2|")
    assert pdf[:4] == b"%PDF"
    pptx = outils.creer_pptx("T", [{"titre": "**Titre**", "points": ["Capitale : **Dakar**"]}])
    from pptx import Presentation
    prs = Presentation(io.BytesIO(pptx))
    assert len(prs.slides) == 3   # couverture, contenu, fin
    texte = "".join(r.text for sh in prs.slides[1].shapes if sh.has_text_frame for p in sh.text_frame.paragraphs for r in p.runs)
    assert "**" not in texte and "Dakar" in texte


def test_cles_masquees():
    t, n = outils.masquer_secrets('const KEY = "sk-312b4f0e9a8c7d6e5f4a3b2c1d0e9f8a"; api_key = "abcdefgh12345678"; La masse vaut 1,00727 u.')
    assert n == 2 and "sk-312b" not in t and "abcdefgh12345678" not in t and "1,00727 u" in t


def test_calcul_exact_et_sur():
    assert outils.calculer("13 500 - 21 500 + 5 000").endswith("= -3000")
    assert outils.calculer("(12*3 + 14*2)/4").endswith("= 16")
    assert outils.calculer("15% * 80000").endswith("= 12000")
    assert outils.calculer("10 % 3").endswith("= 1")
    assert outils.calculer("1/0").startswith("Échec")
    assert outils.calculer('__import__("os").system("ls")').startswith("Échec")
    assert outils.calculer("9**99999").startswith("Échec")


def test_lire_page_refuse_adresses_privees():
    assert outils.lire_page("file:///etc/passwd").startswith("Échec")
    assert outils.lire_page("http://127.0.0.1/").startswith("Échec")
    assert outils.lire_page("http://localhost:8501/").startswith("Échec")


def test_plan_de_travail():
    t = cerveau.Tour([], [])
    r = cerveau.executer("plan_de_travail", {"objectif": "Dossier bourse", "etapes": ["Chercher", "Lire", "Rédiger"], "faites": 0}, t)
    assert t.plan["faites"] == 0 and "Chercher" in r
    cerveau.executer("plan_de_travail", {"etapes": ["Chercher", "Lire", "Rédiger"], "faites": 9}, t)
    assert t.plan["faites"] == 3 and t.plan["objectif"] == "Dossier bourse"
    assert cerveau.executer("calculer", {"expression": "2+2"}, t).endswith("= 4")
    noms = {o["function"]["name"] for o in cerveau.OUTILS}
    assert {"calculer", "lire_page", "plan_de_travail"} <= noms


if __name__ == "__main__":
    for nom, f in list(globals().items()):
        if nom.startswith("test_"):
            f()
            print("OK ", nom)
