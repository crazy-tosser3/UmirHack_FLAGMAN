package com.bitbyte.pantry.catalog.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.bitbyte.pantry.catalog.entity.IngredientEntity;

public interface IngredientRepository extends JpaRepository<IngredientEntity, UUID>, JpaSpecificationExecutor<IngredientEntity> {

    boolean existsByNameIgnoreCase(String name);
}
