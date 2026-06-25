"""
Tests unitaires — Moteur de scoring
Couvre : cas normaux, cas limites, cas critiques
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from scoring.moteur_scoring import MoteurScoring

scoring = MoteurScoring()


def test_materiel_neuf():
    """Un matériel neuf doit avoir un score très bas."""
    m = {
        "nom": "PC Neuf",
        "type": "pc",
        "age_jours": 30,
        "nb_pannes_6mois": 0,
        "cout_total": 0,
        "prix_achat": 8000,
        "delai_moyen_jours": 0,
        "nb_maintenances": 0,
    }
    result = scoring.calculer(m)
    assert result["score"] < 20, f"Score trop élevé pour matériel neuf : {result['score']}"
    assert result["niveau"] == "sain"
    assert len(result["alertes"]) == 0
    print(f"✓ Matériel neuf — score: {result['score']} | niveau: {result['niveau']}")


def test_materiel_critique():
    """Un matériel avec beaucoup de pannes doit avoir un score élevé."""
    m = {
        "nom": "PC Vieux",
        "type": "pc",
        "age_jours": 2000,
        "nb_pannes_6mois": 6,
        "cout_total": 6000,
        "prix_achat": 8000,
        "delai_moyen_jours": 15,
        "nb_maintenances": 12,
    }
    result = scoring.calculer(m)
    assert result["score"] >= 75, f"Score trop bas pour matériel critique : {result['score']}"
    assert result["niveau"] == "critique"
    print(f"✓ Matériel critique — score: {result['score']} | niveau: {result['niveau']}")


def test_materiel_attention():
    """Un matériel usé doit être en niveau attention."""
    m = {
        "nom": "Imprimante Usée",
        "type": "imprimante",
        "age_jours": 1000,
        "nb_pannes_6mois": 2,
        "cout_total": 1200,
        "prix_achat": 3000,
        "delai_moyen_jours": 7,
        "nb_maintenances": 4,
    }
    result = scoring.calculer(m)
    assert 50 <= result["score"] < 75, f"Score inattendu : {result['score']}"
    assert result["niveau"] == "attention"
    print(f"✓ Matériel attention — score: {result['score']} | niveau: {result['niveau']}")


def test_score_toujours_entre_0_et_100():
    """Le score doit toujours rester dans [0, 100]."""
    cas_extremes = [
        {"age_jours": 0, "nb_pannes_6mois": 0, "cout_total": 0,
         "prix_achat": 0, "delai_moyen_jours": 0, "nb_maintenances": 0},
        {"age_jours": 9999, "nb_pannes_6mois": 999, "cout_total": 999999,
         "prix_achat": 1, "delai_moyen_jours": 999, "nb_maintenances": 999},
    ]
    for m in cas_extremes:
        m.update({"nom": "Test", "type": "pc"})
        result = scoring.calculer(m)
        assert 0 <= result["score"] <= 100, f"Score hors limites : {result['score']}"
    print("✓ Score toujours dans [0, 100]")


def test_panne_repetitive_genere_alerte():
    """3 pannes ou plus doivent générer une alerte panne_repetitive."""
    m = {
        "nom": "PC Fragile", "type": "pc",
        "age_jours": 500, "nb_pannes_6mois": 4,
        "cout_total": 500, "prix_achat": 5000,
        "delai_moyen_jours": 2, "nb_maintenances": 5,
    }
    result = scoring.calculer(m)
    types = [a["type"] for a in result["alertes"]]
    assert "panne_repetitive" in types, "Alerte panne_repetitive manquante"
    print(f"✓ Alerte panne_repetitive générée — alertes: {types}")


def test_cout_excessif_genere_alerte():
    """Coût > 50% du prix achat doit générer alerte cout_excessif."""
    m = {
        "nom": "Serveur Cher", "type": "serveur",
        "age_jours": 800, "nb_pannes_6mois": 1,
        "cout_total": 6000, "prix_achat": 10000,
        "delai_moyen_jours": 3, "nb_maintenances": 3,
    }
    result = scoring.calculer(m)
    types = [a["type"] for a in result["alertes"]]
    assert "cout_excessif" in types, "Alerte cout_excessif manquante"
    print(f"✓ Alerte cout_excessif générée — alertes: {types}")


def test_prix_zero_ne_crash_pas():
    """Prix achat = 0 ne doit pas provoquer de division par zéro."""
    m = {
        "nom": "Test", "type": "pc",
        "age_jours": 100, "nb_pannes_6mois": 1,
        "cout_total": 500, "prix_achat": 0,
        "delai_moyen_jours": 2, "nb_maintenances": 1,
    }
    result = scoring.calculer(m)
    assert 0 <= result["score"] <= 100
    print(f"✓ Prix = 0 géré correctement — score: {result['score']}")


if __name__ == "__main__":
    print("\n=== Tests du moteur de scoring ===\n")
    test_materiel_neuf()
    test_materiel_critique()
    test_materiel_attention()
    test_score_toujours_entre_0_et_100()
    test_panne_repetitive_genere_alerte()
    test_cout_excessif_genere_alerte()
    test_prix_zero_ne_crash_pas()
    print("\n✅ Tous les tests passés !\n")
