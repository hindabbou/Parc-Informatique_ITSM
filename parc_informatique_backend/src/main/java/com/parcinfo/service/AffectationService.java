package com.parcinfo.service;

import com.parcinfo.dto.request.AffectationRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AffectationService {

    private final AffectationRepository affectationRepository;
    private final MaterielRepository materielRepository;
    private final EmployeRepository employeRepository;
    private final NotificationService notificationService;

    public List<Affectation> findAll() {
        return affectationRepository.findAll();
    }

    public Affectation findById(Integer id) {
        return affectationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Affectation introuvable : " + id));
    }

    public List<Affectation> findByEmploye(Integer employeId) {
        return affectationRepository.findByEmployeId(employeId);
    }

    public List<Affectation> findByEmployeActive(Integer employeId) {
        return affectationRepository.findByEmployeIdAndStatut(employeId, "ACTIVE");
    }

    public List<Affectation> findByMateriel(Integer materielId) {
        return affectationRepository.findByMaterielId(materielId);
    }

    public List<Affectation> findEnRetard() {
        return affectationRepository.findEnRetard(LocalDate.now());
    }

    public List<Affectation> findARestituer() {
        LocalDate today = LocalDate.now();
        return affectationRepository.findARestituerAvant(today, today.plusDays(7));
    }

    public Map<String, Object> getStatistiques() {
        LocalDate today = LocalDate.now();
        List<Affectation> all = affectationRepository.findAll();
        long totalActives   = all.stream().filter(a -> "ACTIVE".equals(a.getStatut())).count();
        long enRetard       = affectationRepository.findEnRetard(today).size();
        long aRestituer     = affectationRepository.findARestituerAvant(today, today.plusDays(7)).size();
        long termineeMois   = all.stream()
            .filter(a -> "TERMINEE".equals(a.getStatut()) && a.getDateFin() != null
                      && a.getDateFin().getMonth() == today.getMonth()
                      && a.getDateFin().getYear()  == today.getYear())
            .count();
        return Map.of(
            "totalActives",   totalActives,
            "enRetard",       enRetard,
            "aRestituer",     aRestituer,
            "termineeCeMois", termineeMois
        );
    }

    @Transactional
    public Affectation affecter(AffectationRequest req) {
        if (affectationRepository.existsAffectationActive(req.getMaterielId())) {
            throw new RuntimeException(
                "Ce matériel est déjà affecté. Veuillez le désaffecter d'abord.");
        }

        if (req.getDateRetourPrevue() != null
                && !req.getDateRetourPrevue().isAfter(req.getDateDebut())) {
            throw new RuntimeException(
                "La date de retour prévue doit être postérieure à la date de début.");
        }

        Employe employe = employeRepository.findById(req.getEmployeId())
                .orElseThrow(() -> new RuntimeException(
                    "Employé introuvable : " + req.getEmployeId()));

        Materiel materiel = materielRepository.findById(req.getMaterielId())
                .orElseThrow(() -> new RuntimeException(
                    "Matériel introuvable : " + req.getMaterielId()));

        if (!"DISPONIBLE".equals(materiel.getEtat())) {
            throw new RuntimeException(
                "Le matériel \"" + materiel.getNom() +
                "\" n'est pas disponible (état: " + materiel.getEtat() + ")");
        }

        Affectation affectation = new Affectation();
        affectation.setEmploye(employe);
        affectation.setMateriel(materiel);
        affectation.setDateDebut(req.getDateDebut());
        affectation.setDateRetourPrevue(req.getDateRetourPrevue());
        affectation.setStatut("ACTIVE");
        affectation.setCommentaire(req.getCommentaire());

        materiel.setEtat("AFFECTE");
        materielRepository.save(materiel);

        Affectation saved = affectationRepository.save(affectation);

        final String nomMateriel = materiel.getNom();
        final String type        = materiel.getType();
        final String debut       = req.getDateDebut().toString();
        final String retour      = req.getDateRetourPrevue() != null
                                   ? req.getDateRetourPrevue().toString() : "non définie";

        notificationService.envoyer(
            employe,
            "Matériel affecté",
            "Le matériel \"" + nomMateriel + "\" (" + type +
            ") vous a été affecté à partir du " + debut +
            ". Date de retour prévue : " + retour + ".",
            "AFFECTATION"
        );

        log.info("Affectation créée : matériel {} → employé {} (id={})",
            nomMateriel, employe.getFullName(), saved.getId());

        return saved;
    }

    @Transactional
    public void desaffecter(Integer affectationId) {
        restituer(affectationId, LocalDate.now());
    }

    @Transactional
    public Affectation restituer(Integer affectationId, LocalDate dateEffective) {
        Affectation affectation = findById(affectationId);

        if (!"ACTIVE".equals(affectation.getStatut())) {
            throw new RuntimeException("Cette affectation est déjà terminée.");
        }

        final LocalDate date = dateEffective != null ? dateEffective : LocalDate.now();
        affectation.setStatut("TERMINEE");
        affectation.setDateFin(date);
        affectationRepository.save(affectation);

        Materiel materiel = affectation.getMateriel();
        materiel.setEtat("DISPONIBLE");
        materielRepository.save(materiel);

        log.info("Affectation {} terminée le {} : matériel {} redevient disponible",
            affectationId, date, materiel.getNom());

        return affectation;
    }
}
