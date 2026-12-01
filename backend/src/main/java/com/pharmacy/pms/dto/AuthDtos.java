package com.pharmacy.pms.dto;

import com.pharmacy.pms.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Username is required") @Size(min = 3, max = 60) String username,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email format") String email,
            @NotBlank(message = "Password is required") @Size(min = 6, max = 100) String password,
            @Size(max = 20) String phone
    ) {}

    public record AuthResponse(
            String token,
            Long id,
            String username,
            String fullName,
            String email,
            Role role
    ) {}
}
