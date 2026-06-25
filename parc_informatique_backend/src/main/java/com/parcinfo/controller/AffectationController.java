package com.parcinfo.controller;

import com.parcinfo.dto.request.AffectationRequest;
import com.parcinfo.entity.Admin;
import com.parcinfo.entity.Affectation;
import com.parcinfo.entity.User;
import com.parcinfo.service.AffectationService;
import com.parcinfo.service.LogAuditService;
import com.parcinfo.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/affectations")
@RequiredArgsConstructor
public class AffectationController {

    private final AffectationService affectationService;
    private final UserService userService;
    private final LogAuditService logAuditService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Affectation>> findAll() {
        return ResponseEntity.ok(affectationService.findAll());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Affectation> findById(@PathVariable Integer id) {
        return ResponseEntity.ok(affectationService.findById(id));
    }

    @GetMapping("/employe/{employeId}")
    public ResponseEntity<List<Affectation>> findByEmploye(
            @PathVariable Integer employeId, Authentication auth) {
        checkOwnerOrAdmin(employeId, auth);
        return ResponseEntity.ok(affectationService.findByEmploye(employeId));
    }

    @GetMapping("/employe/{employeId}/actives")
    public ResponseEntity<List<Affectation>> findByEmployeActive(
            @PathVariable Integer employeId, Authentication auth) {
        checkOwnerOrAdmin(employeId, auth);
        return ResponseEntity.ok(affectationService.findByEmployeActive(employeId));
    }

    @GetMapping("/materiel/{materielId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Affectation>> findByMateriel(@PathVariable Integer materielId) {
        return ResponseEntity.ok(affectationService.findByMateriel(materielId));
    }

    @GetMapping("/en-retard")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Affectation>> findEnRetard() {
        return ResponseEntity.ok(affectationService.findEnRetard());
    }

    @GetMapping("/a-restituer")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Affectation>> findARestituer() {
        return ResponseEntity.ok(affectationService.findARestituer());
    }

    @GetMapping("/statistiques")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> statistiques() {
        return ResponseEntity.ok(affectationService.getStatistiques());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> affecter(
            @Valid @RequestBody AffectationRequest request,
            Authentication auth,
            HttpServletRequest httpRequest) {
        try {
            Affectation saved = affectationService.affecter(request);
            User currentUser = userService.findByEmail(auth.getName());
            logAuditService.log("AFFECTATION_CREEE #" + saved.getId(), "affectation",
                currentUser, httpRequest);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    @PatchMapping("/{id}/desaffecter")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> desaffecter(
            @PathVariable Integer id,
            Authentication auth,
            HttpServletRequest httpRequest) {
        try {
            affectationService.desaffecter(id);
            User currentUser = userService.findByEmail(auth.getName());
            logAuditService.log("AFFECTATION_TERMINEE #" + id, "affectation", currentUser, httpRequest);
            return ResponseEntity.ok(Map.of("message", "Affectation terminée avec succès"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    @PostMapping("/{id}/restitution")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> restituer(
            @PathVariable Integer id,
            @RequestBody(required = false) Map<String, String> body,
            Authentication auth,
            HttpServletRequest httpRequest) {
        try {
            LocalDate dateEffective = null;
            if (body != null && body.containsKey("dateRetourEffective")) {
                dateEffective = LocalDate.parse(body.get("dateRetourEffective"));
            }
            Affectation result = affectationService.restituer(id, dateEffective);
            User currentUser = userService.findByEmail(auth.getName());
            logAuditService.log("RESTITUTION_ENREGISTREE #" + id, "affectation", currentUser, httpRequest);
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    private void checkOwnerOrAdmin(Integer employeId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(employeId)) {
            throw new AccessDeniedException("Accès refusé");
        }
    }
}
