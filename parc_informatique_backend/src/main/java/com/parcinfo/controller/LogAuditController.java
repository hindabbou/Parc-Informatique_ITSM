package com.parcinfo.controller;

import com.parcinfo.entity.LogAudit;
import com.parcinfo.service.LogAuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/logs")
@RequiredArgsConstructor
public class LogAuditController {

    private final LogAuditService logAuditService;

    // Paginated endpoint — ?page=0&size=50
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<LogAudit>> findRecents(
            @RequestParam(defaultValue = "0")  int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(logAuditService.findRecents(page, size));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<LogAudit>> findByUser(@PathVariable Integer userId) {
        return ResponseEntity.ok(logAuditService.findByUser(userId));
    }
}
