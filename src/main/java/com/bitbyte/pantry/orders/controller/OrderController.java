package com.bitbyte.pantry.orders.controller;

import java.time.Instant;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.orders.dto.ConsumptionResponse;
import com.bitbyte.pantry.orders.dto.CreateOrderRequest;
import com.bitbyte.pantry.orders.dto.OrderPageResponse;
import com.bitbyte.pantry.orders.dto.OrderResponse;
import com.bitbyte.pantry.orders.service.OrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1)
@RequiredArgsConstructor
public class OrderController {
    private static final String IDEMPOTENCY_HEADER = "Idempotency-Key";

    private final OrderService orderService;

    @PostMapping("/orders")
    public ResponseEntity<OrderResponse> createOrder(
            @Valid @RequestBody CreateOrderRequest req,
            @RequestHeader(value = IDEMPOTENCY_HEADER, required = false) String idempotencyKey) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(req, idempotencyKey));
    }

    @GetMapping("/orders")
    public ResponseEntity<OrderPageResponse> getOrders(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) String externalOrderId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(orderService.getOrders(page, limit, status, from, to, externalOrderId));
    }

    @GetMapping("/orders/{orderId}")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID orderId) {
        return ResponseEntity.ok(orderService.getById(orderId));
    }

    @GetMapping("/orders/{orderId}/consumption")
    public ResponseEntity<ConsumptionResponse> getOrderConsumption(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID orderId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(orderService.getConsumption(orderId));
    }
}
