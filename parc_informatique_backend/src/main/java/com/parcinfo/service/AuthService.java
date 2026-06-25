package com.parcinfo.service;

import com.parcinfo.dto.request.LoginRequest;
import com.parcinfo.dto.response.LoginResponse;
import com.parcinfo.entity.User;
import com.parcinfo.repository.UserRepository;
import com.parcinfo.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;

    // Simple in-memory brute-force protection: max 10 failures per email per 15 min
    private final Map<String, AtomicInteger> loginAttempts = new ConcurrentHashMap<>();
    private final Map<String, Long> lockoutUntil = new ConcurrentHashMap<>();
    private static final int MAX_ATTEMPTS = 10;
    private static final long LOCKOUT_MS = 15 * 60 * 1000L;

    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail().toLowerCase().trim();

        // Check lockout
        Long lockUntil = lockoutUntil.get(email);
        if (lockUntil != null && System.currentTimeMillis() < lockUntil) {
            long remaining = (lockUntil - System.currentTimeMillis()) / 1000 / 60;
            throw new RuntimeException(
                "Compte temporairement verrouillé. Réessayez dans " + remaining + " minute(s).");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> {
                    recordFailure(email);
                    return new RuntimeException("Email ou mot de passe incorrect");
                });

        if (!passwordEncoder.matches(request.getMotDePasse(), user.getMotDePasse())) {
            recordFailure(email);
            throw new RuntimeException("Email ou mot de passe incorrect");
        }

        if (!user.getActif()) {
            throw new RuntimeException("Compte désactivé. Contactez l'administrateur.");
        }

        // Successful login — reset counter
        loginAttempts.remove(email);
        lockoutUntil.remove(email);

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole(), user.getId());
        log.info("[Auth] Connexion réussie : userId={} role={}", user.getId(), user.getRole());

        return new LoginResponse(token, user.getRole(), user.getId(),
                user.getNom(), user.getPrenom(), user.getEmail());
    }

    private void recordFailure(String email) {
        AtomicInteger attempts = loginAttempts.computeIfAbsent(email, k -> new AtomicInteger(0));
        int count = attempts.incrementAndGet();
        log.warn("[Auth] Échec de connexion #{} pour email: {}", count, email);
        if (count >= MAX_ATTEMPTS) {
            lockoutUntil.put(email, System.currentTimeMillis() + LOCKOUT_MS);
            loginAttempts.remove(email);
            log.warn("[Auth] Compte verrouillé 15 min pour email: {}", email);
        }
    }
}

