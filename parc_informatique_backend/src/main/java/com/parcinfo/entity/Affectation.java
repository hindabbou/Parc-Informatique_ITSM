package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "affectation")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Affectation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employe_id", nullable = false)
    private Employe employe;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "materiel_id", nullable = false)
    private Materiel materiel;

    @Column(nullable = false)
    private LocalDate dateDebut;

    /** Date de retour planifiée (obligatoire à la création) */
    @Column(nullable = true)
    private LocalDate dateRetourPrevue;

    /** Date de retour effective (null tant qu'actif ; anciennement dateFin) */
    private LocalDate dateFin;

    @Column(length = 50)
    private String statut = "ACTIVE";

    @Column(columnDefinition = "TEXT")
    private String commentaire;

    /**
     * Statut de retour calculé à la volée (non persisté).
     * NORMAL | BIENTOT_A_RESTITUER | EN_RETARD | RESTITUEE
     */
    @Transient
    public String getStatutRetour() {
        if (!"ACTIVE".equals(statut)) return "RESTITUEE";
        if (dateRetourPrevue == null) return "NORMAL";
        LocalDate today = LocalDate.now();
        if (dateRetourPrevue.isBefore(today)) return "EN_RETARD";
        if (!dateRetourPrevue.isAfter(today.plusDays(7))) return "BIENTOT_A_RESTITUER";
        return "NORMAL";
    }
}
