package edu.ghrce.itinfinitum.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "events")
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(name = "edition_year", nullable = false)
    private Integer editionYear;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 300)
    private String tagline;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "event_start_at", nullable = false)
    private LocalDateTime eventStartAt;

    @Column(name = "event_end_at", nullable = false)
    private LocalDateTime eventEndAt;

    @Column(name = "countdown_at", nullable = false)
    private LocalDateTime countdownAt;

    @Column(nullable = false, length = 255)
    private String venue;

    @Column(nullable = false, length = 255)
    private String location;

    @Column(name = "total_prize_pool", nullable = false, length = 100)
    private String totalPrizePool = "₹50,000";

    @Column(nullable = false, length = 30)
    private String status = "PUBLISHED";

    @Column(name = "is_default", nullable = false)
    private Boolean isDefault = false;

    @Column(name = "cms_version", nullable = false)
    private Long cmsVersion = 1L;

    @Column(name = "published_at")
    private LocalDateTime publishedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() { this.updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public Integer getEditionYear() { return editionYear; }
    public void setEditionYear(Integer editionYear) { this.editionYear = editionYear; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getEventStartAt() { return eventStartAt; }
    public void setEventStartAt(LocalDateTime eventStartAt) { this.eventStartAt = eventStartAt; }
    public LocalDateTime getEventEndAt() { return eventEndAt; }
    public void setEventEndAt(LocalDateTime eventEndAt) { this.eventEndAt = eventEndAt; }
    public LocalDateTime getCountdownAt() { return countdownAt; }
    public void setCountdownAt(LocalDateTime countdownAt) { this.countdownAt = countdownAt; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getTotalPrizePool() { return totalPrizePool; }
    public void setTotalPrizePool(String totalPrizePool) { this.totalPrizePool = totalPrizePool; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
    public Long getCmsVersion() { return cmsVersion; }
    public void setCmsVersion(Long cmsVersion) { this.cmsVersion = cmsVersion; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public void setPublishedAt(LocalDateTime publishedAt) { this.publishedAt = publishedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
