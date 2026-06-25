package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Table(name = "technicien")
@PrimaryKeyJoinColumn(name = "id")
@Getter
@Setter
@NoArgsConstructor
@EqualsAndHashCode(callSuper = true)
@ToString(callSuper = true)
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Technicien extends User {

    @JsonIgnore
    @OneToMany(mappedBy = "technicien", fetch = FetchType.LAZY)
    private List<Panne> pannes;

    @JsonIgnore
    @OneToMany(mappedBy = "technicien", fetch = FetchType.LAZY)
    private List<Maintenance> maintenances;

    @JsonIgnore
    @OneToMany(mappedBy = "technicien", fetch = FetchType.LAZY)
    private List<Avis> avis;
}
