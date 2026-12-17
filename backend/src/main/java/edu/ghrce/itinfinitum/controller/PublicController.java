package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.CmsDtos.EventSummaryDto;
import edu.ghrce.itinfinitum.dto.CmsDtos.PublicBootstrapDto;
import edu.ghrce.itinfinitum.entity.MediaAsset;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.MediaAssetRepository;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import edu.ghrce.itinfinitum.service.PublicCmsService;
import edu.ghrce.itinfinitum.service.SseBroadcastService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final PublicCmsService publicCmsService;
    private final SseBroadcastService sseBroadcastService;
    private final MediaAssetRepository mediaRepository;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    public PublicController(
            PublicCmsService publicCmsService,
            SseBroadcastService sseBroadcastService,
            MediaAssetRepository mediaRepository) {
        this.publicCmsService = publicCmsService;
        this.sseBroadcastService = sseBroadcastService;
        this.mediaRepository = mediaRepository;
    }

    @GetMapping("/events")
    public List<EventSummaryDto> listEvents() {
        return publicCmsService.listPublishedEvents();
    }

    @GetMapping("/bootstrap")
    public ResponseEntity<PublicBootstrapDto> getBootstrap(
            @RequestParam(required = false) String eventSlug,
            @RequestParam(defaultValue = "false") boolean preview,
            Authentication auth) {

        boolean allowPreview = preview && auth != null
                && auth.getPrincipal() instanceof AuthPrincipal p
                && "ADMIN".equals(p.principalType());

        PublicBootstrapDto dto = publicCmsService.getBootstrap(eventSlug, allowPreview);
        return ResponseEntity.ok()
                .header("X-CMS-Version", String.valueOf(dto.event().cmsVersion()))
                .body(dto);
    }

    @GetMapping(value = "/events/{slug}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamUpdates(@PathVariable String slug) {
        return sseBroadcastService.subscribe(slug);
    }

    @GetMapping("/media/{filename}")
    public ResponseEntity<Resource> serveMedia(@PathVariable String filename) {
        if (filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid filename");
        }
        MediaAsset asset = mediaRepository.findByStoredFilename(filename)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Media asset not found"));

        try {
            Path filePath = Paths.get(uploadDir).toAbsolutePath().normalize().resolve(filename).normalize();
            if (!Files.exists(filePath)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Media file missing on disk");
            }
            Resource resource = new UrlResource(filePath.toUri());
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(asset.getContentType()))
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                    .body(resource);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Error reading media asset");
        }
    }
}
