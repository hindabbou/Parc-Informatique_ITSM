package com.parcinfo.config;

import com.parcinfo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * On every startup, check if any user has a plain-text password
     * (not starting with BCrypt prefix $2a$) and hash it.
     *
     * This handles the test data inserted directly in SQL
     * where passwords are stored as plain text.
     */
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int count = 0;
        for (var user : userRepository.findAll()) {
            if (!user.getMotDePasse().startsWith("$2a$") &&
                !user.getMotDePasse().startsWith("$2b$") &&
                !user.getMotDePasse().startsWith("$2y$")) {

                String hashed = passwordEncoder.encode(user.getMotDePasse());
                user.setMotDePasse(hashed);
                userRepository.save(user);
                count++;
                log.info("[Init] Mot de passe hashé pour userId={}", user.getId());
            }
        }
        if (count > 0) {
            log.info("[Init] {} mot(s) de passe hashé(s) au démarrage.", count);
        } else {
            log.info("[Init] Tous les mots de passe sont déjà hashés.");
        }
    }
}
