package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {

    Optional<Medicine> findByMedicineCode(String medicineCode);
    boolean existsByMedicineCode(String medicineCode);
    boolean existsByNameIgnoreCaseAndBatchNumberIgnoreCase(String name, String batchNumber);
    boolean existsByNameIgnoreCaseAndBatchNumberIgnoreCaseAndIdNot(String name, String batchNumber, Long id);
    boolean existsByCategoryId(Long categoryId);

    @Query("""
            SELECT m FROM Medicine m
            JOIN FETCH m.category c
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(m.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(m.medicineCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(m.genericName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(m.batchNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR CAST(m.id AS string) = :keyword)
              AND (:categoryId IS NULL OR c.id = :categoryId)
            ORDER BY m.id DESC
            """)
    List<Medicine> searchMedicines(@Param("keyword") String keyword, @Param("categoryId") Long categoryId);

    @Query("SELECT m FROM Medicine m JOIN FETCH m.category WHERE m.quantity <= m.reorderLevel ORDER BY m.quantity ASC")
    List<Medicine> findLowStockMedicines();

    @Query("SELECT m FROM Medicine m JOIN FETCH m.category WHERE m.expiryDate < :today ORDER BY m.expiryDate ASC")
    List<Medicine> findExpiredMedicines(@Param("today") LocalDate today);

    @Query("SELECT m FROM Medicine m JOIN FETCH m.category WHERE m.expiryDate >= :today AND m.expiryDate <= :threshold ORDER BY m.expiryDate ASC")
    List<Medicine> findNearExpiryMedicines(@Param("today") LocalDate today, @Param("threshold") LocalDate threshold);

    @Query("SELECT COUNT(m) FROM Medicine m WHERE m.quantity <= m.reorderLevel")
    long countLowStockMedicines();

    @Query("SELECT COUNT(m) FROM Medicine m WHERE m.expiryDate < :today")
    long countExpiredMedicines(@Param("today") LocalDate today);

    @Query("SELECT COUNT(m) FROM Medicine m WHERE m.expiryDate >= :today AND m.expiryDate <= :threshold")
    long countNearExpiryMedicines(@Param("today") LocalDate today, @Param("threshold") LocalDate threshold);

    @Query("SELECT m FROM Medicine m JOIN FETCH m.category ORDER BY m.name ASC")
    List<Medicine> findAllWithCategory();
}
