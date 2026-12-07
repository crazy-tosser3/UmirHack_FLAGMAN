package com.bitbyte.pantry.supply.entity;

import java.math.BigDecimal;
import java.util.UUID;

import com.bitbyte.pantry.catalog.entity.IngredientEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "supply_plan_items", uniqueConstraints = @UniqueConstraint(
        name = "supply_plan_items_plan_ingredient_unique",
        columnNames = { "plan_id", "ingredient_id" }))
@Getter
@Setter
public class SupplyPlanItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plan_id", nullable = false)
    private SupplyPlanEntity plan;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private IngredientEntity ingredient;

    @Column(nullable = false, precision = 14, scale = 3)
    private BigDecimal quantity;

    protected SupplyPlanItemEntity() {
    }

    public SupplyPlanItemEntity(SupplyPlanEntity plan, IngredientEntity ingredient, BigDecimal quantity) {
        this.plan = plan;
        this.ingredient = ingredient;
        this.quantity = quantity;
    }
}
