package com.openpath.dto;

import java.util.List;

/**
 * Complete video classroom workspace payload returning the active lecture, chapter-wise
 * course curriculum, linked 50-page PDF notes resource, resume position, and prev/next navigation.
 */
public record CourseVideoWorkspaceResponse(
        ResourceDetailResponse detail,
        String courseTitle,
        String courseSlug,
        Long learningPathId,
        Long enrollmentId,
        int progressPercentage,
        Long notesResourceId,
        String notesResourceTitle,
        Integer notesPageCount,
        Long practiceResourceId,
        String practiceResourceTitle,
        String practiceResourceUrl,
        Long previousLectureId,
        Long nextLectureId,
        VideoProgressResponse watchProgress,
        List<CourseLectureItem> curriculum,
        List<PdfPageResponse> chapterNotesPages
) {
    public record CourseLectureItem(
            Long resourceId,
            String title,
            Integer chapterNumber,
            String chapterTitle,
            String educatorName,
            String language,
            String thumbnailUrl,
            Integer estimatedDurationMinutes,
            Integer pdfPageStart,
            Integer pdfPageEnd,
            boolean completed,
            int lastPositionSeconds,
            int durationSeconds
    ) {
    }
}
