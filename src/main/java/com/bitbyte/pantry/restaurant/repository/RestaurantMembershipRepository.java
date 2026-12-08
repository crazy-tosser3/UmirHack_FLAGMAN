package com.bitbyte.pantry.restaurant.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.restaurant.entity.RestaurantMembershipEntity;
import com.bitbyte.pantry.restaurant.model.MembershipStatus;

public interface RestaurantMembershipRepository extends JpaRepository<RestaurantMembershipEntity, UUID> {

    List<RestaurantMembershipEntity> findByUserIdAndStatusOrderByCreatedAtAsc(UUID userId, MembershipStatus status);

    List<RestaurantMembershipEntity> findByRestaurantIdOrderByCreatedAtAsc(UUID restaurantId);

    Optional<RestaurantMembershipEntity> findByRestaurantIdAndUserId(UUID restaurantId, UUID userId);

    Optional<RestaurantMembershipEntity> findByRestaurantIdAndUserIdAndStatus(
            UUID restaurantId, UUID userId, MembershipStatus status);

    long countByRestaurantIdAndRoleAndStatus(UUID restaurantId, Role role, MembershipStatus status);
}
