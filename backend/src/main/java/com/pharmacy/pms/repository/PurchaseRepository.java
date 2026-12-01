package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.Purchase;
import com.pharmacy.pms.entity.PurchaseStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {
    boolean existsByInvoiceNumberIgnoreCase(String invoiceNumber);
    boolean existsBySupplierId(Long supplierId);

    @Query("""
            SELECT DISTINCT p FROM Purchase p
            JOIN FETCH p.supplier s
            LEFT JOIN FETCH p.items pi
            LEFT JOIN FETCH pi.medicine
            LEFT JOIN FETCH p.createdBy
            WHERE p.id = :id
            """)
    Optional<Purchase> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT p FROM Purchase p
            JOIN FETCH p.supplier s
            LEFT JOIN FETCH p.items pi
            LEFT JOIN FETCH pi.medicine
            LEFT JOIN FETCH p.createdBy
            WHERE (:status IS NULL OR p.status = :status)
              AND (:supplierId IS NULL OR s.id = :supplierId)
              AND (:keyword IS NULL OR :keyword = ''
                OR LOWER(p.purchaseNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.invoiceNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY p.id DESC
            """)
    List<Purchase> searchPurchases(@Param("keyword") String keyword,
                                   @Param("status") PurchaseStatus status,
                                   @Param("supplierId") Long supplierId);
}
