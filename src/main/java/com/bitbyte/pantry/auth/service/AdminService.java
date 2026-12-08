package com.bitbyte.pantry.auth.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.config.InviteProperties;
import com.bitbyte.pantry.auth.dto.CreateInviteRequest;
import com.bitbyte.pantry.auth.dto.InviteResponse;
import com.bitbyte.pantry.auth.dto.UpdateUserRequest;
import com.bitbyte.pantry.auth.dto.UserChangeResponse;
import com.bitbyte.pantry.auth.dto.UserDeleteResponse;
import com.bitbyte.pantry.auth.dto.UserPageResponse;
import com.bitbyte.pantry.auth.dto.UserResponse;
import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.mapper.UserMapper;
import com.bitbyte.pantry.auth.model.AccessStatus;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.StatusSource;
import com.bitbyte.pantry.auth.model.UserStatus;
import com.bitbyte.pantry.auth.repository.AccountStatusRepository;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.util.Enums;
import com.bitbyte.pantry.common.util.Paging;
import com.bitbyte.pantry.tenant.TenantContext;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminService {

    private static final Duration MAX_INVITE_TTL = Duration.ofDays(30);

    private final UserRepository userRepo;
    private final AccountStatusRepository accountStatusRepo;
    private final RefreshTokenService refreshTokenService;
    private final InviteService inviteService;
    private final InviteProperties inviteProperties;

    @Transactional(readOnly = true)
    public UserPageResponse getUsers(int page, int limit, String search, String role, String status) {
        ensureGlobalMode();
        Role roleFilter = role == null || role.isBlank() ? null : parseRole(role);
        UserStatus statusFilter = status == null || status.isBlank() ? null : parseStatus(status);

        Specification<UserEntity> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = Paging.likePattern(search);
                p.add(cb.or(cb.like(cb.lower(root.get("name")), pattern, '\\'),
                        cb.like(cb.lower(root.get("email")), pattern, '\\')));
            }
            if (roleFilter != null) {
                p.add(cb.equal(root.get("role"), roleFilter));
            }
            if (statusFilter != null) {
                p.add(cb.equal(root.get("status"), statusFilter));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };

        Page<UserEntity> result = userRepo.findAll(spec,
                Paging.pageable(page, limit, Sort.by(Sort.Direction.DESC, "createdAt")));

        UserPageResponse response = new UserPageResponse();
        response.setItems(result.map(UserMapper::toResponse).getContent());
        response.setPage(page);
        response.setLimit(limit);
        response.setTotal(result.getTotalElements());
        return response;
    }

    public InviteResponse createInvite(CreateInviteRequest data) {
        ensureGlobalMode();
        Instant now = Instant.now();
        Instant expiresAt = data.getExpiresAt() != null ? data.getExpiresAt() : now.plus(inviteProperties.ttl());
        if (!expiresAt.isAfter(now)) {
            throw Paging.validation("expiresAt должен быть в будущем");
        }
        if (expiresAt.isAfter(now.plus(MAX_INVITE_TTL))) {
            throw Paging.validation("expiresAt — не позже чем через " + MAX_INVITE_TTL.toDays() + " дней");
        }
        int clicks = data.getClicks() != null ? data.getClicks() : 1;

        InviteService.Invite invite = inviteService.create(
                data.getRole().name().toLowerCase(Locale.ROOT), expiresAt, clicks);

        InviteResponse response = new InviteResponse();
        response.setInviteUrl(invite.url());
        response.setExpiresAt(invite.expiresAt());
        response.setClicks(invite.clicks());
        return response;
    }

    public void revokeInvite(String code) {
        inviteService.revoke(code);
    }

    @Transactional(readOnly = true)
    public UserResponse getUser(UUID userId) {
        ensureGlobalMode();
        return UserMapper.toResponse(find(userId));
    }

    @Transactional
    public UserResponse updateUser(UUID userId, UpdateUserRequest data) {
        ensureGlobalMode();
        UserEntity user = find(userId);
        if (data.getName() != null) {
            user.setName(data.getName().trim());
        }
        if (data.getEmail() != null) {
            String email = normalizeEmail(data.getEmail());
            if (!email.equals(user.getEmail()) && userRepo.existsByEmail(email)) {
                throw userExists();
            }
            user.setEmail(email);
        }
        try {
            return UserMapper.toResponse(userRepo.saveAndFlush(user));
        } catch (DataIntegrityViolationException e) {
            throw userExists();
        }
    }

    @Transactional
    public UserChangeResponse changeRole(UUID userId, Role role) {
        ensureGlobalMode();
        UserEntity user = find(userId);
        if (user.getRole() == Role.ADMIN && role != Role.ADMIN) {
            ensureNotLastAdmin(user);
        }
        user.setRole(role);
        userRepo.saveAndFlush(user);

        UserChangeResponse response = new UserChangeResponse();
        response.setId(user.getId());
        response.setRole(user.getRole());
        response.setUpdatedAt(user.getUpdatedAt());
        return response;
    }

    @Transactional
    public UserChangeResponse changeStatus(UUID userId, String status) {
        ensureGlobalMode();
        UserStatus newStatus = parseStatus(status);
        if (newStatus == UserStatus.PENDING_VERIFICATION) {
            throw Paging.validation("status: допустимы active, blocked");
        }
        UserEntity user = find(userId);
        if (newStatus == UserStatus.ACTIVE && user.getPasswordHash() == null) {
            newStatus = UserStatus.PENDING_VERIFICATION;
        }
        if (newStatus == UserStatus.ACTIVE && isRegistryBlocked(user)) {
            throw new ApiException(HttpStatus.CONFLICT, "STATUS_MANAGED_BY_REGISTRY",
                    "Аккаунт заблокирован центральной системой аккаунтов");
        }
        if (newStatus == UserStatus.DISABLED && user.getRole() == Role.ADMIN) {
            ensureNotLastAdmin(user);
        }
        user.setStatus(newStatus);
        user.setStatusSource(StatusSource.LOCAL);
        user.setStatusVersion(user.getStatusVersion() + 1);
        if (newStatus == UserStatus.DISABLED) {
            user.setBlockedReason("local_admin");
            user.setBlockedAt(Instant.now());
        } else {
            user.setBlockedReason(null);
            user.setBlockedAt(null);
        }
        userRepo.saveAndFlush(user);
        if (newStatus == UserStatus.DISABLED) {
            refreshTokenService.revokeAll(user.getId());
        }

        UserChangeResponse response = new UserChangeResponse();
        response.setId(user.getId());
        response.setStatus(user.getStatus());
        response.setUpdatedAt(user.getUpdatedAt());
        return response;
    }

    @Transactional
    public UserDeleteResponse deleteRequest(UUID userId) {
        ensureGlobalMode();
        UserEntity user = find(userId);
        if (user.getRole() == Role.ADMIN && user.getStatus() == UserStatus.ACTIVE) {
            ensureNotLastAdmin(user);
        }
        refreshTokenService.revokeAll(userId);
        userRepo.delete(user);
        userRepo.flush();

        UserDeleteResponse response = new UserDeleteResponse();
        response.setId(userId);
        return response;
    }

    /** Глобальный список пользователей — только для self-hosted; в SaaS сотрудники живут в ресторане. */
    private void ensureGlobalMode() {
        if (TenantContext.requested() != null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Управление сотрудниками доступно через ресторан");
        }
    }

    private boolean isRegistryBlocked(UserEntity user) {
        if (user.getStatusSource() == StatusSource.REGISTRY) {
            return true;
        }
        return accountStatusRepo.findById(user.getAccountId())
                .map(status -> status.getStatus() == AccessStatus.BLOCKED)
                .orElse(false);
    }

    private void ensureNotLastAdmin(UserEntity target) {
        List<UserEntity> activeAdmins = userRepo.lockActiveAdmins();
        boolean othersRemain = activeAdmins.stream().anyMatch(a -> !a.getId().equals(target.getId()));
        if (!othersRemain) {
            throw new ApiException(HttpStatus.CONFLICT, "LAST_ADMIN_REQUIRED",
                    "Нельзя понизить или заблокировать последнего активного администратора");
        }
    }

    private UserEntity find(UUID userId) {
        return userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Пользователь не найден"));
    }

    private static Role parseRole(String value) {
        return Enums.parseOrNull(Role.class, value, "role: допустимы admin, manager, employee, supplier");
    }

    private static UserStatus parseStatus(String value) {
        return switch (value.trim().toLowerCase(Locale.ROOT)) {
            case "active" -> UserStatus.ACTIVE;
            case "blocked" -> UserStatus.DISABLED;
            case "pending" -> UserStatus.PENDING_VERIFICATION;
            default -> throw Paging.validation("status: допустимы active, blocked, pending");
        };
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static ApiException userExists() {
        return new ApiException(HttpStatus.CONFLICT, "USER_ALREADY_EXISTS", "Пользователь с таким email уже существует");
    }
}
