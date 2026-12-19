package com.openpath.service;

import com.openpath.dto.VoiceTutorRequest;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.ResourcePdfPage;
import com.openpath.entity.ResourceTranscript;
import com.openpath.entity.User;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.ResourcePdfPageRepository;
import com.openpath.repository.ResourceTranscriptRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resolves the authoritative educational subject and study context on the server
 * from verified courses, resources, PDF pages, transcripts, and chapter notes.
 * Prevents clients from arbitrarily spoofing or overriding subject restrictions.
 */
@Service
public class SubjectContextService {

    private static final Pattern TIMESTAMP_PATTERN = Pattern.compile("(?:(\\d{1,2}):)?(\\d{1,2}):(\\d{2})");

    private final PdfDocumentService pdfDocumentService;
    private final LearningPathRepository learningPathRepository;
    private final ResourcePdfPageRepository pdfPageRepository;
    private final ResourceTranscriptRepository transcriptRepository;

    public SubjectContextService(
            PdfDocumentService pdfDocumentService,
            LearningPathRepository learningPathRepository,
            ResourcePdfPageRepository pdfPageRepository,
            ResourceTranscriptRepository transcriptRepository
    ) {
        this.pdfDocumentService = pdfDocumentService;
        this.learningPathRepository = learningPathRepository;
        this.pdfPageRepository = pdfPageRepository;
        this.transcriptRepository = transcriptRepository;
    }

    @Transactional(readOnly = true)
    public ResolvedSubjectContext resolve(VoiceTutorRequest request, User learner) {
        LearningResource resource = null;
        if (request.resourceId() != null) {
            resource = pdfDocumentService.findAndVerifyAccess(request.resourceId(), learner);
        }

        LearningPath path = null;
        if (request.learningPathId() != null) {
            path = learningPathRepository.findById(request.learningPathId()).orElse(null);
        }

        String subjectLabel = deriveSubjectLabel(resource, path, request.subjectHint());
        String contextType = request.contextType() != null && !request.contextType().isBlank()
                ? request.contextType().trim().toUpperCase(Locale.ROOT)
                : (resource != null ? resource.getFormat().name() : "GENERAL");

        List<Integer> citedPages = new ArrayList<>();
        boolean usedTranscript = false;
        boolean usedChapterNotes = false;
        StringBuilder untrustedData = new StringBuilder();

        if (resource != null) {
            untrustedData.append("Resource Title: ").append(resource.getTitle()).append('\n');
            if (resource.getTopic() != null) {
                untrustedData.append("Resource Topic: ").append(resource.getTopic()).append('\n');
            }
            if (resource.getChapterTitle() != null) {
                untrustedData.append("Chapter ").append(resource.getChapterNumber())
                        .append(": ").append(resource.getChapterTitle()).append('\n');
            }
            if (resource.getEducatorName() != null) {
                untrustedData.append("Educator: ").append(resource.getEducatorName()).append('\n');
            }

            if ("VIDEO".equalsIgnoreCase(contextType) || resource.getFormat().name().equals("VIDEO")) {
                int currentSec = request.currentTimeSeconds() != null ? Math.max(0, request.currentTimeSeconds()) : 0;
                untrustedData.append("Current Video Playback Time: ").append(formatMmSs(currentSec)).append('\n');

                String transcriptExcerpt = extractTranscriptNearTimestamp(resource.getId(), currentSec);
                if (transcriptExcerpt != null && !transcriptExcerpt.isBlank()) {
                    usedTranscript = true;
                    untrustedData.append("\n<VERIFIED_TRANSCRIPT>\n").append(transcriptExcerpt).append("\n</VERIFIED_TRANSCRIPT>\n");
                } else {
                    String chapterNotes = loadMappedChapterNotes(resource);
                    if (chapterNotes != null && !chapterNotes.isBlank()) {
                        usedChapterNotes = true;
                        untrustedData.append("\n<CHAPTER_STUDY_NOTES>\n").append(chapterNotes).append("\n</CHAPTER_STUDY_NOTES>\n");
                    }
                }
            } else {
                int page = request.pageNumber() != null ? Math.max(1, request.pageNumber()) : 1;
                List<ResourcePdfPage> storedPages = pdfPageRepository.findByResourceIdOrderByPageNumberAsc(resource.getId());
                String pageText = findPageText(storedPages, page, request.currentPageText());
                if (pageText != null && !pageText.isBlank()) {
                    citedPages.add(page);
                    untrustedData.append("\n<PDF_PAGE number=\"").append(page).append("\">\n")
                            .append(truncate(pageText, 3800))
                            .append("\n</PDF_PAGE>\n");
                }
                if (storedPages.size() > 1) {
                    int prev = Math.max(1, page - 1);
                    int next = Math.min(storedPages.size(), page + 1);
                    for (ResourcePdfPage sp : storedPages) {
                        if ((sp.getPageNumber() == prev || sp.getPageNumber() == next) && sp.getPageNumber() != page) {
                            String txt = firstNonBlank(sp.getOcrTranscript(), sp.getExtractedText());
                            if (!txt.isBlank()) {
                                untrustedData.append("\n<ADJACENT_PDF_PAGE number=\"").append(sp.getPageNumber()).append("\">\n")
                                        .append(truncate(txt, 1400))
                                        .append("\n</ADJACENT_PDF_PAGE>\n");
                            }
                        }
                    }
                }
            }
        } else if (path != null) {
            untrustedData.append("Learning Path: ").append(path.getTitle())
                    .append(" (Topic: ").append(path.getTopic()).append(")\n");
        }

        if (request.selectedText() != null && !request.selectedText().isBlank()) {
            untrustedData.append("\n<SELECTED_EXCERPT>\n")
                    .append(truncate(request.selectedText().trim(), 2500))
                    .append("\n</SELECTED_EXCERPT>\n");
        }

        return new ResolvedSubjectContext(
                subjectLabel,
                contextType,
                resource,
                untrustedData.toString(),
                citedPages,
                usedTranscript,
                usedChapterNotes
        );
    }

