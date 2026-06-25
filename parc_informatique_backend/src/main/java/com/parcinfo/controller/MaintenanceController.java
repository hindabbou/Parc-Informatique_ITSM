package com.parcinfo.controller;

import com.parcinfo.dto.request.MaintenanceRequest;
import com.parcinfo.entity.Maintenance;
import com.parcinfo.service.MaintenanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/maintenances")
@RequiredArgsConstructor
public class MaintenanceController {

    private final MaintenanceService maintenanceService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Maintenance>> findAll() {
        return ResponseEntity.ok(maintenanceService.findAll());
    }

    @GetMapping("/planifiees")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Maintenance>> findPlanifiees() {
        return ResponseEntity.ok(maintenanceService.findPlanifiees());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<Maintenance> findById(@PathVariable Integer id) {
        return ResponseEntity.ok(maintenanceService.findById(id));
    }

    @GetMapping("/technicien/{technicienId}")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<List<Maintenance>> findByTechnicien(@PathVariable Integer technicienId) {
        return ResponseEntity.ok(maintenanceService.findByTechnicien(technicienId));
    }

    @GetMapping("/materiel/{materielId}")
    public ResponseEntity<List<Maintenance>> findByMateriel(@PathVariable Integer materielId) {
        return ResponseEntity.ok(maintenanceService.findByMateriel(materielId));
    }

    @GetMapping("/materiel/{materielId}/cout-total")
    public ResponseEntity<Map<String, Double>> coutTotal(@PathVariable Integer materielId) {
        return ResponseEntity.ok(Map.of(
            "coutTotal", maintenanceService.getCoutTotalByMateriel(materielId)
        ));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<Maintenance> creer(@Valid @RequestBody MaintenanceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(maintenanceService.creer(request));
    }

    @PatchMapping("/{id}/cloturer")
    @PreAuthorize("hasAnyRole('ADMIN','TECHNICIEN')")
    public ResponseEntity<Maintenance> cloturer(
            @PathVariable Integer id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(maintenanceService.cloturer(id, body.get("resultat")));
    }
}
