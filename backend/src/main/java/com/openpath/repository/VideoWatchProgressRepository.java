package com.openpath.repository;

import com.openpath.entity.VideoWatchProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface VideoWatchProgressRepository extends JpaRepository<VideoWatchProgress, Long> {

    Optional<VideoWatchProgress> findByUserIdAndResourceId(Long userId, Long resourceId);

    List<VideoWatchProgress> findByUserIdAndResourceIdIn(Long userId, Collection<Long> resourceIds);
}
