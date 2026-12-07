package com.bitbyte.pantry.auth.security;

import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.service.JwtService;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.supply.service.SupplierApiKeyService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * Проверяет access-токен или API-ключ поставщика и кладёт в атрибуты запроса
 * пользователя, роль и id ключа.
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {
    public static final String USER_ID_ATTR = "auth.userId";
    public static final String ROLE_ATTR = "auth.role";
    public static final String API_KEY_ID_ATTR = "auth.apiKeyId";

    private static final String BEARER = "Bearer ";
    private static final String API_KEY_HEADER = "X-API-Key";

    private final JwtService jwtService;
    private final SupplierApiKeyService supplierApiKeyService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equals(request.getMethod())) {
            return true;
        }

        String apiKey = request.getHeader(API_KEY_HEADER);
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        String bearerToken = authorization != null && authorization.startsWith(BEARER)
                ? authorization.substring(BEARER.length())
                : null;

        if ((apiKey == null || apiKey.isBlank()) && bearerToken != null
                && bearerToken.startsWith(SupplierApiKeyService.KEY_PREFIX)) {
            apiKey = bearerToken;
        }

        if (apiKey != null && !apiKey.isBlank()) {
            SupplierApiKeyService.Authenticated auth = supplierApiKeyService.authenticate(apiKey.trim());
            request.setAttribute(USER_ID_ATTR, auth.userId());
            request.setAttribute(ROLE_ATTR, Role.SUPPLIER);
            request.setAttribute(API_KEY_ID_ATTR, auth.keyId());
            return true;
        }

        if (bearerToken == null) {
            throw unauthorized();
        }

        try {
            Claims claims = jwtService.parse(bearerToken);
            request.setAttribute(USER_ID_ATTR, UUID.fromString(claims.getSubject()));
            request.setAttribute(ROLE_ATTR, Role.fromValue(claims.get("role", String.class)));
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            throw unauthorized();
        }
    }

    private static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Требуется действительный access token");
    }
}
