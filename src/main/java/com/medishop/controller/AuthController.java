package com.medishop.controller;

import com.medishop.dto.AuthDtos.*;
import com.medishop.model.Role;
import com.medishop.model.User;
import com.medishop.repository.UserRepository;
import com.medishop.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwtService) {
        this.users = users;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim()).orElse(null);
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse("No account exists with this email."));
        if (!user.isEnabled()) return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ErrorResponse("This account is disabled."));
        if (!encoder.matches(request.password(), user.getPassword())) return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse("The email or password is incorrect."));
        return ResponseEntity.ok(buildResponse(user));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword()))
            return ResponseEntity.badRequest().body(new ErrorResponse("Password and confirmation do not match."));
        if (users.existsByEmailIgnoreCase(request.email().trim()))
            return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse("An account already exists with this email."));
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(request.email().trim().toLowerCase());
        user.setPhone(request.phone().trim());
        user.setAddress(request.address());
        user.setPassword(encoder.encode(request.password()));
        user.setRole(Role.CUSTOMER);
        user.setEnabled(true);
        users.save(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(buildResponse(user));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@AuthenticationPrincipal User user) {
        if (user == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse("Your session is no longer valid. Please log in again."));
        return ResponseEntity.ok(buildResponse(user));
    }

    private AuthResponse buildResponse(User user) {
        String token = jwtService.generateToken(user.getEmail(), user.getRole().name());
        return new AuthResponse(token, user.getId(), user.getFullName(), user.getEmail(),
                user.getRole(), user.getProfileImage());
    }
}
