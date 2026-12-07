package com.bitbyte.pantry.menu.controller;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.menu.dto.ManualStopResponse;
import com.bitbyte.pantry.menu.dto.OffersResponse;
import com.bitbyte.pantry.menu.dto.StopListResponse;
import com.bitbyte.pantry.menu.service.OffersService;
import com.bitbyte.pantry.menu.service.StopListService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1)
@RequiredArgsConstructor
public class MenuController {
    private final StopListService stopListService;
    private final OffersService offersService;

    @GetMapping("/stop-list")
    public ResponseEntity<StopListResponse> getStopList(
            @RequestParam(required = false) String reason,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(stopListService.getStopList(reason, page, limit));
    }

    @PutMapping("/stop-list/{dishId}")
    public ResponseEntity<ManualStopResponse> stopDish(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID dishId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(stopListService.setManualStop(dishId, true));
    }

    @DeleteMapping("/stop-list/{dishId}")
    public ResponseEntity<ManualStopResponse> resumeDish(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID dishId) {
        Roles.require(role, Roles.STAFF);
        return ResponseEntity.ok(stopListService.setManualStop(dishId, false));
    }

    @GetMapping("/offers")
    public ResponseEntity<OffersResponse> getOffers(
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Double minPriority) {
        return ResponseEntity.ok(offersService.getOffers(limit, minPriority));
    }
}
