import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerPrompts(server: McpServer) {
  // ─── Prompt: Review API Design ──────────────────────────────────────────
  server.prompt(
    "review_api",
    "Review a Spring Boot REST API controller for best practices",
    { code: z.string().describe("The controller code to review") },
    async ({ code }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Review this Spring Boot REST API controller. Check for:

1. **HTTP conventions**: correct status codes, proper use of GET/POST/PUT/DELETE, RESTful URL patterns
2. **Validation**: @Valid usage, custom validators, proper error messages
3. **Exception handling**: proper exceptions thrown, no generic catch-all
4. **Security**: authentication/authorization checks, input sanitization, SQL injection prevention
5. **Performance**: N+1 queries, missing pagination, unnecessary eager loading
6. **Clean code**: single responsibility, proper layering (no business logic in controller)
7. **Documentation**: missing @Operation, @ApiResponse annotations for Swagger
8. **Transaction management**: correct @Transactional scope and propagation

Code to review:
\`\`\`java
${code}
\`\`\`

Provide feedback organized by category with severity (critical/warning/suggestion).`,
          },
        },
      ],
    })
  );

  // ─── Prompt: Debug Exception ────────────────────────────────────────────
  server.prompt(
    "debug_exception",
    "Help debug a Spring Boot exception with stack trace analysis",
    {
      stackTrace: z.string().describe("Error stack trace"),
      context: z.string().optional().describe("Additional context about what was happening"),
    },
    async ({ stackTrace, context }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Debug this Spring Boot exception:

\`\`\`
${stackTrace}
\`\`\`
${context ? `\nContext: ${context}` : ""}

Please:
1. Identify the root cause from the stack trace
2. Explain WHY this error occurs in Spring Boot context
3. Provide a fix with code example
4. Suggest preventive measures (configuration, patterns)
5. Mention any related Spring Boot gotchas or common pitfalls`,
          },
        },
      ],
    })
  );

  // ─── Prompt: Optimize Query ─────────────────────────────────────────────
  server.prompt(
    "optimize_query",
    "Optimize a JPA/Hibernate query for better performance",
    {
      code: z.string().describe("Repository/Service code with the query"),
      entityRelations: z.string().optional().describe("Entity relationships description"),
    },
    async ({ code, entityRelations }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Optimize this JPA/Hibernate query for better performance:

\`\`\`java
${code}
\`\`\`
${entityRelations ? `\nEntity relationships:\n${entityRelations}` : ""}

Check and optimize:
1. **N+1 problem**: Are related entities fetched efficiently? Use JOIN FETCH or @EntityGraph?
2. **Projection**: Are we fetching too many columns? Should we use a DTO projection?
3. **Pagination**: Is it properly paginated for large datasets?
4. **Indexing**: Which columns should be indexed based on the WHERE clause?
5. **Caching**: Should second-level cache or query cache be used?
6. **Batch size**: Is hibernate.default_batch_fetch_size configured?
7. **Lazy vs Eager**: Are fetch strategies correct for the use case?

Provide the optimized version with explanations.`,
          },
        },
      ],
    })
  );

  // ─── Prompt: Security Audit ─────────────────────────────────────────────
  server.prompt(
    "security_audit",
    "Perform a security audit on Spring Boot configuration and code",
    {
      code: z.string().describe("Security configuration or controller code"),
      securityType: z
        .string()
        .optional()
        .describe("Type: 'jwt', 'oauth2', 'session', 'basic'"),
    },
    async ({ code, securityType }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Perform a security audit on this Spring Boot code${securityType ? ` (using ${securityType} authentication)` : ""}:

\`\`\`java
${code}
\`\`\`

Check for:
1. **Authentication**: proper filter chain, password encoding, token validation
2. **Authorization**: role-based access, method-level security, endpoint protection
3. **CORS**: is it properly configured? Overly permissive origins?
4. **CSRF**: enabled/disabled appropriately for the use case?
5. **Headers**: security headers (X-Frame-Options, Content-Security-Policy, etc.)
6. **Input validation**: SQL injection, XSS, path traversal vulnerabilities
7. **Sensitive data**: passwords in logs, tokens in URLs, missing @JsonIgnore
8. **Rate limiting**: brute force protection on auth endpoints
9. **Session management**: fixation, timeout, concurrent sessions

Provide findings with severity levels and remediation code.`,
          },
        },
      ],
    })
  );

  // ─── Prompt: Migration Plan ─────────────────────────────────────────────
  server.prompt(
    "migration_plan",
    "Create a migration plan for upgrading Spring Boot version",
    {
      currentVersion: z.string().describe("Current Spring Boot version, e.g. '2.7'"),
      targetVersion: z.string().describe("Target Spring Boot version, e.g. '3.3'"),
      features: z.string().optional().describe("Key features/libraries used in the project"),
    },
    async ({ currentVersion, targetVersion, features }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Create a step-by-step migration plan from Spring Boot ${currentVersion} to ${targetVersion}.
${features ? `\nKey features/libraries in use: ${features}` : ""}

Include:
1. **Breaking changes** between versions
2. **Namespace migration** (javax → jakarta if applicable)
3. **Dependency updates** required (Spring Security, Spring Data, etc.)
4. **Configuration changes** (application.properties/yml)
5. **Deprecated APIs** to replace
6. **Testing updates** needed
7. **Build tool changes** (Maven/Gradle plugin versions)
8. **Rollback plan** if issues arise

Format as a prioritized checklist I can follow.`,
          },
        },
      ],
    })
  );

  // ─── Prompt: Design Microservice ────────────────────────────────────────
  server.prompt(
    "design_microservice",
    "Design a Spring Boot microservice architecture",
    {
      serviceName: z.string().describe("Name of the microservice"),
      responsibilities: z.string().describe("What this service is responsible for"),
      dependencies: z.string().optional().describe("Other services it communicates with"),
    },
    async ({ serviceName, responsibilities, dependencies }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Design a Spring Boot microservice: **${serviceName}**

Responsibilities: ${responsibilities}
${dependencies ? `Dependencies/Communication: ${dependencies}` : ""}

Please provide:
1. **Package structure** — recommended layout with packages
2. **API contracts** — REST endpoints with request/response schemas
3. **Data model** — entities, relationships, database schema
4. **Communication patterns** — sync (REST/gRPC) vs async (Kafka/RabbitMQ)
5. **Resilience** — circuit breaker, retry, timeout configurations
6. **Configuration** — Spring Boot properties needed
7. **Testing strategy** — unit, integration, contract tests
8. **Deployment** — Docker, health checks, environment variables

Include code examples for the critical pieces.`,
          },
        },
      ],
    })
  );
}
