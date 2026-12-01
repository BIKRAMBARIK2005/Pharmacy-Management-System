package com.pharmacy.pms.dto;

import com.pharmacy.pms.entity.PurchaseStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class PurchaseDtos {
    private PurchaseDtos() {}

    public record PurchaseItemRequest(
            @NotNull(message = "Medicine ID is required") Long medicineId,
            @NotNull(message = "Quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer quantity,
            @NotNull(message = "Unit cost is required") @DecimalMin(value = "0.00", message = "Unit cost cannot be negative") BigDecimal unitCost
    ) {}

    public record PurchaseRequest(
            @NotNull(message = "Supplier ID is required") Long supplierId,
            @NotBlank(message = "Invoice number is required") @Size(max = 60) String invoiceNumber,
            LocalDate orderDate,
            @Size(max = 255) String notes,
            Boolean receiveImmediately,
            @NotEmpty(message = "At least one purchase item is required") @Valid List<PurchaseItemRequest> items
    ) {}

    public record PurchaseItemResponse(
            Long id,
            Long medicineId,
            String medicineCode,
            String medicineName,
            Integer quantity,
            BigDecimal unitCost,
            BigDecimal lineTotal
    ) {}

    public record PurchaseResponse(
            Long id,
            String purchaseNumber,
            Long supplierId,
            String supplierName,
            String invoiceNumber,
            LocalDate orderDate,
            LocalDate receivedDate,
            PurchaseStatus status,
            BigDecimal totalAmount,
            String notes,
            String createdByName,
            LocalDateTime createdAt,
            List<PurchaseItemResponse> items
    ) {}
}
