package com.openpath.security;

import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.repository.UserRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

/**
 * Runs once for every HTTP request.
 *
 * Its only job is to read the "Authorization: Bearer <token>" header.
 * If the token is valid, it tells Spring Security who the user is and which
 * role they have. If the token is missing or invalid, the request simply
 * continues as an anonymous (not logged in) request.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            UserRepository userRepository
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authorizationHeader = request.getHeader("Authorization");

        // No Bearer token -> continue as anonymous. Protected endpoints will return 401 later.
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authorizationHeader.substring(7);

        try {
            String email = jwtService.extractEmail(token);

            // Only authenticate if nobody has been authenticated for this request yet.
            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                UserDetails userDetails = userDetailsService.loadUserByUsername(email);

                if (jwtService.isTokenValid(token, userDetails)) {
                    User dbUser = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT))
                            .orElseThrow(() -> new UsernameNotFoundException("User account was not found."));

                    Role tokenRole = jwtService.extractActiveRole(token);
                    Role effectiveRole = tokenRole != null ? tokenRole : dbUser.getRole();

                    // Verify on the server that the user actually owns this role in user_roles.
                    if (effectiveRole != null && dbUser.hasRole(effectiveRole)) {
                        List<SimpleGrantedAuthority> activeAuthority = List.of(
                                new SimpleGrantedAuthority("ROLE_" + effectiveRole.name())
                        );

                        UsernamePasswordAuthenticationToken authentication =
                                new UsernamePasswordAuthenticationToken(
                                        userDetails,
                                        null,
                                        activeAuthority
                                );
                        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                        // Saving only the active role ensures endpoints enforce the currently selected workspace role.
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    } else {
                        SecurityContextHolder.clearContext();
                    }
                }
            }
        } catch (JwtException | IllegalArgumentException | UsernameNotFoundException exception) {
            // Invalid, expired or tampered token: keep the request unauthenticated.
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
