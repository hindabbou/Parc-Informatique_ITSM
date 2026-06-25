package com.parcinfo.repository;

import com.parcinfo.entity.AnalyseIA;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface AnalyseIARepository extends JpaRepository<AnalyseIA, Integer> {

    // Dernière analyse en date pour un matériel (remplace findByMaterielId unique)
    Optional<AnalyseIA> findTopByMaterielIdOrderByDateAnalyseDesc(Integer materielId);

    // Historique complet pour un matériel, du plus récent au plus ancien
    List<AnalyseIA> findByMaterielIdOrderByDateAnalyseDesc(Integer materielId);

    // Matériels critiques (score >= seuil), triés par score décroissant
    List<AnalyseIA> findByScoreRisqueGreaterThanEqualOrderByScoreRisqueDesc(Double score);
}
