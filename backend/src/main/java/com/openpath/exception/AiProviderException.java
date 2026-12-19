package com.openpath.exception;

/**
 * Thrown when the configured external AI provider fails or times out.
 */
public class AiProviderException extends RuntimeException {
    public AiProviderException(String message) {
        super(message);
    }
}
