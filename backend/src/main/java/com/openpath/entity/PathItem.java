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
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * One ordered step inside a LearningPath, linked to an approved LearningResource
 * and an optional prerequisite step within the same LearningPath.
 */
@Entity
@Table(name = "path_items")
public class PathItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "learning_path_id", nullable = false)
    private LearningPath learningPath;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "resource_id", nullable = false)
    private LearningResource resource;

    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

    @Column(name = "chapter_number")
    private Integer chapterNumber;

    @Column(name = "chapter_title", length = 180)
    private String chapterTitle;

    @Column(name = "pdf_page_start")
    private Integer pdfPageStart;

    @Column(name = "pdf_page_end")
    private Integer pdfPageEnd;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prerequisite_item_id")
    private PathItem prerequisiteItem;

    @Column(length = 300)
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LearningPath getLearningPath() { return learningPath; }
    public void setLearningPath(LearningPath learningPath) { this.learningPath = learningPath; }

    public LearningResource getResource() { return resource; }
    public void setResource(LearningResource resource) { this.resource = resource; }

    public Integer getStepOrder() { return stepOrder; }
    public void setStepOrder(Integer stepOrder) { this.stepOrder = stepOrder; }

    public PathItem getPrerequisiteItem() { return prerequisiteItem; }
    public void setPrerequisiteItem(PathItem prerequisiteItem) { this.prerequisiteItem = prerequisiteItem; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Integer getChapterNumber() { return chapterNumber; }
    public void setChapterNumber(Integer chapterNumber) { this.chapterNumber = chapterNumber; }

    public String getChapterTitle() { return chapterTitle; }
    public void setChapterTitle(String chapterTitle) { this.chapterTitle = chapterTitle; }

    public Integer getPdfPageStart() { return pdfPageStart; }
    public void setPdfPageStart(Integer pdfPageStart) { this.pdfPageStart = pdfPageStart; }

    public Integer getPdfPageEnd() { return pdfPageEnd; }
    public void setPdfPageEnd(Integer pdfPageEnd) { this.pdfPageEnd = pdfPageEnd; }
}
