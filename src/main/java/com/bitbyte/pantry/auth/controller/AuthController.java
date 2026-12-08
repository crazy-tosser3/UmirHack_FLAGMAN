package com.bitbyte.pantry.auth.controller;

import java.time.Duration;
import java.util.UUID;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.bitbyte.pantry.auth.config.AuthProperties;
import com.bitbyte.pantry.auth.dto.InviteInfo;
import com.bitbyte.pantry.auth.dto.InviteTokenRequest;
import com.bitbyte.pantry.auth.dto.LoginRequest;
import com.bitbyte.pantry.auth.dto.LoginResponse;
import com.bitbyte.pantry.auth.dto.RegisterRequest;
import com.bitbyte.pantry.auth.dto.RegisterResponse;
import com.bitbyte.pantry.auth.dto.TokenResponse;
import com.bitbyte.pantry.auth.dto.UserResponse;
import com.bitbyte.pantry.auth.security.AuthInterceptor;
import com.bitbyte.pantry.auth.service.AuthService;
import com.bitbyte.pantry.common.api.ApiPaths;
import com.bitbyte.pantry.common.dto.ErrorResponse;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.telegram.dto.TelegramAuthRequest;
import com.bitbyte.pantry.telegram.service.TelegramAuthVerifier;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(ApiPaths.V1 + "/auth")
@RequiredArgsConstructor
public class AuthController {
    private static final String REFRESH_COOKIE = "refresh_token";
    private static final String REFRESH_COOKIE_PATH = "/api/v1/auth";

    private final AuthService authService;
    private final AuthProperties authProperties;
    private final TelegramAuthVerifier telegramVerifier;

    @PostMapping("/signup")
    public ResponseEntity<LoginResponse> signup(@Valid @RequestBody com.bitbyte.pantry.restaurant.dto.SignupRequest req) {
        AuthService.Session<LoginResponse> session = authService.signup(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, refreshCookie(session.refreshToken()).toString())
                .cacheControl(CacheControl.noStore())
                .body(session.body());
    }

    @PostMapping("/switch")
    public ResponseEntity<LoginResponse> switchRestaurant(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            @Valid @RequestBody com.bitbyte.pantry.restaurant.dto.SwitchRestaurantRequest req) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                    "Refresh token отсутствует или недействителен");
        }
        AuthService.Session<LoginResponse> session =
                authService.switchRestaurant(userId, req.getRestaurantId(), refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(session.refreshToken()).toString())
                .cacheControl(CacheControl.noStore())
                .body(session.body());
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest req) {
        RegisterResponse response = new RegisterResponse();
        response.setUser(authService.registerUser(req));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
        AuthService.Session<LoginResponse> session = authService.loginUser(req);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(session.refreshToken()).toString())
                .cacheControl(CacheControl.noStore())
                .body(session.body());
    }

    @PostMapping("/invite/verify")
    public ResponseEntity<InviteInfo> verifyInvite(@Valid @RequestBody InviteTokenRequest req) {
        return ResponseEntity.ok(authService.inviteInfo(req.getCode()));
    }

    // Telegram Login Widget: вход для менеджеров и админов с привязанным Telegram
    @PostMapping("/telegram")
    public ResponseEntity<LoginResponse> loginTelegram(@Valid @RequestBody TelegramAuthRequest req) {
        telegramVerifier.verify(req);
        AuthService.Session<LoginResponse> session = authService.loginTelegram(req.getId());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(session.refreshToken()).toString())
                .cacheControl(CacheControl.noStore())
                .body(session.body());
    }

    @PostMapping("/telegram/link")
    public ResponseEntity<UserResponse> linkTelegram(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @Valid @RequestBody TelegramAuthRequest req) {
        telegramVerifier.verify(req);
        return ResponseEntity.ok(authService.linkTelegram(userId, req.getId(), req.getUsername()));
    }

    @DeleteMapping("/telegram/link")
    public ResponseEntity<UserResponse> unlinkTelegram(@RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId) {
        return ResponseEntity.ok(authService.unlinkTelegram(userId));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        try {
            AuthService.Session<TokenResponse> session = authService.refresh(refreshToken);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, refreshCookie(session.refreshToken()).toString())
                    .cacheControl(CacheControl.noStore())
                    .body(session.body());
        } catch (ApiException e) {
            return ResponseEntity.status(e.getStatus())
                    .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                    .body(ErrorResponse.of(e.getCode(), e.getMessage(), e.getDetails()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(
            @RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId,
            @RequestAttribute(value = AuthInterceptor.RESTAURANT_ID_ATTR, required = false) UUID restaurantId) {
        return ResponseEntity.ok(authService.getMe(userId, restaurantId));
    }

    private ResponseCookie refreshCookie(String value) {
        return buildCookie(value, authProperties.refreshTtl());
    }

    private ResponseCookie clearRefreshCookie() {
        return buildCookie("", Duration.ZERO);
    }

    private ResponseCookie buildCookie(String value, Duration maxAge) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(authProperties.cookieSecure())
                .sameSite(authProperties.cookieSameSite())
                .path(REFRESH_COOKIE_PATH)
                .maxAge(maxAge)
                .build();
    }
}
