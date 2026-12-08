package com.bitbyte.pantry.inventory.entity;

import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.inventory.model.DeliveryStatus;

import org.hibernate.annotations.TenantId;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "deliveries")
@Setter
@Getter
public class DeliveryEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @TenantId
    @Column(name = "restaurant_id", nullable = false, updatable = false)
    private UUID restaurantId;

    @Column(nullable = false, length = 100)
    private String deliveryNumber;

    @Column(nullable = false)
    private Instant receivedAt;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private DeliveryStatus status = DeliveryStatus.ACCEPTED;

    protected DeliveryEntity() {
    }

    public DeliveryEntity(String deliveryNumber, Instant receivedAt) {
        this.deliveryNumber = deliveryNumber;
        this.receivedAt = receivedAt;
    }
}
