package edu.ghrce.itinfinitum.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;
    private static final int AUTH_LIMIT = 30;
    private static final int WRITE_LIMIT = 60;

    private record WindowCounter(long windowStart, AtomicInteger count) {}
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String method = request.getMethod();

        int limit = 0;
        if (path.startsWith("/api/auth/")) {
            limit = AUTH_LIMIT;
        } else if (("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method))
                && (path.startsWith("/api/registrations") || path.startsWith("/api/payments"))) {
            limit = WRITE_LIMIT;
        }

        if (limit > 0) {
            String clientIp = extractIp(request);
            String key = clientIp + ":" + (path.startsWith("/api/auth/") ? "AUTH" : "WRITE");
            long now = System.currentTimeMillis();
            WindowCounter counter = counters.compute(key, (k, existing) -> {
                if (existing == null || now - existing.windowStart > WINDOW_MS) {
                    return new WindowCounter(now, new AtomicInteger(1));
                }
                existing.count.incrementAndGet();
                return existing;
            });

            if (counter.count.get() > limit) {
                response.setStatus(429);
                response.setContentType("application/json");
                response.getWriter().write("{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please retry after a short pause.\"}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private String extractIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
