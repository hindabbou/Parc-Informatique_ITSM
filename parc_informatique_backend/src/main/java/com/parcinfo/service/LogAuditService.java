package com.parcinfo.service;

import com.parcinfo.entity.*;
import com.parcinfo.repository.LogAuditRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LogAuditService {

    private final LogAuditRepository logAuditRepository;

    public void log(String action, String entite, User user, HttpServletRequest request) {
        LogAudit log = new LogAudit();
        log.setAction(action);
        log.setEntite(entite);
        log.setUser(user);
        log.setIpAdress(
            request != null ? request.getRemoteAddr() : "system"
        );
        logAuditRepository.save(log);
    }

    public void log(String action, String entite) {
        LogAudit log = new LogAudit();
        log.setAction(action);
        log.setEntite(entite);
        log.setIpAdress("system-scheduler");
        logAuditRepository.save(log);
    }

    // Paginated — default 50 per page, max 200
    public Page<LogAudit> findRecents(int page, int size) {
        int safeSize = Math.min(size, 200);
        return logAuditRepository.findAllByOrderByDateActionDesc(
            PageRequest.of(page, safeSize)
        );
    }

    // Legacy kept for backward compat (scheduler)
    public List<LogAudit> findRecents() {
        return logAuditRepository.findTop100ByOrderByDateActionDesc();
    }

    public List<LogAudit> findByUser(Integer userId) {
        return logAuditRepository.findByUserId(userId);
    }
}
