package com.openpath.entity;

import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.LinkCheckStatus;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

/**
 * Educational resource submitted by a Contributor and verified by a Reviewer
 * before becoming visible/published for Learners.
 */
@Entity
@Table(name = "learning_resources")
public class LearningResource {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contributor_id", nullable = false)
    private User contributor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_id")
    private User reviewer;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 100)
    private String topic;

    @Column(nullable = false, length = 50)
    private String language;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "difficulty_level", nullable = false, length = 30)
    private DifficultyLevel difficultyLevel;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private ResourceFormat format;

    @Column(name = "submission_method", nullable = false, length = 30)
    private String submissionMethod = "EXTERNAL_URL";

    @Column(length = 100)
    private String subject;

    @Column(name = "resource_category", length = 60)
    private String resourceCategory;

    @Column(name = "educator_name", length = 120)
    private String educatorName;

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;

    @Column(name = "course_slug", length = 100)
    private String courseSlug;

    @Column(name = "chapter_number")
    private Integer chapterNumber;

    @Column(name = "chapter_title", length = 180)
    private String chapterTitle;

    @Column(name = "pdf_page_start")
    private Integer pdfPageStart;

    @Column(name = "pdf_page_end")
    private Integer pdfPageEnd;

    @Column(name = "notes_resource_id")
    private Long notesResourceId;

    @Column(name = "is_handwritten", nullable = false)
    private boolean handwritten;

    @Column(name = "ownership_confirmed", nullable = false)
    private boolean ownershipConfirmed;

    @Column(name = "estimated_duration_minutes", nullable = false)
    private Integer estimatedDurationMinutes;

    @Column(name = "resource_url", nullable = false, length = 500)
    private String resourceUrl;

    @Column(name = "stored_file_path", length = 500)
    private String storedFilePath;

    @Column(name = "original_filename", length = 255)
    private String originalFilename;

    @Column(name = "mime_type", length = 100)
    private String mimeType;

    @Column(name = "page_count")
    private Integer pageCount;

    @Column(name = "normalized_url", length = 500)
    private String normalizedUrl;

    @Column(name = "video_external_id", length = 64)
    private String videoExternalId;

    @Column(name = "file_size_kb")
    private Integer fileSizeKb;

    @Column(name = "low_bandwidth_friendly", nullable = false)
    private boolean lowBandwidthFriendly;

    // Contributor-reported accessibility metadata (kept distinct from reviewer verification)
    @Column(name = "has_captions", nullable = false)
    private boolean hasCaptions;

    @Column(name = "caption_source_type", nullable = false, length = 30)
    private String captionSourceType = "NONE";

    @Column(name = "has_transcript", nullable = false)
    private boolean hasTranscript;

    @Column(name = "transcript_source_type", nullable = false, length = 30)
    private String transcriptSourceType = "NONE";

    @Column(name = "keyboard_navigable", nullable = false)
    private boolean keyboardNavigable;

    @Column(name = "alt_text_provided", nullable = false)
    private boolean altTextProvided;

    @Column(name = "readable_contrast", nullable = false)
    private boolean readableContrast;

    @Column(name = "accessible_format", nullable = false)
    private boolean accessibleFormat;

    @Column(name = "accessibility_notes", length = 500)
    private String accessibilityNotes;

    @Column(name = "content_license", length = 120)
    private String contentLicense;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private ResourceStatus status = ResourceStatus.PENDING_REVIEW;

    @Column(name = "resubmission_count", nullable = false)
    private int resubmissionCount = 0;

    @Column(nullable = false)
    private boolean published = false;

    @Column(name = "reviewer_feedback", columnDefinition = "TEXT")
    private String reviewerFeedback;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "last_link_check_status", length = 30)
    private LinkCheckStatus lastLinkCheckStatus;

    @Column(name = "last_link_checked_at")
    private LocalDateTime lastLinkCheckedAt;

    @Column(name = "average_rating", nullable = false)
    private double averageRating = 0.0;

    @Column(name = "rating_count", nullable = false)
    private int ratingCount = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getContributor() { return contributor; }
    public void setContributor(User contributor) { this.contributor = contributor; }

    public User getReviewer() { return reviewer; }
    public void setReviewer(User reviewer) { this.reviewer = reviewer; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public DifficultyLevel getDifficultyLevel() { return difficultyLevel; }
    public void setDifficultyLevel(DifficultyLevel difficultyLevel) { this.difficultyLevel = difficultyLevel; }

    public ResourceFormat getFormat() { return format; }
    public void setFormat(ResourceFormat format) { this.format = format; }

    public Integer getEstimatedDurationMinutes() { return estimatedDurationMinutes; }
    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) { this.estimatedDurationMinutes = estimatedDurationMinutes; }

    public String getSubmissionMethod() { return submissionMethod; }
    public void setSubmissionMethod(String submissionMethod) { this.submissionMethod = submissionMethod; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public String getResourceCategory() { return resourceCategory; }
    public void setResourceCategory(String resourceCategory) { this.resourceCategory = resourceCategory; }

    public boolean isHandwritten() { return handwritten; }
    public void setHandwritten(boolean handwritten) { this.handwritten = handwritten; }

    public boolean isOwnershipConfirmed() { return ownershipConfirmed; }
    public void setOwnershipConfirmed(boolean ownershipConfirmed) { this.ownershipConfirmed = ownershipConfirmed; }

    public String getResourceUrl() { return resourceUrl; }
    public void setResourceUrl(String resourceUrl) { this.resourceUrl = resourceUrl; }

    public String getStoredFilePath() { return storedFilePath; }
    public void setStoredFilePath(String storedFilePath) { this.storedFilePath = storedFilePath; }

    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }

    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }

    public Integer getPageCount() { return pageCount; }
    public void setPageCount(Integer pageCount) { this.pageCount = pageCount; }

    public String getNormalizedUrl() { return normalizedUrl; }
    public void setNormalizedUrl(String normalizedUrl) { this.normalizedUrl = normalizedUrl; }

    public String getVideoExternalId() { return videoExternalId; }
    public void setVideoExternalId(String videoExternalId) { this.videoExternalId = videoExternalId; }

    public Integer getFileSizeKb() { return fileSizeKb; }
    public void setFileSizeKb(Integer fileSizeKb) { this.fileSizeKb = fileSizeKb; }

    public boolean isLowBandwidthFriendly() { return lowBandwidthFriendly; }
    public void setLowBandwidthFriendly(boolean lowBandwidthFriendly) { this.lowBandwidthFriendly = lowBandwidthFriendly; }

    public boolean isHasCaptions() { return hasCaptions; }
    public void setHasCaptions(boolean hasCaptions) { this.hasCaptions = hasCaptions; }

    public String getCaptionSourceType() { return captionSourceType; }
    public void setCaptionSourceType(String captionSourceType) { this.captionSourceType = captionSourceType; }

    public boolean isHasTranscript() { return hasTranscript; }
    public void setHasTranscript(boolean hasTranscript) { this.hasTranscript = hasTranscript; }

    public String getTranscriptSourceType() { return transcriptSourceType; }
    public void setTranscriptSourceType(String transcriptSourceType) { this.transcriptSourceType = transcriptSourceType; }

    public boolean isKeyboardNavigable() { return keyboardNavigable; }
    public void setKeyboardNavigable(boolean keyboardNavigable) { this.keyboardNavigable = keyboardNavigable; }

    public boolean isAltTextProvided() { return altTextProvided; }
    public void setAltTextProvided(boolean altTextProvided) { this.altTextProvided = altTextProvided; }

    public boolean isReadableContrast() { return readableContrast; }
    public void setReadableContrast(boolean readableContrast) { this.readableContrast = readableContrast; }

    public boolean isAccessibleFormat() { return accessibleFormat; }
    public void setAccessibleFormat(boolean accessibleFormat) { this.accessibleFormat = accessibleFormat; }

    public String getAccessibilityNotes() { return accessibilityNotes; }
    public void setAccessibilityNotes(String accessibilityNotes) { this.accessibilityNotes = accessibilityNotes; }

    public String getContentLicense() { return contentLicense; }
    public void setContentLicense(String contentLicense) { this.contentLicense = contentLicense; }

    public ResourceStatus getStatus() { return status; }
    public void setStatus(ResourceStatus status) { this.status = status; }

    public int getResubmissionCount() { return resubmissionCount; }
    public void setResubmissionCount(int resubmissionCount) { this.resubmissionCount = resubmissionCount; }

    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }

    public String getReviewerFeedback() { return reviewerFeedback; }
    public void setReviewerFeedback(String reviewerFeedback) { this.reviewerFeedback = reviewerFeedback; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }

    public LinkCheckStatus getLastLinkCheckStatus() { return lastLinkCheckStatus; }
    public void setLastLinkCheckStatus(LinkCheckStatus lastLinkCheckStatus) { this.lastLinkCheckStatus = lastLinkCheckStatus; }

    public LocalDateTime getLastLinkCheckedAt() { return lastLinkCheckedAt; }
    public void setLastLinkCheckedAt(LocalDateTime lastLinkCheckedAt) { this.lastLinkCheckedAt = lastLinkCheckedAt; }

    public double getAverageRating() { return averageRating; }
    public void setAverageRating(double averageRating) { this.averageRating = averageRating; }

    public int getRatingCount() { return ratingCount; }
    public void setRatingCount(int ratingCount) { this.ratingCount = ratingCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public String getEducatorName() { return educatorName; }
    public void setEducatorName(String educatorName) { this.educatorName = educatorName; }

    public String getThumbnailUrl() { return thumbnailUrl; }
    public void setThumbnailUrl(String thumbnailUrl) { this.thumbnailUrl = thumbnailUrl; }

    public String getCourseSlug() { return courseSlug; }
    public void setCourseSlug(String courseSlug) { this.courseSlug = courseSlug; }

    public Integer getChapterNumber() { return chapterNumber; }
    public void setChapterNumber(Integer chapterNumber) { this.chapterNumber = chapterNumber; }

    public String getChapterTitle() { return chapterTitle; }
    public void setChapterTitle(String chapterTitle) { this.chapterTitle = chapterTitle; }

    public Integer getPdfPageStart() { return pdfPageStart; }
    public void setPdfPageStart(Integer pdfPageStart) { this.pdfPageStart = pdfPageStart; }

    public Integer getPdfPageEnd() { return pdfPageEnd; }
    public void setPdfPageEnd(Integer pdfPageEnd) { this.pdfPageEnd = pdfPageEnd; }

    public Long getNotesResourceId() { return notesResourceId; }
    public void setNotesResourceId(Long notesResourceId) { this.notesResourceId = notesResourceId; }
}
