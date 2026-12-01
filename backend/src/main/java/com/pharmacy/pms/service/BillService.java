package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.BillDtos.*;
import com.pharmacy.pms.entity.*;
import com.pharmacy.pms.exception.BadRequestException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.BillRepository;
import com.pharmacy.pms.repository.MedicineRepository;
import com.pharmacy.pms.repository.PrescriptionRepository;
import com.pharmacy.pms.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class BillService {

    private final BillRepository billRepository;
    private final MedicineRepository medicineRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final UserRepository userRepository;

    public BillService(BillRepository billRepository,
                       MedicineRepository medicineRepository,
                       PrescriptionRepository prescriptionRepository,
                       UserRepository userRepository) {
        this.billRepository = billRepository;
        this.medicineRepository = medicineRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<BillResponse> searchBills(String keyword, PaymentMode paymentMode, String currentUsername) {
        User currentUser = findUserByUsername(currentUsername);
        Long customerFilter = currentUser.getRole() == Role.CUSTOMER ? currentUser.getId() : null;
        return billRepository.searchBills(keyword, paymentMode, customerFilter).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BillResponse getById(Long id, String currentUsername) {
        Bill bill = billRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with ID: " + id));
        User currentUser = findUserByUsername(currentUsername);
        if (currentUser.getRole() == Role.CUSTOMER &&
                (bill.getCustomer() == null || !bill.getCustomer().getId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("You can only view your own invoices.");
        }
        return toResponse(bill);
    }

    @Transactional
    public BillResponse createBill(BillRequest request, String staffUsername) {
        User staffUser = findUserByUsername(staffUsername);

        // Consolidate duplicate medicine IDs in cart before validation
        Map<Long, Integer> consolidatedQuantities = new LinkedHashMap<>();
        for (BillItemRequest itemReq : request.items()) {
            consolidatedQuantities.merge(itemReq.medicineId(), itemReq.quantity(), Integer::sum);
        }

        Prescription prescription = null;
        if (request.prescriptionId() != null) {
            prescription = prescriptionRepository.findByIdWithDetails(request.prescriptionId())
                    .orElseThrow(() -> new ResourceNotFoundException("Prescription not found with ID: " + request.prescriptionId()));
        }

        User customer = null;
        if (request.customerId() != null) {
            customer = userRepository.findById(request.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + request.customerId()));
        } else if (prescription != null && prescription.getCustomer() != null) {
            customer = prescription.getCustomer();
        }

        Bill bill = new Bill();
        bill.setInvoiceNumber(generateInvoiceNumber());
        bill.setCustomer(customer);
        bill.setCustomerName(request.customerName().trim());
        bill.setCustomerPhone(request.customerPhone() != null ? request.customerPhone().trim() : null);
        bill.setPrescription(prescription);
        bill.setBilledBy(staffUser);
        bill.setPaymentMode(request.paymentMode());
        bill.setPaymentStatus(PaymentStatus.PAID);
        bill.setBilledAt(LocalDateTime.now());

        LocalDate today = LocalDate.now();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : consolidatedQuantities.entrySet()) {
            Long medicineId = entry.getKey();
            Integer qty = entry.getValue();

            Medicine medicine = medicineRepository.findById(medicineId)
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with ID: " + medicineId));

            if (medicine.getExpiryDate().isBefore(today)) {
                throw new BadRequestException("Cannot sell expired medicine: " + medicine.getName()
                        + " (Batch " + medicine.getBatchNumber() + ", expired on " + medicine.getExpiryDate() + ").");
            }

            if (medicine.getQuantity() < qty) {
                throw new BadRequestException("Insufficient stock for " + medicine.getName()
                        + ". Available: " + medicine.getQuantity() + ", Requested: " + qty + ".");
            }

            if (Boolean.TRUE.equals(medicine.getPrescriptionRequired())) {
                if (prescription == null) {
                    throw new BadRequestException("Prescription verification is required to sell '" + medicine.getName() + "'.");
                }
                if (prescription.getStatus() != PrescriptionStatus.VERIFIED) {
                    throw new BadRequestException("Prescription " + prescription.getPrescriptionCode()
                            + " is not verified (status: " + prescription.getStatus() + ").");
                }
                boolean listedInRx = prescription.getItems().stream()
                        .anyMatch(pi -> pi.getMedicine().getId().equals(medicine.getId()));
                if (!listedInRx) {
                    throw new BadRequestException("Prescription " + prescription.getPrescriptionCode()
                            + " does not include '" + medicine.getName() + "'.");
                }
            }

            BigDecimal lineTotal = medicine.getPrice()
                    .multiply(BigDecimal.valueOf(qty))
                    .setScale(2, RoundingMode.HALF_UP);

            BillItem billItem = new BillItem();
            billItem.setBill(bill);
            billItem.setMedicine(medicine);
            billItem.setMedicineName(medicine.getName());
            billItem.setBatchNumber(medicine.getBatchNumber());
            billItem.setQuantity(qty);
            billItem.setUnitPrice(medicine.getPrice().setScale(2, RoundingMode.HALF_UP));
            billItem.setLineTotal(lineTotal);
            bill.getItems().add(billItem);

            subtotal = subtotal.add(lineTotal);

            // Deduct sold stock atomically
            medicine.setQuantity(medicine.getQuantity() - qty);
            medicineRepository.save(medicine);
        }

        BigDecimal discount = request.discount() != null
                ? request.discount().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        if (discount.compareTo(subtotal) > 0) {
            throw new BadRequestException("Discount cannot exceed subtotal (" + subtotal + ").");
        }

        BigDecimal taxableAmount = subtotal.subtract(discount);
        BigDecimal taxPercent = request.taxPercent() != null ? request.taxPercent() : BigDecimal.ZERO;
        BigDecimal tax = taxableAmount.multiply(taxPercent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = taxableAmount.add(tax).setScale(2, RoundingMode.HALF_UP);

        bill.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        bill.setDiscount(discount);
        bill.setTax(tax);
        bill.setTotalAmount(totalAmount);

        return toResponse(billRepository.save(bill));
    }

    private User findUserByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
    }

    private String generateInvoiceNumber() {
        return "INV-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }

    public BillResponse toResponse(Bill b) {
        List<BillItemResponse> itemDtos = b.getItems().stream()
                .map(i -> new BillItemResponse(
                        i.getId(),
                        i.getMedicine().getId(),
                        i.getMedicineName(),
                        i.getBatchNumber(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getLineTotal()
                ))
                .toList();

        return new BillResponse(
                b.getId(),
                b.getInvoiceNumber(),
                b.getCustomer() != null ? b.getCustomer().getId() : null,
                b.getCustomerName(),
                b.getCustomerPhone(),
                b.getPrescription() != null ? b.getPrescription().getId() : null,
                b.getPrescription() != null ? b.getPrescription().getPrescriptionCode() : null,
                b.getBilledBy() != null ? b.getBilledBy().getFullName() : null,
                b.getSubtotal(),
                b.getDiscount(),
                b.getTax(),
                b.getTotalAmount(),
                b.getPaymentMode(),
                b.getPaymentStatus(),
                b.getBilledAt(),
                itemDtos
        );
    }
}
