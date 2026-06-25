package com.parcinfo.repository;

import com.parcinfo.entity.LogAudit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LogAuditRepository extends JpaRepository<LogAudit, Integer> {

    // Paginated — remplace findTop100 (trop rigide)
    Page<LogAudit> findAllByOrderByDateActionDesc(Pageable pageable);

    // Legacy kept for system calls without pagination context
    List<LogAudit> findTop100ByOrderByDateActionDesc();

    List<LogAudit> findByUserId(Integer userId);

    List<LogAudit> findByEntite(String entite);
}
