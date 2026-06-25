package com.parcinfo.security;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Simple in-memory rate limiter: max 200 requests per minute per IP.
 * Resets counters every 60 seconds. No external dependency required.
 * For production, replace with Redis-backed bucket4j.
 */
@Component
public class RateLimitFilter implements Filter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private static final int MAX_REQUESTS_PER_MINUTE = 200;
    private static final long WINDOW_MS = 60_000L;

    private final Map<String, AtomicInteger> counters = new ConcurrentHashMap<>();
    private volatile long windowStart = System.currentTimeMillis();

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest  request  = (HttpServletRequest)  req;
        HttpServletResponse response = (HttpServletResponse) res;

        // Reset window every 60 seconds
        long now = System.currentTimeMillis();
        if (now - windowStart > WINDOW_MS) {
            counters.clear();
            windowStart = now;
        }

        String ip = getClientIp(request);
        AtomicInteger count = counters.computeIfAbsent(ip, k -> new AtomicInteger(0));

        if (count.incrementAndGet() > MAX_REQUESTS_PER_MINUTE) {
            log.warn("[RateLimit] IP {} dépasse {} req/min", ip, MAX_REQUESTS_PER_MINUTE);
            response.setStatus(429);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                "{\"statut\":429,\"erreur\":\"Trop de requêtes. Réessayez dans une minute.\"}"
            );
            return;
        }

        chain.doFilter(req, res);
    }

    private String getClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
