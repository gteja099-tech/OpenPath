package com.openpath.security;

import com.openpath.entity.User;
import com.openpath.enums.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Creates and validates JSON Web Tokens (JWT).
 *
 * A JWT has three parts: header.payload.signature.
 * The payload contains the user's email (subject), role and expiry time.
 * The signature is created with our secret key, so the server can detect if
 * anyone changes the token.
 */
@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 characters long.");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    /**
     * Builds a signed token for a logged-in user using their default role.
     */
    public String generateToken(User user) {
        return generateToken(user, user.getRole());
    }

    /**
     * Builds a signed token pinned to a specific verified activeRole.
     */
    public String generateToken(User user, Role activeRole) {
        Date issuedAt = new Date();
        Date expiresAt = new Date(issuedAt.getTime() + expirationMs);

        Role resolvedActiveRole = activeRole != null ? activeRole : user.getRole();
        List<String> roleNames = new ArrayList<>();
        for (Role r : user.getRoles()) {
            roleNames.add(r.name());
        }

        return Jwts.builder()
                .subject(user.getEmail())
                .claim("role", resolvedActiveRole.name())
                .claim("activeRole", resolvedActiveRole.name())
                .claim("roles", roleNames)
                .claim("userId", user.getId())
                .issuedAt(issuedAt)
                .expiration(expiresAt)
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    /**
     * Reads the activeRole (falling back to role) stored inside the JWT claims.
     */
    public Role extractActiveRole(String token) {
        Claims claims = parseClaims(token);
        String raw = claims.get("activeRole", String.class);
        if (raw == null || raw.isBlank()) {
            raw = claims.get("role", String.class);
        }
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Role.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    /**
     * Reads the email stored in the token's subject field.
     * Throws a JwtException if the signature is wrong or the token expired.
     */
    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    /**
     * A token is valid only if:
     * 1. its signature and expiry are correct, and
     * 2. it belongs to the same user we loaded from the database.
     */
    public boolean isTokenValid(String token, UserDetails userDetails) {
        try {
            Claims claims = parseClaims(token);
            String email = claims.getSubject();
            Date expiration = claims.getExpiration();

            return email != null
                    && email.equals(userDetails.getUsername())
                    && expiration != null
                    && expiration.after(new Date());
        } catch (JwtException | IllegalArgumentException exception) {
            return false;
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    private Claims parseClaims(String token) {
        // verifyWith checks the signature with our secret key.
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
