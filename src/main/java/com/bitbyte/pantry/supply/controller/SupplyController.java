package com.bitbyte.pantry.supply.controller;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.catalog.dto.IngredientPageResponse;
import com.bitbyte.pantry.catalog.service.CatalogService;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.supply.dto.CreateSupplyPlanRequest;
import com.bitbyte.pantry.supply.dto.SupplyPlanPageResponse;
import com.bitbyte.pantry.supply.dto.SupplyPlanResponse;
import com.bitbyte.pantry.supply.service.SupplyPlanService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Внешний API поставщика. Доступен по API-ключу ({@code pantry-...}) или
 * по JWT поставщика.
 */
@RestController
@RequestMapping(ApiPaths.V1 + "/supply")
@RequiredArgsConstructor
public class SupplyController {

    private final SupplyPlanService supplyPlanService;
    private final CatalogService catalogService;

    @GetMapping("/ingredients")
    public ResponseEntity<IngredientPageResponse> getIngredients(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search) {
        Roles.require(role, Roles.SUPPLIER);
        return ResponseEntity.ok(catalogService.getIngredients(page, limit, search));
    }

    @PostMapping("/plans")
    public ResponseEntity<SupplyPlanResponse> createPlan(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID supplierId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @Valid @RequestBody CreateSupplyPlanRequest req) {
        Roles.require(role, Roles.SUPPLIER);
        return ResponseEntity.status(HttpStatus.CREATED).body(supplyPlanService.create(supplierId, req));
    }

    @GetMapping("/plans")
    public ResponseEntity<SupplyPlanPageResponse> getOwnPlans(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID supplierId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String status) {
        Roles.require(role, Roles.SUPPLIER);
        return ResponseEntity.ok(supplyPlanService.getOwnPlans(supplierId, page, limit, status));
    }

    @GetMapping("/plans/{planId}")
    public ResponseEntity<SupplyPlanResponse> getOwnPlan(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID supplierId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID planId) {
        Roles.require(role, Roles.SUPPLIER);
        return ResponseEntity.ok(supplyPlanService.getOwnPlan(supplierId, planId));
    }

    @DeleteMapping("/plans/{planId}")
    public ResponseEntity<SupplyPlanResponse> cancelPlan(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID supplierId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID planId) {
        Roles.require(role, Roles.SUPPLIER);
        return ResponseEntity.ok(supplyPlanService.cancel(supplierId, planId));
    }
}
