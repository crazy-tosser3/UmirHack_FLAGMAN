package com.bitbyte.pantry.inventory.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.bitbyte.pantry.inventory.entity.DeliveryEntity;

public interface DeliveryRepository extends JpaRepository<DeliveryEntity, UUID>, JpaSpecificationExecutor<DeliveryEntity> {

    boolean existsByDeliveryNumber(String deliveryNumber);
}
