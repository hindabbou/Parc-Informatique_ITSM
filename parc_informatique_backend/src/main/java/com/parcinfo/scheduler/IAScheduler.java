package com.parcinfo.scheduler;

import com.parcinfo.repository.MaterielRepository;
import com.parcinfo.service.IAClientService;
import com.parcinfo.service.LogAuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Component
@RequiredArgsConstructor
public class IAScheduler {

    private final MaterielRepository materielRepository;
    private final IAClientService iaClientService;
    private final LogAuditService logAuditService;

    /**
     * Nightly full park analysis — runs every day at 02:00 AM.
     * Analyses every active materiel and updates their risk scores.
     */
    @Scheduled(cron = "0 0 2 * * *")
    public void analyserParcComplet() {
        log.info("[Scheduler IA] Démarrage de l'analyse nocturne — {}", LocalDateTime.now());

        // Check IA availability before starting
        if (!iaClientService.isIADisponible()) {
            log.warn("[Scheduler IA] Module IA indisponible — analyse annulée.");
            logAuditService.log("ANALYSE_IA_ECHOUEE", "analyse_ia");
            return;
        }

        var materiels = materielRepository.findAllActifs();
        log.info("[Scheduler IA] {} matériel(s) à analyser.", materiels.size());

        AtomicInteger succes = new AtomicInteger(0);
        AtomicInteger echecs = new AtomicInteger(0);

        materiels.forEach(materiel -> {
            try {
                iaClientService.analyserMateriel(materiel);
                succes.incrementAndGet();
            } catch (Exception e) {
                log.error("[Scheduler IA] Erreur matériel id={} : {}", materiel.getId(), e.getMessage());
                echecs.incrementAndGet();
            }
        });

        log.info("[Scheduler IA] Analyse terminée — succès: {}, échecs: {}",
            succes.get(), echecs.get());

        logAuditService.log(
            "ANALYSE_IA_COMPLETE — " + succes.get() + "/" + materiels.size(),
            "analyse_ia"
        );
    }

    /**
     * Weekly IA model retraining — runs every Monday at 03:00 AM.
     */
    @Scheduled(cron = "0 0 3 * * MON")
    public void reentainerModele() {
        log.info("[Scheduler IA] Réentraînement hebdomadaire du modèle ML — {}", LocalDateTime.now());

        if (!iaClientService.isIADisponible()) {
            log.warn("[Scheduler IA] Module IA indisponible — réentraînement annulé.");
            return;
        }

        try {
            var result = iaClientService.entrainerModele();
            log.info("[Scheduler IA] Réentraînement terminé : {}", result);
            logAuditService.log("REENTAINEMENT_ML : " + result.get("accuracy") + "%", "analyse_ia");
        } catch (Exception e) {
            log.error("[Scheduler IA] Erreur réentraînement : {}", e.getMessage());
        }
    }
}
