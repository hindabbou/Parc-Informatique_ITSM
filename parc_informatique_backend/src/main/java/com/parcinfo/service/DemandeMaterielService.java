package com.parcinfo.service;

import com.parcinfo.dto.request.*;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class DemandeMaterielService {

    private final DemandeMaterielRepository demandeRepository;
    private final EmployeRepository employeRepository;
    private final AdminRepository adminRepository;
    private final UserRepository userRepository;
    private final MaterielRepository materielRepository;
    private final AffectationRepository affectationRepository;
    private final NotificationService notificationService;

    public List<DemandeMateriel> findAll() {
        return demandeRepository.findAll();
    }

    public DemandeMateriel findById(Integer id) {
        return demandeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Demande introuvable : " + id));
    }

    public List<DemandeMateriel> findByEmploye(Integer employeId) {
        return demandeRepository.findByEmployeId(employeId);
    }

    public List<DemandeMateriel> findEnAttente() {
        return demandeRepository.findByStatut("EN_ATTENTE");
    }

    @Transactional
    public DemandeMateriel soumettre(DemandeMaterielRequest req) {
        Employe employe = null;
        if (req.getEmployeId() != null) {
            employe = employeRepository.findById(req.getEmployeId())
                    .orElseThrow(() -> new RuntimeException(
                        "Employé introuvable : " + req.getEmployeId()));
        }

        DemandeMateriel demande = new DemandeMateriel();
        demande.setDescription(req.getDescription());
        demande.setTypeMateriel(req.getTypeMateriel());
        demande.setStatut("EN_ATTENTE");
        demande.setEmploye(employe);

        DemandeMateriel saved = demandeRepository.save(demande);

        final String demandeurNom = (employe != null) ? employe.getFullName() : "un administrateur";
        final String typeMateriel = req.getTypeMateriel();

        // Notify all admins
        userRepository.findAll().stream()
            .filter(u -> u instanceof Admin)
            .forEach(admin -> notificationService.envoyer(
                admin,
                "Nouvelle demande de matériel",
                demandeurNom + " demande : " + typeMateriel +
                " — " + req.getDescription(),
                "DEMANDE"
            ));

        log.info("Demande #{} soumise par {}", saved.getId(), demandeurNom);
        return saved;
    }

    @Transactional
    public DemandeMateriel traiter(Integer demandeId, TraiterDemandeRequest req) {
        DemandeMateriel demande = findById(demandeId);

        if (!"EN_ATTENTE".equals(demande.getStatut())) {
            throw new RuntimeException("Cette demande a déjà été traitée.");
        }

        if (!"ACCEPTEE".equals(req.getStatut()) && !"REFUSEE".equals(req.getStatut())) {
            throw new RuntimeException("Statut invalide. Valeurs acceptées : ACCEPTEE, REFUSEE");
        }

        // Motif obligatoire en cas de refus
        if ("REFUSEE".equals(req.getStatut()) &&
                (req.getCommentaireAdmin() == null || req.getCommentaireAdmin().isBlank())) {
            throw new RuntimeException(
                "Un motif de refus est obligatoire pour rejeter une demande.");
        }

        Admin admin = adminRepository.findById(req.getAdminId())
                .orElseThrow(() -> new RuntimeException(
                    "Admin introuvable : " + req.getAdminId()));

        demande.setStatut(req.getStatut());
        demande.setCommentaireAdmin(req.getCommentaireAdmin());
        demande.setAdmin(admin);

        DemandeMateriel saved = demandeRepository.save(demande);

        // Auto-affectation si ACCEPTEE et stock disponible
        if ("ACCEPTEE".equals(req.getStatut()) && demande.getEmploye() != null) {
            autoAffecter(saved, demande.getEmploye());
        }

        // Notify the employe
        String message = "ACCEPTEE".equals(req.getStatut())
            ? "Votre demande de " + demande.getTypeMateriel() + " a été acceptée."
            : "Votre demande de " + demande.getTypeMateriel() +
              " a été refusée. Motif : " + req.getCommentaireAdmin();

        if (demande.getEmploye() != null) {
            notificationService.envoyer(
                demande.getEmploye(),
                "Réponse à votre demande de matériel",
                message,
                "DEMANDE"
            );
        }

        log.info("Demande #{} traitée par admin {} : {}",
            demandeId, admin.getFullName(), req.getStatut());

        return saved;
    }

    private void autoAffecter(DemandeMateriel demande, Employe employe) {
        List<Materiel> disponibles = materielRepository
            .findByTypeIgnoreCaseAndEtat(demande.getTypeMateriel(), "DISPONIBLE");

        if (disponibles.isEmpty()) {
            log.info("Demande #{} acceptée mais aucun {} disponible en stock.",
                demande.getId(), demande.getTypeMateriel());
            notificationService.envoyer(
                employe,
                "Matériel non disponible",
                "Votre demande de " + demande.getTypeMateriel() +
                " a été acceptée, mais aucun matériel n'est disponible en stock actuellement." +
                " Un administrateur vous contactera.",
                "DEMANDE"
            );
            return;
        }

        Materiel materiel = disponibles.get(0);
        materiel.setEtat("AFFECTE");
        materielRepository.save(materiel);

        Affectation affectation = new Affectation();
        affectation.setEmploye(employe);
        affectation.setMateriel(materiel);
        affectation.setDateDebut(LocalDate.now());
        affectation.setDateRetourPrevue(LocalDate.now().plusMonths(12));
        affectation.setStatut("ACTIVE");
        affectation.setCommentaire("Affectation automatique suite à demande #" + demande.getId());
        affectationRepository.save(affectation);

        notificationService.envoyer(
            employe,
            "Matériel affecté automatiquement",
            "Un " + materiel.getNom() + " (N° série : " + materiel.getNumeroSerie() +
            ") vous a été affecté automatiquement suite à votre demande.",
            "AFFECTATION"
        );

        log.info("Auto-affectation : demande #{} → matériel #{} ({}) → employé {}",
            demande.getId(), materiel.getId(), materiel.getNom(), employe.getFullName());
    }
}
