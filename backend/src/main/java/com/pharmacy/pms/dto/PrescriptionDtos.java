package com.pharmacy.pms.dto;

import com.pharmacy.pms.entity.PrescriptionStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class PrescriptionDtos {
    private PrescriptionDtos() {}

    public record PrescriptionItemRequest(
            @NotNull(message = "Medicine ID is required") Long medicineId,
            @Size(max = 100) String dosage,
            @NotNull(message = "Prescribed quantity is required") @Min(value = 1, message = "Quantity must be at least 1") Integer prescribedQuantity,
            @Size(max = 255) String instructions
    ) {}

    public record PrescriptionRequest(
            Long customerId,
            @NotBlank(message = "Customer name is required") @Size(max = 120) String customerName,
            @Size(max = 20) String customerPhone,
            @NotBlank(message = "Doctor name is required") @Size(max = 120) String doctorName,
            @NotNull(message = "Issue date is required") LocalDate issueDate,
            @Size(max = 500) String remarks,
            @NotEmpty(message = "At least one medicine item is required") @Valid List<PrescriptionItemRequest> items
    ) {}

    public record PrescriptionDecisionRequest(
            @Size(max = 500) String remarks
    ) {}

    public record PrescriptionItemResponse(
            Long id,
            Long medicineId,
            String medicineCode,
            String medicineName,
            String dosage,
            Integer prescribedQuantity,
            String instructions
    ) {}

    public record PrescriptionResponse(
            Long id,
            String prescriptionCode,
            Long customerId,
            String customerName,
            String customerPhone,
            String doctorName,
            LocalDate issueDate,
            PrescriptionStatus status,
            String remarks,
            String verifiedByName,
            LocalDateTime verifiedAt,
            LocalDateTime createdAt,
            List<PrescriptionItemResponse> items
    ) {}
}
