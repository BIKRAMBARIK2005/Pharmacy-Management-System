package com.pharmacy.pms.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class SupplierDtos {
    private SupplierDtos() {}

    public record SupplierRequest(
            @NotBlank(message = "Supplier name is required") @Size(max = 150) String name,
            @Size(max = 120) String contactPerson,
            @Email(message = "Invalid email format") @Size(max = 120) String email,
            @NotBlank(message = "Phone is required") @Size(max = 25) String phone,
            @Size(max = 255) String address,
            @Size(max = 40) String gstNumber,
            Boolean active
    ) {}

    public record SupplierResponse(
            Long id,
            String name,
            String contactPerson,
            String email,
            String phone,
            String address,
            String gstNumber,
            Boolean active,
            LocalDateTime createdAt
    ) {}
}
