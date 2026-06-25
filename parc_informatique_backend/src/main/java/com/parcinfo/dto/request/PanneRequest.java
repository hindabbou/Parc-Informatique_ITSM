package com.parcinfo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class PanneRequest {

    @NotBlank(message = "La description est obligatoire")
    @jakarta.validation.constraints.Size(min = 10, max = 2000,
        message = "La description doit contenir entre 10 et 2000 caractères")
    private String description;

    @NotBlank(message = "La priorité est obligatoire")
    @Pattern(regexp = "BASSE|NORMALE|HAUTE|CRITIQUE",
             message = "Priorité invalide. Valeurs : BASSE, NORMALE, HAUTE, CRITIQUE")
    private String priorite;

    @NotNull(message = "L'employé est obligatoire")
    private Integer employeId;

    @NotNull(message = "Le matériel est obligatoire")
    private Integer materielId;
}
