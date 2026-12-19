package com.openpath.controller;

import com.openpath.dto.AccessibilityReviewRequest;
import com.openpath.dto.AccessibilityReviewResponse;
import com.openpath.dto.BookmarkResponse;
import com.openpath.dto.CaptionCreateRequest;
import com.openpath.dto.CaptionResponse;
import com.openpath.dto.CourseVideoWorkspaceResponse;
import com.openpath.dto.DuplicateCheckResponse;
import com.openpath.dto.MessageResponse;
import com.openpath.dto.PagedResponse;
import com.openpath.dto.PdfPageCacheRequest;
import com.openpath.dto.PdfPageResponse;
import com.openpath.dto.RecommendedResourceResponse;
import com.openpath.dto.ResourceDetailResponse;
import com.openpath.dto.ResourceRequest;
import com.openpath.dto.ResourceResponse;
import com.openpath.dto.TranscriptCreateRequest;
import com.openpath.dto.TranscriptResponse;
import com.openpath.dto.UrlCheckRequest;
import com.openpath.dto.UrlCheckResponse;
import com.openpath.dto.VideoProgressRequest;
import com.openpath.dto.VideoProgressResponse;
import com.openpath.entity.User;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.service.CurrentUserService;
import com.openpath.service.PdfDocumentService;
import com.openpath.service.ResourceService;
import com.openpath.service.TranscriptCaptionService;
import com.openpath.service.TranscriptCaptionService.DownloadPayload;
import com.openpath.service.VideoWorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * REST API endpoints for resource submission, review, discovery, recommendations, and bookmarks.
 */
@RestController
@RequestMapping("/api/resources")
@Tag(name = "Resources", description = "Educational resource catalog, review workflow, discovery, and bookmarks")
public class ResourceController {

    private final ResourceService resourceService;
    private final TranscriptCaptionService transcriptCaptionService;
    private final PdfDocumentService pdfDocumentService;
    private final VideoWorkspaceService videoWorkspaceService;
    private final CurrentUserService currentUserService;

    public ResourceController(
            ResourceService resourceService,
            TranscriptCaptionService transcriptCaptionService,
            PdfDocumentService pdfDocumentService,
            VideoWorkspaceService videoWorkspaceService,
            CurrentUserService currentUserService
    ) {
        this.resourceService = resourceService;
        this.transcriptCaptionService = transcriptCaptionService;
        this.pdfDocumentService = pdfDocumentService;
        this.videoWorkspaceService = videoWorkspaceService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Submit a new educational resource via External URL (Contributor only)")
    public ResourceResponse submitResource(
            @Valid @RequestBody ResourceRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.submitResource(request, contributor);
    }

    @PostMapping(value = "/upload-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Upload handwritten notes or an educational PDF document securely (Contributor only)")
    public ResourceResponse uploadPdfResource(
            @RequestParam("file") MultipartFile file,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam String subject,
            @RequestParam(required = false) String topic,
            @RequestParam(defaultValue = "English") String language,
            @RequestParam(defaultValue = "BEGINNER") DifficultyLevel difficultyLevel,
            @RequestParam(defaultValue = "20") Integer estimatedDurationMinutes,
            @RequestParam(required = false) String resourceCategory,
            @RequestParam(defaultValue = "false") boolean handwritten,
            @RequestParam(defaultValue = "false") boolean ownershipConfirmed,
            @RequestParam(required = false) Integer pageCount,
            @RequestParam(defaultValue = "true") boolean lowBandwidthFriendly,
            @RequestParam(defaultValue = "true") boolean accessibleFormat,
            @RequestParam(defaultValue = "true") boolean keyboardNavigable,
            @RequestParam(defaultValue = "false") boolean altTextProvided,
            @RequestParam(defaultValue = "true") boolean readableContrast,
            @RequestParam(required = false) String accessibilityNotes,
            @RequestParam(required = false) String contentLicense,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return pdfDocumentService.uploadPdfResource(
                file, title, description, subject, topic, language, difficultyLevel,
                estimatedDurationMinutes, resourceCategory, handwritten, ownershipConfirmed,
                pageCount, lowBandwidthFriendly, accessibleFormat, keyboardNavigable,
                altTextProvided, readableContrast, accessibilityNotes, contentLicense, contributor
        );
    }

    @GetMapping
    @Operation(summary = "Search, filter, sort, and paginate approved educational resources")
    public PagedResponse<ResourceResponse> listApprovedResources(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(required = false) ResourceFormat format,
            @RequestParam(required = false) Integer maxDuration,
            @RequestParam(required = false) Integer maxFileSizeKb,
            @RequestParam(defaultValue = "false") boolean lowBandwidthOnly,
            @RequestParam(required = false) Boolean lowBandwidth,
            @RequestParam(defaultValue = "false") boolean requireCaptions,
            @RequestParam(defaultValue = "false") boolean requireTranscripts,
            @RequestParam(defaultValue = "false") boolean requireKeyboardNav,
            @RequestParam(defaultValue = "false") boolean handwrittenOnly,
            @RequestParam(required = false) Boolean handwritten,
            @RequestParam(required = false) Double minRating,
            @RequestParam(defaultValue = "newest") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userDetails != null ? currentUserService.getByEmail(userDetails.getUsername()) : null;
        boolean effectiveLowBandwidth = lowBandwidthOnly || Boolean.TRUE.equals(lowBandwidth);
        boolean effectiveHandwritten = handwrittenOnly || Boolean.TRUE.equals(handwritten);
        return resourceService.searchApprovedResources(
                q, topic, language, difficulty, format, maxDuration, maxFileSizeKb,
                effectiveLowBandwidth, requireCaptions, requireTranscripts, requireKeyboardNav,
                effectiveHandwritten, minRating, sortBy, page, size, user
        );
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "List resources submitted by the signed-in Contributor")
    public List<ResourceResponse> getMySubmissions(@AuthenticationPrincipal UserDetails userDetails) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.getMySubmissions(contributor);
    }

