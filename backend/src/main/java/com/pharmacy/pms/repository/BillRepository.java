package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.Bill;
import com.pharmacy.pms.entity.PaymentMode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {

    @Query("""
            SELECT DISTINCT b FROM Bill b
            LEFT JOIN FETCH b.items bi
            LEFT JOIN FETCH bi.medicine
            LEFT JOIN FETCH b.prescription
            LEFT JOIN FETCH b.billedBy
            LEFT JOIN FETCH b.customer
            WHERE b.id = :id
            """)
    Optional<Bill> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT b FROM Bill b
            LEFT JOIN FETCH b.items bi
            LEFT JOIN FETCH b.prescription
            LEFT JOIN FETCH b.billedBy
            LEFT JOIN FETCH b.customer
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(b.invoiceNumber) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(b.customerName) LIKE LOWER(CONCAT('%', :keyword, '%')))
              AND (:paymentMode IS NULL OR b.paymentMode = :paymentMode)
              AND (:customerId IS NULL OR b.customer.id = :customerId)
            ORDER BY b.billedAt DESC, b.id DESC
            """)
    List<Bill> searchBills(@Param("keyword") String keyword,
                           @Param("paymentMode") PaymentMode paymentMode,
                           @Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b")
    BigDecimal sumTotalRevenue();

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.billedAt >= :start AND b.billedAt < :end")
    BigDecimal sumRevenueBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(b) FROM Bill b WHERE b.billedAt >= :start AND b.billedAt < :end")
    long countBillsBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    List<Bill> findByBilledAtGreaterThanEqualOrderByBilledAtAsc(LocalDateTime since);

    @Query("""
            SELECT DISTINCT b FROM Bill b
            LEFT JOIN FETCH b.items
            WHERE b.billedAt >= :start AND b.billedAt < :end
            ORDER BY b.billedAt DESC
            """)
    List<Bill> findBillsBetweenWithItems(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
