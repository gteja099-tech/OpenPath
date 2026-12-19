package com.openpath.entity;

import com.openpath.enums.ChecklistStatus;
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
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

/**
 * Stores each reviewer's independent accessibility audit for a resource.
 * Clearly separates reviewer-checked data from contributor-reported metadata.
 */
@Entity
@Table(name = "accessibility_reviews")
public class AccessibilityReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resource_id", nullable = false)
    private LearningResource resource;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reviewer_id", nullable = false)
    private User reviewer;

    @Column(name = "metadata_complete", nullable = false)
    private boolean metadataComplete;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "captions_status", nullable = false, length = 30)
    private ChecklistStatus captionsStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "transcripts_status", nullable = false, length = 30)
    private ChecklistStatus transcriptsStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "keyboard_navigation_status", nullable = false, length = 30)
    private ChecklistStatus keyboardNavigationStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "alt_text_status", nullable = false, length = 30)
    private ChecklistStatus altTextStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "color_contrast_status", nullable = false, length = 30)
    private ChecklistStatus colorContrastStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "accessible_format_status", nullable = false, length = 30)
    private ChecklistStatus accessibleFormatStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "link_validity_status", nullable = false, length = 30)
    private ChecklistStatus linkValidityStatus = ChecklistStatus.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "language_accuracy_status", nullable = false, length = 30)
    private ChecklistStatus languageAccuracyStatus = ChecklistStatus.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "license_info_status", nullable = false, length = 30)
    private ChecklistStatus licenseInfoStatus = ChecklistStatus.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "low_bandwidth_status", nullable = false, length = 30)
    private ChecklistStatus lowBandwidthStatus = ChecklistStatus.UNKNOWN;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    private ResourceStatus decision;

    @Column(columnDefinition = "TEXT")
    private String feedback;

    @Column(name = "reviewed_at", nullable = false)
    private LocalDateTime reviewedAt;

    @PrePersist
    protected void onCreate() {
        if (this.reviewedAt == null) {
            this.reviewedAt = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LearningResource getResource() { return resource; }
    public void setResource(LearningResource resource) { this.resource = resource; }

    public User getReviewer() { return reviewer; }
    public void setReviewer(User reviewer) { this.reviewer = reviewer; }

    public boolean isMetadataComplete() { return metadataComplete; }
    public void setMetadataComplete(boolean metadataComplete) { this.metadataComplete = metadataComplete; }

    public ChecklistStatus getCaptionsStatus() { return captionsStatus; }
    public void setCaptionsStatus(ChecklistStatus captionsStatus) { this.captionsStatus = captionsStatus; }

    public ChecklistStatus getTranscriptsStatus() { return transcriptsStatus; }
    public void setTranscriptsStatus(ChecklistStatus transcriptsStatus) { this.transcriptsStatus = transcriptsStatus; }

    public ChecklistStatus getKeyboardNavigationStatus() { return keyboardNavigationStatus; }
    public void setKeyboardNavigationStatus(ChecklistStatus keyboardNavigationStatus) { this.keyboardNavigationStatus = keyboardNavigationStatus; }

    public ChecklistStatus getAltTextStatus() { return altTextStatus; }
    public void setAltTextStatus(ChecklistStatus altTextStatus) { this.altTextStatus = altTextStatus; }

    public ChecklistStatus getColorContrastStatus() { return colorContrastStatus; }
    public void setColorContrastStatus(ChecklistStatus colorContrastStatus) { this.colorContrastStatus = colorContrastStatus; }

    public ChecklistStatus getAccessibleFormatStatus() { return accessibleFormatStatus; }
    public void setAccessibleFormatStatus(ChecklistStatus accessibleFormatStatus) { this.accessibleFormatStatus = accessibleFormatStatus; }

    public ChecklistStatus getLinkValidityStatus() { return linkValidityStatus; }
    public void setLinkValidityStatus(ChecklistStatus linkValidityStatus) { this.linkValidityStatus = linkValidityStatus; }

    public ChecklistStatus getLanguageAccuracyStatus() { return languageAccuracyStatus; }
    public void setLanguageAccuracyStatus(ChecklistStatus languageAccuracyStatus) { this.languageAccuracyStatus = languageAccuracyStatus; }

    public ChecklistStatus getLicenseInfoStatus() { return licenseInfoStatus; }
    public void setLicenseInfoStatus(ChecklistStatus licenseInfoStatus) { this.licenseInfoStatus = licenseInfoStatus; }

    public ChecklistStatus getLowBandwidthStatus() { return lowBandwidthStatus; }
    public void setLowBandwidthStatus(ChecklistStatus lowBandwidthStatus) { this.lowBandwidthStatus = lowBandwidthStatus; }

    public ResourceStatus getDecision() { return decision; }
    public void setDecision(ResourceStatus decision) { this.decision = decision; }

    public String getFeedback() { return feedback; }
    public void setFeedback(String feedback) { this.feedback = feedback; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
