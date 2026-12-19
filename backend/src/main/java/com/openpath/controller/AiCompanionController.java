package com.openpath.controller;

import com.openpath.dto.AiCompanionRequest;
import com.openpath.dto.AiCompanionResponse;
import com.openpath.dto.AiTranslateRequest;
import com.openpath.dto.AiTranslateResponse;
import com.openpath.dto.MessageResponse;
import com.openpath.dto.PdfAiRequest;
import com.openpath.dto.PdfAiResponse;
import com.openpath.dto.PersonalNoteRequest;
import com.openpath.dto.PersonalNoteResponse;
import com.openpath.dto.VideoAiRequest;
import com.openpath.dto.VideoAiResponse;
import com.openpath.dto.VoiceTutorRequest;
import com.openpath.dto.VoiceTutorResponse;
import com.openpath.entity.User;
import com.openpath.service.AiCompanionService;
import com.openpath.service.AiPdfStudyService;
import com.openpath.service.AiTranslationService;
import com.openpath.service.CurrentUserService;
import com.openpath.service.VideoAiService;
import com.openpath.service.VoiceTutorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Context-aware AI Companion and Personal Notes endpoints (keys kept strictly on backend).
 */
@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('LEARNER')")
@Tag(name = "AI Companion & Personal Notes", description = "Page-context AI study assistance and private learner notes")
public class AiCompanionController {

    private final AiCompanionService aiService;
    private final AiTranslationService translationService;
    private final AiPdfStudyService pdfStudyService;
    private final VideoAiService videoAiService;
    private final VoiceTutorService voiceTutorService;
    private final CurrentUserService currentUserService;

    public AiCompanionController(
            AiCompanionService aiService,
            AiTranslationService translationService,
            AiPdfStudyService pdfStudyService,
            VideoAiService videoAiService,
            VoiceTutorService voiceTutorService,
            CurrentUserService currentUserService
    ) {
        this.aiService = aiService;
        this.translationService = translationService;
        this.pdfStudyService = pdfStudyService;
        this.videoAiService = videoAiService;
        this.voiceTutorService = voiceTutorService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/ai/ask")
    @Operation(summary = "Ask the context-aware AI Companion about the current page or selected text")
    public AiCompanionResponse ask(
            @Valid @RequestBody AiCompanionRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return aiService.askCompanion(request, learner);
    }

    @PostMapping("/ai/translate")
    @Operation(summary = "Translate or explain a learner-selected educational snippet privately (Learner only)")
    public AiTranslateResponse translate(
            @Valid @RequestBody AiTranslateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return translationService.translateOrExplain(request, learner);
    }

    @PostMapping("/ai/pdf-assist")
    @Operation(summary = "Document-aware PDF study Q&A and multimodal handwriting OCR (Learner only)")
    public PdfAiResponse assistWithPdf(
            @Valid @RequestBody PdfAiRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return pdfStudyService.assistWithPdf(request, learner);
    }

    @PostMapping("/ai/video-assist")
    @Operation(summary = "Timestamp-aware Video Lecture AI Assistant (Learner only)")
    public VideoAiResponse assistWithVideo(
            @Valid @RequestBody VideoAiRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return videoAiService.assistWithVideo(request, learner);
    }

    @PostMapping("/ai/voice-tutor")
    @Operation(summary = "Subject-restricted Conversational AI Voice Tutor across PDF, Video, and Translation workspaces (Learner only)")
    public VoiceTutorResponse askVoiceTutor(
            @Valid @RequestBody VoiceTutorRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return voiceTutorService.askVoiceTutor(request, learner);
    }

    @PostMapping("/notes")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Save a personal study note (optionally from an AI Companion explanation)")
    public PersonalNoteResponse saveNote(
            @Valid @RequestBody PersonalNoteRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return aiService.saveNote(request, learner);
    }

    @GetMapping("/notes")
    @Operation(summary = "List personal notes for the signed-in Learner")
    public List<PersonalNoteResponse> getMyNotes(
            @RequestParam(required = false) Long resourceId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return aiService.getMyNotes(resourceId, learner);
    }

    @DeleteMapping("/notes/{id}")
    @Operation(summary = "Delete an owned personal note")
    public MessageResponse deleteNote(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        aiService.deleteNote(id, learner);
        return new MessageResponse("Personal note deleted.");
    }
}
