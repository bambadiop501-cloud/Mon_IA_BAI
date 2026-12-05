"""Budget d'utilisation de B.AI, calculé sur le coût réel en tokens de chaque réponse.

Sans ce budget, n'importe qui ayant le lien de l'appli pourrait vider le crédit DeepSeek.
Trois plafonds par jour (en micro-dollars, 1 000 000 = 1 $) :
- par visiteur (session),
- par connexion internet (adresse IP),
- pour toute l'appli (protection finale du crédit).
Les compteurs vivent dans la mémoire du serveur Streamlit et repartent à zéro chaque jour
(et au redémarrage de l'appli, ce qui reste sans danger grâce au plafond global prudent).
"""
from __future__ import annotations

import threading
from datetime import date

# Prix DeepSeek en micro-dollars par token (heures de pointe, hypothèse prudente).
PRIX = {
    "deepseek-flash": {"manque": 0.44, "cache": 0.11, "sortie": 1.32},
    "deepseek-v4-pro": {"manque": 1.32, "cache": 0.33, "sortie": 3.96},
}
MESSAGE_MOYEN = 1000  # coût d'un message ordinaire, pour afficher « environ N messages »


def cout(modele: str, usage) -> int:
    """Coût d'un appel à partir de l'objet `usage` renvoyé par l'API (ou d'un dict)."""
    if not usage:
        return 0
    g = (lambda k: usage.get(k)) if isinstance(usage, dict) else (lambda k: getattr(usage, k, None))
    p = PRIX.get(modele, PRIX["deepseek-flash"])
    cache = g("prompt_cache_hit_tokens") or 0
    manque = g("prompt_cache_miss_tokens")
    if manque is None:
        manque = max(0, (g("prompt_tokens") or 0) - cache)
    return int(manque * p["manque"] + cache * p["cache"] + (g("completion_tokens") or 0) * p["sortie"] + 0.999)


class Budget:
    def __init__(self, session: int, ip: int, jour: int):
        self.plafonds = {"session": session, "ip": ip, "jour": jour}
        self.verrou = threading.Lock()
        self._jour = date.today()
        self.sessions: dict[str, int] = {}
        self.ips: dict[str, int] = {}
        self.total = 0

    def _nouveau_jour(self) -> None:
        if date.today() != self._jour:
            self._jour, self.sessions, self.ips, self.total = date.today(), {}, {}, 0

    def verifier(self, sid: str, ip: str, illimite: bool = False) -> tuple[bool, str]:
        """(autorisé, raison) avant d'envoyer une question."""
        with self.verrou:
            self._nouveau_jour()
            if self.total >= self.plafonds["jour"]:
                return False, "jour"
            if illimite:
                return True, ""
            if self.sessions.get(sid, 0) >= self.plafonds["session"]:
                return False, "session"
            if ip and self.ips.get(ip, 0) >= self.plafonds["ip"]:
                return False, "ip"
            return True, ""

    def ajouter(self, sid: str, ip: str, montant: int) -> None:
        with self.verrou:
            self._nouveau_jour()
            self.sessions[sid] = self.sessions.get(sid, 0) + montant
            if ip:
                self.ips[ip] = self.ips.get(ip, 0) + montant
            self.total += montant

    def restant(self, sid: str, ip: str, illimite: bool = False) -> int:
        """Nombre approximatif de messages ordinaires restants aujourd'hui."""
        with self.verrou:
            self._nouveau_jour()
            r = self.plafonds["jour"] - self.total
            if not illimite:
                r = min(r, self.plafonds["session"] - self.sessions.get(sid, 0))
                if ip:
                    r = min(r, self.plafonds["ip"] - self.ips.get(ip, 0))
            return max(0, r) // MESSAGE_MOYEN

    def part_utilisee(self, sid: str) -> float:
        with self.verrou:
            return min(1.0, self.sessions.get(sid, 0) / max(1, self.plafonds["session"]))
