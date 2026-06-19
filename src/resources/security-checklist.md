# Spring Boot Security Checklist

## Authentication

### JWT Configuration
```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable()) // Disable for stateless API
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12); // Cost factor 12
    }
}
```

### Token Best Practices
- Use short-lived access tokens (15-30 minutes)
- Use long-lived refresh tokens stored securely (httpOnly cookie)
- Include minimal claims in JWT (sub, roles, exp)
- Validate token signature, expiration, and issuer
- Implement token blacklisting for logout

## Authorization

### Method-Level Security
```java
@EnableMethodSecurity(prePostEnabled = true)
public class MethodSecurityConfig { }

// Usage in service
@PreAuthorize("hasRole('ADMIN') or #userId == authentication.principal.id")
public UserResponse getUser(Long userId) { ... }

@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
public void deleteUser(Long userId) { ... }
```

### Checklist
- [ ] Endpoints have explicit authorization rules
- [ ] Admin endpoints require ADMIN role
- [ ] Users can only access their own resources
- [ ] Method-level security for sensitive operations
- [ ] No hard-coded credentials in source code

## CORS Configuration

```java
@Bean
public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("https://myapp.com"));
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    config.setExposedHeaders(List.of("X-Total-Count"));
    config.setAllowCredentials(true);
    config.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
}
```

### CORS Checklist
- [ ] Never use `allowedOrigins("*")` with credentials
- [ ] Whitelist specific origins for production
- [ ] Limit allowed methods to what's needed
- [ ] Set appropriate max-age for preflight caching

## Input Validation

### Validation Annotations
```java
public class CreateUserRequest {
    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100)
    private String name;

    @Email(message = "Invalid email format")
    @NotBlank
    private String email;

    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d).{8,}$",
             message = "Password must be at least 8 chars with uppercase, lowercase, and digit")
    private String password;

    @Min(0) @Max(150)
    private Integer age;
}
```

### SQL Injection Prevention
- Always use parameterized queries or Spring Data methods
- Never concatenate user input into JPQL/SQL
- Use `@Query` with named parameters: `@Query("SELECT u FROM User u WHERE u.email = :email")`

### XSS Prevention
- Sanitize HTML input with OWASP Java HTML Sanitizer
- Set Content-Type headers explicitly
- Use `@JsonIgnore` on sensitive fields

## Security Headers

```java
http.headers(headers -> headers
    .frameOptions(frame -> frame.deny())
    .contentTypeOptions(Customizer.withDefaults())
    .httpStrictTransportSecurity(hsts -> hsts
        .includeSubDomains(true)
        .maxAgeInSeconds(31536000))
    .xssProtection(Customizer.withDefaults())
);
```

## Rate Limiting

### Using Bucket4j or Resilience4j
```java
@Bean
public RateLimiterConfig rateLimiterConfig() {
    return RateLimiterConfig.custom()
        .limitForPeriod(100)           // 100 requests
        .limitRefreshPeriod(Duration.ofMinutes(1)) // per minute
        .timeoutDuration(Duration.ofMillis(500))
        .build();
}
```

### Rate Limiting Checklist
- [ ] Login endpoint: 5 attempts per minute per IP
- [ ] Password reset: 3 attempts per hour per email
- [ ] API endpoints: 100 requests per minute per user
- [ ] File upload: 10 per hour per user

## Sensitive Data

### Checklist
- [ ] Passwords are hashed with BCrypt (cost ≥ 12)
- [ ] Tokens/secrets in environment variables, not code
- [ ] `@JsonIgnore` on password fields in response DTOs
- [ ] Audit logging for sensitive operations
- [ ] No sensitive data in URL query parameters
- [ ] Database credentials encrypted or in vault
- [ ] Log masking for PII (emails, phone numbers)

## Dependencies

### Required Security Dependencies (pom.xml)
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-api</artifactId>
    <version>0.12.5</version>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-validation</artifactId>
</dependency>
```

## Production Checklist

- [ ] HTTPS enforced (redirect HTTP → HTTPS)
- [ ] Actuator endpoints secured or limited
- [ ] Debug mode disabled in production
- [ ] Stack traces not exposed to clients
- [ ] CSRF enabled for browser-based apps
- [ ] Content-Security-Policy header set
- [ ] Regular dependency vulnerability scanning (OWASP, Snyk)
- [ ] Secrets managed via Vault/AWS Secrets Manager
