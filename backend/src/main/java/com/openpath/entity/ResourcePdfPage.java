package com.openpath.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Cached page text extraction or Gemini handwriting OCR transcript for PDF resources.
 */
@Entity
@Table(name = "resource_pdf_pages")
public class ResourcePdfPage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resource_id", nullable = false)
    private LearningResource resource;

    @Column(name = "page_number", nullable = false)
    private Integer pageNumber;

    @Column(name = "extracted_text", columnDefinition = "LONGTEXT")
    private String extractedText;

    @Column(name = "ocr_transcript", columnDefinition = "LONGTEXT")
    private String ocrTranscript;

    @Column(name = "text_source", nullable = false, length = 30)
    private String textSource = "PDF_TEXT";

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void touch() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public LearningResource getResource() { return resource; }
    public void setResource(LearningResource resource) { this.resource = resource; }
    public Integer getPageNumber() { return pageNumber; }
    public void setPageNumber(Integer pageNumber) { this.pageNumber = pageNumber; }
    public String getExtractedText() { return extractedText; }
    public void setExtractedText(String extractedText) { this.extractedText = extractedText; }
    public String getOcrTranscript() { return ocrTranscript; }
    public void setOcrTranscript(String ocrTranscript) { this.ocrTranscript = ocrTranscript; }
    public String getTextSource() { return textSource; }
    public void setTextSource(String textSource) { this.textSource = textSource; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
