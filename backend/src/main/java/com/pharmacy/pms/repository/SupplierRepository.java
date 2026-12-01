package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query("""
            SELECT s FROM Supplier s
            WHERE (:keyword IS NULL OR :keyword = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(s.contactPerson, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(COALESCE(s.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(s.phone) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY s.id DESC
            """)
    List<Supplier> searchSuppliers(@Param("keyword") String keyword);
}
