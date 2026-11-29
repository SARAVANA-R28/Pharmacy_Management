package com.medishop.controller;

import com.medishop.model.Category;
import com.medishop.model.Medicine;
import com.medishop.model.OrderItem;
import com.medishop.model.User;
import com.medishop.dto.OrderDtos.OrderView;
import com.medishop.dto.ProfileDtos.AdminCustomer;
import com.medishop.repository.CategoryRepository;
import com.medishop.repository.MedicineRepository;
import com.medishop.repository.OrderRepository;
import com.medishop.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final MedicineRepository medicines;
    private final CategoryRepository categories;
    private final OrderRepository orders;
    private final UserRepository users;

    public AdminController(MedicineRepository medicines, CategoryRepository categories,
                           OrderRepository orders, UserRepository users) {
        this.medicines = medicines;
        this.categories = categories;
        this.orders = orders;
        this.users = users;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        return Map.of("medicineCount", medicines.count(),
                "categoryCount", categories.count(),
                "orderCount", orders.count(),
                "customerCount", users.findAll().stream().filter(u -> u.getRole().name().equals("CUSTOMER")).count());
    }

    @PostMapping("/medicines")
    public Medicine createMedicine(@RequestBody Medicine medicine) {
        medicine.setId(null);
        if (medicine.getCategory() != null && medicine.getCategory().getId() != null)
            medicine.setCategory(categories.findById(medicine.getCategory().getId()).orElse(medicine.getCategory()));
        return medicines.save(medicine);
    }

    @PutMapping("/medicines/{id}")
    public ResponseEntity<?> updateMedicine(@PathVariable Long id, @RequestBody Medicine update) {
        return medicines.findById(id).map(existing -> {
            existing.setName(update.getName());
            existing.setGenericName(update.getGenericName());
            existing.setPurchasePrice(update.getPurchasePrice());
            existing.setSellingPrice(update.getSellingPrice());
            existing.setBatchNumber(update.getBatchNumber());
            existing.setManufacturingDate(update.getManufacturingDate());
            existing.setExpiryDate(update.getExpiryDate());
            existing.setStockQuantity(update.getStockQuantity());
            existing.setPrescriptionRequired(update.isPrescriptionRequired());
            existing.setImageUrl(update.getImageUrl());
            if (update.getCategory() != null && update.getCategory().getId() != null)
                existing.setCategory(categories.findById(update.getCategory().getId()).orElse(existing.getCategory()));
            return ResponseEntity.ok(medicines.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/medicines/{id}")
    public ResponseEntity<?> deleteMedicine(@PathVariable Long id) {
        if (!medediesExist(id)) return ResponseEntity.notFound().build();
        medicines.deleteById(id);
        return ResponseEntity.noContent().build();
    }
    private boolean medediesExist(Long id) { return medicines.existsById(id); }

    @PostMapping("/categories")
    public Category createCategory(@RequestBody Category category) {
        return categories.save(category);
    }

    @GetMapping("/orders")
    @Transactional(readOnly = true)
    public List<OrderView> allOrders() {
        return orders.findAllByOrderByCreatedAtDesc().stream().map(OrderView::from).toList();
    }

    @PutMapping("/orders/{id}/status")
    @Transactional
    public ResponseEntity<?> updateOrderStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return orders.findById(id).map(order -> {
            String nextStatus = body.get("status");
            Set<String> allowed = switch (order.getStatus()) {
                case "PLACED" -> Set.of("CONFIRMED", "CANCELLED");
                case "CONFIRMED" -> Set.of("PACKED", "CANCELLED");
                case "PACKED" -> Set.of("DISPATCHED");
                case "DISPATCHED" -> Set.of("DELIVERED");
                default -> Set.of();
            };
            if (nextStatus == null || !allowed.contains(nextStatus))
                return ResponseEntity.badRequest().body(Map.of("message", "That order status transition is not allowed."));

            if ("CANCELLED".equals(nextStatus)) {
                for (OrderItem item : order.getItems()) {
                    Integer stock = item.getMedicine().getStockQuantity();
                    item.getMedicine().setStockQuantity((stock == null ? 0 : stock) + item.getQuantity());
                }
                order.setPaymentStatus("TEST_REFUNDED");
            }
            order.recordStatus(nextStatus);
            return ResponseEntity.ok(OrderView.from(orders.save(order)));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/customers")
    public List<AdminCustomer> customers() {
        return users.findAll().stream()
                .filter(u -> u.getRole().name().equals("CUSTOMER"))
                .map(u -> new AdminCustomer(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.isEnabled()))
                .toList();
    }

    @GetMapping("/profile")
    public User profile(@AuthenticationPrincipal User user) {
        return user;
    }

    @PutMapping("/profile")
    public User updateProfile(@AuthenticationPrincipal User user, @RequestBody User update) {
        user.setFullName(update.getFullName());
        user.setPhone(update.getPhone());
        user.setAddress(update.getAddress());
        user.setProfileImage(update.getProfileImage());
        return users.save(user);
    }
}
