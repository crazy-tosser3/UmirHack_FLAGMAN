package com.bitbyte.pantry.auth.access;

import java.time.Instant;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.entity.AccountStatusEntity;
import com.bitbyte.pantry.auth.entity.OrgStatusEntity;
import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.model.AccessStatus;
import com.bitbyte.pantry.auth.model.UserStatus;
import com.bitbyte.pantry.auth.repository.AccountStatusRepository;
import com.bitbyte.pantry.auth.repository.OrgStatusRepository;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.deployment.entity.DeploymentEntity;
import com.bitbyte.pantry.deployment.model.ActivationState;
import com.bitbyte.pantry.deployment.service.DeploymentService;
import com.bitbyte.pantry.restaurant.entity.OrganizationEntity;
import com.bitbyte.pantry.restaurant.entity.RestaurantEntity;
import com.bitbyte.pantry.restaurant.model.RestaurantStatus;
import com.bitbyte.pantry.restaurant.repository.OrganizationRepository;
import com.bitbyte.pantry.restaurant.repository.RestaurantRepository;
import com.bitbyte.pantry.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

/**
 * Проверяет статус аккаунта, организации и инстанса на каждом запросе.
 *
 * <p>Если на инстансе есть проверенный снапшот реестра, источником истины
 * считается он; {@code users.status} остаётся локальным дополнительным
 * запретом. Локальная разблокировка не может снять блокировку реестра.
 */
@Component
@RequiredArgsConstructor
public class AccessGuard {

    private final UserRepository userRepo;
    private final AccountStatusRepository accountStatusRepo;
    private final OrgStatusRepository orgStatusRepo;
    private final DeploymentService deploymentService;
    private final RestaurantRepository restaurantRepo;
    private final OrganizationRepository organizationRepo;

    @Transactional(readOnly = true)
    public void check(UUID userId) {
        UserEntity user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        check(user);
    }

    @Transactional(readOnly = true)
    public void check(UUID userId, UUID restaurantId) {
        UserEntity user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        check(user, restaurantId);
    }

    /** Проверяет аккаунт и, если задан, выбранный ресторан и его организацию. */
    public void check(UserEntity user, UUID restaurantId) {
        check(user);
        if (restaurantId != null) {
            checkRestaurant(user, restaurantId);
        }
    }

    private void checkRestaurant(UserEntity user, UUID restaurantId) {
        if (restaurantId.equals(TenantContext.LOCAL_RESTAURANT_ID)) {
            return;
        }
        RestaurantEntity restaurant = restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_ACCESS_DENIED",
                        "Ресторан не найден или недоступен"));
        if (restaurant.getStatus() == RestaurantStatus.SUSPENDED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_SUSPENDED",
                    "Доступ к ресторану приостановлен");
        }
        OrganizationEntity organization = organizationRepo.findById(restaurant.getOrgId()).orElse(null);
        if (organization != null && organization.getStatus() == RestaurantStatus.SUSPENDED) {
            throw blocked("ORG_DISABLED", "Доступ ограничен на уровне организации", user,
                    "org_suspended", null, 0);
        }
    }

    public void check(UserEntity user) {
        DeploymentEntity deployment = deploymentService.current();

        if (deploymentService.properties().activationRequired()
                && deployment.getActivationState() == ActivationState.UNACTIVATED) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "INSTANCE_NOT_ACTIVATED",
                    "Инстанс ещё не активирован");
        }
        if (deployment.isSuspended()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "INSTANCE_SUSPENDED",
                    "Доступ к инстансу приостановлен");
        }
        if (deploymentService.properties().activationRequired() && deployment.isActivated()
                && Instant.now().isAfter(deploymentService.graceDeadline())) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STATUS_SYNC_REQUIRED",
                    "Не удалось подтвердить статус доступа: нет связи с системой аккаунтов");
        }
        if ("SUSPENDED".equalsIgnoreCase(deployment.getRestaurantStatus())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "RESTAURANT_SUSPENDED",
                    "Доступ к ресторану приостановлен");
        }

        if (user.getStatus() == UserStatus.PENDING_VERIFICATION) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_NOT_ACTIVATED",
                    "Аккаунт еще не активирован по приглашению");
        }
        if (user.getStatus() == UserStatus.DISABLED) {
            throw blocked("ACCOUNT_DISABLED", "ID Аккаунта отключен", user,
                    user.getBlockedReason() != null ? user.getBlockedReason() : "local_admin",
                    user.getBlockedAt(), user.getStatusVersion());
        }

        if (deployment.isActivated() && deploymentService.hasVerifiedSnapshot()) {
            checkRegistryAccount(user);
            checkRegistryOrg(user);
        }
    }

    private void checkRegistryAccount(UserEntity user) {
        AccountStatusEntity status = accountStatusRepo.findById(user.getAccountId())
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STATUS_UNVERIFIED",
                        "Статус аккаунта не подтверждён реестром"));
        if (status.getStatus() == AccessStatus.BLOCKED) {
            throw blocked("ACCOUNT_DISABLED", "ID Аккаунта отключен", user,
                    status.getReasonCode(), status.getBlockedAt(), status.getStatusVersion());
        }
    }

    private void checkRegistryOrg(UserEntity user) {
        if (user.getOrgId() == null) {
            return;
        }
        OrgStatusEntity status = orgStatusRepo.findById(user.getOrgId())
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "STATUS_UNVERIFIED",
                        "Статус организации не подтверждён реестром"));
        if (status.getStatus() == AccessStatus.BLOCKED) {
            throw blocked("ORG_DISABLED", "Доступ ограничен на уровне организации", user,
                    status.getReasonCode(), status.getBlockedAt(), status.getStatusVersion());
        }
    }

    private ApiException blocked(String code, String message, UserEntity user, String reason,
            Instant blockedAt, long statusVersion) {
        DeploymentEntity deployment = deploymentService.current();
        BlockDetails details = new BlockDetails(
                user.getAccountId(),
                user.getOrgId(),
                reason,
                blockedAt,
                statusVersion,
                deploymentService.properties().supportUrl(),
                deployment.getMode().apiValue(),
                Instant.now());
        return new ApiException(HttpStatus.FORBIDDEN, code, message, details);
    }
}
