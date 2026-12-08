package com.bitbyte.pantry.auth.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.auth.entity.AccountStatusEntity;

public interface AccountStatusRepository extends JpaRepository<AccountStatusEntity, UUID> {
}
