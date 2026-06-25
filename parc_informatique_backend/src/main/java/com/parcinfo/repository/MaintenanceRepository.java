package com.parcinfo.repository;

import com.parcinfo.entity.Maintenance;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MaintenanceRepository extends JpaRepository<Maintenance, Integer> {

    @EntityGraph(attributePaths = {"technicien", "materiel", "panne"})
    List<Maintenance> findAll();

    @EntityGraph(attributePaths = {"technicien", "materiel", "panne"})
    List<Maintenance> findByTechnicienId(Integer technicienId);

    @EntityGraph(attributePaths = {"technicien", "materiel", "panne"})
    List<Maintenance> findByMaterielId(Integer materielId);

    @EntityGraph(attributePaths = {"technicien", "materiel", "panne"})
    List<Maintenance> findByType(String type);

    // Total maintenance cost for a materiel (used by IA module)
    @Query("SELECT COALESCE(SUM(m.cout), 0.0) FROM Maintenance m " +
           "WHERE m.materiel.id = :materielId")
    Double sumCoutByMaterielId(Integer materielId);

    // Count maintenances for a materiel
    long countByMaterielId(Integer materielId);

    List<Maintenance> findByStatut(String statut);
}
