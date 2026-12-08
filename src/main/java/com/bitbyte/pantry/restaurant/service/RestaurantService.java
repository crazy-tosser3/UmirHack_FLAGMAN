package com.bitbyte.pantry.restaurant.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.config.InviteProperties;
import com.bitbyte.pantry.auth.dto.CreateInviteRequest;
import com.bitbyte.pantry.auth.dto.InviteResponse;
import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.auth.service.InviteService;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.restaurant.dto.CreateMemberRequest;
import com.bitbyte.pantry.restaurant.dto.MemberResponse;
import com.bitbyte.pantry.restaurant.dto.RestaurantSummary;
import com.bitbyte.pantry.restaurant.entity.OrganizationEntity;
import com.bitbyte.pantry.restaurant.entity.RestaurantEntity;
import com.bitbyte.pantry.restaurant.entity.RestaurantMembershipEntity;
import com.bitbyte.pantry.restaurant.model.MembershipStatus;
import com.bitbyte.pantry.restaurant.model.RestaurantStatus;
import com.bitbyte.pantry.restaurant.repository.OrganizationRepository;
import com.bitbyte.pantry.restaurant.repository.RestaurantMembershipRepository;
import com.bitbyte.pantry.restaurant.repository.RestaurantRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RestaurantService {

    private static final Duration MAX_INVITE_TTL = Duration.ofDays(30);

    private final OrganizationRepository organizationRepo;
    private final RestaurantRepository restaurantRepo;
    private final RestaurantMembershipRepository membershipRepo;
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final InviteService inviteService;
    private final InviteProperties inviteProperties;

    /** Создаёт организацию, ресторан и членство ADMIN для создателя. */
    @Transactional
    public RestaurantEntity createRestaurant(UserEntity creator, String name) {
        String cleanName = name.trim();
        OrganizationEntity organization = organizationRepo.save(new OrganizationEntity(cleanName));
        RestaurantEntity restaurant = restaurantRepo.save(
                new RestaurantEntity(organization.getId(), cleanName, creator.getId()));
        membershipRepo.save(new RestaurantMembershipEntity(restaurant.getId(), creator.getId(), Role.ADMIN));
        return restaurant;
    }

    @Transactional(readOnly = true)
    public List<RestaurantSummary> listMine(UUID userId) {
        List<RestaurantMembershipEntity> memberships =
                membershipRepo.findByUserIdAndStatusOrderByCreatedAtAsc(userId, MembershipStatus.ACTIVE);
        if (memberships.isEmpty()) {
            return List.of();
        }
        Map<UUID, RestaurantEntity> restaurants = restaurantRepo.findAllById(
                        memberships.stream().map(RestaurantMembershipEntity::getRestaurantId).toList())
                .stream().collect(Collectors.toMap(RestaurantEntity::getId, Function.identity()));

        return memberships.stream()
                .map(m -> restaurants.get(m.getRestaurantId()))
                .filter(r -> r != null)
                .filter(r -> r.getStatus() == RestaurantStatus.ACTIVE)
                .map(r -> new RestaurantSummary(r.getId(), r.getOrgId(), r.getName(), r.getStatus(),
                        memberships.stream()
                                .filter(m -> m.getRestaurantId().equals(r.getId()))
                                .findFirst().map(RestaurantMembershipEntity::getRole).orElse(Role.EMPLOYEE)))
                .toList();
    }

    @Transactional(readOnly = true)
    public RestaurantSummary summary(UUID userId, UUID restaurantId) {
        RestaurantMembershipEntity membership = requireMembership(userId, restaurantId);
        RestaurantEntity restaurant = restaurant(restaurantId);
        return new RestaurantSummary(restaurant.getId(), restaurant.getOrgId(), restaurant.getName(),
                restaurant.getStatus(), membership.getRole());
    }

    /** Первый активный ресторан пользователя — контекст входа по умолчанию. */
    @Transactional(readOnly = true)
    public RestaurantMembershipEntity firstMembership(UUID userId) {
        return membershipRepo.findByUserIdAndStatusOrderByCreatedAtAsc(userId, MembershipStatus.ACTIVE)
                .stream().findFirst().orElse(null);
    }

    @Transactional(readOnly = true)
    public RestaurantMembershipEntity requireMembership(UUID userId, UUID restaurantId) {
        return membershipRepo.findByRestaurantIdAndUserIdAndStatus(restaurantId, userId, MembershipStatus.ACTIVE)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_ACCESS_DENIED",
                        "Нет доступа к этому ресторану"));
    }

    @Transactional(readOnly = true)
    public RestaurantEntity restaurant(UUID restaurantId) {
        return restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "RESTAURANT_NOT_FOUND",
                        "Ресторан не найден"));
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> members(UUID actorId, UUID restaurantId) {
        requireAdmin(actorId, restaurantId);
        List<RestaurantMembershipEntity> memberships = membershipRepo.findByRestaurantIdOrderByCreatedAtAsc(restaurantId);
        Map<UUID, UserEntity> users = userRepo.findAllById(
                        memberships.stream().map(RestaurantMembershipEntity::getUserId).toList())
                .stream().collect(Collectors.toMap(UserEntity::getId, Function.identity()));
        return memberships.stream()
                .filter(m -> users.containsKey(m.getUserId()))
                .map(m -> toMember(m, users.get(m.getUserId())))
                .toList();
    }

    @Transactional
    public MemberResponse addMember(UUID actorId, UUID restaurantId, CreateMemberRequest data) {
        requireAdmin(actorId, restaurantId);
        Role role = validateMemberRole(data.getRole());
        restaurant(restaurantId);

        String email = normalizeEmail(data.getEmail());
        UserEntity user = userRepo.findByEmail(email).orElse(null);
        if (user == null) {
            String password = data.getPassword();
            if (password == null || password.length() < 8) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                        "Для нового сотрудника нужен пароль не короче 8 символов");
            }
            user = new UserEntity(data.getName().trim(), email, passwordEncoder.encode(password));
            user.setRole(Role.EMPLOYEE);
            try {
                user = userRepo.saveAndFlush(user);
            } catch (DataIntegrityViolationException e) {
                user = userRepo.findByEmail(email).orElseThrow(() -> e);
            }
        }

        if (membershipRepo.findByRestaurantIdAndUserId(restaurantId, user.getId()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "MEMBER_ALREADY_EXISTS",
                    "Этот пользователь уже добавлен в ресторан");
        }

        RestaurantMembershipEntity membership = new RestaurantMembershipEntity(restaurantId, user.getId(), role);
        membership = membershipRepo.saveAndFlush(membership);
        return toMember(membership, user);
    }

    /** Присоединяет аккаунт к ресторану по ссылке-приглашению. */
    @Transactional
    public void joinByInvite(UUID restaurantId, UserEntity user, Role role) {
        Role memberRole = validateMemberRole(role);
        RestaurantEntity restaurant = restaurant(restaurantId);
        if (restaurant.getStatus() != RestaurantStatus.ACTIVE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_SUSPENDED",
                    "Ресторан приостановлен");
        }

        Optional<RestaurantMembershipEntity> existing =
                membershipRepo.findByRestaurantIdAndUserId(restaurantId, user.getId());
        if (existing.isPresent()) {
            RestaurantMembershipEntity membership = existing.get();
            if (membership.getStatus() == MembershipStatus.DISABLED) {
                membership.setStatus(MembershipStatus.ACTIVE);
                membership.setRole(memberRole);
                membershipRepo.saveAndFlush(membership);
            }
            return;
        }

        membershipRepo.saveAndFlush(new RestaurantMembershipEntity(restaurantId, user.getId(), memberRole));
    }

    /** Создаёт ссылку-приглашение в конкретный ресторан. */
    public InviteResponse createInvite(UUID actorId, UUID restaurantId, CreateInviteRequest data) {
        requireAdmin(actorId, restaurantId);
        Role role = validateMemberRole(data.getRole());

        Instant now = Instant.now();
        Instant expiresAt = data.getExpiresAt() != null
                ? data.getExpiresAt()
                : now.plus(inviteProperties.ttl());
        if (!expiresAt.isAfter(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "expiresAt должен быть в будущем");
        }
        if (expiresAt.isAfter(now.plus(MAX_INVITE_TTL))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "expiresAt — не позже чем через " + MAX_INVITE_TTL.toDays() + " дней");
        }
        int clicks = data.getClicks() != null ? data.getClicks() : 1;

        InviteService.Invite invite = inviteService.create(
                role.name().toLowerCase(Locale.ROOT), restaurantId, expiresAt, clicks);

        InviteResponse response = new InviteResponse();
        response.setInviteUrl(invite.url());
        response.setExpiresAt(invite.expiresAt());
        response.setClicks(invite.clicks());
        return response;
    }

    /** Отзывает приглашение, только если оно принадлежит этому ресторану. */
    public void revokeInvite(UUID actorId, UUID restaurantId, String code) {
        requireAdmin(actorId, restaurantId);
        Optional<UUID> owner = inviteService.restaurantId(code);
        if (owner.isEmpty() || !owner.get().equals(restaurantId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "INVITE_NOT_FOUND",
                    "Приглашение не найдено");
        }
        inviteService.revoke(code);
    }

    @Transactional
    public MemberResponse changeRole(UUID actorId, UUID restaurantId, UUID userId, Role role) {
        requireAdmin(actorId, restaurantId);
        Role newRole = validateMemberRole(role);
        RestaurantMembershipEntity membership = requireMembership(userId, restaurantId);
        if (membership.getRole() == Role.ADMIN && newRole != Role.ADMIN) {
            ensureNotLastAdmin(restaurantId, userId);
        }
        membership.setRole(newRole);
        membershipRepo.saveAndFlush(membership);
        return toMember(membership, user(userId));
    }

    @Transactional
    public void removeMember(UUID actorId, UUID restaurantId, UUID userId) {
        requireAdmin(actorId, restaurantId);
        RestaurantMembershipEntity membership = requireMembership(userId, restaurantId);
        if (membership.getRole() == Role.ADMIN) {
            ensureNotLastAdmin(restaurantId, userId);
        }
        membershipRepo.delete(membership);
        membershipRepo.flush();
    }

    @Transactional(readOnly = true)
    public void requireAdmin(UUID userId, UUID restaurantId) {
        RestaurantMembershipEntity membership = requireMembership(userId, restaurantId);
        if (membership.getRole() != Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN",
                    "Управление сотрудниками доступно администратору ресторана");
        }
    }

    private void ensureNotLastAdmin(UUID restaurantId, UUID excludedUserId) {
        long admins = membershipRepo.countByRestaurantIdAndRoleAndStatus(
                restaurantId, Role.ADMIN, MembershipStatus.ACTIVE);
        boolean excludedIsAdmin = membershipRepo.findByRestaurantIdAndUserId(restaurantId, excludedUserId)
                .map(m -> m.getRole() == Role.ADMIN && m.getStatus() == MembershipStatus.ACTIVE)
                .orElse(false);
        if (excludedIsAdmin && admins <= 1) {
            throw new ApiException(HttpStatus.CONFLICT, "LAST_ADMIN_REQUIRED",
                    "В ресторане должен остаться хотя бы один администратор");
        }
    }

    private UserEntity user(UUID userId) {
        return userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "Пользователь не найден"));
    }

    private static MemberResponse toMember(RestaurantMembershipEntity membership, UserEntity user) {
        return new MemberResponse(user.getId(), user.getAccountId(), user.getName(), user.getEmail(),
                membership.getRole(), user.getStatus(), membership.getStatus(), membership.getCreatedAt());
    }

    private static Role validateMemberRole(Role role) {
        if (role == null || role == Role.SUPPLIER) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "role: допустимы admin, manager, employee");
        }
        return role;
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
