package com.parcinfo.service;

import com.parcinfo.dto.request.LoginRequest;
import com.parcinfo.dto.response.LoginResponse;
import com.parcinfo.entity.Admin;
import com.parcinfo.repository.UserRepository;
import com.parcinfo.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("AuthService — Tests unitaires")
class AuthServiceTest {

    @Mock UserRepository userRepository;
    @Mock JwtUtil        jwtUtil;
    @Mock PasswordEncoder passwordEncoder;

    @InjectMocks AuthService authService;

    private Admin admin;

    @BeforeEach
    void setUp() {
        admin = new Admin();
        admin.setId(1);
        admin.setEmail("admin@test.com");
        admin.setNom("Admin");
        admin.setPrenom("Test");
        admin.setMotDePasse("$2a$10$hashedPassword");
        admin.setActif(true);
    }

    @Test
    @DisplayName("Login réussi avec identifiants valides")
    void login_succeeds_with_valid_credentials() {
        LoginRequest req = new LoginRequest();
        req.setEmail("admin@test.com");
        req.setMotDePasse("password123");

        when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("password123", admin.getMotDePasse())).thenReturn(true);
        when(jwtUtil.generateToken(admin.getEmail(), "ADMIN", 1)).thenReturn("jwt-token");

        LoginResponse resp = authService.login(req);

        assertThat(resp.getToken()).isEqualTo("jwt-token");
        assertThat(resp.getRole()).isEqualTo("ADMIN");
        assertThat(resp.getEmail()).isEqualTo("admin@test.com");
    }

    @Test
    @DisplayName("Login échoue si email inconnu")
    void login_fails_with_unknown_email() {
        LoginRequest req = new LoginRequest();
        req.setEmail("inconnu@test.com");
        req.setMotDePasse("password123");

        when(userRepository.findByEmail("inconnu@test.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("incorrect");
    }

    @Test
    @DisplayName("Login échoue si mot de passe incorrect")
    void login_fails_with_wrong_password() {
        LoginRequest req = new LoginRequest();
        req.setEmail("admin@test.com");
        req.setMotDePasse("mauvais");

        when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("mauvais", admin.getMotDePasse())).thenReturn(false);

        assertThatThrownBy(() -> authService.login(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("incorrect");
    }

    @Test
    @DisplayName("Login échoue si compte désactivé")
    void login_fails_when_account_disabled() {
        admin.setActif(false);
        LoginRequest req = new LoginRequest();
        req.setEmail("admin@test.com");
        req.setMotDePasse("password123");

        when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches("password123", admin.getMotDePasse())).thenReturn(true);

        assertThatThrownBy(() -> authService.login(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("désactivé");
    }

    @Test
    @DisplayName("Verrouillage après 10 tentatives échouées")
    void login_locks_after_max_failures() {
        when(userRepository.findByEmail("attaque@test.com")).thenReturn(Optional.empty());

        LoginRequest req = new LoginRequest();
        req.setEmail("attaque@test.com");
        req.setMotDePasse("tentative");

        // 10 échecs
        for (int i = 0; i < 10; i++) {
            try { authService.login(req); } catch (RuntimeException ignored) {}
        }

        // La 11e doit indiquer le verrouillage
        assertThatThrownBy(() -> authService.login(req))
            .isInstanceOf(RuntimeException.class)
            .hasMessageContaining("verrouillé");
    }
}
