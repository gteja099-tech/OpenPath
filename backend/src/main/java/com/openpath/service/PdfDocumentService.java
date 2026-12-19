package com.openpath.service;

import com.openpath.dto.PdfPageResponse;
import com.openpath.dto.ResourceResponse;
import com.openpath.entity.LearningResource;
import com.openpath.entity.ResourcePdfPage;
import com.openpath.entity.User;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.enums.Role;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.ForbiddenOperationException;
import com.openpath.exception.ResourceNotFoundException;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.ResourcePdfPageRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Handles secure persistent upload, validation, authorization, streaming, and
 * page-text caching for handwritten and digital educational PDF documents.
 */
@Service
public class PdfDocumentService {

    private final LearningResourceRepository resourceRepository;
    private final ResourcePdfPageRepository pdfPageRepository;
    private final ResourceService resourceService;
    private final Path pdfStorageRoot;
    private final long maxPdfBytes;

    public PdfDocumentService(
            LearningResourceRepository resourceRepository,
            ResourcePdfPageRepository pdfPageRepository,
            ResourceService resourceService,
            @Value("${app.upload.pdf-dir:uploads/pdfs}") String pdfDir,
            @Value("${app.upload.pdf-max-bytes:20971520}") long maxPdfBytes
    ) {
        this.resourceRepository = resourceRepository;
        this.pdfPageRepository = pdfPageRepository;
        this.resourceService = resourceService;
        this.pdfStorageRoot = Paths.get(pdfDir).toAbsolutePath().normalize();
        this.maxPdfBytes = maxPdfBytes;
    }

    @Transactional
    public ResourceResponse uploadPdfResource(
            MultipartFile file,
            String title,
            String description,
            String subject,
            String topic,
            String language,
            DifficultyLevel difficultyLevel,
            Integer estimatedDurationMinutes,
            String resourceCategory,
            boolean handwritten,
            boolean ownershipConfirmed,
            Integer pageCount,
            boolean lowBandwidthFriendly,
            boolean accessibleFormat,
            boolean keyboardNavigable,
            boolean altTextProvided,
            boolean readableContrast,
            String accessibilityNotes,
            String contentLicense,
            User contributor
    ) {
        if (!ownershipConfirmed) {
            throw new BusinessRuleException("Please confirm that these are your own notes or that you have permission to share them.");
        }
        if (title == null || title.trim().length() < 3) {
            throw new BusinessRuleException("Title must be at least 3 characters.");
        }
        if (description == null || description.trim().length() < 10) {
            throw new BusinessRuleException("Description must be at least 10 characters.");
        }
        if (estimatedDurationMinutes == null || estimatedDurationMinutes < 1) {
            throw new BusinessRuleException("Estimated duration must be at least 1 minute.");
        }

        byte[] bytes = validatePdfUpload(file);
        String originalName = sanitizeFilename(file.getOriginalFilename());
        String storedFilename = UUID.randomUUID() + ".pdf";
        Path targetPath = pdfStorageRoot.resolve(storedFilename).normalize();
        if (!targetPath.startsWith(pdfStorageRoot)) {
            throw new BusinessRuleException("Invalid PDF storage path.");
        }

        try {
            Files.createDirectories(pdfStorageRoot);
            Files.write(targetPath, bytes);
        } catch (IOException ex) {
            throw new BusinessRuleException("Could not save PDF document to persistent storage.");
        }

        LearningResource res = new LearningResource();
        res.setContributor(contributor);
        res.setTitle(title.trim());
        res.setDescription(description.trim());
        res.setTopic(topic != null && !topic.isBlank() ? topic.trim() : subject.trim());
        res.setSubject(subject != null && !subject.isBlank() ? subject.trim() : res.getTopic());
        res.setResourceCategory(resourceCategory != null && !resourceCategory.isBlank()
                ? resourceCategory.trim()
                : (handwritten ? "Handwritten Classroom Notes" : "Digital Educational PDF"));
        res.setHandwritten(handwritten);
        res.setOwnershipConfirmed(true);
        res.setLanguage(language != null && !language.isBlank() ? language.trim() : "English");
        res.setDifficultyLevel(difficultyLevel != null ? difficultyLevel : DifficultyLevel.BEGINNER);
        res.setFormat(ResourceFormat.PDF);
        res.setSubmissionMethod("FILE_UPLOAD");
        res.setEstimatedDurationMinutes(estimatedDurationMinutes);
        res.setResourceUrl("/api/resources/pending-file");
        res.setStoredFilePath(storedFilename);
        res.setOriginalFilename(originalName);
        res.setMimeType("application/pdf");
        res.setPageCount(pageCount != null && pageCount > 0 ? pageCount : null);
        res.setFileSizeKb((int) Math.max(1L, Math.round(bytes.length / 1024.0)));
        res.setLowBandwidthFriendly(lowBandwidthFriendly || bytes.length <= 2_500_000L);
        res.setAccessibleFormat(accessibleFormat);
        res.setKeyboardNavigable(keyboardNavigable);
        res.setAltTextProvided(altTextProvided);
        res.setReadableContrast(readableContrast);
        res.setAccessibilityNotes(accessibilityNotes != null && !accessibilityNotes.isBlank() ? accessibilityNotes.trim() : null);
        res.setContentLicense(contentLicense != null && !contentLicense.isBlank()
                ? contentLicense.trim()
                : "Student-shared educational PDF (OpenPath Permitted Upload)");
        res.setStatus(ResourceStatus.PENDING_REVIEW);
        res.setPublished(false);

        LearningResource saved = resourceRepository.save(res);
        saved.setResourceUrl("/api/resources/" + saved.getId() + "/file");
        saved.setNormalizedUrl(saved.getResourceUrl());
        saved = resourceRepository.save(saved);

        return resourceService.toResponse(saved, false);
    }

