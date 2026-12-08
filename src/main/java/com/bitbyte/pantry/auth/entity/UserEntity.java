package com.bitbyte.pantry.auth.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.StatusSource;
import com.bitbyte.pantry.auth.model.UserStatus;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
@Setter
@Getter
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserStatus status;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant updatedAt;

    @Column(unique = true)
    private Long telegramId;

    @Column(length = 64)
    private String telegramUsername;

    /** Глобальный Account ID. Для локально созданных пользователей совпадает с id. */
    @Column(name = "account_id", nullable = false, unique = true)
    private UUID accountId;

    /** Org ID заполняется только для manager и supplier. */
    @Column(name = "org_id")
    private UUID orgId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_source", nullable = false, length = 16)
    private StatusSource statusSource = StatusSource.LOCAL;

    @Column(name = "status_version", nullable = false)
    private long statusVersion;

    @Column(name = "blocked_reason", length = 64)
    private String blockedReason;

    @Column(name = "blocked_at")
    private Instant blockedAt;

    protected UserEntity() {
    }

    public UserEntity(String name, String email, String passwordHash) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = Role.EMPLOYEE;
        this.status = UserStatus.ACTIVE;
        this.statusSource = StatusSource.LOCAL;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    @PrePersist
    void create() {
        if (accountId == null) {
            accountId = id != null ? id : UUID.randomUUID();
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (updatedAt == null) {
            updatedAt = createdAt;
        }
        if (statusSource == null) {
            statusSource = StatusSource.LOCAL;
        }
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

}
