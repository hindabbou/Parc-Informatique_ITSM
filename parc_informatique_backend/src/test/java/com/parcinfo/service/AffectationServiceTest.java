package com.parcinfo.service;

import com.parcinfo.dto.request.AffectationRequest;
import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AffectationService — Tests unitaires")
class AffectationServiceTest {

    @Mock AffectationRepository affectationRepository;
    @Mock MaterielRepository    materielRepository;
    @Mock EmployeRepository     employeRepository;
    @Mock NotificationService   notificationService;

    @InjectMocks AffectationService affectationService;

    private Employe  employe;
    private Materiel materiel;

    @BeforeEach
    void setUp() {
        employe = new Employe();
        employe.setId(10);
        employe.setNom("Dupont");
        employe.setPrenom("Jean");
        employe.setEmail("jean@test.com");

        materiel = new Materiel();
        materiel.setId(5);
        materiel.setNom("Laptop Pro");
        materiel.setType("LAPTOP");
        materiel.setEtat("DISPONIBLE");
    }

    private AffectationRequest buildRequest() {
        AffectationRequest req = new AffectationRequest();
        req.setEmployeId(10);
        req.setMaterielId(5);
        req.setDateDebut(LocalDate.now());
        req.setDateRetourPrevue(LocalDate.now().plusDays(30));
        return req;
    }

    @Test
    @DisplayName("affecter() crée une affectation valide")
    void affecter_ok() {
        when(affectationRepository.existsAffectationActive(5)).thenReturn(false);
        when(employeRepository.findById(10)).thenReturn(Optional.of(employe));
        when(materielRepository.findById(5)).thenReturn(Optional.of(materiel));
        when(affectationRepository.save(any())).thenAnswer(inv -> {
            Affectation a = inv.getArgument(0);
            a.setId(1);
            return a;
        });

        Affectation result = affectationService.affecter(buildRequest());

        assertThat(result.getStatut()).isEqualTo("ACTIVE");
        assertThat(result.getDateRetourPrevue()).isEqualTo(LocalDate.now().plusDays(30));
        assertThat(materiel.getEtat()).isEqualTo("AFFECTE");
        verify(notificationService).envoyer(eq(employe), anyString(), anyString(), eq("AFFECTATION"));
    }

    @Test
    @DisplayName("affecter() refuse si le matériel est déjà affecté")
    void affecter_materielDejaAffecte() {
        when(affectationRepository.existsAffectationActive(5)).thenReturn(true);

        assertThatThrownBy(() -> affectationService.affecter(buildRequest()))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà affecté");

        verify(affectationRepository, never()).save(any());
    }

    @Test
    @DisplayName("affecter() refuse si dateRetourPrevue <= dateDebut")
    void affecter_dateRetourInvalide() {
        when(affectationRepository.existsAffectationActive(5)).thenReturn(false);
        AffectationRequest req = buildRequest();
        req.setDateRetourPrevue(req.getDateDebut()); // même jour = invalide

        assertThatThrownBy(() -> affectationService.affecter(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("postérieure");
    }

    @Test
    @DisplayName("restituer() termine l'affectation et libère le matériel")
    void restituer_ok() {
        Affectation aff = new Affectation();
        aff.setId(1);
        aff.setStatut("ACTIVE");
        aff.setMateriel(materiel);
        aff.setEmploye(employe);
        when(affectationRepository.findById(1)).thenReturn(Optional.of(aff));
        when(affectationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Affectation result = affectationService.restituer(1, null);

        assertThat(result.getStatut()).isEqualTo("TERMINEE");
        assertThat(result.getDateFin()).isEqualTo(LocalDate.now());
        assertThat(materiel.getEtat()).isEqualTo("DISPONIBLE");
    }

    @Test
    @DisplayName("restituer() refuse si déjà terminée")
    void restituer_dejaTerminee() {
        Affectation aff = new Affectation();
        aff.setId(2);
        aff.setStatut("TERMINEE");
        aff.setMateriel(materiel);
        when(affectationRepository.findById(2)).thenReturn(Optional.of(aff));

        assertThatThrownBy(() -> affectationService.restituer(2, null))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("déjà terminée");
    }

    @Test
    @DisplayName("getStatutRetour() retourne EN_RETARD si date dépassée")
    void statutRetour_enRetard() {
        Affectation aff = new Affectation();
        aff.setStatut("ACTIVE");
        aff.setDateRetourPrevue(LocalDate.now().minusDays(3));

        assertThat(aff.getStatutRetour()).isEqualTo("EN_RETARD");
    }

    @Test
    @DisplayName("getStatutRetour() retourne BIENTOT_A_RESTITUER si dans 7 jours")
    void statutRetour_bientot() {
        Affectation aff = new Affectation();
        aff.setStatut("ACTIVE");
        aff.setDateRetourPrevue(LocalDate.now().plusDays(5));

        assertThat(aff.getStatutRetour()).isEqualTo("BIENTOT_A_RESTITUER");
    }

    @Test
    @DisplayName("getStatutRetour() retourne NORMAL si date lointaine")
    void statutRetour_normal() {
        Affectation aff = new Affectation();
        aff.setStatut("ACTIVE");
        aff.setDateRetourPrevue(LocalDate.now().plusDays(30));

        assertThat(aff.getStatutRetour()).isEqualTo("NORMAL");
    }

    @Test
    @DisplayName("getStatutRetour() retourne RESTITUEE si statut TERMINEE")
    void statutRetour_restituee() {
        Affectation aff = new Affectation();
        aff.setStatut("TERMINEE");

        assertThat(aff.getStatutRetour()).isEqualTo("RESTITUEE");
    }

    @Test
    @DisplayName("findEnRetard() et findARestituer() délèguent au repository")
    void findEnRetard_etARestituer() {
        when(affectationRepository.findEnRetard(any())).thenReturn(List.of());
        when(affectationRepository.findARestituerAvant(any(), any())).thenReturn(List.of());

        assertThat(affectationService.findEnRetard()).isEmpty();
        assertThat(affectationService.findARestituer()).isEmpty();
    }
}
