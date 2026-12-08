package com.bitbyte.pantry.deployment.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.deployment.model.ActivationState;
import com.bitbyte.pantry.deployment.model.DeploymentMode;
import com.bitbyte.pantry.deployment.model.InstanceStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "deployment")
@Getter
@Setter
public class DeploymentEntity {

    @Id
    private Boolean id;

    @Column(name = "instance_id", nullable = false, unique = true)
    private UUID instanceId;

    @Column(name = "restaurant_id")
    private UUID restaurantId;

    @Column(name = "org_id")
    private UUID orgId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private DeploymentMode mode;

    @Enumerated(EnumType.STRING)
    @Column(name = "activation_state", nullable = false, length = 24)
    private ActivationState activationState;

    @Column(name = "registry_url", length = 255)
    private String registryUrl;

    @Column(name = "instance_token_enc")
    private String instanceTokenEnc;

    @Column(name = "last_sync_at")
    private Instant lastSyncAt;

    @Column(name = "last_status_version", nullable = false)
    private long lastStatusVersion;

    @Column(name = "grace_until")
    private Instant graceUntil;

    @Column(name = "restaurant_status", length = 16)
    private String restaurantStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "instance_status", nullable = false, length = 24)
    private InstanceStatus instanceStatus;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    protected DeploymentEntity() {
    }

    public DeploymentEntity(DeploymentMode mode, ActivationState activationState, UUID restaurantId, UUID orgId,
            String registryUrl) {
        this.id = true;
        this.instanceId = UUID.randomUUID();
        this.mode = mode;
        this.activationState = activationState;
        this.restaurantId = restaurantId;
        this.orgId = orgId;
        this.registryUrl = registryUrl;
        this.instanceStatus = InstanceStatus.ACTIVE;
        this.lastStatusVersion = 0;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public boolean isActivated() {
        return activationState == ActivationState.ACTIVE;
    }

    public boolean isSuspended() {
        return activationState == ActivationState.SUSPENDED || instanceStatus == InstanceStatus.SUSPENDED
                || instanceStatus == InstanceStatus.REVOKED;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}
