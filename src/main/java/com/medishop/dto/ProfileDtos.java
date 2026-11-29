package com.medishop.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ProfileDtos {
    public record CustomerProfile(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            Integer age,
            String medicalProblems,
            String regularMedicines,
            String profileImage) {}

    public record UpdateCustomerProfile(
            @NotBlank @Size(max = 160) String fullName,
            @Size(max = 40) String phone,
            @Size(max = 1000) String address,
            @Min(1) @Max(120) Integer age,
            @Size(max = 2000) String medicalProblems,
            @Size(max = 2000) String regularMedicines,
            @Size(max = 500000) String profileImage) {}

    public record AdminCustomer(Long id, String fullName, String email, String phone, boolean enabled) {}
}
