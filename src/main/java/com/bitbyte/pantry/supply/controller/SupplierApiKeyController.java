package com.bitbyte.pantry.supply.controller;

import java.util.List;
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
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.supply.dto.CreateSupplierApiKeyRequest;
import com.bitbyte.pantry.supply.dto.SupplierApiKeyCreatedResponse;
import com.bitbyte.pantry.supply.dto.SupplierApiKeyResponse;
import com.bitbyte.pantry.supply.service.SupplierApiKeyService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * Самостоятельное управление API-ключами поставщика.
 *
 * <p>Доступно только после входа по паролю (JWT): по самому API-ключу новый
 * ключ получить нельзя.
 */
@RestController
@RequestMapping(ApiPaths.V1 + "/supplier/api-keys")
@RequiredArgsConstructor
public class SupplierApiKeyController {

    private final SupplierApiKeyService apiKeyService;

    @GetMapping
    public ResponseEntity<List<SupplierApiKeyResponse>> list(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestAttribute(value = AuthInterceptor.API_KEY_ID_ATTR, required = false) UUID apiKeyId) {
        requirePasswordSession(role, apiKeyId);
        return ResponseEntity.ok(apiKeyService.list(userId));
    }

    @PostMapping
    public ResponseEntity<SupplierApiKeyCreatedResponse> create(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestAttribute(value = AuthInterceptor.API_KEY_ID_ATTR, required = false) UUID apiKeyId,
            @Valid @RequestBody(required = false) CreateSupplierApiKeyRequest req) {
        requirePasswordSession(role, apiKeyId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(apiKeyService.create(userId, req == null ? null : req.getName()));
    }

    @DeleteMapping("/{keyId}")
    public ResponseEntity<Void> revoke(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestAttribute(value = AuthInterceptor.API_KEY_ID_ATTR, required = false) UUID apiKeyId,
            @PathVariable UUID keyId) {
        requirePasswordSession(role, apiKeyId);
        apiKeyService.revoke(userId, keyId);
        return ResponseEntity.noContent().build();
    }

    private static void requirePasswordSession(Role role, UUID apiKeyId) {
        Roles.require(role, Roles.SUPPLIER);
        if (apiKeyId != null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Управление API-ключами доступно только после входа по паролю");
        }
    }
}
