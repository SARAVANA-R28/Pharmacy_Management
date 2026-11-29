package com.medishop.controller;

import com.medishop.model.User;
import com.medishop.repository.UserRepository;
import com.medishop.dto.ProfileDtos.CustomerProfile;
import com.medishop.dto.ProfileDtos.UpdateCustomerProfile;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    public CustomerProfile me(@AuthenticationPrincipal User user) {
        return toProfile(user);
    }

    @PutMapping("/me")
    public CustomerProfile update(@AuthenticationPrincipal User user,
                                  @Valid @RequestBody UpdateCustomerProfile update) {
        user.setFullName(update.fullName().trim());
        user.setPhone(update.phone());
        user.setAddress(update.address());
        user.setAge(update.age());
        user.setMedicalProblems(update.medicalProblems());
        user.setRegularMedicines(update.regularMedicines());
        user.setProfileImage(update.profileImage());
        return toProfile(users.save(user));
    }

    private CustomerProfile toProfile(User user) {
        return new CustomerProfile(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.getAddress(), user.getAge(), user.getMedicalProblems(), user.getRegularMedicines(),
                user.getProfileImage());
    }
}