    @Transactional(readOnly = true)
    public PdfFilePayload loadPdfFileForUser(Long resourceId, User currentUser) {
        LearningResource resource = findAndVerifyAccess(resourceId, currentUser);
        if (!"FILE_UPLOAD".equals(resource.getSubmissionMethod()) || resource.getStoredFilePath() == null) {
            throw new ResourceNotFoundException("No uploaded PDF file is stored for this resource.");
        }
        Path targetPath = pdfStorageRoot.resolve(resource.getStoredFilePath()).normalize();
        if (!targetPath.startsWith(pdfStorageRoot) || !Files.exists(targetPath)) {
            throw new ResourceNotFoundException("Uploaded PDF file was not found in storage.");
        }
        try {
            byte[] bytes = Files.readAllBytes(targetPath);
            String filename = resource.getOriginalFilename() != null ? resource.getOriginalFilename() : ("resource-" + resourceId + ".pdf");
            return new PdfFilePayload(bytes, filename);
        } catch (IOException ex) {
            throw new BusinessRuleException("Could not read PDF file from storage.");
        }
    }

    @Transactional(readOnly = true)
    public List<PdfPageResponse> getCachedPages(Long resourceId, User currentUser) {
        findAndVerifyAccess(resourceId, currentUser);
        List<ResourcePdfPage> list = pdfPageRepository.findByResourceIdOrderByPageNumberAsc(resourceId);
        List<PdfPageResponse> out = new ArrayList<>();
        for (ResourcePdfPage page : list) {
            out.add(toPageResponse(page));
        }
        return out;
    }

    @Transactional
    public PdfPageResponse cacheExtractedPageText(Long resourceId, Integer pageNumber, String extractedText, User currentUser) {
        LearningResource resource = findAndVerifyAccess(resourceId, currentUser);
        ResourcePdfPage page = pdfPageRepository.findByResourceIdAndPageNumber(resourceId, pageNumber)
                .orElseGet(() -> {
                    ResourcePdfPage p = new ResourcePdfPage();
                    p.setResource(resource);
                    p.setPageNumber(pageNumber);
                    return p;
                });
        if (extractedText != null) {
            page.setExtractedText(extractedText.trim());
            if (page.getOcrTranscript() == null || page.getOcrTranscript().isBlank()) {
                page.setTextSource("PDF_TEXT");
            }
        }
        return toPageResponse(pdfPageRepository.save(page));
    }

    @Transactional
    public void cacheOcrTranscript(LearningResource resource, Integer pageNumber, String ocrText) {
        if (resource == null || pageNumber == null || ocrText == null || ocrText.isBlank()) {
            return;
        }
        ResourcePdfPage page = pdfPageRepository.findByResourceIdAndPageNumber(resource.getId(), pageNumber)
                .orElseGet(() -> {
                    ResourcePdfPage p = new ResourcePdfPage();
                    p.setResource(resource);
                    p.setPageNumber(pageNumber);
                    return p;
                });
        page.setOcrTranscript(ocrText.trim());
        page.setTextSource("GEMINI_OCR");
        pdfPageRepository.save(page);
    }

    public LearningResource findAndVerifyAccess(Long resourceId, User currentUser) {
        LearningResource resource = resourceService.findResource(resourceId);
        boolean isOwner = resource.getContributor().getId().equals(currentUser.getId());
        boolean isReviewer = hasActiveRole(Role.REVIEWER, currentUser);
        if (!resource.isPublished() && !isOwner && !isReviewer) {
            throw new ForbiddenOperationException("You do not have permission to access this unpublished document.");
        }
        return resource;
    }

    private byte[] validatePdfUpload(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Please attach a valid PDF file.");
        }
        if (file.getSize() > maxPdfBytes) {
            throw new BusinessRuleException("PDF file exceeds the maximum allowed upload size (" + (maxPdfBytes / (1024 * 1024)) + " MB).");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ROOT) : "";
        if (!original.endsWith(".pdf") && !contentType.equals("application/pdf") && !contentType.equals("application/x-pdf")) {
            throw new BusinessRuleException("Only PDF documents (.pdf) are allowed for document uploads.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessRuleException("Could not read uploaded PDF file.");
        }
        if (bytes.length < 5
                || bytes[0] != '%'
                || bytes[1] != 'P'
                || bytes[2] != 'D'
                || bytes[3] != 'F'
                || bytes[4] != '-') {
            throw new BusinessRuleException("The uploaded file is not a valid PDF document (missing %PDF- header).");
        }
        return bytes;
    }

    private String sanitizeFilename(String raw) {
        if (raw == null || raw.isBlank()) return "notes.pdf";
        String base = raw.replace("\\", "/");
        int slash = base.lastIndexOf('/');
        if (slash >= 0) base = base.substring(slash + 1);
        base = base.replaceAll("[^A-Za-z0-9._-]", "_");
        return base.length() > 180 ? base.substring(0, 180) : base;
    }

    private boolean hasActiveRole(Role targetRole, User currentUser) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            String expected = "ROLE_" + targetRole.name();
            for (GrantedAuthority authority : auth.getAuthorities()) {
                if (expected.equals(authority.getAuthority())) return true;
            }
            return false;
        }
        return currentUser.hasRole(targetRole);
    }

    private PdfPageResponse toPageResponse(ResourcePdfPage p) {
        return new PdfPageResponse(p.getPageNumber(), p.getExtractedText(), p.getOcrTranscript(), p.getTextSource(), p.getUpdatedAt());
    }

    public record PdfFilePayload(byte[] bytes, String filename) {
    }
}
