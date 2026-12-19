package com.openpath.service;

import com.openpath.dto.AccessibilityReportResponse;
import com.openpath.dto.AccessibilityReportResponse.LabelCount;
import com.openpath.entity.AccessibilityReview;
import com.openpath.entity.LearningResource;
import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.EnrollmentStatus;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.repository.AccessibilityReviewRepository;
import com.openpath.repository.EnrollmentRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.ProgressRepository;
import com.openpath.repository.ResourceViewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Generates Reviewer analytics, SDG 4 / SDG 10 accessibility reports,
 * formula-safe CSV exports, and binary PDF exports strictly from MySQL records.
 */
@Service
public class AnalyticsReportService {

    private final LearningResourceRepository resourceRepository;
    private final AccessibilityReviewRepository reviewRepository;
    private final ResourceViewRepository viewRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ProgressRepository progressRepository;

    public AnalyticsReportService(
            LearningResourceRepository resourceRepository,
            AccessibilityReviewRepository reviewRepository,
            ResourceViewRepository viewRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository
    ) {
        this.resourceRepository = resourceRepository;
        this.reviewRepository = reviewRepository;
        this.viewRepository = viewRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
    }

    @Transactional(readOnly = true)
    public AccessibilityReportResponse getAccessibilityReport(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter
    ) {
        return getAccessibilityReport(
                startDate, endDate, statusFilter, topicFilter,
                null, null, null, null, null
        );
    }

