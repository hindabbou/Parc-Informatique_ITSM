import numpy as np
import pandas as pd
import os

RANDOM_SEED = 42
NB_EXEMPLES = 800


def generer_donnees(save_path: str = None) -> pd.DataFrame:
    rng = np.random.default_rng(RANDOM_SEED)

    types = ["pc", "ordinateur", "laptop", "imprimante", "serveur", "switch", "ecran"]
    durees_vie = {
        "pc": 1825, "ordinateur": 1825, "laptop": 1460,
        "imprimante": 1460, "serveur": 2555,
        "switch": 2920, "ecran": 2555,
    }

    records = []

    for i in range(NB_EXEMPLES):
        type_mat = rng.choice(types)
        duree_vie = durees_vie[type_mat]

        niveau = rng.choice(
            ["sain", "attention", "critique"],
            p=[0.40, 0.35, 0.25]
        )

        if niveau == "sain":
            age_jours         = int(rng.integers(30, duree_vie))        # overlap with attention
            nb_pannes_6mois   = int(rng.integers(0, 3))                 # can be 0,1,2
            cout_total        = float(rng.uniform(0, 1500))
            delai_moyen_jours = float(rng.uniform(0, 7))                # overlap with attention
            prix_achat        = float(rng.uniform(2000, 12000))
            nb_maintenances   = int(rng.integers(0, 5))

        elif niveau == "attention":
            age_jours         = int(rng.integers(400, int(duree_vie * 1.1)))   # overlap both sides
            nb_pannes_6mois   = int(rng.integers(1, 5))                        # can be 1 or 2 like sain
            prix_achat        = float(rng.uniform(2000, 12000))
            cout_total        = float(rng.uniform(prix_achat * 0.1, prix_achat * 0.6))
            delai_moyen_jours = float(rng.uniform(2, 12))                      # overlap both sides
            nb_maintenances   = int(rng.integers(1, 8))

        else:  # critique
            age_jours         = int(rng.integers(800, int(duree_vie * 1.8)))   # overlap with attention
            nb_pannes_6mois   = int(rng.integers(2, 9))                        # can be 2,3 like attention
            prix_achat        = float(rng.uniform(2000, 12000))
            cout_total        = float(rng.uniform(prix_achat * 0.3, prix_achat * 1.5))
            delai_moyen_jours = float(rng.uniform(5, 25))                      # overlap with attention
            nb_maintenances   = int(rng.integers(3, 18))

        # Add realistic noise to all numeric features (±10%)
        noise = lambda x: x * float(rng.uniform(0.90, 1.10))
        age_jours         = max(1, int(noise(age_jours)))
        cout_total        = max(0, round(noise(cout_total), 2))
        delai_moyen_jours = max(0, round(noise(delai_moyen_jours), 2))

        records.append({
            "materiel_id":       i + 1,
            "type":              type_mat,
            "age_jours":         age_jours,
            "nb_pannes_6mois":   nb_pannes_6mois,
            "cout_total":        cout_total,
            "prix_achat":        round(prix_achat, 2),
            "delai_moyen_jours": delai_moyen_jours,
            "nb_maintenances":   nb_maintenances,
            "niveau_reel":       niveau,
        })

    df = pd.DataFrame(records)

    if save_path:
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        df.to_csv(save_path, index=False)

    return df


if __name__ == "__main__":
    generer_donnees(save_path="data/donnees_entrainement.csv")