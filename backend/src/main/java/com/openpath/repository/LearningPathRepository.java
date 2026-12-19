package com.openpath.repository;

import com.openpath.entity.LearningPath;
import com.openpath.enums.DifficultyLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface LearningPathRepository extends JpaRepository<LearningPath, Long> {

    List<LearningPath> findByCreatorIdOrderByUpdatedAtDesc(Long creatorId);

    java.util.Optional<LearningPath> findFirstByTitleIgnoreCase(String title);

    List<LearningPath> findByTopicIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(String topic);

    @Query("""
            SELECT p FROM LearningPath p
            WHERE p.published = true
              AND (:topic IS NULL OR :topic = '' OR LOWER(p.topic) LIKE LOWER(CONCAT('%', :topic, '%')))
              AND (:language IS NULL OR :language = '' OR LOWER(p.language) = LOWER(:language))
              AND (:difficulty IS NULL OR p.difficultyLevel = :difficulty)
            ORDER BY p.createdAt DESC
            """)
    List<LearningPath> findPublishedFiltered(
            @Param("topic") String topic,
            @Param("language") String language,
            @Param("difficulty") DifficultyLevel difficulty
    );
}
