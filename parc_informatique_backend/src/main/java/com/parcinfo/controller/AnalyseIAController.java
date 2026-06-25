package com.parcinfo.controller;

import com.parcinfo.entity.AnalyseIA;
import com.parcinfo.entity.Materiel;
import com.parcinfo.repository.AnalyseIARepository;
import com.parcinfo.repository.MaterielRepository;
import com.parcinfo.service.IAClientService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analyses-ia")
@RequiredArgsConstructor
public class AnalyseIAController {

    private final AnalyseIARepository analyseIARepository;
    private final MaterielRepository materielRepository;
    private final IAClientService iaClientService;

    @GetMapping("/materiel/{materielId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<AnalyseIA>> historiqueParMateriel(
            @PathVariable Integer materielId) {
        return ResponseEntity.ok(
            analyseIARepository.findByMaterielIdOrderByDateAnalyseDesc(materielId)
        );
    }

    @GetMapping("/critiques")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AnalyseIA>> getCritiques() {
        return ResponseEntity.ok(
            analyseIARepository.findByScoreRisqueGreaterThanEqualOrderByScoreRisqueDesc(75.0)
        );
    }

    /** Déclenche une analyse IA à la demande pour un matériel donné. */
    @PostMapping("/analyser/{materielId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<?> analyserMateriel(@PathVariable Integer materielId) {
        Materiel materiel = materielRepository.findById(materielId)
            .orElseThrow(() -> new RuntimeException("Matériel introuvable : " + materielId));
        Map<String, Object> result = iaClientService.analyserMateriel(materiel);
        return ResponseEntity.ok(result);
    }

    /** Liste toutes les analyses IA (admin uniquement). */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AnalyseIA>> findAll() {
        return ResponseEntity.ok(analyseIARepository.findAll());
    }
}
