package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.BillItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BillItemRepository extends JpaRepository<BillItem, Long> {
    boolean existsByMedicineId(Long medicineId);
}
