package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Maintenance {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(length = 100)
    private String type; // CORRECTIVE | PREVENTIVE

    @Column(columnDefinition = "TEXT")
    private String description;

    private LocalDateTime datePlanifiee;
    private LocalDateTime dateRealisee;

    private Double cout;

    @Column(columnDefinition = "TEXT")
    private String resultat;

    // PLANIFIEE → EN_COURS → TERMINEE
    @Column(length = 50)
    private String statut = "PLANIFIEE";

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "panne_id")
    private Panne panne;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "technicien_id")
    private Technicien technicien;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "materiel_id")
    private Materiel materiel;
}
