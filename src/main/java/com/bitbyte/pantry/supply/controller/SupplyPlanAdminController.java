package com.bitbyte.pantry.supply.controller;

import java.time.Instant;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.supply.dto.SupplyPlanPageResponse;
import com.bitbyte.pantry.supply.dto.SupplyPlanResponse;
import com.bitbyte.pantry.supply.dto.RejectSupplyPlanRequest;
import com.bitbyte.pantry.supply.service.SupplyPlanService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Просмотр заявок поставщиков менеджером и администратором. */
@RestController
@RequestMapping(ApiPaths.V1 + "/supply-plans")
@RequiredArgsConstructor
public class SupplyPlanAdminController {

    private final SupplyPlanService supplyPlanService;

    @GetMapping
    public ResponseEntity<SupplyPlanPageResponse> getPlans(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) UUID supplierId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) String search) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(supplyPlanService.getAllPlans(supplierId, status, from, to, search, page, limit));
    }

    @GetMapping("/{planId}")
    public ResponseEntity<SupplyPlanResponse> getPlan(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID planId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(supplyPlanService.getPlan(planId));
    }

    @PatchMapping("/{planId}/reject")
    public ResponseEntity<SupplyPlanResponse> rejectPlan(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID planId,
            @Valid @RequestBody(required = false) RejectSupplyPlanRequest req) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(supplyPlanService.reject(planId, req == null ? null : req.getReason()));
    }
}
