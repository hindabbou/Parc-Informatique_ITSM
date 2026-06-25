// ─── LoginRequest.java ───────────────────────────────────────────────────────
package com.parcinfo.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {
    @NotBlank(message = "Email obligatoire")
    @Email(message = "Email invalide")
    private String email;

    @NotBlank(message = "Mot de passe obligatoire")
    @jakarta.validation.constraints.Size(min = 4, max = 128, message = "Mot de passe entre 4 et 128 caractères")
    private String motDePasse;
}
