package com.openpath.service;

import com.openpath.dto.CaptionCreateRequest;
import com.openpath.dto.CaptionResponse;
import com.openpath.dto.ResourceRequest;
import com.openpath.dto.TranscriptCreateRequest;
import com.openpath.dto.TranscriptResponse;
import com.openpath.entity.LearningResource;
import com.openpath.entity.ResourceCaption;
import com.openpath.entity.ResourceTranscript;
import com.openpath.entity.User;
import com.openpath.enums.MediaReviewStatus;
import com.openpath.enums.MediaSourceType;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.ForbiddenOperationException;
import com.openpath.exception.ResourceNotFoundException;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.ResourceCaptionRepository;
import com.openpath.repository.ResourceTranscriptRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Handles validation, safe storage, persistence, conversion, and authorized download
 * of educational video transcripts (.txt, .srt, .vtt) and captions (.vtt, .srt).
 */
@Service
public class TranscriptCaptionService {

    private static final Set<String> ALLOWED_TRANSCRIPT_FORMATS = Set.of("TXT", "SRT", "VTT", "PLAIN");
    private static final Set<String> ALLOWED_CAPTION_FORMATS = Set.of("VTT", "SRT");
    private static final Set<String> ALLOWED_TEXT_MIME_TYPES = Set.of(
            "text/plain", "text/vtt", "application/x-subrip", "text/srt", "application/octet-stream", ""
    );

    private static final Pattern TIMED_ARROW_LINE = Pattern.compile(
            "^\\s*(?:\\d{1,2}:)?\\d{2}:\\d{2}[.,]\\d{3}\\s*-->\\s*(?:\\d{1,2}:)?\\d{2}:\\d{2}[.,]\\d{3}(?:\\s+.*)?$"
    );
    private static final Pattern UNSAFE_CONTENT_PATTERN = Pattern.compile(
            "(?i)(<\\s*script\\b|<\\s*iframe\\b|<\\s*object\\b|javascript\\s*:|on(?:load|error|click|mouseover)\\s*=)"
    );

    private final ResourceTranscriptRepository transcriptRepository;
    private final ResourceCaptionRepository captionRepository;
    private final LearningResourceRepository resourceRepository;
    private final UrlSafetyService urlSafetyService;
    private final Path uploadRoot;
    private final long maxFileSizeBytes;

