package com.openpath.repository;

import com.openpath.entity.ResourceCaption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResourceCaptionRepository extends JpaRepository<ResourceCaption, Long> {

    List<ResourceCaption> findByResourceIdOrderByLanguageAsc(Long resourceId);

    Optional<ResourceCaption> findByResourceIdAndLanguageIgnoreCase(Long resourceId, String language);

    boolean existsByResourceId(Long resourceId);
}
