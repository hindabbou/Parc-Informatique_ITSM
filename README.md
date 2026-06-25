# ParcInfo — Système de Gestion de Parc Informatique

Application web de gestion de parc informatique (IT Helpdesk) couvrant le cycle de vie complet des incidents, des équipements, des affectations et des opérations de maintenance. Intègre un module d'Intelligence Artificielle pour le scoring de risque et l'assistance conversationnelle.

---

## Fonctionnalités

**Gestion des incidents (pannes)**
- Déclaration avec description, niveau de priorité et équipement concerné
- Workflow en 5 états : `EN_ATTENTE → ASSIGNÉE → EN_COURS → RÉSOLUE → FERMÉE`
- Assignation d'un technicien par l'administrateur
- Évaluation de la prestation après résolution (note de 1 à 5)

**Demandes et affectations de matériel**
- Soumission, validation ou refus des demandes
- Affectation automatique d'un équipement disponible à l'acceptation d'une demande
- Indicateurs de retour calculés dynamiquement : `NORMAL`, `BIENTÔT À RESTITUER (< 7j)`, `EN RETARD`

**Maintenance**
- Planification de maintenances préventives et correctives
- Clôture d'intervention avec compte-rendu et coût

**Journal d'audit**
- Enregistrement automatique de toutes les actions critiques (auteur, horodatage, adresse IP)
- Accès réservé aux administrateurs

**Module Intelligence Artificielle**
- Score de risque par équipement de 0 à 100 via un modèle RandomForest
- Alerte automatique pour les équipements dépassant le seuil critique (score ≥ 75)
- Analyse nocturne automatique du parc (2h00 chaque nuit)
- Réentraînement hebdomadaire du modèle (lundi 3h00)
- Assistant conversationnel basé sur l'API Google Gemini

**Sécurité**
- Authentification JWT avec rôle encodé dans le payload
- Contrôle d'accès basé sur les rôles (RBAC) via `@PreAuthorize`
- Protection contre les attaques IDOR
- Hachage des mots de passe BCrypt
- Clé API dédiée pour sécuriser le microservice IA

---

## Architecture

Le projet est composé de trois services indépendants :

```
ParcInfo_Project/
├── parc_informatique_backend/    # API REST — Spring Boot
├── parc-informatique-frontend/   # Interface utilisateur — React 18
└── ia_module/                    # Microservice IA — Python / FastAPI
```

### Backend (`parc_informatique_backend`)

Architecture en couches standard :

```
src/main/java/com/parcinfo/
├── config/         # Sécurité, CORS, WebClient
├── controller/     # Endpoints REST (11 contrôleurs)
├── dto/            # Objets de transfert Request / Response
├── entity/         # Entités JPA — héritage JOINED (12 entités)
├── exception/      # Gestion globale des erreurs
├── repository/     # Interfaces Spring Data JPA
├── scheduler/      # Tâches planifiées (analyse IA nocturne)
├── security/       # Filtre JWT, UserDetailsService
└── service/        # Logique métier
```

### Frontend (`parc-informatique-frontend`)

```
src/
├── api/            # Services Axios
├── components/     # Composants réutilisables (UI, layout, AgentIA)
├── pages/          # Dashboard, Pannes, Demandes, Affectations,
│                   # Maintenances, Materiels, Users, AgentIA,
│                   # AnalyseIA, Logs, Notifications
├── router/         # Routage avec garde-routes RBAC
└── store/          # État global Zustand (auth, token)
```

### Module IA (`ia_module`)

```
ia_module/
├── agent/          # ContexteBuilder + intégration Gemini
├── ml/             # Entraînement et prédiction RandomForest
├── models/         # Modèles sérialisés (.pkl)
├── scoring/        # Moteur de calcul du score de risque
└── tests/          # Tests unitaires
```

---

## Stack technique

| Couche | Technologies |
|---|---|
| Backend | Java 17, Spring Boot 3.2.5, Spring Security, JPA/Hibernate, PostgreSQL 15, JWT (jjwt 0.12) |
| Frontend | React 18, Vite, TailwindCSS, shadcn/ui, Zustand, React Router 6, Axios, Recharts |
| Module IA | Python 3.9, FastAPI 0.104, scikit-learn 1.3.2, pandas, joblib, Google Gemini API |

---

## Installation

### Prérequis

- Java 17+
- Maven 3.8+
- Node.js 18+ et npm
- Python 3.9+
- PostgreSQL 15

---

### Base de données

```sql
CREATE DATABASE parc_informatique;
```

---

### Backend

```bash
cd parc_informatique_backend
mvn spring-boot:run
```

L'API démarre sur `http://localhost:8080`.

---

### Module IA

```bash
cd ia_module
python3 -m venv venv
source venv/bin/activate      # Windows : venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

Le microservice démarre sur `http://localhost:8001`.

---

### Frontend

```bash
cd parc-informatique-frontend
npm install
npm run dev
```

L'interface est disponible sur `http://localhost:5173`.

---

## Configuration

Variables d'environnement pour le backend (ou à définir dans `application.properties`) :

```properties
DB_URL=jdbc:postgresql://localhost:5432/parc_informatique
DB_USERNAME=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_256bit_secret_key
IA_API_KEY=your_ia_api_key
IA_MODULE_URL=http://localhost:8001
```

Variables d'environnement pour le module IA (fichier `.env`) :

```env
GEMINI_API_KEY=your_gemini_api_key
IA_API_KEY=your_ia_api_key
SPRING_BOOT_URL=http://localhost:8080
```

---

## Profils utilisateurs

| Rôle | Accès |
|---|---|
| Employé | Déclaration de pannes, demandes de matériel, consultation de ses affectations, évaluation des techniciens, assistant IA |
| Administrateur | Tableau de bord global, gestion complète des pannes/demandes/affectations/matériels, journal d'audit, rapports IA |
| Technicien | Interventions assignées, maintenances, scores de risque IA, assistant IA |

---

## Améliorations envisagées

- Conteneurisation Docker et déploiement Kubernetes
- Application mobile React Native pour les techniciens terrain
- Notifications en temps réel via WebSockets
- Authentification multi-facteurs (2FA) pour les comptes administrateurs
- Export des rapports en PDF et Excel
- Enrichissement du modèle IA avec des données IoT embarquées

---

## Auteurs

**Abbou Hind** — [GitHub](https://github.com/abbou-hind)
