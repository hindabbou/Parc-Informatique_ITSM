package com.parcinfo.service;

import com.parcinfo.dto.request.PanneRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("PanneService — Tests unitaires")
class PanneServiceTest {

    @Mock PanneRepository        panneRepository;
    @Mock MaterielRepository     materielRepository;
    @Mock EmployeRepository      employeRepository;
    @Mock TechnicienRepository   technicienRepository;
    @Mock UserRepository         userRepository;
    @Mock AffectationRepository  affectationRepository;
    @Mock NotificationService    notificationService;

    @InjectMocks PanneService panneService;

    private Employe  employe;
    private Materiel materiel;

    @BeforeEach
    void setUp() {
        employe = new Employe();
        employe.setId(10);
        employe.setNom("Dupont");
        employe.setPrenom("Jean");

        materiel = new Materiel();
        materiel.setId(5);
        materiel.setNom("PC Bureau 01");
        materiel.setEtat("DISPONIBLE");
    }

    @Test
    @DisplayName("Déclaration de panne réussie")
    void declarer_panne_success() {
        PanneRequest req = new PanneRequest();
        req.setEmployeId(10);
        req.setMaterielId(5);
        req.setDescription("Écran noir au démarrage");
        req.setPriorite("HAUTE");

        when(employeRepository.findById(10)).thenReturn(Optional.of(employe));
        when(materielRepository.findById(5)).thenReturn(Optional.of(materiel));
        when(userRepository.findAll()).thenReturn(java.util.List.of());

        Panne savedPanne = new Panne();
        savedPanne.setId(1);
        savedPanne.setStatut("EN_ATTENTE");
        when(panneRepository.save(any(Panne.class))).thenReturn(savedPanne);

        Panne result = panneService.declarer(req);

        assertThat(result.getStatut()).isEqualTo("EN_ATTENTE");
        assertThat(materiel.getEtat()).isEqualTo("EN_PANNE");
        verify(materielRepository).save(materiel);
    }

    @Test
    @DisplayName("Déclaration refusée si matériel déjà en panne")
    void declarer_fails_when_already_en_panne() {
        materiel.setEtat("EN_PANNE");

        PanneRequest req = new PanneRequest();
        req.setEmployeId(10);
        req.setMaterielId(5);
        req.setDescription("Problème réseau");
        req.setPriorite("NORMALE");

        when(employeRepository.findById(10)).thenReturn(Optional.of(employe));
        when(materielRepository.findById(5)).thenReturn(Optional.of(materiel));

        assertThatThrownBy(() -> panneService.declarer(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà signalé en panne");
    }

    @Test
    @DisplayName("Résolution remet matériel DISPONIBLE si aucune affectation active")
    void resoudre_restores_materiel_disponible_when_no_affectation() {
        Panne panne = new Panne();
        panne.setId(1);
        panne.setStatut("EN_COURS");
        panne.setMateriel(materiel);
        panne.setEmploye(employe);

        when(panneRepository.findById(1)).thenReturn(Optional.of(panne));
        when(affectationRepository.existsAffectationActive(5)).thenReturn(false);
        when(panneRepository.save(any(Panne.class))).thenReturn(panne);

        panneService.resoudre(1);

        assertThat(materiel.getEtat()).isEqualTo("DISPONIBLE");
    }

    @Test
    @DisplayName("Résolution remet matériel AFFECTE si affectation active existe")
    void resoudre_restores_materiel_affecte_when_active_affectation() {
        Panne panne = new Panne();
        panne.setId(2);
        panne.setStatut("EN_COURS");
        panne.setMateriel(materiel);

        when(panneRepository.findById(2)).thenReturn(Optional.of(panne));
        when(affectationRepository.existsAffectationActive(5)).thenReturn(true);
        when(panneRepository.save(any(Panne.class))).thenReturn(panne);

        panneService.resoudre(2);

        assertThat(materiel.getEtat()).isEqualTo("AFFECTE");
    }

    @Test
    @DisplayName("Résolution refusée si panne déjà résolue")
    void resoudre_fails_if_already_resolved() {
        Panne panne = new Panne();
        panne.setId(3);
        panne.setStatut("RESOLUE");
        panne.setMateriel(materiel);

        when(panneRepository.findById(3)).thenReturn(Optional.of(panne));

        assertThatThrownBy(() -> panneService.resoudre(3))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà résolue");
    }
}
