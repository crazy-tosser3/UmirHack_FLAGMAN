package com.bitbyte.pantry.deployment.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.deployment.entity.DeploymentEntity;

public interface DeploymentRepository extends JpaRepository<DeploymentEntity, Boolean> {
}
