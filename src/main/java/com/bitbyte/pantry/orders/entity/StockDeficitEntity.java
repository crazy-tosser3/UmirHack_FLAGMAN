package com.bitbyte.pantry.orders.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.bitbyte.pantry.catalog.entity.IngredientEntity;

import org.hibernate.annotations.TenantId;

import lombok.Getter;

import jakarta.persistence.*;

@Entity
@Table(name = "stock_deficits")
@Getter
public class StockDeficitEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @TenantId
    @Column(name = "restaurant_id", nullable = false, updatable = false)
    private UUID restaurantId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id")
    private IngredientEntity ingredient;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal requiredQuantity;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal availableQuantity;

    @Column(length = 100)
    private String externalOrderId;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    protected StockDeficitEntity() {
    }

    public StockDeficitEntity(IngredientEntity ingredient, BigDecimal required, BigDecimal available, String externalOrderId) {
        this.ingredient = ingredient;
        this.requiredQuantity = required;
        this.availableQuantity = available;
        this.externalOrderId = externalOrderId;
    }
}
