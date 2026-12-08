package com.bitbyte.pantry.restaurant.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.restaurant.model.RestaurantStatus;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "restaurants")
@Getter
@Setter
public class RestaurantEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "org_id", nullable = false)
    private UUID orgId;

    @Column(nullable = false, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private RestaurantStatus status = RestaurantStatus.ACTIVE;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant updatedAt;

    protected RestaurantEntity() {
    }

    public RestaurantEntity(UUID orgId, String name, UUID createdBy) {
        this.orgId = orgId;
        this.name = name;
        this.createdBy = createdBy;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}
