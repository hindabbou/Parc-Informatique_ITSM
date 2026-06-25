package com.parcinfo.scheduler;

import com.parcinfo.entity.Affectation;
import com.parcinfo.repository.AffectationRepository;
import com.parcinfo.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class AffectationScheduler {

    private final AffectationRepository affectationRepository;
    private final NotificationService notificationService;

    /** Tous les jours à 8h00 */
    @Scheduled(cron = "0 0 8 * * *")
    public void verifierDelaisRestitution() {
        LocalDate today = LocalDate.now();

        // Rappel J-7
        List<Affectation> dans7Jours = affectationRepository
                .findByDateRetourPrevue(today.plusDays(7));
        dans7Jours.forEach(a -> {
            final String nom = a.getMateriel().getNom();
            notificationService.envoyer(
                a.getEmploye(),
                "Rappel : restitution dans 7 jours",
                "Le matériel \"" + nom + "\" doit être restitué dans 7 jours (le "
                    + a.getDateRetourPrevue() + ").",
                "AFFECTATION"
            );
        });

        // Rappel J-0 (jour J)
        List<Affectation> aujourd_hui = affectationRepository
                .findByDateRetourPrevue(today);
        aujourd_hui.forEach(a -> {
            final String nom = a.getMateriel().getNom();
            notificationService.envoyer(
                a.getEmploye(),
                "Restitution prévue aujourd'hui",
                "Le matériel \"" + nom + "\" doit être restitué aujourd'hui.",
                "AFFECTATION"
            );
        });

        // Alerte retard (J+1 et au-delà)
        List<Affectation> enRetard = affectationRepository.findEnRetard(today);
        enRetard.forEach(a -> {
            final String nom = a.getMateriel().getNom();
            notificationService.envoyer(
                a.getEmploye(),
                "Retard de restitution",
                "Le délai de restitution du matériel \"" + nom
                    + "\" est dépassé depuis le " + a.getDateRetourPrevue() + ".",
                "AFFECTATION"
            );
        });

        log.info("Vérification délais restitution : J-7={}, J-0={}, retard={}",
            dans7Jours.size(), aujourd_hui.size(), enRetard.size());
    }
}
