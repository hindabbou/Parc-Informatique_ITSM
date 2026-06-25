package com.parcinfo.service;

import com.parcinfo.dto.request.MaintenanceRequest;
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
public class MaintenanceService {

    private final MaintenanceRepository maintenanceRepository;
    private final PanneRepository panneRepository;
    private final TechnicienRepository technicienRepository;
    private final MaterielRepository materielRepository;

    public List<Maintenance> findAll() {
        return maintenanceRepository.findAll();
    }

    public Maintenance findById(Integer id) {
        return maintenanceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Maintenance introuvable : " + id));
    }

    public List<Maintenance> findByTechnicien(Integer technicienId) {
        return maintenanceRepository.findByTechnicienId(technicienId);
    }

    public List<Maintenance> findByMateriel(Integer materielId) {
        return maintenanceRepository.findByMaterielId(materielId);
    }

    @Transactional
    public Maintenance creer(MaintenanceRequest req) {
        Technicien technicien = technicienRepository.findById(req.getTechnicienId())
                .orElseThrow(() -> new RuntimeException(
                    "Technicien introuvable : " + req.getTechnicienId()));

        Materiel materiel = materielRepository.findById(req.getMaterielId())
                .orElseThrow(() -> new RuntimeException(
                    "Matériel introuvable : " + req.getMaterielId()));

        // Validate type
        if (!"CORRECTIVE".equals(req.getType()) && !"PREVENTIVE".equals(req.getType())) {
            throw new RuntimeException(
                "Type de maintenance invalide. Valeurs acceptées : CORRECTIVE, PREVENTIVE");
        }

        Maintenance maintenance = new Maintenance();
        maintenance.setType(req.getType());
        maintenance.setDescription(req.getDescription());
        maintenance.setDatePlanifiee(req.getDatePlanifiee());
        maintenance.setCout(req.getCout());
        maintenance.setResultat(req.getResultat());
        maintenance.setTechnicien(technicien);
        maintenance.setMateriel(materiel);

        // Statut initial selon présence de date planifiée
        if (req.getDatePlanifiee() != null && req.getDatePlanifiee().isAfter(LocalDateTime.now())) {
            maintenance.setStatut("PLANIFIEE");
        } else {
            maintenance.setStatut("EN_COURS");
        }

        // Link to panne if corrective
        if (req.getPanneId() != null) {
            Panne panne = panneRepository.findById(req.getPanneId())
                    .orElseThrow(() -> new RuntimeException(
                        "Panne introuvable : " + req.getPanneId()));
            maintenance.setPanne(panne);
        }

        Maintenance saved = maintenanceRepository.save(maintenance);
        log.info("Maintenance créée : type={} sur matériel {} (id={})",
            req.getType(), materiel.getNom(), saved.getId());

        return saved;
    }

    @Transactional
    public Maintenance cloturer(Integer maintenanceId, String resultat) {
        Maintenance m = findById(maintenanceId);
        if ("TERMINEE".equals(m.getStatut())) {
            throw new RuntimeException("Cette maintenance est déjà clôturée.");
        }
        m.setResultat(resultat);
        m.setDateRealisee(LocalDateTime.now());
        m.setStatut("TERMINEE");
        return maintenanceRepository.save(m);
    }

    public List<Maintenance> findPlanifiees() {
        return maintenanceRepository.findByStatut("PLANIFIEE");
    }

    public Double getCoutTotalByMateriel(Integer materielId) {
        return maintenanceRepository.sumCoutByMaterielId(materielId);
    }
}
