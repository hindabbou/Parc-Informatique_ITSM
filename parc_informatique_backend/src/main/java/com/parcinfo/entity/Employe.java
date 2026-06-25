package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Table(name = "employe")
@PrimaryKeyJoinColumn(name = "id")
@Getter
@Setter
@NoArgsConstructor
@EqualsAndHashCode(callSuper = true)
@ToString(callSuper = true)
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Employe extends User {

    @Column(length = 100)
    private String poste;

    @JsonIgnore
    @OneToMany(mappedBy = "employe", fetch = FetchType.LAZY)
    private List<Affectation> affectations;

    @JsonIgnore
    @OneToMany(mappedBy = "employe", fetch = FetchType.LAZY)
    private List<Panne> pannes;

    @JsonIgnore
    @OneToMany(mappedBy = "employe", fetch = FetchType.LAZY)
    private List<DemandeMateriel> demandes;

    @JsonIgnore
    @OneToMany(mappedBy = "employe", fetch = FetchType.LAZY)
    private List<Avis> avis;
}
