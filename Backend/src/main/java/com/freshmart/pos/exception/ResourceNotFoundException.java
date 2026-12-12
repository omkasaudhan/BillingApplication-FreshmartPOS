package com.freshmart.pos.exception;

/**
 * Thrown when a requested POS resource does not exist.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
