package com.openpath.repository;

import com.openpath.entity.ResourcePdfPage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResourcePdfPageRepository extends JpaRepository<ResourcePdfPage, Long> {
    List<ResourcePdfPage> findByResourceIdOrderByPageNumberAsc(Long resourceId);
    Optional<ResourcePdfPage> findByResourceIdAndPageNumber(Long resourceId, Integer pageNumber);
}
