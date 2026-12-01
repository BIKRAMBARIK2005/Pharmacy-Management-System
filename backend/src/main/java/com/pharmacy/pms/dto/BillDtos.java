package com.pharmacy.pms.dto;

import com.pharmacy.pms.entity.PaymentMode;
import com.pharmacy.pms.entity.PaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class BillDtos {
    private BillDtos() {}

    public record BillItemRequest(
            @NotNull(message = "Medicine ID is required") Long medicineId,
            @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity
    ) {}

    public record BillRequest(
            Long customerId,
            @NotBlank(message = "Customer name is required") @Size(max = 120) String customerName,
            @Size(max = 20) String customerPhone,
            Long prescriptionId,
            @DecimalMin(value = "0.00", message = "Discount cannot be negative") BigDecimal discount,
            @DecimalMin(value = "0.00", message = "Tax rate cannot be negative") BigDecimal taxPercent,
            @NotNull(message = "Payment mode is required") PaymentMode paymentMode,
            @NotEmpty(message = "Cart cannot be empty") @Valid List<BillItemRequest> items
    ) {}

    public record BillItemResponse(
            Long id,
            Long medicineId,
            String medicineName,
            String batchNumber,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {}

    public record BillResponse(
            Long id,
            String invoiceNumber,
            Long customerId,
            String customerName,
            String customerPhone,
            Long prescriptionId,
            String prescriptionCode,
            String billedByName,
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal tax,
            BigDecimal totalAmount,
            PaymentMode paymentMode,
            PaymentStatus paymentStatus,
            LocalDateTime billedAt,
            List<BillItemResponse> items
    ) {}
}
