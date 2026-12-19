package com.openpath.enums;

/**
 * Indicates whether a resource's transcript or caption comes directly
 * inside OpenPath (uploaded or entered manually) or is available externally.
 */
public enum MediaSourceType {
    NONE,
    INSIDE_OPENPATH_MANUAL,
    INSIDE_OPENPATH_UPLOAD,
    EXTERNAL_AVAILABLE
}