    private String deriveSubjectLabel(LearningResource resource, LearningPath path, String subjectHint) {
        String raw = "";
        if (resource != null) {
            raw = firstNonBlank(resource.getCourseSlug(), resource.getSubject(), resource.getTopic(), resource.getTitle());
        } else if (path != null) {
            raw = firstNonBlank(path.getTopic(), path.getTitle());
        } else if (subjectHint != null && !subjectHint.isBlank()) {
            raw = subjectHint.trim();
        }

        String lower = raw.toLowerCase(Locale.ROOT);
        if (lower.contains("javascript") || lower.contains("web-dev") || lower.contains("html") || lower.contains("css")) {
            return "HTML, CSS and JavaScript";
        }
        if (lower.contains("spring")) {
            return "Spring Boot";
        }
        if (lower.contains("java")) {
            return "Java programming";
        }
        if (lower.contains("python")) {
            return "Python programming";
        }
        if (lower.contains("sql") || lower.contains("dbms") || lower.contains("database")) {
            return "DBMS and SQL";
        }
        if (lower.contains("dsa") || lower.contains("data structure") || lower.contains("algorithm")) {
            return "Data Structures and Algorithms";
        }
        if (resource != null && resource.getSubject() != null && !resource.getSubject().isBlank()) {
            return resource.getSubject().trim();
        }
        if (resource != null && resource.getTopic() != null && !resource.getTopic().isBlank()) {
            return resource.getTopic().trim();
        }
        if (path != null && path.getTopic() != null && !path.getTopic().isBlank()) {
            return path.getTopic().trim();
        }
        return "Computer Science studies";
    }

    private String extractTranscriptNearTimestamp(Long resourceId, int targetSeconds) {
        List<ResourceTranscript> tracks = transcriptRepository.findByResourceIdOrderByLanguageAsc(resourceId);
        for (ResourceTranscript t : tracks) {
            if ("INSIDE_OPENPATH".equals(t.getSourceType()) && t.getContent() != null && !t.getContent().isBlank()) {
                String[] lines = t.getContent().split("\\r?\\n");
                List<String> matched = new ArrayList<>();
                boolean sawTimestamps = false;
                for (String line : lines) {
                    Matcher m = TIMESTAMP_PATTERN.matcher(line);
                    if (m.find()) {
                        sawTimestamps = true;
                        int sec = parseTimestampSeconds(m);
                        if (Math.abs(sec - targetSeconds) <= 150) {
                            matched.add(line.trim());
                        }
                    }
                }
                if (!matched.isEmpty()) {
                    return String.join("\n", matched);
                }
                if (!sawTimestamps) {
                    return truncate(t.getContent(), 2500);
                }
            }
        }
        return "";
    }

    private String loadMappedChapterNotes(LearningResource video) {
        if (video.getNotesResourceId() == null) {
            return "";
        }
        int start = video.getPdfPageStart() != null ? video.getPdfPageStart() : 1;
        int end = video.getPdfPageEnd() != null ? video.getPdfPageEnd() : start;
        List<ResourcePdfPage> pages = pdfPageRepository.findByResourceIdOrderByPageNumberAsc(video.getNotesResourceId());
        StringBuilder sb = new StringBuilder();
        for (ResourcePdfPage p : pages) {
            if (p.getPageNumber() < start || p.getPageNumber() > end) {
                continue;
            }
            String txt = firstNonBlank(p.getOcrTranscript(), p.getExtractedText());
            if (!txt.isBlank()) {
                sb.append("Page ").append(p.getPageNumber()).append(": ")
                        .append(truncate(txt, 1000)).append("\n\n");
            }
        }
        return sb.toString().trim();
    }

    private String findPageText(List<ResourcePdfPage> storedPages, int pageNumber, String clientPageText) {
        for (ResourcePdfPage sp : storedPages) {
            if (sp.getPageNumber() == pageNumber) {
                String stored = firstNonBlank(sp.getOcrTranscript(), sp.getExtractedText());
                if (!stored.isBlank()) {
                    return stored;
                }
            }
        }
        return clientPageText != null ? clientPageText.trim() : "";
    }

    private int parseTimestampSeconds(Matcher m) {
        if (m.group(1) != null) {
            return Integer.parseInt(m.group(1)) * 3600
                    + Integer.parseInt(m.group(2)) * 60
                    + Integer.parseInt(m.group(3));
        }
        return Integer.parseInt(m.group(2)) * 60 + Integer.parseInt(m.group(3));
    }

    private String formatMmSs(int totalSeconds) {
        int m = totalSeconds / 60;
        int s = totalSeconds % 60;
        return String.format("%02d:%02d", m, s);
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return "";
    }

    private String truncate(String text, int maxLen) {
        if (text == null) return "";
        String t = text.trim();
        return t.length() <= maxLen ? t : t.substring(0, maxLen) + "...";
    }

    public record ResolvedSubjectContext(
            String subjectLabel,
            String contextType,
            LearningResource resource,
            String untrustedStudyContext,
            List<Integer> citedPages,
            boolean usedTranscript,
            boolean usedChapterNotes
    ) {
    }
}
