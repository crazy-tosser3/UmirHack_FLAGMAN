package com.bitbyte.pantry.catalog.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.catalog.dto.CreateDishesRequest;
import com.bitbyte.pantry.catalog.dto.CreateIngredientsRequest;
import com.bitbyte.pantry.catalog.dto.DishPageResponse;
import com.bitbyte.pantry.catalog.dto.IngredientPageResponse;
import com.bitbyte.pantry.catalog.service.CatalogService;
import com.bitbyte.pantry.common.api.ApiPaths;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1)
@RequiredArgsConstructor
public class CatalogController {
    private final CatalogService catalogService;

    // Ингредиенты

    @GetMapping("/ingredients")
    public ResponseEntity<IngredientPageResponse> getIngredients(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(catalogService.getIngredients(page, limit, search));
    }

    @PostMapping("/ingredients")
    public ResponseEntity<IngredientPageResponse> createIngredients(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @Valid @RequestBody CreateIngredientsRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createIngredients(req));
    }

    // Блюда

    @GetMapping("/dishes")
    public ResponseEntity<DishPageResponse> getDishes(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active) {
        return ResponseEntity.ok(catalogService.getDishes(page, limit, search, active));
    }

    @PostMapping("/dishes")
    public ResponseEntity<DishPageResponse> createDishes(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @Valid @RequestBody CreateDishesRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createDishes(req));
    }
}
