package com.bitbyte.pantry.auth.service;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.access.AccessGuard;
import com.bitbyte.pantry.auth.dto.InviteInfo;
import com.bitbyte.pantry.auth.dto.LoginRequest;
import com.bitbyte.pantry.auth.dto.LoginResponse;
import com.bitbyte.pantry.auth.dto.RegisterRequest;
import com.bitbyte.pantry.auth.dto.TokenResponse;
import com.bitbyte.pantry.auth.dto.UserResponse;
import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.mapper.UserMapper;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.restaurant.dto.RestaurantSummary;
import com.bitbyte.pantry.restaurant.dto.SignupRequest;
import com.bitbyte.pantry.restaurant.entity.RestaurantEntity;
import com.bitbyte.pantry.restaurant.entity.RestaurantMembershipEntity;
import com.bitbyte.pantry.restaurant.service.RestaurantService;

@Service
public class AuthService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final InviteService inviteService;
    private final AccessGuard accessGuard;
    private final RestaurantService restaurantService;
    private final String dummyHash;

    public AuthService(PasswordEncoder passwordEncoder, UserRepository userRepository,
            JwtService jwtService, RefreshTokenService refreshTokenService, InviteService inviteService,
            AccessGuard accessGuard, RestaurantService restaurantService) {
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.inviteService = inviteService;
        this.accessGuard = accessGuard;
        this.restaurantService = restaurantService;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public record Session<T>(T body, String refreshToken) {
    }

    /** Публичная регистрация: аккаунт + первый ресторан, создатель становится admin. */
    @Transactional
    public Session<LoginResponse> signup(SignupRequest data) {
        String email = normalizeEmail(data.getEmail());
        if (userRepository.existsByEmail(email)) {
            throw emailExists();
        }

        UserEntity user = new UserEntity(data.getName().trim(), email,
                passwordEncoder.encode(data.getPassword()));
        user.setRole(Role.EMPLOYEE);
        try {
            user = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw emailExists();
        }

        RestaurantEntity restaurant = restaurantService.createRestaurant(user, data.getRestaurantName());
        RestaurantMembershipEntity membership = restaurantService.requireMembership(user.getId(), restaurant.getId());
        return startSession(user, membership);
    }

    @Transactional
    public UserResponse registerUser(RegisterRequest data) {
        String email = normalizeEmail(data.getEmail());
        String code = data.getCode().trim();

        UserEntity existing = userRepository.findByEmail(email).orElse(null);
        UUID inviteRestaurant = inviteService.restaurantId(code).orElse(null);

        if (existing != null) {
            if (inviteRestaurant == null) {
                // Валидное глобальное приглашение не тратим на занятую почту.
                if (inviteService.find(code).isPresent()) {
                    throw emailExists();
                }
            } else {
                // Ресторанное приглашение можно принять существующим аккаунтом,
                // но только подтвердив пароль.
                boolean passwordOk = existing.getPasswordHash() != null
                        && passwordEncoder.matches(data.getPassword(), existing.getPasswordHash());
                if (!passwordOk) {
                    throw emailExists();
                }
            }
        }

        InviteService.Consumed invite = inviteService.consume(code)
                .orElseThrow(AuthService::inviteNotFound);
        Role role = parseRole(invite.role());

        if (existing != null) {
            restaurantService.joinByInvite(invite.restaurantId(), existing, role);
            return UserMapper.toResponse(existing);
        }

        String hashPassword = passwordEncoder.encode(data.getPassword());
        UserEntity newUser = new UserEntity(data.getName().trim(), email, hashPassword);
        newUser.setRole(invite.restaurantId() == null ? role : Role.EMPLOYEE);

        try {
            newUser = userRepository.saveAndFlush(newUser);
        } catch (DataIntegrityViolationException e) {
            throw emailExists();
        }

        if (invite.restaurantId() != null) {
            restaurantService.joinByInvite(invite.restaurantId(), newUser, role);
        }
        return UserMapper.toResponse(newUser);
    }

    public Session<LoginResponse> loginUser(LoginRequest data) {
        UserEntity user = userRepository.findByEmail(normalizeEmail(data.getEmail())).orElse(null);

        boolean hasPassword = user != null && user.getPasswordHash() != null;
        boolean passwordOk = passwordEncoder.matches(data.getPassword(), hasPassword ? user.getPasswordHash() : dummyHash);
        if (!hasPassword || !passwordOk) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Неверный email или пароль");
        }
        accessGuard.check(user);
        return chooseSession(user);
    }

    /** Активный ресторан из refresh-сессии; без членства — legacy self-hosted вход. */
    public Session<LoginResponse> switchRestaurant(UUID userId, UUID restaurantId, String refreshToken) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        RestaurantMembershipEntity membership = restaurantService.requireMembership(userId, restaurantId);
        accessGuard.check(user, restaurantId);
        refreshTokenService.revoke(refreshToken);
        return startSession(user, membership);
    }

    public InviteInfo inviteInfo(String code) {
        String trimmed = code.trim();
        Role role = inviteService.find(trimmed).map(AuthService::parseRole).orElseThrow(AuthService::inviteNotFound);

        InviteInfo info = new InviteInfo();
        info.setRole(role);
        info.setExpiresAt(inviteService.expiresAt(trimmed).orElse(null));
        info.setRemainingClicks(inviteService.remainingClicks(trimmed).filter(c -> c > 0).orElse(null));
        return info;
    }

    private static Role parseRole(String role) {
        try {
            return Role.valueOf(role.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw inviteNotFound();
        }
    }

    private static ApiException inviteNotFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "INVITE_NOT_FOUND",
                "Приглашение недействительно, уже использовано или истекло");
    }

    private Session<LoginResponse> chooseSession(UserEntity user) {
        RestaurantMembershipEntity membership = restaurantService.firstMembership(user.getId());
        return membership != null ? startSession(user, membership) : startSession(user);
    }

    private Session<LoginResponse> startSession(UserEntity user, RestaurantMembershipEntity membership) {
        RestaurantEntity restaurant = restaurantService.restaurant(membership.getRestaurantId());
        accessGuard.check(user, restaurant.getId());

        LoginResponse response = new LoginResponse();
        fillToken(response, user, restaurant.getId(), restaurant.getOrgId(), membership.getRole());

        LoginResponse.User dto = UserMapper.toLoginUser(user);
        dto.setRole(membership.getRole());
        dto.setOrgId(restaurant.getOrgId());
        dto.setRestaurantId(restaurant.getId());
        dto.setRestaurantName(restaurant.getName());
        response.setUser(dto);
        response.setRestaurants(restaurantService.listMine(user.getId()));

        return new Session<>(response, refreshTokenService.issue(user.getId(), restaurant.getId()));
    }

    private Session<LoginResponse> startSession(UserEntity user) {
        LoginResponse response = new LoginResponse();
        fillToken(response, user, null, user.getOrgId(), user.getRole());

        LoginResponse.User dto = UserMapper.toLoginUser(user);
        dto.setRestaurantName(null);
        response.setUser(dto);
        response.setRestaurants(List.of());

        return new Session<>(response, refreshTokenService.issue(user.getId(), null));
    }

    public Session<TokenResponse> refresh(String refreshToken) {
        RefreshTokenService.Rotation rotation = refreshTokenService.rotate(refreshToken);

        UserEntity user = userRepository.findById(rotation.userId()).orElse(null);
        if (user == null) {
            refreshTokenService.revoke(rotation.refreshToken());
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN",
                    "Refresh token отсутствует или недействителен");
        }

        Role role = user.getRole();
        UUID orgId = user.getOrgId();
        try {
            if (rotation.restaurantId() != null) {
                RestaurantMembershipEntity membership =
                        restaurantService.requireMembership(user.getId(), rotation.restaurantId());
                RestaurantEntity restaurant = restaurantService.restaurant(rotation.restaurantId());
                accessGuard.check(user, restaurant.getId());
                role = membership.getRole();
                orgId = restaurant.getOrgId();
            } else {
                accessGuard.check(user);
            }
        } catch (ApiException e) {
            refreshTokenService.revoke(rotation.refreshToken());
            throw e;
        }

        TokenResponse response = new TokenResponse();
        fillToken(response, user, rotation.restaurantId(), orgId, role);
        return new Session<>(response, rotation.refreshToken());
    }

    public void logout(String refreshToken) {
        refreshTokenService.revoke(refreshToken);
    }

    public static boolean canUseTelegram(Role role) {
        return role == Role.MANAGER || role == Role.ADMIN;
    }

    public Session<LoginResponse> loginTelegram(long telegramId) {
        UserEntity user = userRepository.findByTelegramId(telegramId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "TELEGRAM_NOT_LINKED",
                        "Этот Telegram не привязан к аккаунту. Войдите по паролю и привяжите Telegram в профиле"));
        accessGuard.check(user);
        RestaurantMembershipEntity membership = restaurantService.firstMembership(user.getId());
        ensureTelegramAllowed(membership != null ? membership.getRole() : user.getRole());
        return membership != null ? startSession(user, membership) : startSession(user);
    }

    @Transactional
    public UserResponse linkTelegram(UUID userId, long telegramId, String telegramUsername) {
        UserEntity user = activeUser(userId);
        ensureTelegramAllowed(user.getRole());
        userRepository.findByTelegramId(telegramId)
                .filter(other -> !other.getId().equals(userId))
                .ifPresent(other -> {
                    throw telegramTaken();
                });
        user.setTelegramId(telegramId);
        user.setTelegramUsername(telegramUsername);
        try {
            return UserMapper.toResponse(userRepository.saveAndFlush(user));
        } catch (DataIntegrityViolationException e) {
            throw telegramTaken();
        }
    }

    @Transactional
    public UserResponse unlinkTelegram(UUID userId) {
        UserEntity user = activeUser(userId);
        user.setTelegramId(null);
        user.setTelegramUsername(null);
        return UserMapper.toResponse(userRepository.saveAndFlush(user));
    }

    private UserEntity activeUser(UUID userId) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        accessGuard.check(user);
        return user;
    }

    private static void ensureTelegramAllowed(Role role) {
        if (!canUseTelegram(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Вход через Telegram доступен только менеджерам и администраторам");
        }
    }

    private static ApiException telegramTaken() {
        return new ApiException(HttpStatus.CONFLICT, "TELEGRAM_ALREADY_LINKED",
                "Этот Telegram уже привязан к другому аккаунту");
    }

    public UserResponse getMe(UUID userId, UUID restaurantId) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));

        UserResponse response = UserMapper.toResponse(user);
        response.setRestaurants(restaurantService.listMine(userId));

        if (restaurantId != null) {
            RestaurantMembershipEntity membership = restaurantService.requireMembership(userId, restaurantId);
            RestaurantEntity restaurant = restaurantService.restaurant(restaurantId);
            accessGuard.check(user, restaurantId);
            response.setRole(membership.getRole());
            response.setOrgId(restaurant.getOrgId());
            response.setRestaurantId(restaurant.getId());
            response.setRestaurantName(restaurant.getName());
        } else {
            accessGuard.check(user);
        }
        return response;
    }

    private void fillToken(TokenResponse response, UserEntity user, UUID restaurantId, UUID orgId, Role role) {
        response.setAccessToken(jwtService.generateAccessToken(user, restaurantId, orgId, role));
        response.setExpiresIn(jwtService.accessTtlSeconds());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException emailExists() {
        return new ApiException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", "Аккаунт с таким email уже существует");
    }
}
