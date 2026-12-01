package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.PurchaseDtos.*;
import com.pharmacy.pms.entity.*;
import com.pharmacy.pms.exception.BadRequestException;
import com.pharmacy.pms.exception.ConflictException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.MedicineRepository;
import com.pharmacy.pms.repository.PurchaseRepository;
import com.pharmacy.pms.repository.SupplierRepository;
import com.pharmacy.pms.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final SupplierRepository supplierRepository;
    private final MedicineRepository medicineRepository;
    private final UserRepository userRepository;

    public PurchaseService(PurchaseRepository purchaseRepository,
                           SupplierRepository supplierRepository,
                           MedicineRepository medicineRepository,
                           UserRepository userRepository) {
        this.purchaseRepository = purchaseRepository;
        this.supplierRepository = supplierRepository;
        this.medicineRepository = medicineRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponse> searchPurchases(String keyword, PurchaseStatus status, Long supplierId) {
        return purchaseRepository.searchPurchases(keyword, status, supplierId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PurchaseResponse getById(Long id) {
        Purchase p = purchaseRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with ID: " + id));
        return toResponse(p);
    }

    @Transactional
    public PurchaseResponse createPurchase(PurchaseRequest request, String username) {
        String invoiceNo = request.invoiceNumber().trim().toUpperCase();
        if (purchaseRepository.existsByInvoiceNumberIgnoreCase(invoiceNo)) {
            throw new ConflictException("Supplier invoice number '" + invoiceNo + "' already exists.");
        }

        Supplier supplier = supplierRepository.findById(request.supplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with ID: " + request.supplierId()));

        User creator = userRepository.findByUsername(username).orElse(null);

        Purchase purchase = new Purchase();
        purchase.setPurchaseNumber(generatePurchaseNumber());
        purchase.setSupplier(supplier);
        purchase.setInvoiceNumber(invoiceNo);
        purchase.setOrderDate(request.orderDate() != null ? request.orderDate() : LocalDate.now());
        purchase.setNotes(request.notes() != null ? request.notes().trim() : null);
        purchase.setCreatedBy(creator);

        boolean receiveNow = Boolean.TRUE.equals(request.receiveImmediately());
        purchase.setStatus(receiveNow ? PurchaseStatus.RECEIVED : PurchaseStatus.ORDERED);
        if (receiveNow) {
            purchase.setReceivedDate(LocalDate.now());
        }

        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseItemRequest itemReq : request.items()) {
            Medicine medicine = medicineRepository.findById(itemReq.medicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with ID: " + itemReq.medicineId()));

            BigDecimal lineTotal = itemReq.unitCost()
                    .multiply(BigDecimal.valueOf(itemReq.quantity()))
                    .setScale(2, RoundingMode.HALF_UP);

            PurchaseItem item = new PurchaseItem();
            item.setPurchase(purchase);
            item.setMedicine(medicine);
            item.setQuantity(itemReq.quantity());
            item.setUnitCost(itemReq.unitCost().setScale(2, RoundingMode.HALF_UP));
            item.setLineTotal(lineTotal);
            purchase.getItems().add(item);

            total = total.add(lineTotal);

            if (receiveNow) {
                medicine.setQuantity(medicine.getQuantity() + itemReq.quantity());
                medicineRepository.save(medicine);
            }
        }

        purchase.setTotalAmount(total.setScale(2, RoundingMode.HALF_UP));
        return toResponse(purchaseRepository.save(purchase));
    }

    @Transactional
    public PurchaseResponse receivePurchase(Long id) {
        Purchase purchase = purchaseRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with ID: " + id));

        if (purchase.getStatus() == PurchaseStatus.RECEIVED) {
            throw new BadRequestException("Purchase order '" + purchase.getPurchaseNumber() + "' has already been received.");
        }
        if (purchase.getStatus() == PurchaseStatus.CANCELLED) {
            throw new BadRequestException("Cannot receive a cancelled purchase order.");
        }

        for (PurchaseItem item : purchase.getItems()) {
            Medicine medicine = item.getMedicine();
            medicine.setQuantity(medicine.getQuantity() + item.getQuantity());
            medicineRepository.save(medicine);
        }

        purchase.setStatus(PurchaseStatus.RECEIVED);
        purchase.setReceivedDate(LocalDate.now());
        return toResponse(purchaseRepository.save(purchase));
    }

    @Transactional
    public PurchaseResponse cancelPurchase(Long id) {
        Purchase purchase = purchaseRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with ID: " + id));
        if (purchase.getStatus() == PurchaseStatus.RECEIVED) {
            throw new BadRequestException("Cannot cancel a purchase order after stock has been received.");
        }
        purchase.setStatus(PurchaseStatus.CANCELLED);
        return toResponse(purchaseRepository.save(purchase));
    }

    private String generatePurchaseNumber() {
        return "PO-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    private PurchaseResponse toResponse(Purchase p) {
        List<PurchaseItemResponse> items = p.getItems().stream()
                .map(i -> new PurchaseItemResponse(
                        i.getId(),
                        i.getMedicine().getId(),
                        i.getMedicine().getMedicineCode(),
                        i.getMedicine().getName(),
                        i.getQuantity(),
                        i.getUnitCost(),
                        i.getLineTotal()
                ))
                .toList();

        return new PurchaseResponse(
                p.getId(),
                p.getPurchaseNumber(),
                p.getSupplier().getId(),
                p.getSupplier().getName(),
                p.getInvoiceNumber(),
                p.getOrderDate(),
                p.getReceivedDate(),
                p.getStatus(),
                p.getTotalAmount(),
                p.getNotes(),
                p.getCreatedBy() != null ? p.getCreatedBy().getFullName() : null,
                p.getCreatedAt(),
                items
        );
    }
}
