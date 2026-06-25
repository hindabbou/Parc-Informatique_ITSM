package com.parcinfo.service;

import com.parcinfo.dto.request.TraiterDemandeRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("DemandeMaterielService — Tests métier")
class DemandeMaterielServiceTest {

    @Mock DemandeMaterielRepository demandeRepository;
    @Mock EmployeRepository          employeRepository;
    @Mock AdminRepository            adminRepository;
    @Mock UserRepository             userRepository;
    @Mock MaterielRepository         materielRepository;
    @Mock AffectationRepository      affectationRepository;
    @Mock NotificationService        notificationService;

    @InjectMocks DemandeMaterielService demandeService;

    private DemandeMateriel demande;
    private Admin           admin;

    @BeforeEach
    void setUp() {
        Employe employe = new Employe();
        employe.setId(1);
        employe.setNom("Martin");
        employe.setPrenom("Alice");

        demande = new DemandeMateriel();
        demande.setId(10);
        demande.setStatut("EN_ATTENTE");
        demande.setTypeMateriel("Laptop");
        demande.setEmploye(employe);

        admin = new Admin();
        admin.setId(2);
        admin.setNom("Admin");
        admin.setPrenom("Chef");
    }

    @Test
    @DisplayName("Refus sans commentaire lève une exception")
    void traiter_refuse_without_comment_throws() {
        TraiterDemandeRequest req = new TraiterDemandeRequest();
        req.setStatut("REFUSEE");
        req.setCommentaireAdmin(null);
        req.setAdminId(2);

        when(demandeRepository.findById(10)).thenReturn(Optional.of(demande));

        assertThatThrownBy(() -> demandeService.traiter(10, req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("motif de refus");
    }

    @Test
    @DisplayName("Refus avec commentaire fonctionne correctement")
    void traiter_refuse_with_comment_succeeds() {
        TraiterDemandeRequest req = new TraiterDemandeRequest();
        req.setStatut("REFUSEE");
        req.setCommentaireAdmin("Budget insuffisant ce trimestre");
        req.setAdminId(2);

        when(demandeRepository.findById(10)).thenReturn(Optional.of(demande));
        when(adminRepository.findById(2)).thenReturn(Optional.of(admin));
        when(demandeRepository.save(any())).thenReturn(demande);

        DemandeMateriel result = demandeService.traiter(10, req);

        assertThat(result.getStatut()).isEqualTo("REFUSEE");
        verify(notificationService).envoyer(any(), anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Acceptation réussie notifie l'employé")
    void traiter_acceptee_notifies_employe() {
        TraiterDemandeRequest req = new TraiterDemandeRequest();
        req.setStatut("ACCEPTEE");
        req.setCommentaireAdmin("Approuvé");
        req.setAdminId(2);

        when(demandeRepository.findById(10)).thenReturn(Optional.of(demande));
        when(adminRepository.findById(2)).thenReturn(Optional.of(admin));
        when(demandeRepository.save(any())).thenReturn(demande);
        // aucun matériel disponible → notification "non disponible" seulement
        when(materielRepository.findByTypeIgnoreCaseAndEtat(anyString(), anyString()))
            .thenReturn(List.of());

        demandeService.traiter(10, req);

        verify(notificationService, atLeast(1)).envoyer(any(), anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Traitement d'une demande déjà traitée lève une exception")
    void traiter_already_processed_throws() {
        demande.setStatut("ACCEPTEE");

        TraiterDemandeRequest req = new TraiterDemandeRequest();
        req.setStatut("REFUSEE");
        req.setCommentaireAdmin("Trop tard");
        req.setAdminId(2);

        when(demandeRepository.findById(10)).thenReturn(Optional.of(demande));

        assertThatThrownBy(() -> demandeService.traiter(10, req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà été traitée");
    }
}
