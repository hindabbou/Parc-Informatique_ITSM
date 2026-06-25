package com.parcinfo.service;

import com.parcinfo.entity.*;
import com.parcinfo.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final AdminRepository adminRepository;
    private final TechnicienRepository technicienRepository;
    private final EmployeRepository employeRepository;
    private final PasswordEncoder passwordEncoder;

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User findById(Integer id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable : " + id));
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable : " + email));
    }

    public List<Admin> findAllAdmins() {
        return adminRepository.findAll();
    }

    public List<Technicien> findAllTechniciens() {
        return technicienRepository.findAll();
    }

    public List<Employe> findAllEmployes() {
        return employeRepository.findAll();
    }

    @Transactional
    public User createUser(String nom, String prenom, String email, String motDePasse,
                           String departement, String poste, String role) {
        if (userRepository.findByEmail(email).isPresent()) {
            throw new RuntimeException("Un utilisateur avec cet email existe déjà");
        }
        String encodedPwd = passwordEncoder.encode(motDePasse);
        User user;
        switch (role.toUpperCase()) {
            case "ADMIN" -> {
                Admin a = new Admin();
                a.setNom(nom); a.setPrenom(prenom); a.setEmail(email);
                a.setMotDePasse(encodedPwd); a.setDepartement(departement);
                user = a;
            }
            case "TECHNICIEN" -> {
                Technicien t = new Technicien();
                t.setNom(nom); t.setPrenom(prenom); t.setEmail(email);
                t.setMotDePasse(encodedPwd); t.setDepartement(departement);
                user = t;
            }
            default -> {
                Employe e = new Employe();
                e.setNom(nom); e.setPrenom(prenom); e.setEmail(email);
                e.setMotDePasse(encodedPwd); e.setDepartement(departement);
                e.setPoste(poste);
                user = e;
            }
        }
        return userRepository.save(user);
    }

    @Transactional
    public void toggleActif(Integer userId) {
        User user = findById(userId);
        user.setActif(!user.getActif());
        userRepository.save(user);
    }

    @Transactional
    public void changerMotDePasse(Integer userId, String ancienMdp, String nouveauMdp) {
        User user = findById(userId);
        if (!passwordEncoder.matches(ancienMdp, user.getMotDePasse())) {
            throw new RuntimeException("Ancien mot de passe incorrect");
        }
        user.setMotDePasse(passwordEncoder.encode(nouveauMdp));
        userRepository.save(user);
    }
}
