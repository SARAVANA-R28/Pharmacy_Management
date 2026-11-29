package com.medishop.dto;

import com.medishop.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {
    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}
    public record RegisterRequest(@NotBlank String fullName, @Email @NotBlank String email,
                                  @NotBlank String phone, @Size(min=8) String password,
                                  @Size(min=8) String confirmPassword, String address) {}
    public record AuthResponse(String token, Long id, String fullName, String email, Role role,
                               String profileImage) {}
    public record ErrorResponse(String message) {}
}
