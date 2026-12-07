package com.bitbyte.pantry.supply.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.supply.entity.SupplierApiKeyEntity;

public interface SupplierApiKeyRepository extends JpaRepository<SupplierApiKeyEntity, UUID> {

    Optional<SupplierApiKeyEntity> findByKeyHash(String keyHash);

    List<SupplierApiKeyEntity> findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(UUID userId);

    Optional<SupplierApiKeyEntity> findByIdAndUserId(UUID id, UUID userId);
}