    @Transactional(readOnly = true)
    public AccessibilityReportResponse getAccessibilityReport(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter,
            String languageFilter,
            ResourceFormat formatFilter,
            DifficultyLevel difficultyFilter,
            String accessibilityStatusFilter,
            Boolean lowBandwidthFilter
    ) {
        List<LearningResource> filtered = filterResources(
                startDate, endDate, statusFilter, topicFilter,
                languageFilter, formatFilter, difficultyFilter,
                accessibilityStatusFilter, lowBandwidthFilter
        );

        LocalDateTime startDateTime = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDateTime = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        long pending = 0;
        long changesRequested = 0;
        long rejected = 0;
        long approvedPublished = 0;
        long lowBandwidth = 0;
        long captions = 0;
        long transcripts = 0;
        long keyboardNav = 0;
        long altText = 0;
        long contrast = 0;
        long accessibleFormat = 0;
        long accessibilityVerifiedApproved = 0;
        long approvedTranscriptEligible = 0;
        long approvedTranscriptVerified = 0;
        long approvedVideoCount = 0;
        long approvedVideoCaptionsVerified = 0;

        Map<String, Long> byLanguage = new LinkedHashMap<>();
        Map<String, Long> byFormat = new LinkedHashMap<>();
        Map<String, Long> byDifficulty = new LinkedHashMap<>();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        Map<String, Long> byTopic = new LinkedHashMap<>();

        for (LearningResource r : filtered) {
            if (r.getStatus() == ResourceStatus.PENDING_REVIEW) {
                pending++;
            } else if (r.getStatus() == ResourceStatus.CHANGES_REQUESTED) {
                changesRequested++;
            } else if (r.getStatus() == ResourceStatus.REJECTED) {
                rejected++;
            } else if (r.getStatus() == ResourceStatus.APPROVED && r.isPublished()) {
                approvedPublished++;
                AccessibilityReview latest = reviewRepository
                        .findTopByResourceIdOrderByReviewedAtDesc(r.getId())
                        .orElse(null);

                if (r.isLowBandwidthFriendly()) lowBandwidth++;
                if (latest != null) {
                    accessibilityVerifiedApproved++;
                    if (latest.getCaptionsStatus() == ChecklistStatus.YES) captions++;
                    if (latest.getTranscriptsStatus() == ChecklistStatus.YES) transcripts++;
                    if (latest.getKeyboardNavigationStatus() == ChecklistStatus.YES) keyboardNav++;
                    if (latest.getAltTextStatus() == ChecklistStatus.YES) altText++;
                    if (latest.getColorContrastStatus() == ChecklistStatus.YES) contrast++;
                    if (latest.getAccessibleFormatStatus() == ChecklistStatus.YES) accessibleFormat++;
                }

                if (r.getFormat() == ResourceFormat.VIDEO || r.getFormat() == ResourceFormat.AUDIO) {
                    approvedTranscriptEligible++;
                    if (latest != null && latest.getTranscriptsStatus() == ChecklistStatus.YES) {
                        approvedTranscriptVerified++;
                    }
                }
                if (r.getFormat() == ResourceFormat.VIDEO) {
                    approvedVideoCount++;
                    if (latest != null && latest.getCaptionsStatus() == ChecklistStatus.YES) {
                        approvedVideoCaptionsVerified++;
                    }
                }
            }

            increment(byLanguage, r.getLanguage());
            increment(byFormat, r.getFormat().name());
            increment(byDifficulty, r.getDifficultyLevel().name());
            increment(byStatus, r.getStatus().name());
            increment(byTopic, r.getTopic());
        }

        long reviewedCount = (startDateTime != null && endDateTime != null)
                ? reviewRepository.findByReviewedAtBetweenOrderByReviewedAtDesc(startDateTime, endDateTime).size()
                : reviewRepository.count();

        long totalViews = (startDateTime != null && endDateTime != null)
                ? viewRepository.countByViewedAtBetween(startDateTime, endDateTime)
                : viewRepository.count();

        long uniqueLearners = viewRepository.countDistinctViewers();
        long totalEnrollments = enrollmentRepository.count();
        long pathsStarted = enrollmentRepository.countByProgressPercentageGreaterThan(0);
        long stepsCompleted = progressRepository.countByCompletedTrue();
        long pathsCompleted = enrollmentRepository.countByStatus(EnrollmentStatus.COMPLETED);

        Double lowBandwidthCoveragePct = safePercent(lowBandwidth, approvedPublished);
        Double transcriptCoveragePct = safePercent(approvedTranscriptVerified, approvedTranscriptEligible);
        Double captionCoveragePct = safePercent(approvedVideoCaptionsVerified, approvedVideoCount);
        Double accessibilityVerificationPct = safePercent(accessibilityVerifiedApproved, approvedPublished);
        Double pathCompletionRatePct = safePercent(pathsCompleted, totalEnrollments);

        String filtersLabel = buildAppliedFiltersSummary(
                startDate, endDate, statusFilter, topicFilter, languageFilter,
                formatFilter, difficultyFilter, accessibilityStatusFilter, lowBandwidthFilter
        );

        return new AccessibilityReportResponse(
                filtered.size(),
                pending,
                changesRequested,
                rejected,
                reviewedCount,
                approvedPublished,
                lowBandwidth,
                captions,
                transcripts,
                keyboardNav,
                altText,
                contrast,
                accessibleFormat,
                totalViews,
                uniqueLearners,
                totalEnrollments,
                pathsStarted,
                stepsCompleted,
                pathsCompleted,
                lowBandwidthCoveragePct,
                transcriptCoveragePct,
                captionCoveragePct,
                accessibilityVerificationPct,
                pathCompletionRatePct,
                toLabelCounts(byLanguage),
                toLabelCounts(byFormat),
                toLabelCounts(byDifficulty),
                toLabelCounts(byStatus),
                toLabelCounts(byTopic),
                filtersLabel,
                LocalDateTime.now(),
                "SDG 4 & SDG 10 metrics reflect recorded catalog coverage and platform activity only; educational outcomes require longitudinal evaluation."
        );
    }

