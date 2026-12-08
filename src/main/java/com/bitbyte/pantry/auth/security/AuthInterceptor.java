package com.bitbyte.pantry.auth.security;

import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.bitbyte.pantry.auth.access.AccessGuard;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.service.JwtService;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.restaurant.entity.RestaurantMembershipEntity;
import com.bitbyte.pantry.restaurant.model.MembershipStatus;
import com.bitbyte.pantry.restaurant.repository.RestaurantMembershipRepository;
import com.bitbyte.pantry.supply.service.SupplierApiKeyService;
import com.bitbyte.pantry.tenant.TenantContext;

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
    public static final String ACCOUNT_ID_ATTR = "auth.accountId";
    public static final String ORG_ID_ATTR = "auth.orgId";
    public static final String RESTAURANT_ID_ATTR = "auth.restaurantId";
    public static final String ROLE_ATTR = "auth.role";
    public static final String API_KEY_ID_ATTR = "auth.apiKeyId";

    private static final String BEARER = "Bearer ";
    private static final String API_KEY_HEADER = "X-API-Key";

    private final JwtService jwtService;
    private final SupplierApiKeyService supplierApiKeyService;
    private final AccessGuard accessGuard;
    private final RestaurantMembershipRepository membershipRepo;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        TenantContext.clear();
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
            request.setAttribute(ACCOUNT_ID_ATTR, auth.accountId());
            request.setAttribute(ORG_ID_ATTR, auth.orgId());
            request.setAttribute(ROLE_ATTR, Role.SUPPLIER);
            request.setAttribute(API_KEY_ID_ATTR, auth.keyId());
            accessGuard.check(auth.userId());
            return true;
        }

        if (bearerToken == null) {
            throw unauthorized();
        }

        try {
            Claims claims = jwtService.parse(bearerToken);
            UUID userId = UUID.fromString(claims.getSubject());
            UUID accountId = optionalUuid(claims.get("acc", String.class));
            UUID orgId = optionalUuid(claims.get("org", String.class));
            UUID restaurantId = optionalUuid(claims.get("rst", String.class));
            Role role = Role.fromValue(claims.get("role", String.class));

            if (restaurantId != null) {
                RestaurantMembershipEntity membership = membershipRepo
                        .findByRestaurantIdAndUserIdAndStatus(restaurantId, userId, MembershipStatus.ACTIVE)
                        .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_ACCESS_DENIED",
                                "Нет доступа к этому ресторану"));
                role = membership.getRole();
                TenantContext.set(restaurantId);
            }

            request.setAttribute(USER_ID_ATTR, userId);
            request.setAttribute(ACCOUNT_ID_ATTR, accountId != null ? accountId : userId);
            request.setAttribute(ORG_ID_ATTR, orgId);
            request.setAttribute(RESTAURANT_ID_ATTR, restaurantId);
            request.setAttribute(ROLE_ATTR, role);
            accessGuard.check(userId, restaurantId);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            throw unauthorized();
        }
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        TenantContext.clear();
    }

    private static UUID optionalUuid(String value) {
        return value == null || value.isBlank() ? null : UUID.fromString(value);
    }

    private static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Требуется действительный access token");
    }
}
