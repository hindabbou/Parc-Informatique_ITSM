"""
Moteur de scoring — Phase 1
Calcule un score de risque 0-100 pour chaque matériel
basé sur 4 facteurs pondérés.
Disponible dès le premier jour, sans données d'entraînement.
"""


class MoteurScoring:

    # Poids de chaque facteur — total = 1.0
    POIDS = {
        "pannes_recentes":   0.35,
        "cout_maintenance":  0.25,
        "age_equipement":    0.25,
        "delai_resolution":  0.15,
    }

    # Durée de vie standard par type (en jours)
    DUREE_VIE = {
        "pc":          1825,  # 5 ans
        "ordinateur":  1825,
        "laptop":      1460,  # 4 ans
        "imprimante":  1460,
        "serveur":     2555,  # 7 ans
        "switch":      2920,  # 8 ans
        "ecran":       2555,
        "clavier":     1095,  # 3 ans
        "souris":      1095,
    }

    def calculer(self, materiel: dict) -> dict:
        """
        Calcule le score de risque complet pour un matériel.
        Retourne score, niveau, sous-scores, recommandation et alertes.
        """
        sous_scores = {
            "pannes_recentes":  self._score_pannes(materiel),
            "cout_maintenance": self._score_cout(materiel),
            "age_equipement":   self._score_age(materiel),
            "delai_resolution": self._score_delai(materiel),
        }

        score = round(
            sum(sous_scores[k] * self.POIDS[k] for k in sous_scores), 1
        )
        score = min(100.0, max(0.0, score))

        return {
            "score":          score,
            "niveau":         self._get_niveau(score),
            "sous_scores":    sous_scores,
            "recommandation": self._get_recommandation(score, materiel),
            "alertes":        self._detecter_alertes(materiel, score),
        }

    # ── Sous-scores ──────────────────────────────────────────────────────────

    def _score_pannes(self, m: dict) -> float:
        """0 panne = 0 | 1 = 20 | 3 = 60 | 5+ = 100"""
        nb = m.get("nb_pannes_6mois", 0)
        return min(100.0, float(nb) * 20.0)

    def _score_age(self, m: dict) -> float:
        """Score basé sur l'âge vs durée de vie standard du type."""
        type_mat = str(m.get("type", "pc")).lower()
        duree_vie = self.DUREE_VIE.get(type_mat, 1825)
        age = m.get("age_jours", 0)
        return min(100.0, (float(age) / duree_vie) * 100.0)

    def _score_cout(self, m: dict) -> float:
        """Score basé sur le ratio coût maintenance / prix achat."""
        prix = m.get("prix_achat", 0)
        cout = m.get("cout_total", 0)
        if not prix or prix <= 0:
            return 0.0
        ratio = (float(cout) / float(prix)) * 100.0
        return min(100.0, ratio * 1.25)

    def _score_delai(self, m: dict) -> float:
        """Score basé sur le délai moyen de résolution (max = 14 jours)."""
        delai = m.get("delai_moyen_jours", 0)
        return min(100.0, (float(delai) / 14.0) * 100.0)

    # ── Niveau et recommandations ─────────────────────────────────────────────

    def _get_niveau(self, score: float) -> str:
        if score >= 75:
            return "critique"
        if score >= 50:
            return "attention"
        return "sain"

    def _get_recommandation(self, score: float, m: dict) -> str:
        nom = m.get("nom", "Ce matériel")
        cout = m.get("cout_total", 0)
        prix = m.get("prix_achat", 0)

        if score >= 75:
            return (
                f"Remplacement prioritaire recommandé pour '{nom}'. "
                f"Coût cumulé de maintenance : {cout:.0f} DH "
                f"sur un achat initial de {prix:.0f} DH."
            )
        if score >= 50:
            return (
                f"Maintenance préventive recommandée pour '{nom}' "
                f"dans les 30 prochains jours."
            )
        return f"'{nom}' est en bon état. Prochaine révision dans 6 mois."

    # ── Alertes automatiques ──────────────────────────────────────────────────

    def _detecter_alertes(self, m: dict, score: float) -> list:
        alertes = []

        # Panne répétitive
        if m.get("nb_pannes_6mois", 0) >= 3:
            alertes.append({
                "type":     "panne_repetitive",
                "priorite": "haute",
                "message":  f"{m['nb_pannes_6mois']} pannes en 6 mois — investigation requise",
            })

        # Coût excessif
        prix = m.get("prix_achat", 0)
        cout = m.get("cout_total", 0)
        if prix and prix > 0 and (cout / prix) > 0.5:
            alertes.append({
                "type":     "cout_excessif",
                "priorite": "haute",
                "message":  "Coût maintenance > 50% du prix d'achat",
            })

        # Score critique
        if score >= 75:
            alertes.append({
                "type":     "remplacement_urgent",
                "priorite": "urgente",
                "message":  f"Score de risque critique ({score}/100) — remplacement prioritaire",
            })

        # Score attention
        elif score >= 50:
            alertes.append({
                "type":     "maintenance_preventive",
                "priorite": "moyenne",
                "message":  f"Score de risque élevé ({score}/100) — maintenance préventive conseillée",
            })

        return alertes
