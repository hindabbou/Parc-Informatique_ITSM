package com.parcinfo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TraiterDemandeRequest {

    @NotBlank(message = "Le statut est obligatoire")
    private String statut; // ACCEPTEE | REFUSEE

    // Obligatoire uniquement si REFUSEE — vérifié dans le service
    private String commentaireAdmin;

    @NotNull(message = "L'admin est obligatoire")
    private Integer adminId;
}
