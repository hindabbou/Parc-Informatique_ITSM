package com.parcinfo.controller;

import com.parcinfo.dto.request.*;
import com.parcinfo.entity.Admin;
import com.parcinfo.entity.DemandeMateriel;
import com.parcinfo.entity.Employe;
import com.parcinfo.entity.User;
import com.parcinfo.service.DemandeMaterielService;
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

import java.util.List;

@RestController
@RequestMapping("/api/demandes")
@RequiredArgsConstructor
public class DemandeMaterielController {

    private final DemandeMaterielService demandeService;
    private final UserService userService;
    private final LogAuditService logAuditService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DemandeMateriel>> findAll() {
        return ResponseEntity.ok(demandeService.findAll());
    }

    @GetMapping("/en-attente")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DemandeMateriel>> findEnAttente() {
        return ResponseEntity.ok(demandeService.findEnAttente());
    }

    @GetMapping("/employe/{employeId}")
    public ResponseEntity<List<DemandeMateriel>> findByEmploye(
            @PathVariable Integer employeId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(employeId)) {
            throw new AccessDeniedException("Accès refusé");
        }
        return ResponseEntity.ok(demandeService.findByEmploye(employeId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DemandeMateriel> findById(
            @PathVariable Integer id, Authentication auth) {
        DemandeMateriel demande = demandeService.findById(id);
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin)) {
            if (demande.getEmploye() == null ||
                !demande.getEmploye().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("Accès refusé");
            }
        }
        return ResponseEntity.ok(demande);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','EMPLOYE')")
    public ResponseEntity<DemandeMateriel> soumettre(
            @Valid @RequestBody DemandeMaterielRequest request,
            Authentication auth,
            HttpServletRequest httpRequest) {
        User currentUser = userService.findByEmail(auth.getName());
        if (currentUser instanceof Employe) {
            request.setEmployeId(currentUser.getId());
        } else {
            request.setEmployeId(null);
        }
        DemandeMateriel saved = demandeService.soumettre(request);
        logAuditService.log("DEMANDE_CREEE #" + saved.getId(), "demande", currentUser, httpRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PatchMapping("/{id}/traiter")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<DemandeMateriel> traiter(
            @PathVariable Integer id,
            @Valid @RequestBody TraiterDemandeRequest request,
            Authentication auth,
            HttpServletRequest httpRequest) {
        User currentUser = userService.findByEmail(auth.getName());
        DemandeMateriel saved = demandeService.traiter(id, request);
        logAuditService.log("DEMANDE_TRAITEE #" + id + " → " + saved.getStatut(),
            "demande", currentUser, httpRequest);
        return ResponseEntity.ok(saved);
    }
}
