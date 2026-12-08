package com.bitbyte.pantry.auth.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.auth.entity.OrgStatusEntity;

public interface OrgStatusRepository extends JpaRepository<OrgStatusEntity, UUID> {
}
