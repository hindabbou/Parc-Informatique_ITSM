"""
Tests — Validation des endpoints IA (sans serveur)
Teste les DTOs, la validation des rôles, et les règles métier.
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from scoring.moteur_scoring import MoteurScoring


def test_niveaux_seuils_corrects():
    """Vérifie que les seuils de niveaux correspondent à la documentation."""
    scoring = MoteurScoring()
    assert scoring._get_niveau(0.0)  == "sain"
    assert scoring._get_niveau(49.9) == "sain"
    assert scoring._get_niveau(50.0) == "attention"
    assert scoring._get_niveau(74.9) == "attention"
    assert scoring._get_niveau(75.0) == "critique"
    assert scoring._get_niveau(100.0) == "critique"
    print("✓ Seuils de niveaux corrects")


def test_recommandation_critique_contient_nom():
    """La recommandation critique doit mentionner le nom du matériel."""
    scoring = MoteurScoring()
    m = {"nom": "Serveur Alpha", "cout_total": 5000, "prix_achat": 8000}
    rec = scoring._get_recommandation(80.0, m)
    assert "Serveur Alpha" in rec
    assert "Remplacement" in rec
    print("✓ Recommandation critique contient le nom")


def test_recommandation_sain_contient_nom():
    """La recommandation saine doit mentionner le nom."""
    scoring = MoteurScoring()
    m = {"nom": "Laptop Neuf", "cout_total": 0, "prix_achat": 5000}
    rec = scoring._get_recommandation(10.0, m)
    assert "Laptop Neuf" in rec
    print("✓ Recommandation saine contient le nom")


def test_poids_somme_egale_un():
    """La somme des poids de scoring doit être exactement 1.0."""
    scoring = MoteurScoring()
    total = sum(scoring.POIDS.values())
    assert abs(total - 1.0) < 0.001, f"Somme des poids incorrecte : {total}"
    print(f"✓ Somme des poids = {total:.3f}")


def test_duree_vie_types_definis():
    """Tous les types critiques ont une durée de vie définie."""
    scoring = MoteurScoring()
    types_requis = ["pc", "serveur", "imprimante", "laptop", "switch"]
    for t in types_requis:
        assert t in scoring.DUREE_VIE, f"Type '{t}' manquant dans DUREE_VIE"
    print(f"✓ {len(types_requis)} types critiques définis dans DUREE_VIE")


def test_type_inconnu_ne_crash_pas():
    """Un type de matériel inconnu doit utiliser la durée de vie par défaut."""
    scoring = MoteurScoring()
    m = {
        "nom": "Gadget", "type": "hologramme_quantique",
        "age_jours": 500, "nb_pannes_6mois": 0,
        "cout_total": 0, "prix_achat": 1000,
        "delai_moyen_jours": 0, "nb_maintenances": 0,
    }
    result = scoring.calculer(m)
    assert 0 <= result["score"] <= 100
    print(f"✓ Type inconnu géré — score: {result['score']}")


if __name__ == "__main__":
    print("\n=== Tests règles métier IA ===\n")
    test_niveaux_seuils_corrects()
    test_recommandation_critique_contient_nom()
    test_recommandation_sain_contient_nom()
    test_poids_somme_egale_un()
    test_duree_vie_types_definis()
    test_type_inconnu_ne_crash_pas()
    print("\n✅ Tous les tests métier IA passés !\n")