    @Transactional(readOnly = true)
    public String exportAccessibilityCsv(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter,
            String languageFilter,
            ResourceFormat formatFilter,
            DifficultyLevel difficultyFilter,
            String accessibilityStatusFilter,
            Boolean lowBandwidthFilter
    ) {
        AccessibilityReportResponse report = getAccessibilityReport(
                startDate, endDate, statusFilter, topicFilter,
                languageFilter, formatFilter, difficultyFilter,
                accessibilityStatusFilter, lowBandwidthFilter
        );
        List<LearningResource> rows = filterResources(
                startDate, endDate, statusFilter, topicFilter,
                languageFilter, formatFilter, difficultyFilter,
                accessibilityStatusFilter, lowBandwidthFilter
        );

        StringBuilder csv = new StringBuilder();
        csv.append("Report,OpenPath Accessibility & SDG Impact Report\n");
        csv.append("Generated At,").append(escapeCsv(report.generatedAt().toString())).append("\n");
        csv.append("Applied Filters,").append(escapeCsv(report.appliedFilters())).append("\n\n");

        csv.append("Metric,Value\n");
        csv.append("Total Submitted Resources (Filtered),").append(report.totalSubmittedResources()).append("\n");
        csv.append("Pending Review Resources,").append(report.pendingReviewResources()).append("\n");
        csv.append("Changes Requested Resources,").append(report.changesRequestedResources()).append("\n");
        csv.append("Rejected Resources,").append(report.rejectedResources()).append("\n");
        csv.append("Total Accessibility Reviews Logged,").append(report.totalReviewedResources()).append("\n");
        csv.append("Approved and Published Resources,").append(report.approvedAndPublishedResources()).append("\n");
        csv.append("Low-Bandwidth Published Resources,").append(report.lowBandwidthApprovedResources()).append("\n");
        csv.append("Low-Bandwidth Coverage (%),").append(formatPct(report.lowBandwidthCoveragePct())).append("\n");
        csv.append("Verified Captions (Approved),").append(report.captionsCoveredResources()).append("\n");
        csv.append("Video Caption Coverage (%),").append(formatPct(report.captionCoveragePct())).append("\n");
        csv.append("Verified Transcripts (Approved),").append(report.transcriptsCoveredResources()).append("\n");
        csv.append("Audio/Video Transcript Coverage (%),").append(formatPct(report.transcriptCoveragePct())).append("\n");
        csv.append("Accessibility Verification Coverage (%),").append(formatPct(report.accessibilityVerificationCoveragePct())).append("\n");
        csv.append("Keyboard Navigable (Verified),").append(report.keyboardNavigableResources()).append("\n");
        csv.append("Alt Text Provided (Verified),").append(report.altTextCoveredResources()).append("\n");
        csv.append("Readable Contrast (Verified),").append(report.readableContrastResources()).append("\n");
        csv.append("Accessible Format (Verified),").append(report.accessibleFormatResources()).append("\n");
        csv.append("Total Resource Views (Separate from Completion),").append(report.totalResourceViews()).append("\n");
        csv.append("Unique Viewers/Learners,").append(report.uniqueLearners()).append("\n");
        csv.append("Total Learning-Path Enrollments,").append(report.totalLearningPathEnrollments()).append("\n");
        csv.append("Learning Paths Started (>0% progress),").append(report.learningPathsStarted()).append("\n");
        csv.append("Learning Steps Completed,").append(report.totalLearningStepsCompleted()).append("\n");
        csv.append("Learning Paths Completed (100%),").append(report.learningPathsCompleted()).append("\n");
        csv.append("Learning Path Completion Rate (%),").append(formatPct(report.learningPathCompletionRatePct())).append("\n");

        csv.append("\nBreakdown,Category,Count\n");
        appendBreakdown(csv, "Language", report.resourcesByLanguage());
        appendBreakdown(csv, "Format", report.resourcesByFormat());
        appendBreakdown(csv, "Difficulty", report.resourcesByDifficulty());
        appendBreakdown(csv, "Status", report.resourcesByStatus());
        appendBreakdown(csv, "Topic", report.resourcesByTopic());

        csv.append("\nFiltered Resource Catalog\n");
        csv.append("ID,Title,Topic,Language,Format,Difficulty,Status,Published,LowBandwidth,Captions,Transcript,Views\n");
        for (LearningResource r : rows) {
            long views = viewRepository.countByResourceId(r.getId());
            csv.append(r.getId()).append(',')
                    .append(escapeCsv(r.getTitle())).append(',')
                    .append(escapeCsv(r.getTopic())).append(',')
                    .append(escapeCsv(r.getLanguage())).append(',')
                    .append(r.getFormat().name()).append(',')
                    .append(r.getDifficultyLevel().name()).append(',')
                    .append(r.getStatus().name()).append(',')
                    .append(r.isPublished()).append(',')
                    .append(r.isLowBandwidthFriendly()).append(',')
                    .append(r.isHasCaptions()).append(',')
                    .append(r.isHasTranscript()).append(',')
                    .append(views).append('\n');
        }
        return csv.toString();
    }

