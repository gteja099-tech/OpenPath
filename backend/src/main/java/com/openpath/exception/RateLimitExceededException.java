package com.openpath.exception;

/**
 * Thrown when a learner exceeds the backend AI translation rate limit.
 */
public class RateLimitExceededException extends RuntimeException {
    public RateLimitExceededException(String message) {
        super(message);
    }
}
