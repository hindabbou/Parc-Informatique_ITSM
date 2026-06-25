package com.parcinfo.repository;

import com.parcinfo.entity.Affectation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AffectationRepository extends JpaRepository<Affectation, Integer> {

    List<Affectation> findByEmployeId(Integer employeId);

    List<Affectation> findByMaterielId(Integer materielId);

    List<Affectation> findByStatut(String statut);

    @Query("SELECT COUNT(a) > 0 FROM Affectation a " +
           "WHERE a.materiel.id = :materielId AND a.statut = 'ACTIVE'")
    boolean existsAffectationActive(Integer materielId);

    Optional<Affectation> findByMaterielIdAndStatut(Integer materielId, String statut);

    List<Affectation> findByEmployeIdAndStatut(Integer employeId, String statut);

    /** Affectations actives dont la date de retour est dépassée */
    @Query("SELECT a FROM Affectation a " +
           "WHERE a.statut = 'ACTIVE' AND a.dateRetourPrevue IS NOT NULL " +
           "AND a.dateRetourPrevue < :today")
    List<Affectation> findEnRetard(@Param("today") LocalDate today);

    /** Affectations actives dont la date de retour est dans les prochains jours */
    @Query("SELECT a FROM Affectation a " +
           "WHERE a.statut = 'ACTIVE' AND a.dateRetourPrevue IS NOT NULL " +
           "AND a.dateRetourPrevue >= :today AND a.dateRetourPrevue <= :limite")
    List<Affectation> findARestituerAvant(@Param("today") LocalDate today,
                                          @Param("limite") LocalDate limite);

    /** Pour le scheduler : retour exactement dans N jours */
    @Query("SELECT a FROM Affectation a " +
           "WHERE a.statut = 'ACTIVE' AND a.dateRetourPrevue = :date")
    List<Affectation> findByDateRetourPrevue(@Param("date") LocalDate date);
}
