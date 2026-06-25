# Module IA — Gestion du Parc Informatique

Microservice Python FastAPI qui analyse les matériels informatiques
et calcule un score de risque 0-100 en combinant scoring pondéré + Machine Learning.

## Structure

```
ia_module/
├── main.py                    ← Point d'entrée FastAPI
├── requirements.txt           ← Dépendances Python
├── scoring/
│   └── moteur_scoring.py      ← Phase 1 : scoring pondéré (dispo jour 1)
├── ml/
│   ├── modele_prediction.py   ← Phase 2 : Random Forest + Isolation Forest
│   └── generateur_donnees.py  ← Génère des données d'entraînement réalistes
├── models/                    ← Fichiers .pkl sauvegardés après entraînement
├── data/                      ← CSV des données d'entraînement
└── tests/
    └── test_scoring.py        ← Tests unitaires
```

## Installation

```bash
# 1. Créer un environnement virtuel
python3 -m venv venv
source venv/bin/activate        # Mac/Linux
venv\Scripts\activate           # Windows

# 2. Installer les dépendances
pip install -r requirements.txt

# 3. Lancer le service
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

## Utilisation

### Documentation interactive
Ouvre http://localhost:8001/docs dans ton navigateur.

### Entraîner le modèle ML automatiquement
```bash
curl -X POST http://localhost:8001/entrainer-auto
```

### Analyser un matériel
```bash
curl -X POST http://localhost:8001/analyse \
  -H "Content-Type: application/json" \
  -d '{
    "materiel_id": 1,
    "nom": "PC Dell",
    "type": "pc",
    "age_jours": 800,
    "nb_pannes_6mois": 3,
    "cout_total": 2500,
    "prix_achat": 8000,
    "delai_moyen_jours": 4,
    "nb_maintenances": 5
  }'
```

### Lancer les tests
```bash
python tests/test_scoring.py
```

## Niveaux de score

| Score | Niveau    | Action recommandée              |
|-------|-----------|----------------------------------|
| 0–49  | Sain      | Aucune action                   |
| 50–74 | Attention | Maintenance préventive          |
| 75–100| Critique  | Remplacement prioritaire        |

## Connexion avec Spring Boot

Spring Boot appelle ce service via `IAClientService.java` :
- `POST http://localhost:8001/analyse` — après résolution de panne
- `POST http://localhost:8001/analyser-parc` — scheduler nuit 02h00
- `GET  http://localhost:8001/health` — vérification disponibilité
