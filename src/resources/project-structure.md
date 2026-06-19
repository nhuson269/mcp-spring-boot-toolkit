# Spring Boot Project Structure

## Recommended Package Layout

```
src/main/java/com/example/myapp/
├── MyAppApplication.java              # @SpringBootApplication entry point
│
├── config/                            # Configuration classes
│   ├── SecurityConfig.java            # Spring Security config
│   ├── WebConfig.java                 # CORS, interceptors
│   ├── CacheConfig.java              # Redis/Caffeine cache
│   ├── SwaggerConfig.java            # OpenAPI documentation
│   └── AsyncConfig.java              # Async thread pool
│
├── controller/                        # REST controllers (thin layer)
│   ├── AuthController.java
│   ├── UserController.java
│   └── ProductController.java
│
├── service/                           # Business logic
│   ├── UserService.java              # Interface
│   ├── ProductService.java
│   └── impl/
│       ├── UserServiceImpl.java      # Implementation
│       └── ProductServiceImpl.java
│
├── repository/                        # Data access layer
│   ├── UserRepository.java
│   └── ProductRepository.java
│
├── entity/                            # JPA entities
│   ├── User.java
│   ├── Product.java
│   └── BaseEntity.java               # Common audit fields
│
├── dto/                               # Data Transfer Objects
│   ├── request/
│   │   ├── UserRequest.java
│   │   └── ProductRequest.java
│   └── response/
│       ├── UserResponse.java
│       ├── ProductResponse.java
│       └── PageResponse.java         # Generic paginated response
│
├── mapper/                            # MapStruct mappers
│   ├── UserMapper.java
│   └── ProductMapper.java
│
├── exception/                         # Exception handling
│   ├── GlobalExceptionHandler.java   # @ControllerAdvice
│   ├── ResourceNotFoundException.java
│   ├── BadRequestException.java
│   └── ErrorResponse.java           # Standard error body
│
├── security/                          # Security components
│   ├── JwtTokenProvider.java
│   ├── JwtAuthenticationFilter.java
│   ├── UserDetailsServiceImpl.java
│   └── SecurityConstants.java
│
├── event/                             # Domain events
│   ├── UserCreatedEvent.java
│   └── OrderPlacedEvent.java
│
├── scheduler/                         # Scheduled tasks
│   └── DataCleanupScheduler.java
│
└── util/                              # Utility classes
    ├── DateUtils.java
    └── SlugUtils.java

src/main/resources/
├── application.yml                    # Base configuration
├── application-dev.yml               # Dev profile
├── application-prod.yml              # Production profile
├── db/
│   └── migration/                    # Flyway/Liquibase
│       ├── V1__init_schema.sql
│       └── V2__add_products.sql
├── static/                           # Static resources
└── templates/                        # Thymeleaf templates (if needed)

src/test/java/com/example/myapp/
├── controller/                       # @WebMvcTest
│   └── UserControllerTest.java
├── service/                          # Unit tests
│   └── UserServiceImplTest.java
├── repository/                       # @DataJpaTest
│   └── UserRepositoryTest.java
└── integration/                      # @SpringBootTest
    └── UserIntegrationTest.java
```

## Naming Conventions

| Type | Convention | Example |
|------|-----------|---------|
| Entity | PascalCase, singular noun | `User.java`, `OrderItem.java` |
| Controller | PascalCase + Controller | `UserController.java` |
| Service Interface | PascalCase + Service | `UserService.java` |
| Service Impl | PascalCase + ServiceImpl | `UserServiceImpl.java` |
| Repository | PascalCase + Repository | `UserRepository.java` |
| DTO Request | PascalCase + Request | `CreateUserRequest.java` |
| DTO Response | PascalCase + Response | `UserResponse.java` |
| Mapper | PascalCase + Mapper | `UserMapper.java` |
| Config | PascalCase + Config | `SecurityConfig.java` |
| Exception | PascalCase + Exception | `ResourceNotFoundException.java` |
| Constants | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Packages | lowercase, singular | `controller`, `service`, `entity` |

## Key Principles

1. **Controllers are thin** — only handle HTTP concerns (request parsing, response mapping, status codes)
2. **Services hold business logic** — validation, orchestration, transaction boundaries
3. **Repositories are simple** — only data access, no business logic
4. **DTOs decouple layers** — never expose entities directly in API responses
5. **Mappers handle conversion** — use MapStruct for entity ↔ DTO mapping
6. **Configuration is externalized** — use profiles, environment variables, Config Server
7. **Exceptions are domain-specific** — throw meaningful exceptions, handle globally

## Module Structure (Multi-module)

For larger projects, split into Maven/Gradle modules:

```
my-app/
├── my-app-api/          # Controllers, DTOs, Swagger
├── my-app-service/      # Business logic, services
├── my-app-domain/       # Entities, repositories, domain events
├── my-app-infrastructure/ # External integrations, messaging
└── my-app-common/       # Shared utilities, constants
```
