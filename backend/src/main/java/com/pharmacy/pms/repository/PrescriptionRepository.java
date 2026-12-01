package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.Prescription;
import com.pharmacy.pms.entity.PrescriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {

    Optional<Prescription> findByPrescriptionCodeIgnoreCase(String prescriptionCode);

    @Query("""
            SELECT DISTINCT p FROM Prescription p
            LEFT JOIN FETCH p.items pi
            LEFT JOIN FETCH pi.medicine
            LEFT JOIN FETCH p.verifiedBy
            LEFT JOIN FETCH p.customer
            WHERE p.id = :id
            """)
    Optional<Prescription> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT p FROM Prescription p
            LEFT JOIN FETCH p.items pi
            LEFT JOIN FETCH pi.medicine
            LEFT JOIN FETCH p.verifiedBy
            LEFT JOIN FETCH p.customer
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(p.prescriptionCode) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.doctorName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR CAST(p.id AS string) = :keyword)
              AND (:status IS NULL OR p.status = :status)
              AND (:customerId IS NULL OR p.customer.id = :customerId)
            ORDER BY p.id DESC
            """)
    List<Prescription> searchPrescriptions(@Param("keyword") String keyword,
                                           @Param("status") PrescriptionStatus status,
                                           @Param("customerId") Long customerId);

    long countByStatus(PrescriptionStatus status);
}
