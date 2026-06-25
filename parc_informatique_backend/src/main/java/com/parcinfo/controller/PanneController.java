package com.parcinfo.controller;

import com.parcinfo.dto.request.PanneRequest;
import com.parcinfo.entity.*;
import com.parcinfo.service.LogAuditService;
import com.parcinfo.service.PanneService;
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

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pannes")
@RequiredArgsConstructor
public class PanneController {

    private final PanneService panneService;
    private final UserService userService;
    private final LogAuditService logAuditService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Panne>> findAll() {
        return ResponseEntity.ok(panneService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Panne> findById(@PathVariable Integer id, Authentication auth) {
        Panne panne = panneService.findById(id);
        User currentUser = userService.findByEmail(auth.getName());
        if (currentUser instanceof Admin) return ResponseEntity.ok(panne);
        if (currentUser instanceof Technicien t) {
            if (panne.getTechnicien() == null || !panne.getTechnicien().getId().equals(t.getId()))
                throw new AccessDeniedException("Accès refusé");
        } else if (currentUser instanceof Employe e) {
            if (panne.getEmploye() == null || !panne.getEmploye().getId().equals(e.getId()))
                throw new AccessDeniedException("Accès refusé");
        }
        return ResponseEntity.ok(panne);
    }

    @GetMapping("/statut/{statut}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Panne>> findByStatut(@PathVariable String statut) {
        return ResponseEntity.ok(panneService.findByStatut(statut));
    }

    @GetMapping("/employe/{employeId}")
    public ResponseEntity<List<Panne>> findByEmploye(
            @PathVariable Integer employeId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(employeId))
            throw new AccessDeniedException("Accès refusé");
        return ResponseEntity.ok(panneService.findByEmploye(employeId));
    }

    @GetMapping("/technicien/{technicienId}")
    public ResponseEntity<List<Panne>> findByTechnicien(
            @PathVariable Integer technicienId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(technicienId))
            throw new AccessDeniedException("Accès refusé");
        return ResponseEntity.ok(panneService.findByTechnicien(technicienId));
    }

    @GetMapping("/materiel/{materielId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Panne>> findByMateriel(@PathVariable Integer materielId) {
        return ResponseEntity.ok(panneService.findByMateriel(materielId));
    }

    /**
     * SEUL L'EMPLOYÉ peut déclarer une panne.
     * ADMIN et TECHNICIEN n'ont pas ce droit (règle métier entreprise).
     */
    @PostMapping
    @PreAuthorize("hasRole('EMPLOYE')")
    public ResponseEntity<?> declarer(
            @Valid @RequestBody PanneRequest request,
            Authentication auth,
            HttpServletRequest httpRequest) {
        User currentUser = userService.findByEmail(auth.getName());
        // Force l'ID de l'employé courant (anti-impersonation)
        request.setEmployeId(currentUser.getId());
        try {
            Panne saved = panneService.declarer(request);
            logAuditService.log("PANNE_DECLAREE", "panne", currentUser, httpRequest);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    /**
     * ADMIN assigne un technicien → statut passe à ASSIGNEE (pas EN_COURS).
     */
    @PatchMapping("/{id}/assigner/{technicienId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> assigner(
            @PathVariable Integer id,
            @PathVariable Integer technicienId,
            Authentication auth,
            HttpServletRequest httpRequest) {
        try {
            User currentUser = userService.findByEmail(auth.getName());
            Panne saved = panneService.assignerTechnicien(id, technicienId);
            logAuditService.log("PANNE_ASSIGNEE #" + id, "panne", currentUser, httpRequest);
            return ResponseEntity.ok(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    /**
     * TECHNICIEN démarre le traitement → statut ASSIGNEE → EN_COURS.
     */
    @PatchMapping("/{id}/demarrer")
    @PreAuthorize("hasRole('TECHNICIEN')")
    public ResponseEntity<?> demarrer(
            @PathVariable Integer id,
            Authentication auth,
            HttpServletRequest httpRequest) {
        User currentUser = userService.findByEmail(auth.getName());
        Panne panne = panneService.findById(id);
        // Sécurité : le technicien ne peut démarrer que sa propre panne
        if (panne.getTechnicien() == null || !panne.getTechnicien().getId().equals(currentUser.getId()))
            throw new AccessDeniedException("Vous ne pouvez démarrer que vos propres pannes.");
        try {
            Panne saved = panneService.demarrer(id);
            logAuditService.log("PANNE_DEMARREE #" + id, "panne", currentUser, httpRequest);
            return ResponseEntity.ok(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    /**
     * TECHNICIEN/ADMIN résout → statut EN_COURS → RESOLUE.
     */
    @PatchMapping("/{id}/resoudre")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<?> resoudre(
            @PathVariable Integer id,
            Authentication auth,
            HttpServletRequest httpRequest) {
        User currentUser = userService.findByEmail(auth.getName());
        if (currentUser instanceof Technicien t) {
            Panne panne = panneService.findById(id);
            if (panne.getTechnicien() == null || !panne.getTechnicien().getId().equals(t.getId()))
                throw new AccessDeniedException("Vous ne pouvez résoudre que vos propres pannes.");
        }
        try {
            Panne saved = panneService.resoudre(id);
            logAuditService.log("PANNE_RESOLUE #" + id, "panne", currentUser, httpRequest);
            return ResponseEntity.ok(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }

    /**
     * ADMIN ferme définitivement la panne → statut RESOLUE → FERMEE.
     * Clôture officielle après vérification de la résolution.
     */
    @PatchMapping("/{id}/fermer")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> fermer(
            @PathVariable Integer id,
            Authentication auth,
            HttpServletRequest httpRequest) {
        try {
            User currentUser = userService.findByEmail(auth.getName());
            Panne saved = panneService.fermer(id);
            logAuditService.log("PANNE_FERMEE #" + id, "panne", currentUser, httpRequest);
            return ResponseEntity.ok(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("erreur", e.getMessage()));
        }
    }
}
