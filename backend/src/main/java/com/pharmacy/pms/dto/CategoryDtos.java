package com.pharmacy.pms.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class CategoryDtos {
    private CategoryDtos() {}

    public record CategoryRequest(
            @NotBlank(message = "Category name is required") @Size(max = 100) String name,
            @Size(max = 255) String description
    ) {}

    public record CategoryResponse(
            Long id,
            String name,
            String description,
            LocalDateTime createdAt
    ) {}
}
