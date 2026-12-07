package com.bitbyte.pantry.auth.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.model.UserStatus;

import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;

public interface UserRepository
        extends JpaRepository<UserEntity, UUID>, JpaSpecificationExecutor<UserEntity> {

    Optional<UserEntity> findByEmail(String email);

    boolean existsByEmail(String email);

    boolean existsByRole(Role role);
    
    @Transactional 
    void deleteById(UUID userId);
    Optional<UserEntity> findByTelegramId(Long telegramId);

    // Блокировка не дает двум админам одновременно разжаловать друг друга
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from UserEntity u where u.role = com.bitbyte.pantry.auth.model.Role.ADMIN and u.status = com.bitbyte.pantry.auth.model.UserStatus.ACTIVE order by u.id")
    List<UserEntity> lockActiveAdmins();
}
