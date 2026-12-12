package com.freshmart.pos.exception;

/**
 * Thrown when the Admin Backend rejects a POS action or requires a password/supervisor override.
 */
public class PolicyAuthorizationException extends RuntimeException {

    private final String decision;
    private final String authGate;

    public PolicyAuthorizationException(String decision, String authGate, String message) {
        super(message);
        this.decision = decision;
        this.authGate = authGate;
    }

    public String getDecision() {
        return decision;
    }

    public String getAuthGate() {
        return authGate;
    }
}