    @GetMapping("/recommendations")
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Get rule-based personalized resource recommendations with match reasons")
    public List<RecommendedResourceResponse> getRecommendations(@AuthenticationPrincipal UserDetails userDetails) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.getRecommendations(learner);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get resource details, latest reviewer audit, and alternative resources")
    public ResourceDetailResponse getResourceDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.getResourceDetail(id, user);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Edit and resubmit an owned resource (resets status to PENDING_REVIEW)")
    public ResourceResponse updateAndResubmit(
            @PathVariable Long id,
            @Valid @RequestBody ResourceRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.updateAndResubmit(id, request, contributor);
    }

    @PatchMapping("/{id}/review")
    @PreAuthorize("hasRole('REVIEWER')")
    @Operation(summary = "Submit accessibility checklist and review decision (Reviewer only)")
    public AccessibilityReviewResponse reviewResource(
            @PathVariable Long id,
            @Valid @RequestBody AccessibilityReviewRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User reviewer = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.reviewResource(id, request, reviewer);
    }

    @GetMapping("/{id}/reviews")
    @Operation(summary = "View accessibility review history for a resource")
    public List<AccessibilityReviewResponse> getReviewHistory(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.getReviewHistoryForResource(id, user);
    }

    @PostMapping("/{id}/bookmarks")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Bookmark an approved resource (Learner only)")
    public BookmarkResponse addBookmark(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return resourceService.addBookmark(id, learner);
    }

    @DeleteMapping("/{id}/bookmarks")
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Remove a resource bookmark (Learner only)")
    public MessageResponse removeBookmark(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        resourceService.removeBookmark(id, learner);
        return new MessageResponse("Bookmark removed.");
    }

    @GetMapping("/check-duplicate")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Check whether a resource URL or video ID already exists in OpenPath")
    public DuplicateCheckResponse checkDuplicate(
            @RequestParam String url,
            @RequestParam(required = false) Long excludeId
    ) {
        return resourceService.checkDuplicates(url, excludeId);
    }

    @PostMapping("/check-url")
    @PreAuthorize("hasAnyRole('CONTRIBUTOR', 'REVIEWER')")
    @Operation(summary = "Validate external resource URL safety (SSRF protection) and optional reachability")
    public UrlCheckResponse checkExternalUrl(@Valid @RequestBody UrlCheckRequest request) {
        return resourceService.verifyResourceLink(null, request.url(), request.probeNetwork());
    }

    @PostMapping("/{id}/check-url")
    @PreAuthorize("hasAnyRole('CONTRIBUTOR', 'REVIEWER')")
    @Operation(summary = "Verify resource URL safety/availability and record last link check status")
    public UrlCheckResponse checkAndSaveResourceUrl(
            @PathVariable Long id,
            @RequestParam(defaultValue = "true") boolean probeNetwork
    ) {
        return resourceService.verifyResourceLink(id, null, probeNetwork);
    }

    @GetMapping("/{id}/transcripts")
    @Operation(summary = "List available transcripts for a resource")
    public List<TranscriptResponse> listTranscripts(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userDetails != null ? currentUserService.getByEmail(userDetails.getUsername()) : null;
        return transcriptCaptionService.getTranscriptsForResource(id, user);
    }

    @PostMapping("/{id}/transcripts")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Save manual or externally linked transcript for an owned resource")
    public TranscriptResponse saveTranscriptText(
            @PathVariable Long id,
            @Valid @RequestBody TranscriptCreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return transcriptCaptionService.saveTranscriptText(id, request, contributor);
    }

    @PostMapping(value = "/{id}/transcripts/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Upload a .txt, .srt, or .vtt transcript file for an owned resource")
    public TranscriptResponse uploadTranscriptFile(
            @PathVariable Long id,
            @RequestParam(defaultValue = "English") String language,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return transcriptCaptionService.uploadTranscriptFile(id, language, file, contributor);
    }

