package com.openpath.controller;

import com.openpath.dto.AccessibilityReportResponse;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.service.AnalyticsReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Reviewer analytics, CSV export, and PDF export endpoints (SDG 4 & SDG 10).
 */
@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasRole('REVIEWER')")
@Tag(name = "Accessibility Reports", description = "Reviewer analytics, SDG 4/10 coverage metrics, CSV and PDF exports")
public class ReportController {

    private final AnalyticsReportService analyticsReportService;

    public ReportController(AnalyticsReportService analyticsReportService) {
        this.analyticsReportService = analyticsReportService;
    }

    @GetMapping("/accessibility")
    @Operation(summary = "Get accessibility coverage, catalog breakdowns, and learning analytics (Reviewer only)")
    public AccessibilityReportResponse getAccessibilityReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) ResourceStatus status,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) ResourceFormat format,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) String accessibilityStatus,
            @RequestParam(required = false) Boolean lowBandwidth
    ) {
        return analyticsReportService.getAccessibilityReport(
                startDate, endDate, status, topic,
                language, format, difficulty, accessibilityStatus, lowBandwidth
        );
    }

    @GetMapping("/accessibility/export")
    @Operation(summary = "Download filtered accessibility and learning-access report as CSV (Reviewer only)")
    public ResponseEntity<String> exportCsv(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) ResourceStatus status,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) ResourceFormat format,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) String accessibilityStatus,
            @RequestParam(required = false) Boolean lowBandwidth
    ) {
        String csv = analyticsReportService.exportAccessibilityCsv(
                startDate, endDate, status, topic,
                language, format, difficulty, accessibilityStatus, lowBandwidth
        );
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=openpath-accessibility-report.csv")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(csv);
    }

    @GetMapping("/accessibility/export-pdf")
    @Operation(summary = "Download filtered accessibility and SDG report as PDF (Reviewer only)")
    public ResponseEntity<byte[]> exportPdf(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) ResourceStatus status,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) ResourceFormat format,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) String accessibilityStatus,
            @RequestParam(required = false) Boolean lowBandwidth
    ) {
        byte[] pdfBytes = analyticsReportService.exportAccessibilityPdf(
                startDate, endDate, status, topic,
                language, format, difficulty, accessibilityStatus, lowBandwidth
        );
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=openpath-accessibility-report.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
