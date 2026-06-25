package com.parcinfo.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "dtype", discriminatorType = DiscriminatorType.STRING)
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(nullable = false, length = 100)
    private String prenom;

    @Column(unique = true, nullable = false, length = 150)
    private String email;

    @JsonIgnore
    @Column(name = "motdepasse", nullable = false, length = 255)
    private String motDePasse;

    @Column(length = 100)
    private String departement;

    @Column(nullable = false)
    private Boolean actif = true;

    @Column(name = "datecreation", updatable = false)
    private LocalDateTime dateCreation = LocalDateTime.now();

    @Transient
    @JsonProperty("role")
    public String getRole() {
        if (this instanceof Admin)      return "ADMIN";
        if (this instanceof Technicien) return "TECHNICIEN";
        if (this instanceof Employe)    return "EMPLOYE";
        return "USER";
    }

    @Transient
    public String getFullName() {
        return prenom + " " + nom;
    }
}