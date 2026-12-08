package com.bitbyte.pantry.auth.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.AccessStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "account_status")
@Getter
@Setter
public class AccountStatusEntity {

    @Id
    @Column(name = "account_id")
    private UUID accountId;

    @Column(name = "org_id")
    private UUID orgId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private AccessStatus status;

    @Column(name = "status_version", nullable = false)
    private long statusVersion;

    @Column(name = "reason_code", length = 64)
    private String reasonCode;

    @Column(name = "blocked_at")
    private Instant blockedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AccountStatusEntity() {
    }
}
