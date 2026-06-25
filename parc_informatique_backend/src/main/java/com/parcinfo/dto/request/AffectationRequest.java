package com.parcinfo.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDate;

@Data
public class AffectationRequest {

    @NotNull(message = "L'employé est obligatoire")
    private Integer employeId;

    @NotNull(message = "Le matériel est obligatoire")
    private Integer materielId;

    @NotNull(message = "La date de début est obligatoire")
    private LocalDate dateDebut;

    @NotNull(message = "La date de retour prévue est obligatoire")
    private LocalDate dateRetourPrevue;

    private String commentaire;
}
