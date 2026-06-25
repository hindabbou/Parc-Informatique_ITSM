package com.parcinfo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.time.LocalDate;

@Data
public class MaterielRequest {

    @NotBlank(message = "Le nom est obligatoire")
    private String nom;

    private String type;

    private String numeroSerie;

    private String marque;

    private String modele;

    private LocalDate dateAchat;

    @Positive(message = "Le prix doit être positif")
    private Double prixAchat;

    private String localisation;
}
