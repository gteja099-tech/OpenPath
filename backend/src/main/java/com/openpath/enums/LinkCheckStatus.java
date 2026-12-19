package com.openpath.enums;

/**
 * Result of SSRF-safe external resource link verification.
 */
public enum LinkCheckStatus {
    REACHABLE,
    RATE_LIMITED,
    TIMEOUT,
    UNVERIFIED,
    UNSAFE,
    UNREACHABLE
}
