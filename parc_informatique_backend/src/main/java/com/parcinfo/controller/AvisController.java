package com.parcinfo.controller;

import com.parcinfo.dto.request.AvisRequest;
import com.parcinfo.entity.*;
import com.parcinfo.service.AvisService;
import com.parcinfo.service.UserService;
import com.parcinfo.repository.TechnicienRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/avis")
@RequiredArgsConstructor
public class AvisController {

    private final AvisService avisService;
    private final UserService userService;
    private final TechnicienRepository technicienRepository;

    // ── ADMIN : tous les avis ─────────────────────────────────────────────────

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Avis>> findAll() {
        return ResponseEntity.ok(avisService.findAll());
    }

    // ── ADMIN : stats globales ────────────────────────────────────────────────

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> statsGlobales() {
        List<Technicien> techniciens = technicienRepository.findAll();
        return ResponseEntity.ok(avisService.statsGlobales(techniciens));
    }

    // ── ADMIN + TECHNICIEN : stats par technicien ─────────────────────────────

    @GetMapping("/technicien/{techId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<Map<String, Object>> statsTechnicien(
            @PathVariable Integer techId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        // Technicien ne peut voir que ses propres stats
        if (currentUser instanceof Technicien && !currentUser.getId().equals(techId)) {
            throw new AccessDeniedException("Accès refusé");
        }
        return ResponseEntity.ok(avisService.statsTechnicien(techId));
    }

    // ── EMPLOYÉ : voir ses propres avis ──────────────────────────────────────

    @GetMapping("/mes-avis")
    @PreAuthorize("hasRole('EMPLOYE')")
    public ResponseEntity<List<Avis>> mesAvis(Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        return ResponseEntity.ok(avisService.findByEmploye(currentUser.getId()));
    }

    // ── EMPLOYÉ + ADMIN : vérifier si avis existe pour une panne ─────────────

    @GetMapping("/panne/{panneId}/mon-avis")
    @PreAuthorize("hasAnyRole('EMPLOYE','ADMIN')")
    public ResponseEntity<?> monAvisPourPanne(
            @PathVariable Integer panneId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        return avisService.findByEmployeAndPanne(currentUser.getId(), panneId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    // ── EMPLOYÉ : créer un avis ───────────────────────────────────────────────

    @PostMapping
    @PreAuthorize("hasRole('EMPLOYE')")
    public ResponseEntity<?> creer(
            @Valid @RequestBody AvisRequest request, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        try {
            Avis saved = avisService.creer(request, currentUser.getId());
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("erreur", e.getMessage()));
        }
    }

    // ── EMPLOYÉ : modifier son avis ───────────────────────────────────────────

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('EMPLOYE')")
    public ResponseEntity<?> modifier(
            @PathVariable Integer id,
            @Valid @RequestBody AvisRequest request,
            Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        try {
            Avis updated = avisService.modifier(id, request, currentUser.getId());
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("erreur", e.getMessage()));
        }
    }
}
