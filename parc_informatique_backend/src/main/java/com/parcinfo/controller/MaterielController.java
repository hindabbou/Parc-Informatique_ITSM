package com.parcinfo.controller;

import com.parcinfo.dto.request.MaterielRequest;
import com.parcinfo.entity.Materiel;
import com.parcinfo.service.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/materiels")
@RequiredArgsConstructor
public class MaterielController {

    private final MaterielService materielService;
    private final IAClientService iaClientService;

    @GetMapping
    public ResponseEntity<List<Materiel>> findAll() {
        return ResponseEntity.ok(materielService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Materiel> findById(@PathVariable Integer id) {
        return ResponseEntity.ok(materielService.findById(id));
    }

    @GetMapping("/disponibles")
    public ResponseEntity<List<Materiel>> findDisponibles() {
        return ResponseEntity.ok(materielService.findDisponibles());
    }

    @GetMapping("/critiques")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Materiel>> findCritiques() {
        return ResponseEntity.ok(materielService.findCritiques());
    }

    @GetMapping("/etat/{etat}")
    public ResponseEntity<List<Materiel>> findByEtat(@PathVariable String etat) {
        return ResponseEntity.ok(materielService.findByEtat(etat));
    }

    @GetMapping("/search")
    public ResponseEntity<List<Materiel>> search(@RequestParam String keyword) {
        return ResponseEntity.ok(materielService.search(keyword));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Materiel> creer(@Valid @RequestBody MaterielRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(materielService.creer(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Materiel> modifier(
            @PathVariable Integer id,
            @Valid @RequestBody MaterielRequest request) {
        return ResponseEntity.ok(materielService.modifier(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> supprimer(@PathVariable Integer id) {
        materielService.supprimer(id);
        return ResponseEntity.ok(Map.of("message", "Matériel supprimé avec succès"));
    }

    // ── IA endpoints ──────────────────────────────────────────────────────────

    @PostMapping("/{id}/analyser")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> analyserIA(@PathVariable Integer id) {
        Materiel m = materielService.findById(id);
        return ResponseEntity.ok(iaClientService.analyserMateriel(m));
    }

    @Value("${ia.module.url}")
    private String iaUrl;

    @GetMapping("/ia/statut")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> statutIA() {
        boolean disponible = iaClientService.isIADisponible();
        return ResponseEntity.ok(Map.of(
            "disponible", disponible,
            "url",        iaUrl,
            "ml_disponible", disponible
        ));
    }

    @PostMapping("/ia/entrainer")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> entrainerIA() {
        return ResponseEntity.ok(iaClientService.entrainerModele());
    }
}
