package com.parcinfo.controller;

import com.parcinfo.entity.Admin;
import com.parcinfo.entity.Notification;
import com.parcinfo.entity.User;
import com.parcinfo.service.NotificationService;
import com.parcinfo.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;
    private final UserService userService;

    @GetMapping("/user/{userId}")
    public ResponseEntity<Page<Notification>> findByUser(
            @PathVariable Integer userId,
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "30") int size,
            Authentication auth) {
        checkOwnerOrAdmin(userId, auth);
        return ResponseEntity.ok(notificationService.findByUser(userId, page, size));
    }

    @GetMapping("/user/{userId}/count")
    public ResponseEntity<Map<String, Long>> countNonLues(
            @PathVariable Integer userId, Authentication auth) {
        checkOwnerOrAdmin(userId, auth);
        return ResponseEntity.ok(Map.of("nonLues", notificationService.countNonLues(userId)));
    }

    @PatchMapping("/{id}/lue")
    public ResponseEntity<Map<String, String>> marquerLue(
            @PathVariable Integer id, Authentication auth) {
        notificationService.marquerLue(id, auth.getName());
        return ResponseEntity.ok(Map.of("message", "Notification marquée comme lue"));
    }

    @PatchMapping("/user/{userId}/tout-lire")
    public ResponseEntity<Map<String, String>> marquerToutesLues(
            @PathVariable Integer userId, Authentication auth) {
        checkOwnerOrAdmin(userId, auth);
        notificationService.marquerToutesLues(userId);
        return ResponseEntity.ok(Map.of("message", "Toutes les notifications marquées comme lues"));
    }

    private void checkOwnerOrAdmin(Integer userId, Authentication auth) {
        User currentUser = userService.findByEmail(auth.getName());
        if (!(currentUser instanceof Admin) && !currentUser.getId().equals(userId)) {
            throw new AccessDeniedException("Accès refusé");
        }
    }
}
