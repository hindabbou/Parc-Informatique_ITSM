package com.parcinfo.repository;

import com.parcinfo.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    // Paginated — for large notification lists
    Page<Notification> findByUserIdOrderByDateEnvoiDesc(Integer userId, Pageable pageable);

    // Non-paginated kept for unread badge count
    List<Notification> findByUserIdAndLueFalse(Integer userId);

    long countByUserIdAndLueFalse(Integer userId);
}
