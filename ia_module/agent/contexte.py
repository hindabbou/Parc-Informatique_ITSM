"""
ContexteBuilder — collecte les données réelles depuis Spring Boot
et construit le contexte envoyé à Gemini.
Compatible Python 3.9 — pas de union types modernes.
"""

import requests
import logging
from typing import Dict, Any, Optional, List

logger = logging.getLogger(__name__)

# URL Spring Boot — doit correspondre à application.properties
SPRING_BOOT_URL = "http://localhost:8080"


class ContexteBuilder:
    """
    Collecte les données réelles depuis l'API Spring Boot
    et construit un contexte structuré pour Gemini.
    """

    def __init__(self, token: str):
        """
        token: JWT Bearer token de l'utilisateur connecté
        """
        self.token = token
        self.headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

    # ── Méthodes de collecte ─────────────────────────────────────────────────

    def _get(self, endpoint: str) -> Optional[Any]:
        """Appel GET vers Spring Boot avec gestion d'erreur."""
        try:
            response = requests.get(
                f"{SPRING_BOOT_URL}{endpoint}",
                headers=self.headers,
                timeout=10
            )
            if response.status_code == 200:
                return response.json()
            else:
                logger.warning(f"[Contexte] GET {endpoint} → {response.status_code}")
                return None
        except requests.exceptions.RequestException as e:
            logger.error(f"[Contexte] Erreur GET {endpoint}: {e}")
            return None

    def _post(self, endpoint: str, data: Dict) -> Optional[Any]:
        """Appel POST vers Spring Boot avec gestion d'erreur."""
        try:
            response = requests.post(
                f"{SPRING_BOOT_URL}{endpoint}",
                headers=self.headers,
                json=data,
                timeout=10
            )
            if response.status_code in [200, 201]:
                return response.json()
            else:
                logger.warning(f"[Contexte] POST {endpoint} → {response.status_code}")
                return None
        except requests.exceptions.RequestException as e:
            logger.error(f"[Contexte] Erreur POST {endpoint}: {e}")
            return None

    def _patch(self, endpoint: str, data: Dict = None) -> Optional[Any]:
        """Appel PATCH vers Spring Boot."""
        try:
            response = requests.patch(
                f"{SPRING_BOOT_URL}{endpoint}",
                headers=self.headers,
                json=data or {},
                timeout=10
            )
            if response.status_code in [200, 201]:
                return response.json()
            else:
                logger.warning(f"[Contexte] PATCH {endpoint} → {response.status_code}")
                return None
        except requests.exceptions.RequestException as e:
            logger.error(f"[Contexte] Erreur PATCH {endpoint}: {e}")
            return None

    # ── Collecte des données ──────────────────────────────────────────────────

    def get_materiels(self) -> List[Dict]:
        """Récupère tous les matériels."""
        data = self._get("/api/materiels")
        return data if isinstance(data, list) else []

    def get_pannes(self, statut: str = None) -> List[Dict]:
        """Récupère les pannes, optionnellement filtrées par statut."""
        if statut:
            data = self._get(f"/api/pannes/statut/{statut}")
        else:
            data = self._get("/api/pannes")
        return data if isinstance(data, list) else []

    def get_pannes_employe(self, employe_id: int) -> List[Dict]:
        """Récupère les pannes d'un employé spécifique."""
        data = self._get(f"/api/pannes/employe/{employe_id}")
        return data if isinstance(data, list) else []

    def get_pannes_technicien(self, tech_id: int) -> List[Dict]:
        """Récupère les pannes assignées à un technicien."""
        data = self._get(f"/api/pannes/technicien/{tech_id}")
        return data if isinstance(data, list) else []

    def get_maintenances(self) -> List[Dict]:
        """Récupère toutes les maintenances."""
        data = self._get("/api/maintenances")
        return data if isinstance(data, list) else []

    def get_maintenances_technicien(self, tech_id: int) -> List[Dict]:
        """Récupère les maintenances d'un technicien."""
        data = self._get(f"/api/maintenances/technicien/{tech_id}")
        return data if isinstance(data, list) else []

    def get_demandes(self) -> List[Dict]:
        """Récupère toutes les demandes matériel."""
        data = self._get("/api/demandes")
        return data if isinstance(data, list) else []

    def get_demandes_employe(self, employe_id: int) -> List[Dict]:
        """Récupère les demandes d'un employé."""
        data = self._get(f"/api/demandes/employe/{employe_id}")
        return data if isinstance(data, list) else []

    def get_affectations_employe(self, employe_id: int) -> List[Dict]:
        """Récupère les affectations actives d'un employé."""
        data = self._get(f"/api/affectations/employe/{employe_id}/actives")
        return data if isinstance(data, list) else []

    def get_utilisateurs(self) -> List[Dict]:
        """Récupère tous les utilisateurs (admin only)."""
        data = self._get("/api/users")
        return data if isinstance(data, list) else []

    def get_techniciens(self) -> List[Dict]:
        """Récupère tous les techniciens."""
        data = self._get("/api/users/techniciens")
        return data if isinstance(data, list) else []

    def get_notifications_count(self, user_id: int) -> int:
        """Récupère le nombre de notifications non lues."""
        data = self._get(f"/api/notifications/user/{user_id}/count")
        if data and isinstance(data, dict):
            return data.get("nonLues", 0)
        return 0

    # ── Actions ───────────────────────────────────────────────────────────────

    def creer_panne(self, materiel_id: int, description: str,
                    priorite: str, employe_id: int) -> Optional[Dict]:
        """Crée une nouvelle panne via Spring Boot."""
        return self._post("/api/pannes", {
            "materielId":  materiel_id,
            "description": description,
            "priorite":    priorite,
            "employeId":   employe_id
        })

    def planifier_maintenance(self, materiel_id: int, technicien_id: int,
                               description: str, date_planifiee: str) -> Optional[Dict]:
        """Planifie une maintenance préventive."""
        return self._post("/api/maintenances", {
            "materielId":     materiel_id,
            "technicienId":   technicien_id,
            "type":           "PREVENTIVE",
            "description":    description,
            "datePlanifiee":  date_planifiee,
            "cout":           0
        })

    def traiter_demande(self, demande_id: int, statut: str,
                         commentaire: str, admin_id: int) -> Optional[Dict]:
        """Accepte ou refuse une demande matériel."""
        return self._patch(f"/api/demandes/{demande_id}/traiter", {
            "statut":           statut,
            "commentaireAdmin": commentaire,
            "adminId":          admin_id
        })

    def assigner_technicien(self, panne_id: int, technicien_id: int) -> Optional[Dict]:
        """Assigne un technicien à une panne."""
        return self._patch(f"/api/pannes/{panne_id}/assigner/{technicien_id}")

    # ── Stats opérationnelles réelles d'un matériel ──────────────────────────

    def get_stats_materiel(self, materiel_id: int, materiel: Dict = None) -> Dict:
        """
        Calcule les statistiques opérationnelles réelles d'un matériel
        en appelant les endpoints Spring Boot.
        Utilisé par l'endpoint analyser-materiel pour un score IA fiable.
        """
        from datetime import datetime, timedelta

        pannes = self._get(f"/api/pannes/materiel/{materiel_id}") or []
        maintenances = self._get(f"/api/maintenances/materiel/{materiel_id}") or []
        cout_data = self._get(f"/api/maintenances/materiel/{materiel_id}/cout-total") or {}

        six_mois_avant = datetime.now() - timedelta(days=180)
        nb_pannes_6mois = 0
        delais = []

        for p in pannes:
            date_dec_str = p.get("dateDeclaration", "")
            if date_dec_str:
                try:
                    date_dec = datetime.fromisoformat(str(date_dec_str)[:19])
                    if date_dec > six_mois_avant:
                        nb_pannes_6mois += 1
                    date_res_str = p.get("dateResolution")
                    if date_res_str:
                        date_res = datetime.fromisoformat(str(date_res_str)[:19])
                        delai = (date_res - date_dec).days
                        if delai >= 0:
                            delais.append(delai)
                except Exception:
                    pass

        cout_total = float(cout_data.get("coutTotal", 0) or 0)
        delai_moyen = round(sum(delais) / len(delais), 2) if delais else 0.0

        return {
            "nb_pannes_6mois":   nb_pannes_6mois,
            "nb_maintenances":   len(maintenances),
            "cout_total":        cout_total,
            "delai_moyen_jours": delai_moyen,
        }

    # ── Construction du contexte complet ─────────────────────────────────────

    def construire_contexte_admin(self) -> str:
        """
        Construit le contexte complet pour l'admin.
        Collecte toutes les données du parc depuis Spring Boot.
        """
        materiels  = self.get_materiels()
        pannes_att = self.get_pannes("EN_ATTENTE")
        pannes_enc = self.get_pannes("EN_COURS")
        demandes   = self.get_demandes()
        techniciens = self.get_techniciens()

        # Statistiques matériels
        nb_total      = len(materiels)
        nb_dispo      = sum(1 for m in materiels if m.get("etat") == "DISPONIBLE")
        nb_affectes   = sum(1 for m in materiels if m.get("etat") == "AFFECTE")
        nb_en_panne   = sum(1 for m in materiels if m.get("etat") == "EN_PANNE")
        critiques     = [m for m in materiels if m.get("scoreRisque", 0) >= 75]
        en_attention  = [m for m in materiels if 50 <= m.get("scoreRisque", 0) < 75]

        # Demandes en attente
        demandes_att  = [d for d in demandes if d.get("statut") == "EN_ATTENTE"]

        contexte = f"""
Tu es l'assistant IA du système de gestion du parc informatique.
Tu as accès aux données réelles et tu réponds en français de façon claire et professionnelle.
Tu peux effectuer des actions réelles dans le système quand l'admin le demande.

=== ÉTAT ACTUEL DU PARC ===

MATÉRIELS ({nb_total} au total):
- Disponibles: {nb_dispo}
- Affectés: {nb_affectes}
- En panne: {nb_en_panne}

MATÉRIELS CRITIQUES (score ≥ 75) : {len(critiques)}
{self._formater_materiels(critiques[:5])}

MATÉRIELS EN ATTENTION (score 50-74) : {len(en_attention)}
{self._formater_materiels(en_attention[:3])}

PANNES EN ATTENTE ({len(pannes_att)}) :
{self._formater_pannes(pannes_att[:5])}

PANNES EN COURS ({len(pannes_enc)}) :
{self._formater_pannes(pannes_enc[:5])}

DEMANDES MATÉRIEL EN ATTENTE ({len(demandes_att)}) :
{self._formater_demandes(demandes_att[:5])}

TECHNICIENS DISPONIBLES :
{self._formater_techniciens(techniciens)}

=== CAPACITÉS ===
Tu peux :
1. Répondre à toute question sur le parc
2. Générer des rapports détaillés
3. Analyser des matériels spécifiques
4. Créer des pannes
5. Planifier des maintenances préventives
6. Traiter des demandes matériel (accepter/refuser)
7. Assigner des techniciens aux pannes
"""
        return contexte

    def construire_contexte_technicien(self, tech_id: int, tech_nom: str) -> str:
        """Contexte spécifique pour un technicien."""
        pannes_assignees = self.get_pannes_technicien(tech_id)
        maintenances     = self.get_maintenances_technicien(tech_id)

        pannes_en_cours  = [p for p in pannes_assignees if p.get("statut") == "EN_COURS"]
        pannes_att       = [p for p in pannes_assignees if p.get("statut") == "EN_ATTENTE"]

        contexte = f"""
Tu es l'assistant IA du technicien {tech_nom} dans le système de gestion du parc informatique.
Tu réponds en français de façon claire et pratique.
Tu aides le technicien dans ses missions quotidiennes.

=== MISSIONS DE {tech_nom.upper()} ===

PANNES EN COURS ({len(pannes_en_cours)}) :
{self._formater_pannes(pannes_en_cours)}

PANNES EN ATTENTE D'ASSIGNATION ({len(pannes_att)}) :
{self._formater_pannes(pannes_att)}

MAINTENANCES PLANIFIÉES ({len(maintenances)}) :
{self._formater_maintenances(maintenances[:5])}

=== CAPACITÉS ===
Tu peux :
1. Répondre aux questions sur les missions du technicien
2. Donner des conseils de réparation selon le type de panne
3. Afficher l'historique d'un matériel
4. Aider à prioriser les interventions
"""
        return contexte

    def construire_contexte_employe(self, employe_id: int, employe_nom: str) -> str:
        """Contexte spécifique pour un employé."""
        affectations = self.get_affectations_employe(employe_id)
        pannes       = self.get_pannes_employe(employe_id)
        demandes     = self.get_demandes_employe(employe_id)

        pannes_ouvertes  = [p for p in pannes if p.get("statut") != "RESOLUE"]
        demandes_att     = [d for d in demandes if d.get("statut") == "EN_ATTENTE"]

        # Matériels affectés
        materiels_info = []
        for aff in affectations:
            mat = aff.get("materiel", {})
            if mat:
                materiels_info.append(
                    f"- {mat.get('nom', 'N/A')} ({mat.get('type', 'N/A')}) "
                    f"— état: {mat.get('etat', 'N/A')} "
                    f"— score risque: {mat.get('scoreRisque', 0)}/100"
                )

        contexte = f"""
Tu es l'assistant IA de l'employé {employe_nom} dans le système de gestion du parc informatique.
Tu réponds en français de façon simple et accessible.
Tu aides l'employé dans ses interactions avec le système.

=== INFORMATIONS DE {employe_nom.upper()} ===

MES ÉQUIPEMENTS AFFECTÉS ({len(affectations)}) :
{chr(10).join(materiels_info) if materiels_info else "Aucun équipement affecté"}

MES PANNES EN COURS ({len(pannes_ouvertes)}) :
{self._formater_pannes(pannes_ouvertes)}

MES DEMANDES EN ATTENTE ({len(demandes_att)}) :
{self._formater_demandes(demandes_att)}

=== CAPACITÉS ===
Tu peux :
1. Répondre aux questions sur les équipements de l'employé
2. Déclarer une panne pour un équipement
3. Suivre l'état des pannes en cours
4. Soumettre une demande de nouveau matériel
5. Vérifier le statut des demandes existantes
"""
        return contexte

    # ── Formatters ────────────────────────────────────────────────────────────

    def _formater_materiels(self, materiels: List[Dict]) -> str:
        if not materiels:
            return "  Aucun"
        lignes = []
        for m in materiels:
            lignes.append(
                f"  - {m.get('nom', 'N/A')} (id:{m.get('id', '?')}) "
                f"| type: {m.get('type', 'N/A')} "
                f"| score: {m.get('scoreRisque', 0)}/100 "
                f"| état: {m.get('etat', 'N/A')}"
            )
        return "\n".join(lignes)

    def _formater_pannes(self, pannes: List[Dict]) -> str:
        if not pannes:
            return "  Aucune"
        lignes = []
        for p in pannes:
            lignes.append(
                f"  - Panne #{p.get('id', '?')} "
                f"| {p.get('description', 'N/A')[:50]} "
                f"| priorité: {p.get('priorite', 'N/A')} "
                f"| statut: {p.get('statut', 'N/A')}"
            )
        return "\n".join(lignes)

    def _formater_maintenances(self, maintenances: List[Dict]) -> str:
        if not maintenances:
            return "  Aucune"
        lignes = []
        for m in maintenances:
            lignes.append(
                f"  - Maintenance #{m.get('id', '?')} "
                f"| type: {m.get('type', 'N/A')} "
                f"| {m.get('description', 'N/A')[:40]}"
            )
        return "\n".join(lignes)

    def _formater_demandes(self, demandes: List[Dict]) -> str:
        if not demandes:
            return "  Aucune"
        lignes = []
        for d in demandes:
            lignes.append(
                f"  - Demande #{d.get('id', '?')} "
                f"| {d.get('typeMateriel', 'N/A')} "
                f"| statut: {d.get('statut', 'N/A')}"
            )
        return "\n".join(lignes)

    def _formater_techniciens(self, techniciens: List[Dict]) -> str:
        if not techniciens:
            return "  Aucun technicien disponible"
        lignes = []
        for t in techniciens:
            lignes.append(
                f"  - {t.get('prenom', '')} {t.get('nom', '')} "
                f"(id:{t.get('id', '?')}) "
                f"| {t.get('email', 'N/A')}"
            )
        return "\n".join(lignes)
