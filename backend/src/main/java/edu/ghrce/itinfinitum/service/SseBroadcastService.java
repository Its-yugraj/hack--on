package edu.ghrce.itinfinitum.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class SseBroadcastService {

    private final Map<String, List<SseEmitter>> emittersBySlug = new ConcurrentHashMap<>();

    public SseEmitter subscribe(String eventSlug) {
        String key = (eventSlug == null || eventSlug.isBlank()) ? "default" : eventSlug;
        SseEmitter emitter = new SseEmitter(0L);
        emittersBySlug.computeIfAbsent(key, k -> new CopyOnWriteArrayList<>()).add(emitter);

        emitter.onCompletion(() -> remove(key, emitter));
        emitter.onTimeout(() -> remove(key, emitter));
        emitter.onError(e -> remove(key, emitter));

        try {
            emitter.send(SseEmitter.event().name("connected").data(Map.of("slug", key)));
        } catch (IOException e) {
            remove(key, emitter);
        }
        return emitter;
    }

    public void broadcastUpdate(String eventSlug, Long cmsVersion, String reason) {
        Map<String, Object> payload = Map.of(
                "slug", eventSlug,
                "cmsVersion", cmsVersion,
                "reason", reason,
                "timestamp", System.currentTimeMillis()
        );
        sendToList(emittersBySlug.get(eventSlug), payload);
        sendToList(emittersBySlug.get("default"), payload);
    }

    private void sendToList(List<SseEmitter> list, Map<String, Object> payload) {
        if (list == null) return;
        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event().name("cms-updated").data(payload));
            } catch (Exception e) {
                list.remove(emitter);
            }
        }
    }

    private void remove(String key, SseEmitter emitter) {
        List<SseEmitter> list = emittersBySlug.get(key);
        if (list != null) {
            list.remove(emitter);
        }
    }
}
