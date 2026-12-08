package com.bitbyte.pantry.restaurant.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.restaurant.model.RestaurantStatus;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "organizations")
@Getter
@Setter
public class OrganizationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private RestaurantStatus status = RestaurantStatus.ACTIVE;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected OrganizationEntity() {
    }

    public OrganizationEntity(String name) {
        this.name = name;
    }
}
