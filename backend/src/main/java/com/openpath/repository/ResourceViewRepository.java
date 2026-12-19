package com.openpath.repository;

import com.openpath.entity.ResourceView;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDateTime;

public interface ResourceViewRepository extends JpaRepository<ResourceView, Long> {

    long countByResourceId(Long resourceId);

    long countByViewedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT COUNT(DISTINCT v.viewer.id) FROM ResourceView v")
    long countDistinctViewers();

    boolean existsByResourceIdAndViewerId(Long resourceId, Long viewerId);
}
