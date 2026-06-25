package com.parcinfo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DemandeMaterielRequest {

    @NotBlank(message = "La description est obligatoire")
    private String description;

    @NotBlank(message = "Le type de matériel est obligatoire")
    private String typeMateriel;

    @NotNull(message = "L'employé est obligatoire")
    private Integer employeId;
}
