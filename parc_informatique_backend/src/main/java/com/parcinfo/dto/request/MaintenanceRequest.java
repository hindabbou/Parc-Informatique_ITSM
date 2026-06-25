package com.parcinfo.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MaintenanceRequest {

    @NotNull(message = "Le type est obligatoire")
    private String type; // CORRECTIVE | PREVENTIVE

    private String description;

    private LocalDateTime datePlanifiee;

    @Positive(message = "Le coût doit être positif")
    private Double cout;

    private String resultat;

    private Integer panneId;

    @NotNull(message = "Le technicien est obligatoire")
    private Integer technicienId;

    @NotNull(message = "Le matériel est obligatoire")
    private Integer materielId;
}
