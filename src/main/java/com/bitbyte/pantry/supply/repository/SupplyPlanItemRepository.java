package com.bitbyte.pantry.supply.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.bitbyte.pantry.common.projection.IdCount;
import com.bitbyte.pantry.supply.entity.SupplyPlanItemEntity;

public interface SupplyPlanItemRepository extends JpaRepository<SupplyPlanItemEntity, UUID> {

    @Query("""
            select i.plan.id as id, count(i) as cnt
            from SupplyPlanItemEntity i
            where i.plan.id in :ids
            group by i.plan.id""")
    List<IdCount> countByPlanIds(Collection<UUID> ids);
}
