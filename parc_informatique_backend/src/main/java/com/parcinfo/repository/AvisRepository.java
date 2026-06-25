package com.parcinfo.repository;

import com.parcinfo.entity.Avis;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AvisRepository extends JpaRepository<Avis, Integer> {

    @EntityGraph(attributePaths = {"employe", "technicien", "panne"})
    List<Avis> findAll();

    @EntityGraph(attributePaths = {"employe", "technicien", "panne"})
    List<Avis> findByTechnicienId(Integer technicienId);

    @EntityGraph(attributePaths = {"employe", "technicien", "panne"})
    List<Avis> findByEmployeId(Integer employeId);

    Optional<Avis> findByEmployeIdAndPanneId(Integer employeId, Integer panneId);

    boolean existsByEmployeIdAndPanneId(Integer employeId, Integer panneId);

    @Query("SELECT AVG(a.note) FROM Avis a WHERE a.technicien.id = :techId")
    Double avgNoteByTechnicienId(@Param("techId") Integer techId);

    @Query("SELECT COUNT(a) FROM Avis a WHERE a.technicien.id = :techId")
    long countByTechnicienId(@Param("techId") Integer techId);

    @Query("SELECT AVG(a.note) FROM Avis a")
    Double avgNoteGlobale();
}
