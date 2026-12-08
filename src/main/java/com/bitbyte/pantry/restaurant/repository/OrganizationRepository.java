package com.bitbyte.pantry.restaurant.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.restaurant.entity.OrganizationEntity;

public interface OrganizationRepository extends JpaRepository<OrganizationEntity, UUID> {
}