    @DeleteMapping("/{id}/transcripts/{transcriptId}")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Remove a transcript track from an owned resource")
    public MessageResponse deleteTranscript(
            @PathVariable Long id,
            @PathVariable Long transcriptId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        transcriptCaptionService.deleteTranscript(id, transcriptId, contributor);
        return new MessageResponse("Transcript removed.");
    }

    @GetMapping("/{id}/transcripts/{transcriptId}/download")
    @Operation(summary = "Download an authorized transcript file stored inside OpenPath")
    public ResponseEntity<String> downloadTranscript(
            @PathVariable Long id,
            @PathVariable Long transcriptId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userDetails != null ? currentUserService.getByEmail(userDetails.getUsername()) : null;
        DownloadPayload payload = transcriptCaptionService.downloadTranscript(id, transcriptId, user);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + payload.filename() + "\"")
                .contentType(MediaType.parseMediaType(payload.contentType()))
                .body(payload.content());
    }

    @GetMapping("/{id}/captions")
    @Operation(summary = "List caption tracks (.vtt/.srt) for a resource")
    public List<CaptionResponse> listCaptions(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userDetails != null ? currentUserService.getByEmail(userDetails.getUsername()) : null;
        return transcriptCaptionService.getCaptionsForResource(id, user);
    }

    @PostMapping("/{id}/captions")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Save caption content or external caption notice for an owned resource")
    public CaptionResponse saveCaptionText(
            @PathVariable Long id,
            @Valid @RequestBody CaptionCreateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return transcriptCaptionService.saveCaptionText(id, request, contributor);
    }

    @PostMapping(value = "/{id}/captions/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Upload a .vtt or .srt caption track for an owned resource")
    public CaptionResponse uploadCaptionFile(
            @PathVariable Long id,
            @RequestParam(defaultValue = "English") String language,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return transcriptCaptionService.uploadCaptionFile(id, language, file, contributor);
    }

    @DeleteMapping("/{id}/captions/{captionId}")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Remove a caption track from an owned resource")
    public MessageResponse deleteCaption(
            @PathVariable Long id,
            @PathVariable Long captionId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        transcriptCaptionService.deleteCaption(id, captionId, contributor);
        return new MessageResponse("Caption track removed.");
    }

    @GetMapping("/{id}/captions/{captionId}/download")
    @Operation(summary = "Download caption track (supports ?vtt=true conversion for video players)")
    public ResponseEntity<String> downloadCaption(
            @PathVariable Long id,
            @PathVariable Long captionId,
            @RequestParam(defaultValue = "false") boolean vtt,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = userDetails != null ? currentUserService.getByEmail(userDetails.getUsername()) : null;
        DownloadPayload payload = transcriptCaptionService.downloadCaption(id, captionId, vtt, user);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + payload.filename() + "\"")
                .contentType(MediaType.parseMediaType(payload.contentType()))
                .body(payload.content());
    }

    @GetMapping("/{id}/file")
    @Operation(summary = "Stream or download an authorized uploaded educational PDF file")
    public ResponseEntity<byte[]> streamUploadedPdf(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean download,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        PdfDocumentService.PdfFilePayload file = pdfDocumentService.loadPdfFileForUser(id, user);
        String disp = (download ? "attachment" : "inline") + "; filename=\"" + file.filename() + "\"";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disp)
                .contentType(MediaType.APPLICATION_PDF)
                .body(file.bytes());
    }

    @GetMapping("/{id}/pdf-pages")
    @Operation(summary = "Retrieve cached extracted PDF text and OCR handwriting transcripts for a document")
    public List<PdfPageResponse> listPdfPages(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return pdfDocumentService.getCachedPages(id, user);
    }

    @PostMapping("/{id}/pdf-pages")
    @Operation(summary = "Cache extracted PDF.js text for a page to support fast whole-document search & QA")
    public PdfPageResponse cachePdfPage(
            @PathVariable Long id,
            @Valid @RequestBody PdfPageCacheRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return pdfDocumentService.cacheExtractedPageText(id, request.pageNumber(), request.extractedText(), user);
    }

    @GetMapping("/{id}/video-workspace")
    @Operation(summary = "Get structured video classroom workspace with curriculum, linked 50-page notes, and resume position")
    public CourseVideoWorkspaceResponse getVideoWorkspace(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return videoWorkspaceService.getVideoWorkspace(id, user);
    }

    @PutMapping("/{id}/video-progress")
    @Operation(summary = "Persist learner video playback resume timestamp or manual completion state")
    public VideoProgressResponse saveVideoProgress(
            @PathVariable Long id,
            @Valid @RequestBody VideoProgressRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return videoWorkspaceService.saveProgress(id, request, user);
    }
}
