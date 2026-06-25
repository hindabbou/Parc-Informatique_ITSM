package com.parcinfo.controller;

import com.parcinfo.entity.*;
import com.parcinfo.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> findAll() {
        return ResponseEntity.ok(userService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> findById(@PathVariable Integer id, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(id)) {
            throw new AccessDeniedException("Accès refusé");
        }
        return ResponseEntity.ok(userService.findById(id));
    }

    @GetMapping("/admins")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Admin>> findAdmins() {
        return ResponseEntity.ok(userService.findAllAdmins());
    }

    @GetMapping("/techniciens")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Technicien>> findTechniciens() {
        return ResponseEntity.ok(userService.findAllTechniciens());
    }

    @GetMapping("/employes")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Employe>> findEmployes() {
        return ResponseEntity.ok(userService.findAllEmployes());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> createUser(@RequestBody Map<String, String> body) {
        var user = userService.createUser(
            body.get("nom"), body.get("prenom"), body.get("email"),
            body.get("motDePasse"), body.get("departement"),
            body.get("poste"), body.getOrDefault("role", "EMPLOYE")
        );
        return ResponseEntity.ok(Map.of("id", user.getId(), "message", "Utilisateur créé"));
    }

    @PatchMapping("/{id}/toggle-actif")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> toggleActif(@PathVariable Integer id) {
        userService.toggleActif(id);
        return ResponseEntity.ok(Map.of("message", "Statut mis à jour"));
    }

    @PatchMapping("/{id}/changer-mdp")
    public ResponseEntity<Map<String, String>> changerMotDePasse(
            @PathVariable Integer id,
            @RequestBody Map<String, String> body,
            Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        // Only the user themselves or an admin can change password
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(id)) {
            throw new AccessDeniedException("Vous ne pouvez modifier que votre propre mot de passe.");
        }
        userService.changerMotDePasse(id, body.get("ancienMdp"), body.get("nouveauMdp"));
        return ResponseEntity.ok(Map.of("message", "Mot de passe mis à jour"));
    }
}
