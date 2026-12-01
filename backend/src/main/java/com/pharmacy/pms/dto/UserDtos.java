package com.pharmacy.pms.dto;

import com.pharmacy.pms.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class UserDtos {
    private UserDtos() {}

    public record UserRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Username is required") @Size(min = 3, max = 60) String username,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            @NotBlank(message = "Password is required") @Size(min = 6, max = 100) String password,
            @Size(max = 20) String phone,
            @NotNull(message = "Role is required") Role role,
            Boolean active
    ) {}

    public record UserUpdateRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            @Size(min = 6, max = 100, message = "Password must be at least 6 characters") String password,
            @Size(max = 20) String phone,
            @NotNull(message = "Role is required") Role role,
            @NotNull(message = "Active flag is required") Boolean active
    ) {}

    public record UserResponse(
            Long id,
            String fullName,
            String username,
            String email,
            String phone,
            Role role,
            Boolean active,
            LocalDateTime createdAt
    ) {}
}
