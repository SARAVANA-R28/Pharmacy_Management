package com.medishop.dto;

import com.medishop.model.Order;
import com.medishop.model.OrderItem;
import com.medishop.model.OrderStatusHistory;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

public final class OrderDtos {
    private OrderDtos() {}

    public record OrderView(
            Long id,
            String customerName,
            String customerEmail,
            String deliveryAddress,
            String status,
            String paymentStatus,
            String paymentReference,
            BigDecimal totalAmount,
            Instant createdAt,
            List<ItemView> items,
            List<StatusView> statusHistory) {

        public static OrderView from(Order order) {
            return new OrderView(
                    order.getId(),
                    order.getCustomer().getFullName(),
                    order.getCustomer().getEmail(),
                    order.getDeliveryAddress(),
                    order.getStatus(),
                    order.getPaymentStatus(),
                    order.getPaymentReference(),
                    order.getTotalAmount(),
                    order.getCreatedAt(),
                    order.getItems().stream().map(OrderView::itemView).toList(),
                    statusHistory(order));
        }

        private static List<StatusView> statusHistory(Order order) {
            List<StatusView> history = order.getStatusHistory().stream()
                    .sorted(Comparator.comparing(OrderStatusHistory::getChangedAt)
                            .thenComparing(OrderStatusHistory::getId))
                    .map(event -> new StatusView(event.getStatus(), event.getChangedAt()))
                    .toList();
            if (history.isEmpty())
                return List.of(new StatusView("PLACED", order.getCreatedAt()));
            if (history.stream().noneMatch(event -> "PLACED".equals(event.status())))
                return Stream.concat(Stream.of(new StatusView("PLACED", order.getCreatedAt())), history.stream()).toList();
            return history;
        }

        private static ItemView itemView(OrderItem item) {
            return new ItemView(item.getMedicine().getId(),
                    item.getMedicineName() == null ? item.getMedicine().getName() : item.getMedicineName(),
                    item.getQuantity(), item.getUnitPrice());
        }
    }

    public record ItemView(Long medicineId, String medicineName, Integer quantity, BigDecimal unitPrice) {}
    public record StatusView(String status, Instant changedAt) {}
}
