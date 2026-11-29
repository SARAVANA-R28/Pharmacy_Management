package com.medishop.controller;

import com.medishop.dto.OrderDtos.OrderView;
import com.medishop.model.*;
import com.medishop.repository.CartItemRepository;
import com.medishop.repository.OrderRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class OrderController {
    private final CartItemRepository cartItems;
    private final OrderRepository orders;

    public OrderController(CartItemRepository cartItems, OrderRepository orders) {
        this.cartItems = cartItems;
        this.orders = orders;
    }

    @PostMapping("/orders")
    @Transactional
    public ResponseEntity<?> checkout(@AuthenticationPrincipal User user,
                                      @RequestBody Map<String, Object> request) {
        if (!"LOCAL_TEST".equals(request.get("paymentMode")))
            return ResponseEntity.badRequest().body(Map.of("message", "Choose the MediShop local test payment option."));
        if (!Boolean.TRUE.equals(request.get("paymentApproved")))
            return ResponseEntity.status(402).body(Map.of("message", "Test payment was not approved. No order was placed."));
        String address = String.valueOf(request.getOrDefault("address", ""));
        if (address.isBlank()) return ResponseEntity.badRequest().body(Map.of("message", "Delivery address is required."));
        List<CartItem> cart = cartItems.findByUser(user);
        if (cart.isEmpty()) return ResponseEntity.badRequest().body(Map.of("message", "Your cart is empty."));

        Order order = new Order();
        order.setCustomer(user);
        order.setDeliveryAddress(address);
        order.setPaymentStatus("TEST_PAID");
        order.setPaymentReference("MEDI_TEST_" + UUID.randomUUID());
        order.recordStatus("PLACED");
        BigDecimal total = BigDecimal.ZERO;

        for (CartItem cartItem : cart) {
            Medicine medicine = cartItem.getMedicine();
            if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(LocalDate.now()))
                return ResponseEntity.badRequest().body(Map.of("message", medicine.getName() + " is expired."));
            if (medicine.getStockQuantity() == null || cartItem.getQuantity() > medicine.getStockQuantity())
                return ResponseEntity.badRequest().body(Map.of("message", "Stock changed for " + medicine.getName() + ". Please update your cart."));
            if (medicine.isPrescriptionRequired() && !Boolean.TRUE.equals(request.get("prescriptionVerified")))
                return ResponseEntity.badRequest().body(Map.of("message", "Prescription verification is required for " + medicine.getName() + "."));

            medicine.setStockQuantity(medicine.getStockQuantity() - cartItem.getQuantity());
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setMedicine(medicine);
            item.setMedicineName(medicine.getName());
            item.setQuantity(cartItem.getQuantity());
            item.setUnitPrice(medicine.getSellingPrice());
            order.getItems().add(item);
            total = total.add(medicine.getSellingPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity())));
        }
        order.setTotalAmount(total);
        Order saved = orders.save(order);
        cartItems.deleteByUser(user);
        return ResponseEntity.ok(OrderView.from(saved));
    }

    @GetMapping("/orders/my")
    @Transactional(readOnly = true)
    public List<OrderView> myOrders(@AuthenticationPrincipal User user) {
        return orders.findByCustomerOrderByCreatedAtDesc(user).stream().map(OrderView::from).toList();
    }

    @GetMapping("/orders/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> order(@AuthenticationPrincipal User user, @PathVariable Long id) {
        return orders.findById(id)
                .filter(order -> order.getCustomer().getId().equals(user.getId()) || user.getRole() == Role.ADMIN)
                .<ResponseEntity<?>>map(order -> ResponseEntity.ok(OrderView.from(order)))
                .orElseGet(() -> ResponseEntity.status(403).body(Map.of("message", "You cannot view this order.")));
    }
}
