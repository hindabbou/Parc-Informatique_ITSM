package com.parcinfo.service;

import com.parcinfo.dto.request.PanneRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PanneService {

    private final PanneRepository panneRepository;
    private final MaterielRepository materielRepository;
    private final EmployeRepository employeRepository;
    private final TechnicienRepository technicienRepository;
    private final UserRepository userRepository;
    private final AffectationRepository affectationRepository;
    private final NotificationService notificationService;

    // Workflow: EN_ATTENTE → ASSIGNEE → EN_COURS → RESOLUE → FERMEE

    public List<Panne> findAll()                    { return panneRepository.findAll(); }
    public List<Panne> findByStatut(String statut)  { return panneRepository.findByStatut(statut); }
    public List<Panne> findByEmploye(Integer id)    { return panneRepository.findByEmployeId(id); }
    public List<Panne> findByTechnicien(Integer id) { return panneRepository.findByTechnicienId(id); }
    public List<Panne> findByMateriel(Integer id)   { return panneRepository.findByMaterielId(id); }

    public Panne findById(Integer id) {
        return panneRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Panne introuvable : " + id));
    }

    // 1. EMPLOYÉ déclare — statut initial : EN_ATTENTE
    @Transactional
    public Panne declarer(PanneRequest req) {
        Employe employe = null;
        if (req.getEmployeId() != null) {
            employe = employeRepository.findById(req.getEmployeId())
                    .orElseThrow(() -> new RuntimeException("Employé introuvable : " + req.getEmployeId()));
        }

        Materiel materiel = materielRepository.findById(req.getMaterielId())
                .orElseThrow(() -> new RuntimeException("Matériel introuvable : " + req.getMaterielId()));

        if ("EN_PANNE".equals(materiel.getEtat())) {
            throw new RuntimeException("Le matériel \"" + materiel.getNom() + "\" est déjà signalé en panne.");
        }

        Panne panne = new Panne();
        panne.setDescription(req.getDescription());
        panne.setPriorite(req.getPriorite());
        panne.setStatut("EN_ATTENTE");
        panne.setEmploye(employe);
        panne.setMateriel(materiel);
        panne.setDateDeclaration(LocalDateTime.now());

        materiel.setEtat("EN_PANNE");
        materielRepository.save(materiel);

        Panne saved = panneRepository.save(panne);

        final String declarantNom = (employe != null) ? employe.getFullName() : "inconnu";
        final String materielNom  = materiel.getNom();

        userRepository.findAll().stream()
            .filter(u -> u instanceof Admin)
            .forEach(admin -> notificationService.envoyer(
                admin,
                "Nouvelle panne — " + req.getPriorite(),
                "Panne #" + saved.getId() + " sur \"" + materielNom +
                "\" déclarée par " + declarantNom + " : " + req.getDescription(),
                "PANNE"
            ));

        log.info("Panne #{} déclarée sur {} par {}", saved.getId(), materielNom, declarantNom);
        return saved;
    }

    // 2. ADMIN assigne technicien → ASSIGNEE
    @Transactional
    public Panne assignerTechnicien(Integer panneId, Integer technicienId) {
        Panne panne = findById(panneId);

        if ("RESOLUE".equals(panne.getStatut()) || "FERMEE".equals(panne.getStatut())) {
            throw new RuntimeException("Panne déjà " + panne.getStatut().toLowerCase() + ".");
        }

        Technicien technicien = technicienRepository.findById(technicienId)
                .orElseThrow(() -> new RuntimeException("Technicien introuvable : " + technicienId));

        panne.setTechnicien(technicien);
        panne.setStatut("ASSIGNEE");
        Panne saved = panneRepository.save(panne);

        notificationService.envoyer(
            technicien,
            "Nouvelle mission assignée",
            "La panne #" + panneId + " sur \"" + panne.getMateriel().getNom() +
            "\" vous a été assignée. Description : " + panne.getDescription(),
            "MISSION"
        );

        log.info("Panne #{} assignée à {}", panneId, technicien.getFullName());
        return saved;
    }

    // 3. TECHNICIEN démarre le traitement → EN_COURS
    @Transactional
    public Panne demarrer(Integer panneId) {
        Panne panne = findById(panneId);

        if (!"ASSIGNEE".equals(panne.getStatut())) {
            throw new RuntimeException(
                "La panne doit être ASSIGNEE pour démarrer (statut actuel : " + panne.getStatut() + ").");
        }

        panne.setStatut("EN_COURS");
        Panne saved = panneRepository.save(panne);

        if (panne.getEmploye() != null) {
            notificationService.envoyer(
                panne.getEmploye(),
                "Intervention en cours",
                "Le technicien a pris en charge votre panne #" + panneId +
                " sur \"" + panne.getMateriel().getNom() + "\".",
                "PANNE"
            );
        }

        log.info("Panne #{} en cours de traitement", panneId);
        return saved;
    }

    // 4. TECHNICIEN/ADMIN résout → RESOLUE
    @Transactional
    public Panne resoudre(Integer panneId) {
        Panne panne = findById(panneId);

        if ("RESOLUE".equals(panne.getStatut()) || "FERMEE".equals(panne.getStatut())) {
            throw new RuntimeException("Panne déjà résolue ou fermée.");
        }

        panne.setStatut("RESOLUE");
        panne.setDateResolution(LocalDateTime.now());
        Panne saved = panneRepository.save(panne);

        Materiel materiel = panne.getMateriel();
        boolean hasActiveAffectation = affectationRepository.existsAffectationActive(materiel.getId());
        materiel.setEtat(hasActiveAffectation ? "AFFECTE" : "DISPONIBLE");
        materielRepository.save(materiel);

        if (panne.getEmploye() != null) {
            notificationService.envoyer(
                panne.getEmploye(),
                "Panne résolue",
                "La panne #" + panneId + " sur \"" + materiel.getNom() +
                "\" a été résolue. Matériel à nouveau opérationnel.",
                "RESOLUTION"
            );
        }

        // Notifier admins pour clôture
        userRepository.findAll().stream()
            .filter(u -> u instanceof Admin)
            .forEach(admin -> notificationService.envoyer(
                admin,
                "Panne résolue — clôture requise",
                "La panne #" + panneId + " sur \"" + materiel.getNom() +
                "\" est résolue. Veuillez la clôturer.",
                "PANNE"
            ));

        log.info("Panne #{} résolue. Matériel {} → {}", panneId, materiel.getNom(), materiel.getEtat());
        return saved;
    }

    // 5. ADMIN ferme définitivement → FERMEE
    @Transactional
    public Panne fermer(Integer panneId) {
        Panne panne = findById(panneId);

        if (!"RESOLUE".equals(panne.getStatut())) {
            throw new RuntimeException(
                "Seules les pannes RESOLUES peuvent être fermées (statut : " + panne.getStatut() + ").");
        }

        panne.setStatut("FERMEE");
        log.info("Panne #{} fermée.", panneId);
        return panneRepository.save(panne);
    }
}
