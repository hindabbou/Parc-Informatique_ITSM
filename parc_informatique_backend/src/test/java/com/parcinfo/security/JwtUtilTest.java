package com.parcinfo.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.*;

@DisplayName("JwtUtil — Tests de génération et validation")
class JwtUtilTest {

    private JwtUtil jwtUtil;

    private static final String SECRET =
        "test_secret_key_must_be_at_least_256_bits_long_for_hs256_algorithm_ok";

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secret", SECRET);
        ReflectionTestUtils.setField(jwtUtil, "expiration", 86400000L);
    }

    @Test
    @DisplayName("Token généré est valide")
    void generated_token_is_valid() {
        String token = jwtUtil.generateToken("user@test.com", "ADMIN", 1);
        assertThat(jwtUtil.isTokenValid(token)).isTrue();
    }

    @Test
    @DisplayName("Email extrait correctement du token")
    void extracts_email_from_token() {
        String token = jwtUtil.generateToken("alice@test.com", "EMPLOYE", 42);
        assertThat(jwtUtil.extractEmail(token)).isEqualTo("alice@test.com");
    }

    @Test
    @DisplayName("Rôle extrait correctement du token")
    void extracts_role_from_token() {
        String token = jwtUtil.generateToken("tech@test.com", "TECHNICIEN", 7);
        assertThat(jwtUtil.extractRole(token)).isEqualTo("TECHNICIEN");
    }

    @Test
    @DisplayName("UserId extrait correctement du token")
    void extracts_userId_from_token() {
        String token = jwtUtil.generateToken("user@test.com", "ADMIN", 99);
        assertThat(jwtUtil.extractUserId(token)).isEqualTo(99);
    }

    @Test
    @DisplayName("Token falsifié retourne isValid=false")
    void tampered_token_is_invalid() {
        String token = jwtUtil.generateToken("user@test.com", "ADMIN", 1);
        String tampered = token + "HACKED";
        assertThat(jwtUtil.isTokenValid(tampered)).isFalse();
    }

    @Test
    @DisplayName("Token expiré retourne isValid=false")
    void expired_token_is_invalid() {
        JwtUtil expiredUtil = new JwtUtil();
        ReflectionTestUtils.setField(expiredUtil, "secret", SECRET);
        ReflectionTestUtils.setField(expiredUtil, "expiration", -1000L); // déjà expiré
        String token = expiredUtil.generateToken("user@test.com", "ADMIN", 1);
        assertThat(expiredUtil.isTokenValid(token)).isFalse();
    }
}
