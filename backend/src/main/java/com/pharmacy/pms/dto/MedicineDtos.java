package com.pharmacy.pms.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class MedicineDtos {
    private MedicineDtos() {}

    public record MedicineRequest(
            @Size(max = 30) String medicineCode,
            @NotBlank(message = "Medicine name is required") @Size(max = 150) String name,
            @Size(max = 150) String genericName,
            @Size(max = 120) String manufacturer,
            @NotNull(message = "Category is required") Long categoryId,
            @NotBlank(message = "Batch number is required") @Size(max = 60) String batchNumber,
            @NotNull(message = "Quantity is required") @Min(value = 0, message = "Quantity cannot be negative") Integer quantity,
            @NotNull(message = "Price is required") @DecimalMin(value = "0.00", message = "Price cannot be negative") BigDecimal price,
            @NotNull(message = "Expiry date is required") LocalDate expiryDate,
            @NotNull(message = "Reorder level is required") @Min(value = 0, message = "Reorder level cannot be negative") Integer reorderLevel,
            @NotNull(message = "Prescription required flag is required") Boolean prescriptionRequired
    ) {}

    public record StockAdjustmentRequest(
            @NotNull(message = "Quantity is required") @Min(value = 0, message = "Quantity cannot be negative") Integer quantity
    ) {}

    public record MedicineResponse(
            Long id,
            String medicineCode,
            String name,
            String genericName,
            String manufacturer,
            Long categoryId,
            String categoryName,
            String batchNumber,
            Integer quantity,
            BigDecimal price,
            LocalDate expiryDate,
            Integer reorderLevel,
            Boolean prescriptionRequired,
            boolean lowStock,
            boolean expired,
            boolean nearExpiry,
            boolean available,
            LocalDateTime updatedAt
    ) {}

    public record AlertsSummaryResponse(
            List<MedicineResponse> lowStockMedicines,
            List<MedicineResponse> expiredMedicines,
            List<MedicineResponse> nearExpiryMedicines
    ) {}
}
