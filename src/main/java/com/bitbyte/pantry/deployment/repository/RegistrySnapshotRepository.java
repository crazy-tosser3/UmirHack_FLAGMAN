package com.bitbyte.pantry.deployment.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.deployment.entity.RegistrySnapshotEntity;

public interface RegistrySnapshotRepository extends JpaRepository<RegistrySnapshotEntity, Long> {
}
