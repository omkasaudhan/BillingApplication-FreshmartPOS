package com.freshmart.pos.exception;

/**
 * Thrown when a POS business constraint is violated (e.g., insufficient stock or inactive item).
 */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
