package com.bitbyte.pantry.auth.controller;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.dto.ChangeRoleRequest;
import com.bitbyte.pantry.auth.dto.ChangeStatusRequest;
import com.bitbyte.pantry.auth.dto.CreateInviteRequest;
import com.bitbyte.pantry.auth.dto.InviteResponse;
import com.bitbyte.pantry.auth.dto.UpdateUserRequest;
import com.bitbyte.pantry.auth.dto.UserChangeResponse;
import com.bitbyte.pantry.auth.dto.UserDeleteResponse;
import com.bitbyte.pantry.auth.dto.UserPageResponse;
import com.bitbyte.pantry.auth.dto.UserResponse;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.security.Roles;
import com.bitbyte.pantry.auth.service.AdminService;
import com.bitbyte.pantry.common.api.ApiPaths;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1 + "/admin")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService adminService;

    // Пользователи

    @GetMapping("/users")
    public ResponseEntity<UserPageResponse> getUsers(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) String search,
            @RequestParam(name = "role", required = false) String roleFilter,
            @RequestParam(required = false) String status) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.ok(adminService.getUsers(page, limit, search, roleFilter, status));
    }

    @PostMapping("/users/invite")
    public ResponseEntity<InviteResponse> createInvite(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @Valid @RequestBody CreateInviteRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createInvite(req));
    }

    @DeleteMapping("/users/invite/{code}")
    public ResponseEntity<Void> revokeInvite(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable String code) {
        Roles.require(role, Roles.ADMIN);
        adminService.revokeInvite(code);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/users/{userId}")
    public ResponseEntity<UserResponse> getUser(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID userId) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.ok(adminService.getUser(userId));
    }

    @PatchMapping("/users/{userId}")
    public ResponseEntity<UserResponse> updateUser(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateUserRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.ok(adminService.updateUser(userId, req));
    }

    @PatchMapping("/users/{userId}/role")
    public ResponseEntity<UserChangeResponse> changeRole(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID userId,
            @Valid @RequestBody ChangeRoleRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.ok(adminService.changeRole(userId, req.getRole()));
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<UserChangeResponse> changeStatus(
            @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
            @PathVariable UUID userId,
            @Valid @RequestBody ChangeStatusRequest req) {
        Roles.require(role, Roles.ADMIN);
        return ResponseEntity.ok(adminService.changeStatus(userId, req.getStatus()));
    }

    @PatchMapping("/user/{userId}/delete")
    public ResponseEntity<UserDeleteResponse> deleteResponse(
        @RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role,
        @PathVariable UUID userId,
        @Valid @RequestBody ChangeStatusRequest req) {
           Roles.require(role, Roles.ADMIN); 
           return ResponseEntity.ok(adminService.deleteRequest(userId));
        }
}
