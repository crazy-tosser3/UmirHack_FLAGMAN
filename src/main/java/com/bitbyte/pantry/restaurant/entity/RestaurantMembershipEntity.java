package com.bitbyte.pantry.restaurant.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.restaurant.model.MembershipStatus;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

/**
 * Роль пользователя в конкретном ресторане. Один Account ID может быть
 * администратором в одном ресторане и сотрудником в другом.
 */
@Entity
@Table(name = "restaurant_memberships",
        uniqueConstraints = @UniqueConstraint(name = "restaurant_memberships_uq",
                columnNames = {"restaurant_id", "user_id"}))
@Getter
@Setter
public class RestaurantMembershipEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "restaurant_id", nullable = false)
    private UUID restaurantId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private MembershipStatus status = MembershipStatus.ACTIVE;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant updatedAt;

    protected RestaurantMembershipEntity() {
    }

    public RestaurantMembershipEntity(UUID restaurantId, UUID userId, Role role) {
        this.restaurantId = restaurantId;
        this.userId = userId;
        this.role = role;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}
