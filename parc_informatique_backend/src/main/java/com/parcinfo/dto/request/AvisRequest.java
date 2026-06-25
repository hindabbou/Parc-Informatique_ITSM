package com.parcinfo.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AvisRequest {

    @NotNull
    private Integer panneId;

    @NotNull
    @Min(1) @Max(5)
    private Integer note;

    @Size(max = 500)
    private String commentaire;
}
