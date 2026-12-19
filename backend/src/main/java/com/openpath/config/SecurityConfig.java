package com.openpath.config;

import com.openpath.security.JwtAuthenticationFilter;
import com.openpath.security.RestAccessDeniedHandler;
import com.openpath.security.RestAuthenticationEntryPoint;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.List;

/**
 * Central security configuration.
 *
 * - Public endpoints: register, login, health, Swagger docs.
 * - Every other endpoint needs a valid JWT.
 * - Role checks are written on controller methods with @PreAuthorize.
 * - Sessions are disabled because JWT is sent with every request.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;
    private final RestAccessDeniedHandler restAccessDeniedHandler;
    private final String allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RestAuthenticationEntryPoint restAuthenticationEntryPoint,
            RestAccessDeniedHandler restAccessDeniedHandler,
            @Value("${app.cors.allowed-origins}") String allowedOrigins
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.restAuthenticationEntryPoint = restAuthenticationEntryPoint;
        this.restAccessDeniedHandler = restAccessDeniedHandler;
        this.allowedOrigins = allowedOrigins;
    }

    /**
     * BCrypt is a one-way hashing function with a random salt.
     * The same password produces a different hash every time it is encoded,
     * and matches() can still verify it.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Exposes Spring Security's AuthenticationManager so AuthService can
     * verify email + password during login.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF protection is for cookie-based sessions. Our API is stateless
                // and uses an Authorization header, so CSRF is disabled on purpose.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(restAuthenticationEntryPoint)
                        .accessDeniedHandler(restAccessDeniedHandler))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(
                                "/api/auth/register",
                                "/api/auth/register/activate-role",
                                "/api/auth/login",
                                "/api/health",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/resources").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/resources").hasRole("CONTRIBUTOR")
                        .requestMatchers(HttpMethod.PUT, "/api/resources/*").hasRole("CONTRIBUTOR")
                        .requestMatchers(HttpMethod.GET, "/api/resources/mine").hasRole("CONTRIBUTOR")
                        .requestMatchers(HttpMethod.PATCH, "/api/resources/*/review").hasRole("REVIEWER")
                        .requestMatchers("/api/reviews/**", "/api/reports/accessibility/**", "/api/moderation/**").hasRole("REVIEWER")
                        .requestMatchers(HttpMethod.POST, "/api/learning-paths").hasRole("CONTRIBUTOR")
                        .requestMatchers(HttpMethod.POST, "/api/learning-paths/*/enroll").hasRole("LEARNER")
                        .requestMatchers("/api/enrollments/**", "/api/study-planner/**", "/api/ai/**", "/api/notes/**").hasRole("LEARNER")
                        .anyRequest().authenticated())
                // Check the JWT before Spring Security's normal username/password filter.
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * Allows the React development server to call this backend from another port.
     * Only the origins listed in CORS_ALLOWED_ORIGINS are accepted.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> origins = new ArrayList<>();
        for (String origin : allowedOrigins.split(",")) {
            String trimmed = origin.trim().replaceAll("/+$", "");
            if (!trimmed.isEmpty()) {
                origins.add(trimmed);
            }
        }
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
