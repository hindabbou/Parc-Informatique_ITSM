package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.util.List;

@Entity
@Table(name = "materiel")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@ToString(exclude = {"affectations", "pannes", "maintenances", "analyseIA"})
@EqualsAndHashCode(of = "id")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Materiel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(length = 100)
    private String type;

    @Column(unique = true, length = 100)
    private String numeroSerie;

    @Column(length = 100)
    private String marque;

    @Column(length = 100)
    private String modele;

    private LocalDate dateAchat;
    private Double prixAchat;

    @Column(length = 50)
    private String etat = "DISPONIBLE";

    @Column(length = 150)
    private String localisation;

    @Column(length = 255)
    private String qrCode;

    @Column(nullable = false)
    private Integer scoreRisque = 0;

    @JsonIgnore
    @OneToMany(mappedBy = "materiel", fetch = FetchType.LAZY)
    private List<Affectation> affectations;

    @JsonIgnore
    @OneToMany(mappedBy = "materiel", fetch = FetchType.LAZY)
    private List<Panne> pannes;

    @JsonIgnore
    @OneToMany(mappedBy = "materiel", fetch = FetchType.LAZY)
    private List<Maintenance> maintenances;

    @JsonIgnore
    @OneToOne(mappedBy = "materiel", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private AnalyseIA analyseIA;
}
