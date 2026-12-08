package com.bitbyte.pantry.catalog.entity;

import java.math.BigDecimal;
import java.util.UUID;

import org.hibernate.annotations.TenantId;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

// Количество ингредиента на одну порцию блюда
@Entity
@Table(name = "dish_ingredients",
        uniqueConstraints = @UniqueConstraint(columnNames = {"dish_id", "ingredient_id"}))
@Setter
@Getter
public class DishIngredientEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @TenantId
    @Column(name = "restaurant_id", nullable = false, updatable = false)
    private UUID restaurantId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_id")
    private DishEntity dish;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id")
    private IngredientEntity ingredient;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal quantity;

    protected DishIngredientEntity() {
    }

    public DishIngredientEntity(DishEntity dish, IngredientEntity ingredient, BigDecimal quantity) {
        this.dish = dish;
        this.ingredient = ingredient;
        this.quantity = quantity;
    }
}
