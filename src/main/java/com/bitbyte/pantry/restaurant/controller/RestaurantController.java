package com.bitbyte.pantry.restaurant.controller;

import java.util.List;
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
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.dto.ChangeRoleRequest;
import com.bitbyte.pantry.auth.dto.CreateInviteRequest;
import com.bitbyte.pantry.auth.dto.InviteResponse;
import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.restaurant.dto.CreateMemberRequest;
import com.bitbyte.pantry.restaurant.dto.CreateRestaurantRequest;
import com.bitbyte.pantry.restaurant.dto.MemberResponse;
import com.bitbyte.pantry.restaurant.dto.RestaurantSummary;
import com.bitbyte.pantry.restaurant.service.RestaurantService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1 + "/restaurants")
@RequiredArgsConstructor
public class RestaurantController {

    private final RestaurantService restaurantService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<RestaurantSummary>> mine(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId) {
        return ResponseEntity.ok(restaurantService.listMine(userId));
    }

    @PostMapping
    public ResponseEntity<RestaurantSummary> create(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @Valid @RequestBody CreateRestaurantRequest req) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        var restaurant = restaurantService.createRestaurant(user, req.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(restaurantService.summary(userId, restaurant.getId()));
    }

    @GetMapping("/{restaurantId}/members")
    public ResponseEntity<List<MemberResponse>> members(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId) {
        return ResponseEntity.ok(restaurantService.members(userId, restaurantId));
    }

    @PostMapping("/{restaurantId}/members")
    public ResponseEntity<MemberResponse> addMember(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId,
            @Valid @RequestBody CreateMemberRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(restaurantService.addMember(userId, restaurantId, req));
    }

    @PostMapping("/{restaurantId}/invites")
    public ResponseEntity<InviteResponse> createInvite(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId,
            @Valid @RequestBody CreateInviteRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(restaurantService.createInvite(userId, restaurantId, req));
    }

    @DeleteMapping("/{restaurantId}/invites/{code}")
    public ResponseEntity<Void> revokeInvite(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId,
            @PathVariable String code) {
        restaurantService.revokeInvite(userId, restaurantId, code);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{restaurantId}/members/{memberId}")
    public ResponseEntity<MemberResponse> changeRole(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId,
            @PathVariable UUID memberId,
            @Valid @RequestBody ChangeRoleRequest req) {
        return ResponseEntity.ok(restaurantService.changeRole(userId, restaurantId, memberId, req.getRole()));
    }

    @DeleteMapping("/{restaurantId}/members/{memberId}")
    public ResponseEntity<Void> removeMember(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @PathVariable UUID restaurantId,
            @PathVariable UUID memberId) {
        restaurantService.removeMember(userId, restaurantId, memberId);
        return ResponseEntity.noContent().build();
    }
}
