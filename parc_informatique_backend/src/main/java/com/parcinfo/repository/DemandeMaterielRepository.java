package com.parcinfo.repository;

import com.parcinfo.entity.DemandeMateriel;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DemandeMaterielRepository extends JpaRepository<DemandeMateriel, Integer> {

    @EntityGraph(attributePaths = {"employe", "admin"})
    List<DemandeMateriel> findAll();

    @EntityGraph(attributePaths = {"employe", "admin"})
    List<DemandeMateriel> findByEmployeId(Integer employeId);

    @EntityGraph(attributePaths = {"employe", "admin"})
    List<DemandeMateriel> findByStatut(String statut);

    List<DemandeMateriel> findByAdminId(Integer adminId);
}
