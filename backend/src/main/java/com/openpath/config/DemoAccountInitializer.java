package com.openpath.config;

import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
@Order(1)
public class DemoAccountInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoAccountInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String contributorName;
    private final String contributorEmail;
    private final String contributorPassword;
    private final String reviewerName;
    private final String reviewerEmail;
    private final String reviewerPassword;

    public DemoAccountInitializer(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.demo.contributor.name}") String contributorName,
            @Value("${app.demo.contributor.email}") String contributorEmail,
            @Value("${app.demo.contributor.password}") String contributorPassword,
            @Value("${app.demo.reviewer.name}") String reviewerName,
            @Value("${app.demo.reviewer.email}") String reviewerEmail,
            @Value("${app.demo.reviewer.password}") String reviewerPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.contributorName = contributorName;
        this.contributorEmail = contributorEmail;
        this.contributorPassword = contributorPassword;
        this.reviewerName = reviewerName;
        this.reviewerEmail = reviewerEmail;
        this.reviewerPassword = reviewerPassword;
    }

    @Override
    public void run(String... args) {
        createAccountIfConfigured(Role.CONTRIBUTOR, contributorName, contributorEmail, contributorPassword);
        createAccountIfConfigured(Role.REVIEWER, reviewerName, reviewerEmail, reviewerPassword);
    }

    private void createAccountIfConfigured(Role role, String name, String email, String password) {
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            // Not configured: this is normal for public/open-source setups.
            return;
        }

        if (password.length() < 8) {
            log.warn("Skipping {} demo account: demo password must be at least 8 characters.", role);
            return;
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(normalizedEmail)) {
            log.info("{} demo account already exists: {}", role, normalizedEmail);
            return;
        }

        User user = new User();
        user.setName(name.trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(role);
        user.setPreferredLanguage("English");
        userRepository.save(user);

        // Never log the password itself.
        log.info("Created {} demo account: {}", role, normalizedEmail);
    }
}
