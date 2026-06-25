package com.parcinfo.service;

import com.parcinfo.entity.*;
import com.parcinfo.repository.NotificationRepository;
import com.parcinfo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Transactional
    public void envoyer(User destinataire, String titre, String message, String type) {
        Notification n = new Notification();
        n.setUser(destinataire);
        n.setTitre(titre);
        n.setMessage(message);
        n.setType(type);
        n.setLue(false);
        notificationRepository.save(n);
    }

    // Paginated — default 30 per page
    public Page<Notification> findByUser(Integer userId, int page, int size) {
        return notificationRepository.findByUserIdOrderByDateEnvoiDesc(
            userId, PageRequest.of(page, Math.min(size, 100))
        );
    }

    public long countNonLues(Integer userId) {
        return notificationRepository.countByUserIdAndLueFalse(userId);
    }

    @Transactional
    public void marquerLue(Integer notifId, String emailUtilisateur) {
        Notification n = notificationRepository.findById(notifId)
                .orElseThrow(() -> new RuntimeException("Notification introuvable : " + notifId));
        User currentUser = userRepository.findByEmail(emailUtilisateur)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));
        if (!(currentUser instanceof Admin) && !n.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Accès refusé à cette notification");
        }
        n.setLue(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void marquerToutesLues(Integer userId) {
        List<Notification> nonLues = notificationRepository.findByUserIdAndLueFalse(userId);
        nonLues.forEach(n -> n.setLue(true));
        notificationRepository.saveAll(nonLues);
    }
}
