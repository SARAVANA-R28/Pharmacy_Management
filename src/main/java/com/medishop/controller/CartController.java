package com.medishop.controller;

import com.medishop.model.CartItem;
import com.medishop.model.Medicine;
import com.medishop.model.User;
import com.medishop.repository.CartItemRepository;
import com.medishop.repository.MedicineRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {
    private final CartItemRepository cartItems;
    private final MedicineRepository medicines;

    public CartController(CartItemRepository cartItems, MedicineRepository medicines) {
        this.cartItems = cartItems;
        this.medicines = medicines;
    }

    @GetMapping
    public List<CartItem> all(@AuthenticationPrincipal User user) {
        return cartItems.findByUser(user);
    }

    @PostMapping("/{medicineId}")
    @Transactional
    public ResponseEntity<?> add(@AuthenticationPrincipal User user, @PathVariable Long medicineId,
                                 @RequestBody(required=false) Map<String,Integer> body) {
        Medicine medicine = medicines.findById(medicineId).orElseThrow(() -> new IllegalArgumentException("Medicine not found"));
        if (medicine.getStockQuantity() == null || medicine.getStockQuantity() <= 0)
            return ResponseEntity.badRequest().body(Map.of("message", "This medicine is out of stock."));
        if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(java.time.LocalDate.now()))
            return ResponseEntity.badRequest().body(Map.of("message", "Expired medicines cannot be purchased."));
        CartItem item = cartItems.findByUserAndMedicineId(user, medicineId).orElseGet(CartItem::new);
        int quantity = item.getId() == null ? 1 : item.getQuantity() + 1;
        if (body != null && body.containsKey("quantity")) quantity = body.get("quantity");
        if (quantity < 1) quantity = 1;
        if (quantity > medicine.getStockQuantity())
            return ResponseEntity.badRequest().body(Map.of("message", "Only " + medicine.getStockQuantity() + " units are available."));
        item.setUser(user);
        item.setMedicine(medicine);
        item.setQuantity(quantity);
        cartItems.save(item);
        return ResponseEntity.ok(item);
    }

    @DeleteMapping("/{medicineId}")
    public ResponseEntity<?> remove(@AuthenticationPrincipal User user, @PathVariable Long medicineId) {
        cartItems.findByUserAndMedicineId(user, medicineId).ifPresent(cartItems::delete);
        return ResponseEntity.noContent().build();
    }
}
