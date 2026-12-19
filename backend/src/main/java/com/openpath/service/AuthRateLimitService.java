package com.openpath.service;

import com.openpath.exception.RateLimitExceededException;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Protects authentication and role-activation endpoints against repeated failed password attempts.
 */
@Service
public class AuthRateLimitService {

    private static final int MAX_FAILED_ATTEMPTS = 8;
    private static final Duration WINDOW = Duration.ofMinutes(5);

    private final Map<String, Deque<Instant>> failedAttemptsByEmail = new ConcurrentHashMap<>();

    public void checkAllowed(String email) {
        String key = normalizeKey(email);
        Deque<Instant> timestamps = failedAttemptsByEmail.get(key);
        if (timestamps == null) {
            return;
        }
        Instant cutoff = Instant.now().minus(WINDOW);
        synchronized (timestamps) {
            pruneOld(timestamps, cutoff);
            if (timestamps.size() >= MAX_FAILED_ATTEMPTS) {
                throw new RateLimitExceededException(
                        "Too many authentication attempts. Please wait a few minutes and try again."
                );
            }
        }
    }

    public void recordFailure(String email) {
        String key = normalizeKey(email);
        Deque<Instant> timestamps = failedAttemptsByEmail.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        Instant now = Instant.now();
        Instant cutoff = now.minus(WINDOW);
        synchronized (timestamps) {
            pruneOld(timestamps, cutoff);
            timestamps.addLast(now);
        }
    }

    public void clearFailures(String email) {
        failedAttemptsByEmail.remove(normalizeKey(email));
    }

    public void clearAll() {
        failedAttemptsByEmail.clear();
    }

    private void pruneOld(Deque<Instant> timestamps, Instant cutoff) {
        while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
            timestamps.removeFirst();
        }
    }

    private String normalizeKey(String email) {
        if (email == null) {
            return "";
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