    @Transactional(readOnly = true)
    public byte[] exportAccessibilityPdf(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter,
            String languageFilter,
            ResourceFormat formatFilter,
            DifficultyLevel difficultyFilter,
            String accessibilityStatusFilter,
            Boolean lowBandwidthFilter
    ) {
        AccessibilityReportResponse report = getAccessibilityReport(
                startDate, endDate, statusFilter, topicFilter,
                languageFilter, formatFilter, difficultyFilter,
                accessibilityStatusFilter, lowBandwidthFilter
        );
        List<LearningResource> rows = filterResources(
                startDate, endDate, statusFilter, topicFilter,
                languageFilter, formatFilter, difficultyFilter,
                accessibilityStatusFilter, lowBandwidthFilter
        );

        List<String> lines = new ArrayList<>();
        lines.add("Generated: " + report.generatedAt());
        lines.add("Filters: " + report.appliedFilters());
        lines.add("");
        lines.add("SUMMARY METRICS (Actual MySQL Records)");
        lines.add("  Submitted (Filtered): " + report.totalSubmittedResources()
                + " | Approved & Published: " + report.approvedAndPublishedResources()
                + " | Pending: " + report.pendingReviewResources()
                + " | Changes Req: " + report.changesRequestedResources());
        lines.add("  Low-Bandwidth Coverage: " + formatPct(report.lowBandwidthCoveragePct())
                + " | Transcript Coverage: " + formatPct(report.transcriptCoveragePct())
                + " | Video Captions Coverage: " + formatPct(report.captionCoveragePct()));
        lines.add("  Resource Views: " + report.totalResourceViews()
                + " | Unique Learners: " + report.uniqueLearners()
                + " | Enrollments: " + report.totalLearningPathEnrollments()
                + " | Path Completion Rate: " + formatPct(report.learningPathCompletionRatePct()));
        lines.add("");
        lines.add("SDG 4 & SDG 10 NOTE: " + report.sdgNote());
        lines.add("");
        lines.add("FILTERED RESOURCES (" + rows.size() + ")");
        for (LearningResource r : rows) {
            lines.add("#" + r.getId() + " [" + r.getStatus().name() + "] " + r.getTitle()
                    + " (" + r.getLanguage() + " / " + r.getFormat().name() + " / " + r.getDifficultyLevel().name() + ")");
        }

        return SimplePdfReportBuilder.buildTextPdf("OpenPath Accessibility & SDG Report", lines);
    }