    public TranscriptCaptionService(
            ResourceTranscriptRepository transcriptRepository,
            ResourceCaptionRepository captionRepository,
            LearningResourceRepository resourceRepository,
            UrlSafetyService urlSafetyService,
            @Value("${app.upload.dir:uploads/media}") String uploadDir,
            @Value("${app.upload.max-bytes:2097152}") long maxFileSizeBytes
    ) {
        this.transcriptRepository = transcriptRepository;
        this.captionRepository = captionRepository;
        this.resourceRepository = resourceRepository;
        this.urlSafetyService = urlSafetyService;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    @Transactional(readOnly = true)
    public List<TranscriptResponse> getTranscriptsForResource(Long resourceId, User currentUser) {
        LearningResource resource = findResource(resourceId);
        verifyReadAccess(resource, currentUser);
        return getTranscriptsUnchecked(resourceId);
    }

    @Transactional(readOnly = true)
    public List<TranscriptResponse> getTranscriptsUnchecked(Long resourceId) {
        List<ResourceTranscript> rows = transcriptRepository.findByResourceIdOrderByLanguageAsc(resourceId);
        List<TranscriptResponse> out = new ArrayList<>();
        for (ResourceTranscript row : rows) {
            out.add(toTranscriptResponse(row));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public List<CaptionResponse> getCaptionsForResource(Long resourceId, User currentUser) {
        LearningResource resource = findResource(resourceId);
        verifyReadAccess(resource, currentUser);
        return getCaptionsUnchecked(resourceId);
    }

    @Transactional(readOnly = true)
    public List<CaptionResponse> getCaptionsUnchecked(Long resourceId) {
        List<ResourceCaption> rows = captionRepository.findByResourceIdOrderByLanguageAsc(resourceId);
        List<CaptionResponse> out = new ArrayList<>();
        for (ResourceCaption row : rows) {
            out.add(toCaptionResponse(row));
        }
        return out;
    }

    /**
     * Validates and persists optional inline transcript/caption supplied with ResourceRequest.
     * Prevents claiming inside-OpenPath transcripts or captions without real validated content.
     */
    @Transactional
    public void validateAndSyncInlineTracks(LearningResource resource, ResourceRequest request, boolean isUpdate) {
        String tSource = request.transcriptSourceType() != null
                ? request.transcriptSourceType().trim().toUpperCase(Locale.ROOT)
                : "";
        String cSource = request.captionSourceType() != null
                ? request.captionSourceType().trim().toUpperCase(Locale.ROOT)
                : "";

        boolean hasInlineTranscriptText = request.transcriptContent() != null && !request.transcriptContent().isBlank();
        boolean hasExistingTranscript = isUpdate && transcriptRepository.existsByResourceId(resource.getId());

        if ("INSIDE_OPENPATH".equals(tSource)) {
            if (!hasInlineTranscriptText && !hasExistingTranscript) {
                throw new BusinessRuleException(
                        "Cannot claim an OpenPath transcript without providing transcript text or uploading a .txt/.srt/.vtt file."
                );
            }
            if (hasInlineTranscriptText) {
                saveTranscriptText(resource.getId(), new TranscriptCreateRequest(
                        request.transcriptLanguage() != null && !request.transcriptLanguage().isBlank()
                                ? request.transcriptLanguage()
                                : resource.getLanguage(),
                        request.transcriptFileFormat() != null ? request.transcriptFileFormat() : "TXT",
                        MediaSourceType.INSIDE_OPENPATH_MANUAL,
                        request.transcriptContent(),
                        null
                ), resource.getContributor());
            }
            resource.setHasTranscript(true);
            resource.setTranscriptSourceType("INSIDE_OPENPATH");
        } else if ("EXTERNAL_AVAILABLE".equals(tSource)) {
            String extUrl = request.externalTranscriptUrl() != null && !request.externalTranscriptUrl().isBlank()
                    ? request.externalTranscriptUrl()
                    : resource.getResourceUrl();
            urlSafetyService.validateResourceUrl(extUrl);
            saveTranscriptText(resource.getId(), new TranscriptCreateRequest(
                    request.transcriptLanguage() != null && !request.transcriptLanguage().isBlank()
                            ? request.transcriptLanguage()
                            : resource.getLanguage(),
                    "TXT",
                    MediaSourceType.EXTERNAL_AVAILABLE,
                    null,
                    extUrl
            ), resource.getContributor());
            resource.setHasTranscript(true);
            resource.setTranscriptSourceType("EXTERNAL_AVAILABLE");
        } else if (hasInlineTranscriptText) {
            saveTranscriptText(resource.getId(), new TranscriptCreateRequest(
                    request.transcriptLanguage() != null && !request.transcriptLanguage().isBlank()
                            ? request.transcriptLanguage()
                            : resource.getLanguage(),
                    request.transcriptFileFormat() != null ? request.transcriptFileFormat() : "TXT",
                    MediaSourceType.INSIDE_OPENPATH_MANUAL,
                    request.transcriptContent(),
                    null
            ), resource.getContributor());
        } else if (!hasExistingTranscript) {
            resource.setTranscriptSourceType(request.hasTranscript() ? "EXTERNAL_AVAILABLE" : "NONE");
        }

        boolean hasInlineCaptionText = request.captionContent() != null && !request.captionContent().isBlank();
        boolean hasExistingCaption = isUpdate && captionRepository.existsByResourceId(resource.getId());

        if ("INSIDE_OPENPATH".equals(cSource)) {
            if (!hasInlineCaptionText && !hasExistingCaption) {
                throw new BusinessRuleException(
                        "Cannot claim OpenPath captions without uploading or entering valid .vtt or .srt caption cues."
                );
            }
            if (hasInlineCaptionText) {
                saveCaptionText(resource.getId(), new CaptionCreateRequest(
                        request.captionLanguage() != null && !request.captionLanguage().isBlank()
                                ? request.captionLanguage()
                                : resource.getLanguage(),
                        request.captionFileFormat() != null ? request.captionFileFormat() : "VTT",
                        MediaSourceType.INSIDE_OPENPATH_MANUAL,
                        request.captionContent(),
                        null
                ), resource.getContributor());
            }
            resource.setHasCaptions(true);
            resource.setCaptionSourceType("INSIDE_OPENPATH");
        } else if ("EXTERNAL_AVAILABLE".equals(cSource)) {
            String extUrl = request.externalCaptionUrl() != null && !request.externalCaptionUrl().isBlank()
                    ? request.externalCaptionUrl()
                    : resource.getResourceUrl();
            urlSafetyService.validateResourceUrl(extUrl);
            saveCaptionText(resource.getId(), new CaptionCreateRequest(
                    request.captionLanguage() != null && !request.captionLanguage().isBlank()
                            ? request.captionLanguage()
                            : resource.getLanguage(),
                    "VTT",
                    MediaSourceType.EXTERNAL_AVAILABLE,
                    null,
                    extUrl
            ), resource.getContributor());
            resource.setHasCaptions(true);
            resource.setCaptionSourceType("EXTERNAL_AVAILABLE");
        } else if (hasInlineCaptionText) {
            saveCaptionText(resource.getId(), new CaptionCreateRequest(
                    request.captionLanguage() != null && !request.captionLanguage().isBlank()
                            ? request.captionLanguage()
                            : resource.getLanguage(),
                    request.captionFileFormat() != null ? request.captionFileFormat() : "VTT",
                    MediaSourceType.INSIDE_OPENPATH_MANUAL,
                    request.captionContent(),
                    null
            ), resource.getContributor());
        } else if (!hasExistingCaption) {
            resource.setCaptionSourceType(request.hasCaptions() ? "EXTERNAL_AVAILABLE" : "NONE");
        }

        resourceRepository.save(resource);
    }

    @Transactional
    public void updateReviewStatusesForResource(Long resourceId, MediaReviewStatus transcriptStatus, MediaReviewStatus captionStatus) {
        if (transcriptStatus != null) {
            for (ResourceTranscript t : transcriptRepository.findByResourceIdOrderByLanguageAsc(resourceId)) {
                t.setReviewStatus(transcriptStatus);
                transcriptRepository.save(t);
            }
        }
        if (captionStatus != null) {
            for (ResourceCaption c : captionRepository.findByResourceIdOrderByLanguageAsc(resourceId)) {
                c.setReviewStatus(captionStatus);
                captionRepository.save(c);
            }
        }
    }

    @Transactional
    public TranscriptResponse saveTranscriptText(Long resourceId, TranscriptCreateRequest request, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        String language = normalizeLanguage(request.language());
        MediaSourceType sourceType = request.sourceType() != null
                ? request.sourceType()
                : MediaSourceType.INSIDE_OPENPATH_MANUAL;

        String format = normalizeFormat(request.fileFormat(), "TXT", ALLOWED_TRANSCRIPT_FORMATS);
        String content = null;
        String externalUrl = null;
        Integer sizeBytes = null;

        if (sourceType == MediaSourceType.EXTERNAL_AVAILABLE) {
            if (request.externalUrl() == null || request.externalUrl().isBlank()) {
                throw new BusinessRuleException("Provide an external transcript URL when marking transcript as externally available.");
            }
            urlSafetyService.validateResourceUrl(request.externalUrl());
            externalUrl = request.externalUrl().trim();
        } else {
            content = validateAndCleanTextContent(request.content(), format, false);
            sizeBytes = content.getBytes(StandardCharsets.UTF_8).length;
        }

        ResourceTranscript transcript = transcriptRepository
                .findByResourceIdAndLanguageIgnoreCase(resourceId, language)
                .orElseGet(ResourceTranscript::new);

        transcript.setResource(resource);
        transcript.setLanguage(language);
        transcript.setFileFormat(format);
        transcript.setSourceType(sourceType);
        transcript.setContent(content);
        transcript.setExternalUrl(externalUrl);
        transcript.setFileSizeBytes(sizeBytes);
        transcript.setReviewStatus(MediaReviewStatus.PENDING_REVIEW);

        ResourceTranscript saved = transcriptRepository.save(transcript);
        syncResourceTranscriptFlags(resource, sourceType);
        return toTranscriptResponse(saved);
    }

    @Transactional
    public TranscriptResponse uploadTranscriptFile(Long resourceId, String language, MultipartFile file, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        UploadedTextFile validated = validateUploadedTextFile(file, ALLOWED_TRANSCRIPT_FORMATS, false);
        String lang = normalizeLanguage(language);

        String storedName = persistSafeFile(validated.bytes(), validated.extension());
        ResourceTranscript transcript = transcriptRepository
                .findByResourceIdAndLanguageIgnoreCase(resourceId, lang)
                .orElseGet(ResourceTranscript::new);

        transcript.setResource(resource);
        transcript.setLanguage(lang);
        transcript.setFileFormat(validated.format());
        transcript.setSourceType(MediaSourceType.INSIDE_OPENPATH_UPLOAD);
        transcript.setContent(validated.content());
        transcript.setExternalUrl(null);
        transcript.setOriginalFilename(validated.originalFilename());
        transcript.setStorageFilename(storedName);
        transcript.setFileSizeBytes(validated.bytes().length);
        transcript.setReviewStatus(MediaReviewStatus.PENDING_REVIEW);

        ResourceTranscript saved = transcriptRepository.save(transcript);
        syncResourceTranscriptFlags(resource, MediaSourceType.INSIDE_OPENPATH_UPLOAD);
        return toTranscriptResponse(saved);
    }

    @Transactional
    public CaptionResponse saveCaptionText(Long resourceId, CaptionCreateRequest request, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        String language = normalizeLanguage(request.language());
        MediaSourceType sourceType = request.sourceType() != null
                ? request.sourceType()
                : MediaSourceType.INSIDE_OPENPATH_MANUAL;

        String format = normalizeFormat(request.fileFormat(), "VTT", ALLOWED_CAPTION_FORMATS);
        String content = null;
        String externalUrl = null;
        Integer sizeBytes = null;

        if (sourceType == MediaSourceType.EXTERNAL_AVAILABLE) {
            if (request.externalUrl() == null || request.externalUrl().isBlank()) {
                throw new BusinessRuleException("Provide an external caption link or note when marking captions externally available.");
            }
            urlSafetyService.validateResourceUrl(request.externalUrl());
            externalUrl = request.externalUrl().trim();
        } else {
            content = validateAndCleanTextContent(request.content(), format, true);
            sizeBytes = content.getBytes(StandardCharsets.UTF_8).length;
        }

        ResourceCaption caption = captionRepository
                .findByResourceIdAndLanguageIgnoreCase(resourceId, language)
                .orElseGet(ResourceCaption::new);

        caption.setResource(resource);
        caption.setLanguage(language);
        caption.setFileFormat(format);
        caption.setSourceType(sourceType);
        caption.setContent(content);
        caption.setExternalUrl(externalUrl);
        caption.setFileSizeBytes(sizeBytes);
        caption.setReviewStatus(MediaReviewStatus.PENDING_REVIEW);

        ResourceCaption saved = captionRepository.save(caption);
        syncResourceCaptionFlags(resource, sourceType);
        return toCaptionResponse(saved);
    }

    @Transactional
    public CaptionResponse uploadCaptionFile(Long resourceId, String language, MultipartFile file, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        UploadedTextFile validated = validateUploadedTextFile(file, ALLOWED_CAPTION_FORMATS, true);
        String lang = normalizeLanguage(language);

        String storedName = persistSafeFile(validated.bytes(), validated.extension());
        ResourceCaption caption = captionRepository
                .findByResourceIdAndLanguageIgnoreCase(resourceId, lang)
                .orElseGet(ResourceCaption::new);

        caption.setResource(resource);
        caption.setLanguage(lang);
        caption.setFileFormat(validated.format());
        caption.setSourceType(MediaSourceType.INSIDE_OPENPATH_UPLOAD);
        caption.setContent(validated.content());
        caption.setExternalUrl(null);
        caption.setOriginalFilename(validated.originalFilename());
        caption.setStorageFilename(storedName);
        caption.setFileSizeBytes(validated.bytes().length);
        caption.setReviewStatus(MediaReviewStatus.PENDING_REVIEW);

        ResourceCaption saved = captionRepository.save(caption);
        syncResourceCaptionFlags(resource, MediaSourceType.INSIDE_OPENPATH_UPLOAD);
        return toCaptionResponse(saved);
    }

    @Transactional
    public void deleteTranscript(Long resourceId, Long transcriptId, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        ResourceTranscript row = transcriptRepository.findById(transcriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Transcript not found."));
        if (!row.getResource().getId().equals(resourceId)) {
            throw new BusinessRuleException("Transcript does not belong to this resource.");
        }
        transcriptRepository.delete(row);
        if (!transcriptRepository.existsByResourceId(resourceId)) {
            resource.setHasTranscript(false);
            resource.setTranscriptSourceType("NONE");
            resourceRepository.save(resource);
        }
    }

    @Transactional
    public void deleteCaption(Long resourceId, Long captionId, User contributor) {
        LearningResource resource = verifyOwnedResource(resourceId, contributor);
        ResourceCaption row = captionRepository.findById(captionId)
                .orElseThrow(() -> new ResourceNotFoundException("Caption track not found."));
        if (!row.getResource().getId().equals(resourceId)) {
            throw new BusinessRuleException("Caption track does not belong to this resource.");
        }
        captionRepository.delete(row);
        if (!captionRepository.existsByResourceId(resourceId)) {
            resource.setHasCaptions(false);
            resource.setCaptionSourceType("NONE");
            resourceRepository.save(resource);
        }
    }

    @Transactional(readOnly = true)
    public DownloadPayload downloadTranscript(Long resourceId, Long transcriptId, User currentUser) {
        LearningResource resource = findResource(resourceId);
        verifyReadAccess(resource, currentUser);
        ResourceTranscript row = transcriptRepository.findById(transcriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Transcript not found."));
        if (!row.getResource().getId().equals(resourceId) || row.getContent() == null) {
            throw new BusinessRuleException("Downloadable transcript content is not stored inside OpenPath.");
        }
        String ext = row.getFileFormat().toLowerCase(Locale.ROOT);
        if ("plain".equals(ext)) ext = "txt";
        String safeName = "transcript-" + row.getLanguage().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_-]", "-") + "." + ext;
        return new DownloadPayload(safeName, row.getContent(), "text/plain; charset=UTF-8");
    }

    @Transactional(readOnly = true)
    public DownloadPayload downloadCaption(Long resourceId, Long captionId, boolean asWebVtt, User currentUser) {
        LearningResource resource = findResource(resourceId);
        verifyReadAccess(resource, currentUser);
        ResourceCaption row = captionRepository.findById(captionId)
                .orElseThrow(() -> new ResourceNotFoundException("Caption track not found."));
        if (!row.getResource().getId().equals(resourceId) || row.getContent() == null) {
            throw new BusinessRuleException("Downloadable caption content is not stored inside OpenPath.");
        }
        if (asWebVtt) {
            String vttContent = "SRT".equalsIgnoreCase(row.getFileFormat())
                    ? convertSrtToVtt(row.getContent())
                    : row.getContent();
            String safeName = "captions-" + row.getLanguage().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_-]", "-") + ".vtt";
            return new DownloadPayload(safeName, vttContent, "text/vtt; charset=UTF-8");
        }
        String ext = row.getFileFormat().toLowerCase(Locale.ROOT);
        String safeName = "captions-" + row.getLanguage().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_-]", "-") + "." + ext;
        return new DownloadPayload(safeName, row.getContent(), "text/plain; charset=UTF-8");
    }

    private LearningResource findResource(Long resourceId) {
        return resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found with id: " + resourceId));
    }

    private LearningResource verifyOwnedResource(Long resourceId, User contributor) {
        LearningResource resource = findResource(resourceId);
        if (!resource.getContributor().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("Only the contributor who owns this resource can manage its transcripts or captions.");
        }
        return resource;
    }

    private void verifyReadAccess(LearningResource resource, User currentUser) {
        if (resource.isPublished()) {
            return;
        }
        if (currentUser != null && resource.getContributor().getId().equals(currentUser.getId())) {
            return;
        }
        if (hasActiveReviewerRole()) {
            return;
        }
        throw new ForbiddenOperationException("You do not have permission to view tracks for this unpublished resource.");
    }

    private boolean hasActiveReviewerRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        for (GrantedAuthority authority : auth.getAuthorities()) {
            if ("ROLE_REVIEWER".equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }

    private void syncResourceTranscriptFlags(LearningResource resource, MediaSourceType sourceType) {
        resource.setHasTranscript(true);
        resource.setTranscriptSourceType(sourceType == MediaSourceType.EXTERNAL_AVAILABLE
                ? "EXTERNAL_AVAILABLE"
                : "INSIDE_OPENPATH");
        resourceRepository.save(resource);
    }

    private void syncResourceCaptionFlags(LearningResource resource, MediaSourceType sourceType) {
        resource.setHasCaptions(true);
        resource.setCaptionSourceType(sourceType == MediaSourceType.EXTERNAL_AVAILABLE
                ? "EXTERNAL_AVAILABLE"
                : "INSIDE_OPENPATH");
        resourceRepository.save(resource);
    }

    private UploadedTextFile validateUploadedTextFile(MultipartFile file, Set<String> allowedFormats, boolean requireTimed) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please choose a non-empty file to upload.");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new BusinessRuleException("Uploaded file exceeds the maximum limit of " + (maxFileSizeBytes / 1024) + " KB.");
        }

        String originalName = file.getOriginalFilename() != null ? Paths.get(file.getOriginalFilename()).getFileName().toString() : "upload.txt";
        if (originalName.contains("..") || originalName.contains("/") || originalName.contains("\\")) {
            throw new BusinessRuleException("Invalid filename.");
        }
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx <= 0 || dotIdx == originalName.length() - 1) {
            throw new BusinessRuleException("File must have a valid .txt, .srt, or .vtt extension.");
        }
        String ext = originalName.substring(dotIdx + 1).toLowerCase(Locale.ROOT);
        String format = ext.toUpperCase(Locale.ROOT);
        if (!allowedFormats.contains(format)) {
            throw new BusinessRuleException("Unsupported file extension ." + ext + ". Allowed: " + allowedFormats);
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!contentType.isEmpty() && !contentType.startsWith("text/") && !ALLOWED_TEXT_MIME_TYPES.contains(contentType)) {
            throw new BusinessRuleException("Invalid file MIME type (" + contentType + "). Upload a UTF-8 text, SRT, or VTT file.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessRuleException("Could not read uploaded file bytes.");
        }

        for (byte b : bytes) {
            if (b == 0) {
                throw new BusinessRuleException("Binary or executable files are not allowed.");
            }
        }

        String text = new String(bytes, StandardCharsets.UTF_8);
        String cleaned = validateAndCleanTextContent(text, format, requireTimed);
        return new UploadedTextFile(originalName, ext, format, cleaned, cleaned.getBytes(StandardCharsets.UTF_8));
    }

    private String validateAndCleanTextContent(String rawContent, String format, boolean requireTimed) {
        if (rawContent == null || rawContent.isBlank()) {
            throw new BusinessRuleException("Transcript or caption content cannot be empty.");
        }
        // Remove optional UTF-8 BOM and normalize line endings
        String normalized = rawContent.replace("\uFEFF", "").replace("\r\n", "\n").replace("\r", "\n").trim();
        if (normalized.isEmpty()) {
            throw new BusinessRuleException("Transcript or caption content cannot be empty.");
        }
        if (UNSAFE_CONTENT_PATTERN.matcher(normalized).find()) {
            throw new BusinessRuleException("Unsafe HTML or script content is not allowed inside transcripts or captions.");
        }

        if ("VTT".equals(format)) {
            if (!normalized.startsWith("WEBVTT")) {
                throw new BusinessRuleException("Invalid WebVTT (.vtt) file: must begin with a WEBVTT header.");
            }
            if (!hasValidTimedCue(normalized)) {
                throw new BusinessRuleException("Invalid WebVTT (.vtt) timestamps: expected lines like 00:01.000 --> 00:05.000.");
            }
        } else if ("SRT".equals(format)) {
            if (!hasValidTimedCue(normalized)) {
                throw new BusinessRuleException("Invalid SubRip (.srt) timestamps: expected lines like 00:00:01,000 --> 00:00:05,000.");
            }
        } else if (requireTimed && !hasValidTimedCue(normalized)) {
            throw new BusinessRuleException("Caption tracks require valid SRT or VTT cues.");
        }

        return normalized;
    }

    private boolean hasValidTimedCue(String text) {
        for (String line : text.split("\n")) {
            Matcher m = TIMED_ARROW_LINE.matcher(line);
            if (m.matches()) {
                return true;
            }
        }
        return false;
    }

    private String convertSrtToVtt(String srtContent) {
        StringBuilder vtt = new StringBuilder("WEBVTT\n\n");
        for (String line : srtContent.replace("\r\n", "\n").split("\n")) {
            if (TIMED_ARROW_LINE.matcher(line).matches()) {
                vtt.append(line.replace(',', '.')).append('\n');
            } else {
                vtt.append(line).append('\n');
            }
        }
        return vtt.toString();
    }

    private String persistSafeFile(byte[] bytes, String ext) {
        try {
            Files.createDirectories(uploadRoot);
            String filename = UUID.randomUUID() + "." + ext;
            Path target = uploadRoot.resolve(filename).normalize();
            if (!target.startsWith(uploadRoot)) {
                throw new BusinessRuleException("Invalid upload target path.");
            }
            Files.write(target, bytes);
            return filename;
        } catch (IOException ex) {
            throw new BusinessRuleException("Could not store uploaded file securely on server.");
        }
    }

    private String normalizeLanguage(String lang) {
        if (lang == null || lang.isBlank()) {
            return "English";
        }
        return lang.trim();
    }

    private String normalizeFormat(String rawFormat, String fallback, Set<String> allowed) {
        String fmt = (rawFormat == null || rawFormat.isBlank()) ? fallback : rawFormat.trim().toUpperCase(Locale.ROOT);
        if (!allowed.contains(fmt)) {
            throw new BusinessRuleException("Unsupported format " + fmt + ". Allowed: " + allowed);
        }
        return fmt;
    }

    private TranscriptResponse toTranscriptResponse(ResourceTranscript t) {
        return new TranscriptResponse(
                t.getId(),
                t.getResource().getId(),
                t.getLanguage(),
                t.getFileFormat(),
                t.getSourceType(),
                t.getContent(),
                t.getExternalUrl(),
                t.getOriginalFilename(),
                t.getFileSizeBytes(),
                t.getReviewStatus(),
                t.getCreatedAt(),
                t.getUpdatedAt()
        );
    }

    private CaptionResponse toCaptionResponse(ResourceCaption c) {
        return new CaptionResponse(
                c.getId(),
                c.getResource().getId(),
                c.getLanguage(),
                c.getFileFormat(),
                c.getSourceType(),
                c.getContent(),
                c.getExternalUrl(),
                c.getOriginalFilename(),
                c.getFileSizeBytes(),
                c.getReviewStatus(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    private record UploadedTextFile(
            String originalFilename,
            String extension,
            String format,
            String content,
            byte[] bytes
    ) {
    }

    public record DownloadPayload(String filename, String content, String contentType) {
    }
}
