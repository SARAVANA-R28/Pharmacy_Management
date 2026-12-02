package com.medishop.dto;

import com.medishop.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}
    public record RegisterRequest(
            @NotBlank(message = "Enter your name.") @Size(max = 160, message = "Name must be 160 characters or fewer.")
            String fullName,
            @Email(message = "Enter a valid email address.") @NotBlank(message = "Enter your email.")
            @Size(max = 254, message = "Email must be 254 characters or fewer.") String email,
            @NotBlank(message = "Enter your phone number.") @Size(max = 40, message = "Phone number must be 40 characters or fewer.")
            String phone,
            @NotBlank(message = "Enter a password.") @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters.")
            String password,
            @NotBlank(message = "Confirm your password.") @Size(min = 8, max = 72, message = "Password confirmation must be between 8 and 72 characters.")
            String confirmPassword,
            @Size(max = 1000, message = "Address must be 1000 characters or fewer.") String address) {}
    public record AuthResponse(String token, Long id, String fullName, String email, Role role,
                               String profileImage) {}
    public record ErrorResponse(String message) {}
}
