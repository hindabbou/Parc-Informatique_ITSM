package com.parcinfo.repository;

import com.parcinfo.entity.Panne;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PanneRepository extends JpaRepository<Panne, Integer> {

    @EntityGraph(attributePaths = {"employe", "technicien", "materiel"})
    List<Panne> findAll();

    @EntityGraph(attributePaths = {"employe", "technicien", "materiel"})
    List<Panne> findByStatut(String statut);

    @EntityGraph(attributePaths = {"employe", "technicien", "materiel"})
    List<Panne> findByEmployeId(Integer employeId);

    @EntityGraph(attributePaths = {"employe", "technicien", "materiel"})
    List<Panne> findByTechnicienId(Integer technicienId);

    @EntityGraph(attributePaths = {"employe", "technicien", "materiel"})
    List<Panne> findByMaterielId(Integer materielId);

    // Count pannes for a materiel since a given date (used by IA module)
    @Query("SELECT COUNT(p) FROM Panne p WHERE p.materiel.id = :materielId " +
           "AND p.dateDeclaration >= :since")
    long countByMaterielIdSince(Integer materielId, LocalDateTime since);

    // Average resolution time in days — using JPQL-compatible approach
    @Query("SELECT AVG(" +
           "  CASE WHEN p.dateResolution IS NOT NULL THEN " +
           "    (EXTRACT(DAY FROM p.dateResolution) - EXTRACT(DAY FROM p.dateDeclaration)) " +
           "  ELSE NULL END" +
           ") FROM Panne p WHERE p.materiel.id = :materielId AND p.dateResolution IS NOT NULL")
    Double avgResolutionDaysByMaterielId(Integer materielId);
}