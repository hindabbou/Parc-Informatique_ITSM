package com.parcinfo.service;

import com.parcinfo.dto.request.MaterielRequest;
import com.parcinfo.entity.Materiel;
import com.parcinfo.repository.AffectationRepository;
import com.parcinfo.repository.MaterielRepository;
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
@DisplayName("MaterielService — Tests unitaires")
class MaterielServiceTest {

    @Mock MaterielRepository    materielRepository;
    @Mock AffectationRepository affectationRepository;

    @InjectMocks MaterielService materielService;

    @Test
    @DisplayName("Création réussie génère un QR code automatiquement")
    void creer_generates_qr_code() {
        MaterielRequest req = new MaterielRequest();
        req.setNom("Laptop Dell");
        req.setType("laptop");
        req.setNumeroSerie("SN-001");

        when(materielRepository.existsByNumeroSerie("SN-001")).thenReturn(false);
        when(materielRepository.save(any(Materiel.class))).thenAnswer(inv -> {
            Materiel m = inv.getArgument(0);
            m.setId(1);
            return m;
        });

        Materiel result = materielService.creer(req);

        assertThat(result.getQrCode()).startsWith("QR-");
        assertThat(result.getEtat()).isEqualTo("DISPONIBLE");
        assertThat(result.getScoreRisque()).isEqualTo(0);
    }

    @Test
    @DisplayName("Création échoue si numéro de série déjà utilisé")
    void creer_fails_on_duplicate_serial() {
        MaterielRequest req = new MaterielRequest();
        req.setNom("PC Bureau");
        req.setNumeroSerie("SN-DUP");

        when(materielRepository.existsByNumeroSerie("SN-DUP")).thenReturn(true);

        assertThatThrownBy(() -> materielService.creer(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("Numéro de série déjà utilisé");
    }

    @Test
    @DisplayName("Suppression refusée si matériel affecté")
    void supprimer_fails_when_affecte() {
        Materiel m = new Materiel();
        m.setId(1);
        m.setNom("Serveur A");
        m.setEtat("AFFECTE");

        when(materielRepository.findById(1)).thenReturn(Optional.of(m));
        when(affectationRepository.existsAffectationActive(1)).thenReturn(true);

        assertThatThrownBy(() -> materielService.supprimer(1))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("actuellement affecté");
    }

    @Test
    @DisplayName("Suppression réussie si matériel disponible")
    void supprimer_succeeds_when_disponible() {
        Materiel m = new Materiel();
        m.setId(2);
        m.setNom("Imprimante B");
        m.setEtat("DISPONIBLE");

        when(materielRepository.findById(2)).thenReturn(Optional.of(m));
        when(affectationRepository.existsAffectationActive(2)).thenReturn(false);

        assertThatCode(() -> materielService.supprimer(2)).doesNotThrowAnyException();
        verify(materielRepository).delete(m);
    }
}
