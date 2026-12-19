package com.openpath.repository;

import com.openpath.entity.ResourceTranscript;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResourceTranscriptRepository extends JpaRepository<ResourceTranscript, Long> {

    List<ResourceTranscript> findByResourceIdOrderByLanguageAsc(Long resourceId);

    Optional<ResourceTranscript> findByResourceIdAndLanguageIgnoreCase(Long resourceId, String language);

    boolean existsByResourceId(Long resourceId);
}
