package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.PurchaseItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseItemRepository extends JpaRepository<PurchaseItem, Long> {
    boolean existsByMedicineId(Long medicineId);
}
