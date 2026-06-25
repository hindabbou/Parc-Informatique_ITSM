package com.parcinfo.repository;

import com.parcinfo.entity.Materiel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface MaterielRepository extends JpaRepository<Materiel, Integer> {

    Optional<Materiel> findByNumeroSerie(String numeroSerie);

    boolean existsByNumeroSerie(String numeroSerie);

    List<Materiel> findByEtat(String etat);

    List<Materiel> findByType(String type);

    // All materiel with scoreRisque >= threshold (critiques)
    List<Materiel> findByScoreRisqueGreaterThanEqual(Integer score);

    // Search by name or serial number (case insensitive)
    @Query("SELECT m FROM Materiel m WHERE LOWER(m.nom) LIKE LOWER(CONCAT('%',:keyword,'%')) " +
           "OR LOWER(m.numeroSerie) LIKE LOWER(CONCAT('%',:keyword,'%'))")
    List<Materiel> searchByKeyword(String keyword);

    // All materiel not yet retired (for IA nightly analysis)
    @Query("SELECT m FROM Materiel m WHERE m.etat != 'REFORME'")
    List<Materiel> findAllActifs();

    /** Used by auto-affectation when demande is accepted */
    List<Materiel> findByTypeIgnoreCaseAndEtat(String type, String etat);
}
