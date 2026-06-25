package com.parcinfo.service;

import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class IAClientService {

    private final WebClient.Builder webClientBuilder;
    private final MaterielRepository materielRepository;
    private final MaintenanceRepository maintenanceRepository;
    private final PanneRepository panneRepository;
    private final AnalyseIARepository analyseIARepository;
    private final NotificationService notificationService;
    private final UserRepository userRepository;

    @Value("${ia.module.url}")
    private String iaUrl;

    @Value("${ia.module.enabled:true}")
    private boolean iaEnabled;

    @Value("${ia.module.timeout.connect:5}")
    private int connectTimeout;

    @Value("${ia.module.timeout.read:30}")
    private int readTimeout;

    @Value("${ia.module.api-key:ia-secret-key-change-in-production}")
    private String iaApiKey;

    /**
     * Analyse a single materiel via the Python IA module.
     * Saves results to analyse_ia table and updates scoreRisque on materiel.
     * Falls back gracefully if IA module is unreachable.
     */
    public Map<String, Object> analyserMateriel(Materiel materiel) {
        if (!iaEnabled) {
            log.info("[IA] Module IA désactivé dans la config.");
            return buildFallbackResponse("Module IA désactivé");
        }

        try {
            Map<String, Object> payload = buildPayload(materiel);

            @SuppressWarnings("unchecked")
            Map<String, Object> result = webClientBuilder.build()
                    .post()
                    .uri(iaUrl + "/analyse")
                    .header("X-IA-API-Key", iaApiKey)
                    .bodyValue(payload)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(readTimeout))
                    .block();

            if (result != null) {
                persistResult(materiel, result);
                checkAndNotifyCritique(materiel, result);
            }

            return result != null ? result : buildFallbackResponse("Réponse vide du module IA");

        } catch (WebClientRequestException e) {
            log.warn("[IA] Module IA inaccessible pour matériel {} : {}", materiel.getId(), e.getMessage());
            return buildFallbackResponse("Module IA inaccessible");
        } catch (Exception e) {
            log.error("[IA] Erreur lors de l'analyse du matériel {} : {}", materiel.getId(), e.getMessage());
            return buildFallbackResponse("Erreur: " + e.getMessage());
        }
    }

    /**
     * Check if the Python IA module is reachable.
     */
    public boolean isIADisponible() {
        try {
            webClientBuilder.build()
                    .get()
                    .uri(iaUrl + "/health")
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(connectTimeout))
                    .block();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Trigger training of ML models from Spring Boot.
     * Called manually by admin or after enough data is accumulated.
     */
    public Map<String, Object> entrainerModele() {
        try {
            // Build training dataset from all materiels
            var donnees = materielRepository.findAllActifs().stream()
                    .map(this::buildPayload)
                    .toList();

            @SuppressWarnings("unchecked")
            Map<String, Object> result = webClientBuilder.build()
                    .post()
                    .uri(iaUrl + "/entrainer")
                    .header("X-IA-API-Key", iaApiKey)
                    .bodyValue(donnees)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(120))
                    .block();

            log.info("[IA] Entraînement terminé : {}", result);
            return result != null ? result : Map.of("status", "erreur");

        } catch (Exception e) {
            log.error("[IA] Erreur entraînement : {}", e.getMessage());
            return Map.of("status", "erreur", "message", e.getMessage());
        }
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Map<String, Object> buildPayload(Materiel m) {
        long ageJours = 0;
        if (m.getDateAchat() != null) {
            ageJours = ChronoUnit.DAYS.between(m.getDateAchat(), LocalDate.now());
        }

        // Pannes in the last 6 months
        LocalDateTime sixMoisAvant = LocalDateTime.now().minusMonths(6);
        long nbPannes6Mois = panneRepository.countByMaterielIdSince(m.getId(), sixMoisAvant);

        // Average resolution time in days
        Double delaiMoyen = panneRepository.avgResolutionDaysByMaterielId(m.getId());

        // Total maintenance cost
        Double coutTotal = maintenanceRepository.sumCoutByMaterielId(m.getId());

        // Number of maintenances
        long nbMaintenances = maintenanceRepository.countByMaterielId(m.getId());

        Map<String, Object> payload = new HashMap<>();
        payload.put("materiel_id",       m.getId());
        payload.put("nom",               m.getNom() != null ? m.getNom() : "Matériel");
        payload.put("type",              m.getType() != null ? m.getType().toLowerCase() : "pc");
        payload.put("age_jours",         (int) ageJours);
        payload.put("nb_pannes_6mois",   (int) nbPannes6Mois);
        payload.put("cout_total",        coutTotal != null ? coutTotal : 0.0);
        payload.put("prix_achat",        m.getPrixAchat() != null ? m.getPrixAchat() : 0.0);
        payload.put("delai_moyen_jours", delaiMoyen != null ? delaiMoyen : 0.0);
        payload.put("nb_maintenances",   (int) nbMaintenances);

        // Derive niveau_reel from current scoreRisque for supervised retraining
        int score = m.getScoreRisque() != null ? m.getScoreRisque() : 0;
        String niveauReel = score >= 75 ? "critique" : score >= 50 ? "attention" : "sain";
        payload.put("niveau_reel", niveauReel);

        return payload;
    }

    @Transactional
    private void persistResult(Materiel materiel, Map<String, Object> result) {
        // Upsert: update existing record if present, otherwise create
        AnalyseIA analyse = analyseIARepository
            .findByMaterielIdOrderByDateAnalyseDesc(materiel.getId())
            .stream().findFirst().orElse(new AnalyseIA());

        Double scoreFinal = result.containsKey("score_final")
                ? ((Number) result.get("score_final")).doubleValue()
                : 0.0;

        analyse.setMateriel(materiel);
        analyse.setScoreRisque(scoreFinal);
        analyse.setRecommandation((String) result.getOrDefault("recommandation", ""));
        analyse.setDateAnalyse(LocalDateTime.now());

        // Extract nombre_pannes and cout_total if returned by IA
        if (result.containsKey("sous_scores")) {
            // Already stored at DB level — just for completeness
        }

        analyseIARepository.save(analyse);

        // Update scoreRisque on materiel table
        materiel.setScoreRisque(scoreFinal.intValue());
        materielRepository.save(materiel);

        log.info("[IA] Analyse sauvegardée : matériel {} → score {}", materiel.getId(), scoreFinal);
    }

    private void checkAndNotifyCritique(Materiel materiel, Map<String, Object> result) {
        String niveau = (String) result.getOrDefault("niveau", "sain");
        if ("critique".equals(niveau)) {
            Double score = ((Number) result.getOrDefault("score_final", 0)).doubleValue();
            String recommandation = (String) result.getOrDefault("recommandation", "");

            userRepository.findAll().stream()
                .filter(u -> u instanceof Admin)
                .forEach(admin -> notificationService.envoyer(
                    admin,
                    "⚠ Matériel critique détecté",
                    "Le matériel \"" + materiel.getNom() + "\" a un score de risque de " +
                    String.format("%.1f", score) + "/100. " + recommandation,
                    "ALERTE_IA"
                ));
        }
    }

    private Map<String, Object> buildFallbackResponse(String reason) {
        Map<String, Object> fallback = new HashMap<>();
        fallback.put("status",      "IA_INDISPONIBLE");
        fallback.put("message",     reason);
        fallback.put("score_final", 0);
        fallback.put("niveau",      "inconnu");
        return fallback;
    }
}
