package com.bitbyte.pantry.inventory.controller;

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
import com.bitbyte.pantry.inventory.dto.CreateDeliveryRequest;
import com.bitbyte.pantry.inventory.dto.DeliveryPageResponse;
import com.bitbyte.pantry.inventory.dto.DeliveryResponse;
import com.bitbyte.pantry.inventory.dto.StockBatchPageResponse;
import com.bitbyte.pantry.inventory.dto.StockPageResponse;
import com.bitbyte.pantry.inventory.service.DeliveryService;
import com.bitbyte.pantry.inventory.service.StockService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1)
@RequiredArgsConstructor
public class InventoryController {
    private static final String IDEMPOTENCY_HEADER = "Idempotency-Key";

    private final DeliveryService deliveryService;
    private final StockService stockService;

    // Поставки

    @PostMapping("/deliveries")
    public ResponseEntity<DeliveryResponse> createDelivery(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @Valid @RequestBody CreateDeliveryRequest req,
            @RequestHeader(value = IDEMPOTENCY_HEADER, required = false) String idempotencyKey) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.status(HttpStatus.CREATED).body(deliveryService.create(req, idempotencyKey));
    }

    @GetMapping("/deliveries")
    public ResponseEntity<DeliveryPageResponse> getDeliveries(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(deliveryService.getDeliveries(page, limit, search, from, to));
    }

    @GetMapping("/deliveries/{deliveryId}")
    public ResponseEntity<DeliveryResponse> getDeliveryById(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID deliveryId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(deliveryService.getById(deliveryId));
    }

    // Склад

    @GetMapping("/stock")
    public ResponseEntity<StockPageResponse> getStock(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(required = false) UUID ingredientId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(stockService.getStock(ingredientId, search, page, limit));
    }

    @GetMapping("/stock/batches")
    public ResponseEntity<StockBatchPageResponse> getStockBatches(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(required = false) UUID ingredientId,
            @RequestParam(required = false) String expiryStatus,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant expiresBefore,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(stockService.getBatches(ingredientId, expiryStatus, expiresBefore, page, limit));
    }
}
