package com.bitbyte.pantry.supply.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.bitbyte.pantry.supply.entity.SupplyPlanEntity;

public interface SupplyPlanRepository
        extends JpaRepository<SupplyPlanEntity, UUID>, JpaSpecificationExecutor<SupplyPlanEntity> {

    Optional<SupplyPlanEntity> findByIdAndSupplierId(UUID id, UUID supplierId);

    boolean existsByPlanNumber(String planNumber);
}
