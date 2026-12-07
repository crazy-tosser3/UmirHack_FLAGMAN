package com.bitbyte.pantry.supply.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.supply.model.SupplyPlanStatus;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "supply_plans")
@Getter
@Setter
public class SupplyPlanEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private UserEntity supplier;

    @Column(name = "planned_at", nullable = false)
    private Instant plannedAt;

    @Column(name = "plan_number", nullable = false, length = 64)
    private String planNumber;

    @Column(name = "delivery_id")
    private UUID deliveryId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private SupplyPlanStatus status = SupplyPlanStatus.PLANNED;

    @Column(length = 500)
    private String comment;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt;

    @OneToMany(mappedBy = "plan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SupplyPlanItemEntity> items = new ArrayList<>();

    protected SupplyPlanEntity() {
    }

    public SupplyPlanEntity(UserEntity supplier, String planNumber, Instant plannedAt, String comment) {
        this.supplier = supplier;
        this.planNumber = planNumber;
        this.plannedAt = plannedAt;
        this.comment = comment;
    }

    public void addItem(SupplyPlanItemEntity item) {
        items.add(item);
        item.setPlan(this);
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}
