"""
Module ML — Phase 2
Random Forest  : prédit le niveau de risque (sain / attention / critique)
Isolation Forest : détecte les comportements anormaux (unsupervised)
XAI            : explique les 3 facteurs les plus influents
"""

import numpy as np
import joblib
import os
import logging
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split

logger = logging.getLogger(__name__)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "models")

FEATURES = [
    "age_jours",
    "nb_pannes_6mois",
    "cout_total",
    "delai_moyen_jours",
    "nb_maintenances",
]

FEATURE_LABELS_FR = {
    "age_jours":        "Âge de l'équipement",
    "nb_pannes_6mois":  "Pannes récentes",
    "cout_total":       "Coût de maintenance",
    "delai_moyen_jours":"Délai de résolution",
    "nb_maintenances":  "Nombre de maintenances",
}

NIVEAU_TO_SCORE = {
    "critique": 90.0,
    "attention": 60.0,
    "sain":      20.0,
}


class ModeleML:

    def __init__(self):
        self.rf      = None   # Random Forest — supervisé
        self.iso     = None   # Isolation Forest — non supervisé
        self.scaler  = StandardScaler()
        self._charger_si_disponible()

    # ── Entraînement ──────────────────────────────────────────────────────────

    def entrainer(self, donnees: list[dict]) -> dict:
        """
        Entraîne les deux modèles ML sur les données fournies.
        Sauvegarde les modèles sur disque en .pkl.
        Retourne l'accuracy et les statistiques d'entraînement.
        """
        import pandas as pd

        df = pd.DataFrame(donnees).fillna(0)

        if len(df) < 30:
            raise ValueError(
                f"Pas assez de données pour entraîner le modèle "
                f"(reçu {len(df)}, minimum 30 requis)"
            )

        X = df[FEATURES].values
        y = df["niveau_reel"].values

        # Normalisation
        Xs = self.scaler.fit_transform(X)

        # Train / test split
        X_train, X_test, y_train, y_test = train_test_split(
            Xs, y, test_size=0.2, random_state=42, stratify=y
        )

        # ── Random Forest ──────────────────────────────────────────────────
        self.rf = RandomForestClassifier(
            n_estimators=100,
            max_depth=8,
            min_samples_split=4,
            class_weight="balanced",  # gère les classes déséquilibrées
            random_state=42,
        )
        self.rf.fit(X_train, y_train)
        accuracy = round(self.rf.score(X_test, y_test) * 100, 1)

        # ── Isolation Forest ───────────────────────────────────────────────
        self.iso = IsolationForest(
            n_estimators=100,
            contamination=0.1,   # 10% des équipements supposés anormaux
            random_state=42,
        )
        self.iso.fit(Xs)

        # ── Sauvegarde ─────────────────────────────────────────────────────
        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump(self.rf,     os.path.join(MODEL_DIR, "random_forest.pkl"))
        joblib.dump(self.iso,    os.path.join(MODEL_DIR, "isolation_forest.pkl"))
        joblib.dump(self.scaler, os.path.join(MODEL_DIR, "scaler.pkl"))

        logger.info(f"[ML] Modèles entraînés — accuracy: {accuracy}% sur {len(df)} exemples")

        # Distribution des classes dans les données
        from collections import Counter
        distribution = dict(Counter(y))

        return {
            "status":       "entrainé",
            "accuracy":     accuracy,
            "nb_exemples":  len(df),
            "distribution": distribution,
            "features":     FEATURES,
        }

    # ── Prédiction ────────────────────────────────────────────────────────────

    def predire(self, materiel: dict):
        """
        Prédit le niveau de risque pour un matériel.
        Retourne None si le modèle n'est pas encore entraîné.
        """
        if self.rf is None:
            return None

        x = np.array([[materiel.get(f, 0) for f in FEATURES]])
        xs = self.scaler.transform(x)

        # Prédiction + probabilités
        prediction   = self.rf.predict(xs)[0]
        probas_arr   = self.rf.predict_proba(xs)[0]
        probabilites = {
            cls: round(float(p) * 100, 1)
            for cls, p in zip(self.rf.classes_, probas_arr)
        }

        # Détection d'anomalie (Isolation Forest)
        est_anomalie = bool(self.iso.predict(xs)[0] == -1)

        # XAI — explication des facteurs (feature importances)
        importances = self.rf.feature_importances_
        explication = sorted(
            [
                {
                    "facteur":         FEATURE_LABELS_FR[f],
                    "importance_pct":  round(float(imp) * 100, 1),
                    "valeur":          materiel.get(f, 0),
                }
                for f, imp in zip(FEATURES, importances)
            ],
            key=lambda x: x["importance_pct"],
            reverse=True,
        )[:3]  # Top 3 facteurs les plus influents

        return {
            "prediction":    prediction,
            "probabilites":  probabilites,
            "est_anomalie":  est_anomalie,
            "explication":   explication,
            "score_ml":      NIVEAU_TO_SCORE.get(prediction, 50.0),
        }

    def est_disponible(self) -> bool:
        return self.rf is not None

    # ── Chargement des modèles ────────────────────────────────────────────────

    def _charger_si_disponible(self):
        """Charge les modèles .pkl depuis le disque au démarrage."""
        try:
            rf_path  = os.path.join(MODEL_DIR, "random_forest.pkl")
            iso_path = os.path.join(MODEL_DIR, "isolation_forest.pkl")
            sc_path  = os.path.join(MODEL_DIR, "scaler.pkl")

            if all(os.path.exists(p) for p in [rf_path, iso_path, sc_path]):
                self.rf     = joblib.load(rf_path)
                self.iso    = joblib.load(iso_path)
                self.scaler = joblib.load(sc_path)
                logger.info("[ML] Modèles chargés depuis le disque.")
            else:
                logger.info("[ML] Aucun modèle trouvé — entraînement requis.")
        except Exception as e:
            logger.warning(f"[ML] Erreur chargement modèles : {e}")
