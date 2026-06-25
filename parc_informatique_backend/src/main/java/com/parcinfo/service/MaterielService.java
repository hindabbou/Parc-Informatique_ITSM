package com.parcinfo.service;

import com.parcinfo.dto.request.MaterielRequest;
import com.parcinfo.entity.Materiel;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class MaterielService {

    private final MaterielRepository materielRepository;
    private final AffectationRepository affectationRepository;

    public List<Materiel> findAll() {
        return materielRepository.findAll();
    }

    public Materiel findById(Integer id) {
        return materielRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Matériel introuvable : " + id));
    }

    public List<Materiel> findByEtat(String etat) {
        return materielRepository.findByEtat(etat);
    }

    public List<Materiel> findDisponibles() {
        return materielRepository.findByEtat("DISPONIBLE");
    }

    public List<Materiel> findCritiques() {
        // Score >= 75 is considered critical
        return materielRepository.findByScoreRisqueGreaterThanEqual(75);
    }

    public List<Materiel> search(String keyword) {
        return materielRepository.searchByKeyword(keyword);
    }

    @Transactional
    public Materiel creer(MaterielRequest req) {
        // Double-check: serial number must be unique
        if (req.getNumeroSerie() != null &&
            materielRepository.existsByNumeroSerie(req.getNumeroSerie())) {
            throw new RuntimeException(
                "Numéro de série déjà utilisé : " + req.getNumeroSerie());
        }

        Materiel m = new Materiel();
        m.setNom(req.getNom());
        m.setType(req.getType());
        m.setNumeroSerie(req.getNumeroSerie());
        m.setMarque(req.getMarque());
        m.setModele(req.getModele());
        m.setDateAchat(req.getDateAchat());
        m.setPrixAchat(req.getPrixAchat());
        m.setLocalisation(req.getLocalisation());
        m.setEtat("DISPONIBLE");
        // Auto-generate QR Code
        m.setQrCode("QR-" + UUID.randomUUID().toString()
                                 .replace("-", "")
                                 .substring(0, 8)
                                 .toUpperCase());
        m.setScoreRisque(0);

        Materiel saved = materielRepository.save(m);
        log.info("Matériel créé : {} (id={})", saved.getNom(), saved.getId());
        return saved;
    }

    @Transactional
    public Materiel modifier(Integer id, MaterielRequest req) {
        Materiel m = findById(id);
        m.setNom(req.getNom());
        m.setType(req.getType());
        m.setMarque(req.getMarque());
        m.setModele(req.getModele());
        m.setLocalisation(req.getLocalisation());
        m.setPrixAchat(req.getPrixAchat());
        if (req.getDateAchat() != null) {
            m.setDateAchat(req.getDateAchat());
        }
        return materielRepository.save(m);
    }

    @Transactional
    public void supprimer(Integer id) {
        Materiel m = findById(id);

        // Business rule: cannot delete if currently assigned
        if (affectationRepository.existsAffectationActive(id)) {
            throw new RuntimeException(
                "Impossible de supprimer le matériel \"" + m.getNom() +
                "\" : il est actuellement affecté à un employé.");
        }

        materielRepository.delete(m);
        log.info("Matériel supprimé : {} (id={})", m.getNom(), id);
    }

    // Called by IA scheduler to update score after analysis
    @Transactional
    public void updateScoreRisque(Integer materielId, Integer score) {
        Materiel m = findById(materielId);
        m.setScoreRisque(score);
        materielRepository.save(m);
    }
}
