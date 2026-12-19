package com.openpath.repository;

import com.openpath.entity.UserRole;
import com.openpath.enums.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Repository for reading and verifying a user's activated roles in "user_roles".
 */
public interface UserRoleRepository extends JpaRepository<UserRole, Long> {

    List<UserRole> findByUserIdOrderByIdAsc(Long userId);

    boolean existsByUserIdAndRole(Long userId, Role role);
}
