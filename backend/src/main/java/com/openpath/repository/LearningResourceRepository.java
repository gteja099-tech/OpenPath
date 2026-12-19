package com.openpath.repository;

import com.openpath.entity.LearningResource;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * Spring Data JPA repository for LearningResource.
 */
public interface LearningResourceRepository extends JpaRepository<LearningResource, Long> {

    List<LearningResource> findByContributorIdOrderByUpdatedAtDesc(Long contributorId);

    List<LearningResource> findByStatusOrderByCreatedAtAsc(ResourceStatus status);

    List<LearningResource> findByStatusInOrderByUpdatedAtAsc(List<ResourceStatus> statuses);

    List<LearningResource> findByPublishedTrueOrderByAverageRatingDescCreatedAtDesc();

    List<LearningResource> findByPublishedTrueAndTopicIgnoreCaseAndIdNot(String topic, Long excludeId);

    List<LearningResource> findByNormalizedUrl(String normalizedUrl);

    List<LearningResource> findByNormalizedUrlAndIdNot(String normalizedUrl, Long id);

    List<LearningResource> findByVideoExternalId(String videoExternalId);

    List<LearningResource> findByVideoExternalIdAndIdNot(String videoExternalId, Long id);

    List<LearningResource> findByCourseSlugAndPublishedTrueOrderByChapterNumberAscIdAsc(String courseSlug);

    List<LearningResource> findByTitleIgnoreCase(String title);

    java.util.Optional<LearningResource> findFirstByNormalizedUrl(String normalizedUrl);

    @Query("""
            SELECT r FROM LearningResource r
            WHERE r.published = true
              AND r.status = com.openpath.enums.ResourceStatus.APPROVED
              AND (:q IS NULL OR :q = '' OR LOWER(r.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.description) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(r.topic) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:topic IS NULL OR :topic = '' OR LOWER(r.topic) = LOWER(:topic))
              AND (:language IS NULL OR :language = '' OR LOWER(r.language) = LOWER(:language))
              AND (:difficulty IS NULL OR r.difficultyLevel = :difficulty)
              AND (:format IS NULL OR r.format = :format)
              AND (:maxDuration IS NULL OR r.estimatedDurationMinutes <= :maxDuration)
              AND (:maxFileSizeKb IS NULL OR r.fileSizeKb IS NULL OR r.fileSizeKb <= :maxFileSizeKb)
              AND (:lowBandwidthOnly = false OR r.lowBandwidthFriendly = true)
              AND (:requireCaptions = false OR r.hasCaptions = true)
              AND (:requireTranscripts = false OR r.hasTranscript = true)
              AND (:requireKeyboardNav = false OR r.keyboardNavigable = true)
              AND (:handwrittenOnly = false OR r.handwritten = true)
              AND (:minRating IS NULL OR r.averageRating >= :minRating)
            """)
    Page<LearningResource> searchApprovedResources(
            @Param("q") String q,
            @Param("topic") String topic,
            @Param("language") String language,
            @Param("difficulty") DifficultyLevel difficulty,
            @Param("format") ResourceFormat format,
            @Param("maxDuration") Integer maxDuration,
            @Param("maxFileSizeKb") Integer maxFileSizeKb,
            @Param("lowBandwidthOnly") boolean lowBandwidthOnly,
            @Param("requireCaptions") boolean requireCaptions,
            @Param("requireTranscripts") boolean requireTranscripts,
            @Param("requireKeyboardNav") boolean requireKeyboardNav,
            @Param("handwrittenOnly") boolean handwrittenOnly,
            @Param("minRating") Double minRating,
            Pageable pageable
    );
}
