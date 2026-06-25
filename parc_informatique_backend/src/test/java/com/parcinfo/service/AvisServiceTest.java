package com.parcinfo.service;

import com.parcinfo.dto.request.AvisRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AvisService — Tests unitaires")
class AvisServiceTest {

    @Mock AvisRepository       avisRepository;
    @Mock PanneRepository      panneRepository;
    @Mock EmployeRepository    employeRepository;
    @Mock TechnicienRepository technicienRepository;

    @InjectMocks AvisService avisService;

    private Employe    employe;
    private Technicien technicien;
    private Panne      panneResolue;

    @BeforeEach
    void setUp() {
        employe = new Employe();
        employe.setId(10);
        employe.setNom("Dupont"); employe.setPrenom("Jean");

        technicien = new Technicien();
        technicien.setId(20);
        technicien.setNom("Martin"); technicien.setPrenom("Paul");

        panneResolue = new Panne();
        panneResolue.setId(1);
        panneResolue.setStatut("RESOLUE");
        panneResolue.setEmploye(employe);
        panneResolue.setTechnicien(technicien);
        panneResolue.setDescription("Écran noir");
    }

    @Test
    @DisplayName("Création avis réussie — panne résolue, pas de doublon")
    void creer_avis_success() {
        AvisRequest req = new AvisRequest(1, 5, "Excellent travail !");
        when(panneRepository.findById(1)).thenReturn(Optional.of(panneResolue));
        when(avisRepository.existsByEmployeIdAndPanneId(10, 1)).thenReturn(false);
        when(employeRepository.findById(10)).thenReturn(Optional.of(employe));

        Avis saved = new Avis();
        saved.setId(1); saved.setNote(5);
        when(avisRepository.save(any(Avis.class))).thenReturn(saved);

        Avis result = avisService.creer(req, 10);

        assertThat(result.getNote()).isEqualTo(5);
        verify(avisRepository).save(any(Avis.class));
    }

    @Test
    @DisplayName("Refus si panne non résolue")
    void creer_avis_panne_non_resolue() {
        panneResolue.setStatut("EN_COURS");
        AvisRequest req = new AvisRequest(1, 4, null);
        when(panneRepository.findById(1)).thenReturn(Optional.of(panneResolue));

        assertThatThrownBy(() -> avisService.creer(req, 10))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("n'est pas encore résolue");
    }

    @Test
    @DisplayName("Refus doublon — même employé, même panne")
    void creer_avis_doublon_refuse() {
        AvisRequest req = new AvisRequest(1, 3, null);
        when(panneRepository.findById(1)).thenReturn(Optional.of(panneResolue));
        when(avisRepository.existsByEmployeIdAndPanneId(10, 1)).thenReturn(true);

        assertThatThrownBy(() -> avisService.creer(req, 10))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà noté");
    }

    @Test
    @DisplayName("Calcul moyenne technicien")
    void stats_technicien_moyenne() {
        when(technicienRepository.findById(20)).thenReturn(Optional.of(technicien));
        when(avisRepository.findByTechnicienId(20)).thenReturn(java.util.List.of());
        when(avisRepository.avgNoteByTechnicienId(20)).thenReturn(4.5);
        when(avisRepository.countByTechnicienId(20)).thenReturn(10L);

        var stats = avisService.statsTechnicien(20);

        assertThat(stats.get("moyenne")).isEqualTo(4.5);
        assertThat(stats.get("nbAvis")).isEqualTo(10L);
        assertThat(stats.get("technicienNom")).isEqualTo("Paul Martin");
    }

    @Test
    @DisplayName("Refus modification avis d'un autre employé")
    void modifier_avis_acces_refuse() {
        Avis avis = new Avis();
        avis.setId(1);
        avis.setEmploye(employe); // employeId = 10

        when(avisRepository.findById(1)).thenReturn(Optional.of(avis));

        assertThatThrownBy(() -> avisService.modifier(1, new AvisRequest(1, 2, null), 99))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("propres avis");
    }
}
