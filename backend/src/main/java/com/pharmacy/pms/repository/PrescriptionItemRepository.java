package com.pharmacy.pms.repository;

import com.pharmacy.pms.entity.PrescriptionItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PrescriptionItemRepository extends JpaRepository<PrescriptionItem, Long> {
    boolean existsByMedicineId(Long medicineId);
}