    private List<LearningResource> filterResources(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter,
            String languageFilter,
            ResourceFormat formatFilter,
            DifficultyLevel difficultyFilter,
            String accessibilityStatusFilter,
            Boolean lowBandwidthFilter
    ) {
        List<LearningResource> allResources = resourceRepository.findAll();
        List<LearningResource> filtered = new ArrayList<>();

        LocalDateTime startDateTime = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDateTime = endDate != null ? endDate.atTime(LocalTime.MAX) : null;
        String normAcc = accessibilityStatusFilter != null ? accessibilityStatusFilter.trim().toUpperCase(Locale.ROOT) : "";

        for (LearningResource r : allResources) {
            if (statusFilter != null && r.getStatus() != statusFilter) continue;
            if (topicFilter != null && !topicFilter.isBlank() && !r.getTopic().equalsIgnoreCase(topicFilter.trim())) continue;
            if (languageFilter != null && !languageFilter.isBlank() && !r.getLanguage().equalsIgnoreCase(languageFilter.trim())) continue;
            if (formatFilter != null && r.getFormat() != formatFilter) continue;
            if (difficultyFilter != null && r.getDifficultyLevel() != difficultyFilter) continue;
            if (lowBandwidthFilter != null && r.isLowBandwidthFriendly() != lowBandwidthFilter) continue;
            if (startDateTime != null && r.getCreatedAt().isBefore(startDateTime)) continue;
            if (endDateTime != null && r.getCreatedAt().isAfter(endDateTime)) continue;

            if (!normAcc.isEmpty()) {
                boolean hasReview = reviewRepository.findTopByResourceIdOrderByReviewedAtDesc(r.getId()).isPresent();
                if ("VERIFIED".equals(normAcc) && !(r.isPublished() && hasReview)) continue;
                if ("UNVERIFIED".equals(normAcc) && (r.isPublished() && hasReview)) continue;
            }
            filtered.add(r);
        }
        return filtered;
    }

    private Double safePercent(long numerator, long denominator) {
        if (denominator <= 0) {
            return null;
        }
        double pct = (numerator * 100.0) / denominator;
        return Math.round(pct * 10.0) / 10.0;
    }

    private String formatPct(Double pct) {
        return pct == null ? "Not applicable" : pct + "%";
    }

    private String buildAppliedFiltersSummary(
            LocalDate startDate,
            LocalDate endDate,
            ResourceStatus statusFilter,
            String topicFilter,
            String languageFilter,
            ResourceFormat formatFilter,
            DifficultyLevel difficultyFilter,
            String accessibilityStatusFilter,
            Boolean lowBandwidthFilter
    ) {
        List<String> parts = new ArrayList<>();
        if (startDate != null) parts.add("from=" + startDate);
        if (endDate != null) parts.add("to=" + endDate);
        if (statusFilter != null) parts.add("status=" + statusFilter);
        if (topicFilter != null && !topicFilter.isBlank()) parts.add("topic=" + topicFilter.trim());
        if (languageFilter != null && !languageFilter.isBlank()) parts.add("language=" + languageFilter.trim());
        if (formatFilter != null) parts.add("format=" + formatFilter);
        if (difficultyFilter != null) parts.add("difficulty=" + difficultyFilter);
        if (accessibilityStatusFilter != null && !accessibilityStatusFilter.isBlank()) {
            parts.add("accessibility=" + accessibilityStatusFilter.trim());
        }
        if (lowBandwidthFilter != null) parts.add("lowBandwidth=" + lowBandwidthFilter);
        return parts.isEmpty() ? "None (All records)" : String.join(", ", parts);
    }

    private void appendBreakdown(StringBuilder csv, String group, List<LabelCount> items) {
        for (LabelCount item : items) {
            csv.append(group).append(",").append(escapeCsv(item.label())).append(",").append(item.count()).append("\n");
        }
    }

    /**
     * Escapes CSV quotes and neutralizes spreadsheet formula injection (=, +, -, @, \t, \r).
     */
    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        String clean = value;
        if (!clean.isEmpty()) {
            char first = clean.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                clean = "'" + clean;
            }
        }
        String escaped = clean.replace("\"", "\"\"");
        if (escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n") || escaped.contains("\r")) {
            return "\"" + escaped + "\"";
        }
        return escaped;
    }

    private void increment(Map<String, Long> map, String key) {
        map.put(key, map.getOrDefault(key, 0L) + 1L);
    }

    private List<LabelCount> toLabelCounts(Map<String, Long> map) {
        List<LabelCount> list = new ArrayList<>();
        for (Map.Entry<String, Long> entry : map.entrySet()) {
            list.add(new LabelCount(entry.getKey(), entry.getValue()));
        }
        return list;
    }
}
