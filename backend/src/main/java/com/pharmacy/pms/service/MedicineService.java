package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.MedicineDtos.*;
import com.pharmacy.pms.entity.Category;
import com.pharmacy.pms.entity.Medicine;
import com.pharmacy.pms.exception.BadRequestException;
import com.pharmacy.pms.exception.ConflictException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class MedicineService {

    private final MedicineRepository medicineRepository;
    private final CategoryRepository categoryRepository;
    private final BillItemRepository billItemRepository;
    private final PrescriptionItemRepository prescriptionItemRepository;
    private final PurchaseItemRepository purchaseItemRepository;
    private final int nearExpiryDays;

    public MedicineService(MedicineRepository medicineRepository,
                           CategoryRepository categoryRepository,
                           BillItemRepository billItemRepository,
                           PrescriptionItemRepository prescriptionItemRepository,
                           PurchaseItemRepository purchaseItemRepository,
                           @Value("${app.alerts.near-expiry-days:30}") int nearExpiryDays) {
        this.medicineRepository = medicineRepository;
        this.categoryRepository = categoryRepository;
        this.billItemRepository = billItemRepository;
        this.prescriptionItemRepository = prescriptionItemRepository;
        this.purchaseItemRepository = purchaseItemRepository;
        this.nearExpiryDays = nearExpiryDays;
    }

    @Transactional(readOnly = true)
    public List<MedicineResponse> searchMedicines(String keyword, Long categoryId) {
        return medicineRepository.searchMedicines(keyword, categoryId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MedicineResponse getById(Long id) {
        return toResponse(findMedicine(id));
    }

    @Transactional
    public MedicineResponse create(MedicineRequest request) {
        validateRequest(request);
        String name = request.name().trim();
        String batch = request.batchNumber().trim();

        if (medicineRepository.existsByNameIgnoreCaseAndBatchNumberIgnoreCase(name, batch)) {
            throw new ConflictException("Medicine '" + name + "' with batch '" + batch + "' already exists.");
        }

        String code = (request.medicineCode() != null && !request.medicineCode().isBlank())
                ? request.medicineCode().trim().toUpperCase()
                : generateMedicineCode();

        if (medicineRepository.existsByMedicineCode(code)) {
            throw new ConflictException("Medicine code '" + code + "' already exists.");
        }

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.categoryId()));

        Medicine med = new Medicine();
        med.setMedicineCode(code);
        applyFields(med, request, category);
        return toResponse(medicineRepository.save(med));
    }

    @Transactional
    public MedicineResponse update(Long id, MedicineRequest request) {
        validateRequest(request);
        Medicine med = findMedicine(id);
        String name = request.name().trim();
        String batch = request.batchNumber().trim();

        if (medicineRepository.existsByNameIgnoreCaseAndBatchNumberIgnoreCaseAndIdNot(name, batch, id)) {
            throw new ConflictException("Another record already exists for '" + name + "' with batch '" + batch + "'.");
        }

        if (request.medicineCode() != null && !request.medicineCode().isBlank()) {
            String code = request.medicineCode().trim().toUpperCase();
            medicineRepository.findByMedicineCode(code)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new ConflictException("Medicine code '" + code + "' already exists.");
                    });
            med.setMedicineCode(code);
        }

        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with ID: " + request.categoryId()));

        applyFields(med, request, category);
        return toResponse(medicineRepository.save(med));
    }

    @Transactional
    public MedicineResponse updateStock(Long id, StockAdjustmentRequest request) {
        if (request.quantity() < 0) {
            throw new BadRequestException("Stock quantity cannot be negative.");
        }
        Medicine med = findMedicine(id);
        med.setQuantity(request.quantity());
        return toResponse(medicineRepository.save(med));
    }

    @Transactional
    public void delete(Long id) {
        Medicine med = findMedicine(id);
        if (billItemRepository.existsByMedicineId(id)
                || prescriptionItemRepository.existsByMedicineId(id)
                || purchaseItemRepository.existsByMedicineId(id)) {
            throw new ConflictException("Cannot delete '" + med.getName() + "' because it is referenced in historical bills, prescriptions, or purchases.");
        }
        medicineRepository.delete(med);
    }

    @Transactional(readOnly = true)
    public AlertsSummaryResponse getAlertsSummary() {
        LocalDate today = LocalDate.now();
        LocalDate threshold = today.plusDays(nearExpiryDays);
        List<MedicineResponse> lowStock = medicineRepository.findLowStockMedicines().stream().map(this::toResponse).toList();
        List<MedicineResponse> expired = medicineRepository.findExpiredMedicines(today).stream().map(this::toResponse).toList();
        List<MedicineResponse> nearExpiry = medicineRepository.findNearExpiryMedicines(today, threshold).stream().map(this::toResponse).toList();
        return new AlertsSummaryResponse(lowStock, expired, nearExpiry);
    }

    private void validateRequest(MedicineRequest request) {
        if (request.quantity() < 0) {
            throw new BadRequestException("Quantity cannot be negative.");
        }
        if (request.price().compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("Price cannot be negative.");
        }
        if (request.reorderLevel() < 0) {
            throw new BadRequestException("Reorder level cannot be negative.");
        }
    }

    private void applyFields(Medicine med, MedicineRequest request, Category category) {
        med.setName(request.name().trim());
        med.setGenericName(request.genericName() != null ? request.genericName().trim() : null);
        med.setManufacturer(request.manufacturer() != null ? request.manufacturer().trim() : null);
        med.setCategory(category);
        med.setBatchNumber(request.batchNumber().trim());
        med.setQuantity(request.quantity());
        med.setPrice(request.price());
        med.setExpiryDate(request.expiryDate());
        med.setReorderLevel(request.reorderLevel());
        med.setPrescriptionRequired(request.prescriptionRequired());
    }

    private String generateMedicineCode() {
        String candidate;
        do {
            candidate = "MED-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        } while (medicineRepository.existsByMedicineCode(candidate));
        return candidate;
    }

    private Medicine findMedicine(Long id) {
        return medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with ID: " + id));
    }

    public MedicineResponse toResponse(Medicine m) {
        LocalDate today = LocalDate.now();
        LocalDate threshold = today.plusDays(nearExpiryDays);
        boolean lowStock = m.getQuantity() <= m.getReorderLevel();
        boolean expired = m.getExpiryDate().isBefore(today);
        boolean nearExpiry = !expired && !m.getExpiryDate().isAfter(threshold);
        boolean available = !expired && m.getQuantity() > 0;
        return new MedicineResponse(
                m.getId(),
                m.getMedicineCode(),
                m.getName(),
                m.getGenericName(),
                m.getManufacturer(),
                m.getCategory().getId(),
                m.getCategory().getName(),
                m.getBatchNumber(),
                m.getQuantity(),
                m.getPrice(),
                m.getExpiryDate(),
                m.getReorderLevel(),
                m.getPrescriptionRequired(),
                lowStock,
                expired,
                nearExpiry,
                available,
                m.getUpdatedAt()
        );
    }
}
