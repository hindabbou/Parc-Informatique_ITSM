package com.parcinfo.service;

import com.parcinfo.dto.request.AvisRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AvisService {

    private final AvisRepository avisRepository;
    private final PanneRepository panneRepository;
    private final EmployeRepository employeRepository;
    private final TechnicienRepository technicienRepository;

    public List<Avis> findAll() {
        return avisRepository.findAll();
    }

    public List<Avis> findByTechnicien(Integer technicienId) {
        return avisRepository.findByTechnicienId(technicienId);
    }

    public List<Avis> findByEmploye(Integer employeId) {
        return avisRepository.findByEmployeId(employeId);
    }

    public Optional<Avis> findByEmployeAndPanne(Integer employeId, Integer panneId) {
        return avisRepository.findByEmployeIdAndPanneId(employeId, panneId);
    }

    @Transactional
    public Avis creer(AvisRequest req, Integer employeId) {
        Panne panne = panneRepository.findById(req.getPanneId())
                .orElseThrow(() -> new RuntimeException("Panne introuvable : " + req.getPanneId()));

        if (!"RESOLUE".equals(panne.getStatut()) && !"FERMEE".equals(panne.getStatut())) {
            throw new RuntimeException("Impossible de noter : la panne n'est pas encore résolue.");
        }

        if (panne.getTechnicien() == null) {
            throw new RuntimeException("Aucun technicien n'a été assigné à cette panne.");
        }

        // Vérifier que l'employé est bien lié à cette panne
        if (panne.getEmploye() != null && !panne.getEmploye().getId().equals(employeId)) {
            throw new RuntimeException("Vous ne pouvez noter que vos propres pannes.");
        }

        if (avisRepository.existsByEmployeIdAndPanneId(employeId, req.getPanneId())) {
            throw new RuntimeException("Vous avez déjà noté cette intervention.");
        }

        Employe employe = employeRepository.findById(employeId)
                .orElseThrow(() -> new RuntimeException("Employé introuvable"));

        Avis avis = new Avis();
        avis.setNote(req.getNote());
        avis.setCommentaire(req.getCommentaire());
        avis.setEmploye(employe);
        avis.setTechnicien(panne.getTechnicien());
        avis.setPanne(panne);

        Avis saved = avisRepository.save(avis);
        log.info("Avis #{} créé par employé {} sur panne #{} — note: {}/5",
                saved.getId(), employeId, req.getPanneId(), req.getNote());
        return saved;
    }

    @Transactional
    public Avis modifier(Integer avisId, AvisRequest req, Integer employeId) {
        Avis avis = avisRepository.findById(avisId)
                .orElseThrow(() -> new RuntimeException("Avis introuvable : " + avisId));

        if (!avis.getEmploye().getId().equals(employeId)) {
            throw new RuntimeException("Vous ne pouvez modifier que vos propres avis.");
        }

        avis.setNote(req.getNote());
        avis.setCommentaire(req.getCommentaire());
        return avisRepository.save(avis);
    }

    // ── Stats technicien ──────────────────────────────────────────────────────

    public Map<String, Object> statsTechnicien(Integer technicienId) {
        Technicien tech = technicienRepository.findById(technicienId)
                .orElseThrow(() -> new RuntimeException("Technicien introuvable"));

        List<Avis> avis = avisRepository.findByTechnicienId(technicienId);
        Double moyenne = avisRepository.avgNoteByTechnicienId(technicienId);
        long nb = avisRepository.countByTechnicienId(technicienId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("technicienId", technicienId);
        result.put("technicienNom", tech.getFullName());
        result.put("moyenne", moyenne != null ? Math.round(moyenne * 10.0) / 10.0 : null);
        result.put("nbAvis", nb);
        result.put("avis", avis);
        return result;
    }

    public Map<String, Object> statsGlobales(List<Technicien> techniciens) {
        List<Map<String, Object>> classement = new ArrayList<>();

        for (Technicien tech : techniciens) {
            Double moy = avisRepository.avgNoteByTechnicienId(tech.getId());
            long nb = avisRepository.countByTechnicienId(tech.getId());
            if (nb == 0) continue;

            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("technicienId", tech.getId());
            entry.put("technicienNom", tech.getFullName());
            entry.put("moyenne", Math.round(moy * 10.0) / 10.0);
            entry.put("nbAvis", nb);
            classement.add(entry);
        }

        classement.sort((a, b) -> Double.compare(
                (Double) b.get("moyenne"), (Double) a.get("moyenne")));

        Double moyGlobale = avisRepository.avgNoteGlobale();
        long totalAvis = avisRepository.count();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("moyenneGlobale", moyGlobale != null ? Math.round(moyGlobale * 10.0) / 10.0 : null);
        stats.put("totalAvis", totalAvis);
        stats.put("top3", classement.size() > 3 ? classement.subList(0, 3) : classement);
        stats.put("classementComplet", classement);
        return stats;
    }
}
